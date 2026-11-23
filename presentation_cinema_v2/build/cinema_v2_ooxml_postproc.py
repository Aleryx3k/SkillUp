"""
cinema_v2_ooxml_postproc.py
===========================
OOXML Compatibility Post-Processor for SkillUp Cinema v2 (PPTX).

Provides low-level ZIP & XML post-processing to guarantee 100% ECMA-376 Part 1
and Microsoft Markup Compatibility and Extensibility (MCE) compliance across
all presentation software (PowerPoint 365, PowerPoint 2010-2021, WPS Presentation,
LibreOffice, web viewers, and corporate LMS/DLP filters).

Supported Modes:
1. 'morph' (PowerPoint Morph Edition):
   - Opens PPTX as a ZIP archive.
   - For each slide*.xml:
     * Guarantees that xmlns:mc and xmlns:p159 are declared directly on root <p:sld>
       attributes whenever mc:Ignorable contains 'p159' or slide contains p159:morph.
     * Strips p14:dur from both <mc:Fallback> and <mc:Choice> (PowerPoint 2010 p14 extension
       that triggers parser issues in legacy/WPS fallback transitions).
     * Preserves strict ECMA-376 CT_Slide child element sequence:
       cSld -> clrMapOvr -> AlternateContent / transition -> timing -> extLst.

2. 'safe_ecma376' (Safe Compatibility Edition):
   - Opens PPTX as a ZIP archive.
   - For each slide*.xml:
     * Removes <mc:AlternateContent> completely.
     * Replaces it with pure ECMA-376 <p:transition> extracted from <mc:Fallback>
       (or standard push/fade transition), without any p14/p159 extensions.
     * Cleans mc:Ignorable="p159" and unneeded namespaces from <p:sld> root.
     * Guarantees 100% pure standard ECMA-376 Part 1 XML that loads on any legacy
       or strict institutional presentation software without warnings.
"""

from __future__ import annotations

import argparse
import io
import os
import re
import shutil
import sys
import tempfile
import zipfile
from pathlib import Path
from typing import Dict, List, Optional, Set, Tuple, Union

from lxml import etree

# ==============================================================================
# OOXML NAMESPACE CONSTANTS
# ==============================================================================

NS_P: str = "http://schemas.openxmlformats.org/presentationml/2006/main"
NS_A: str = "http://schemas.openxmlformats.org/drawingml/2006/main"
NS_R: str = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
NS_MC: str = "http://schemas.openxmlformats.org/markup-compatibility/2006"
NS_P14: str = "http://schemas.microsoft.com/office/powerpoint/2010/main"
NS_P159: str = "http://schemas.microsoft.com/office/powerpoint/2015/09/main"

NS_MAP: Dict[str, str] = {
    "p": NS_P,
    "a": NS_A,
    "r": NS_R,
    "mc": NS_MC,
    "p14": NS_P14,
    "p159": NS_P159,
}

# Strict child element order for CT_Slide in ECMA-376 Part 1
SCHEMA_ELEMENT_ORDER: Dict[str, int] = {
    "cSld": 10,
    "clrMapOvr": 20,
    "transition": 30,
    "AlternateContent": 30,
    "timing": 40,
    "extLst": 50,
}

# Fallback clean transitions for SafeCompat mode
SAFE_TRANSITIONS: Dict[int, str] = {
    1: '<p:fade/>',
    2: '<p:push dir="l"/>',
    3: '<p:push dir="l"/>',
    4: '<p:wipe dir="l"/>',
    5: '<p:push dir="l"/>',
    6: '<p:zoom dir="in"/>',
    7: '<p:wipe dir="l"/>',
    8: '<p:push dir="l"/>',
    9: '<p:cover dir="l"/>',
    10: '<p:wipe dir="d"/>',
    11: '<p:push dir="l"/>',
    12: '<p:zoom dir="in"/>',
    13: '<p:push dir="l"/>',
    14: '<p:wipe dir="r"/>',
    15: '<p:push dir="l"/>',
    16: '<p:fade/>',
}


def _ensure_element_order(sld_el: etree._Element) -> None:
    """Enforces strict ECMA-376 CT_Slide child element order in-place."""
    children = list(sld_el)

    def _get_order_index(child: etree._Element) -> int:
        local_name = etree.QName(child).localname
        return SCHEMA_ELEMENT_ORDER.get(local_name, 35)

    desired_order = sorted(children, key=_get_order_index)
    if desired_order != children:
        for ch in desired_order:
            sld_el.remove(ch)
        for ch in desired_order:
            sld_el.append(ch)


# ==============================================================================
# XML PROCESSING FOR MODE 'morph'
# ==============================================================================

def fix_slide_xml_morph(raw_xml: bytes) -> bytes:
    """
    Process slide XML for 'morph' mode:
    1. Guarantees presence of xmlns:mc and xmlns:p159 directly on root <p:sld>
       attributes whenever mc:Ignorable contains 'p159' or slide has p159:morph.
    2. Strips p14:dur from <mc:Choice> and <mc:Fallback>.
    3. Cleans unused p14 namespace declarations from transitions.
    4. Guarantees valid CT_Slide schema element ordering.
    """
    root = etree.fromstring(raw_xml)

    # Check for AlternateContent and p159:morph
    alt_nodes = root.findall(f".//{{{NS_MC}}}AlternateContent")
    has_p159_morph = False
    for alt in alt_nodes:
        if alt.xpath(".//p159:morph", namespaces=NS_MAP):
            has_p159_morph = True
            break

    ign_attr_qname = f"{{{NS_MC}}}Ignorable"
    ign_val = root.get(ign_attr_qname, "")
    needs_p159 = has_p159_morph or ("p159" in ign_val.split()) or (len(alt_nodes) > 0)

    if needs_p159:
        prefixes = ign_val.split() if ign_val else []
        if "p159" not in prefixes:
            prefixes.append("p159")
        root.set(ign_attr_qname, " ".join(prefixes))

    # Strip p14:dur from <mc:Choice> and <mc:Fallback>
    for alt in alt_nodes:
        for child in alt:
            local_name = etree.QName(child).localname
            if local_name in ("Choice", "Fallback"):
                for el in [child] + list(child.iter()):
                    to_del = []
                    for attr_k in el.attrib:
                        if attr_k.endswith("}dur") or attr_k == "p14:dur" or attr_k == "dur":
                            if NS_P14 in attr_k or attr_k == "p14:dur":
                                to_del.append(attr_k)
                    for k in to_del:
                        del el.attrib[k]

    # Re-order slide elements
    _ensure_element_order(root)

    # Reconstruct root element with explicit nsmap to force xmlns:mc and xmlns:p159
    # directly onto <p:sld> root attributes when needs_p159 is True
    nsmap = {}
    for prefix, uri in root.nsmap.items():
        if prefix is not None:
            nsmap[prefix] = uri

    if "p" not in nsmap:
        nsmap["p"] = NS_P
    if "a" not in nsmap:
        nsmap["a"] = NS_A
    if "r" not in nsmap:
        nsmap["r"] = NS_R

    if needs_p159:
        nsmap["mc"] = NS_MC
        nsmap["p159"] = NS_P159

    new_root = etree.Element(root.tag, attrib=root.attrib, nsmap=nsmap)
    new_root.extend(list(root))

    # Serialize to XML bytes
    out_bytes = etree.tostring(
        new_root,
        xml_declaration=True,
        encoding="utf-8",
        standalone=True,
    )

    # Secondary byte/regex verification for guaranteed raw XML attribute placement on <p:sld>
    out_str = out_bytes.decode("utf-8")
    sld_match = re.search(r"<p:sld([^>]*)>", out_str)
    if sld_match and needs_p159:
        sld_attrs = sld_match.group(1)
        modified_attrs = sld_attrs

        if f'xmlns:mc="{NS_MC}"' not in modified_attrs:
            modified_attrs = f' xmlns:mc="{NS_MC}"' + modified_attrs
        if f'xmlns:p159="{NS_P159}"' not in modified_attrs:
            modified_attrs = f' xmlns:p159="{NS_P159}"' + modified_attrs
        if 'mc:Ignorable=' not in modified_attrs:
            modified_attrs = modified_attrs + ' mc:Ignorable="p159"'

        if modified_attrs != sld_attrs:
            out_str = out_str[:sld_match.start(1)] + modified_attrs + out_str[sld_match.end(1):]

    # Clean any lingering p14:dur or xmlns:p14 inside AlternateContent via regex
    def _strip_p14_dur(m: re.Match) -> str:
        block = m.group(0)
        block = re.sub(r'\s+p14:dur="\d+"', '', block)
        block = re.sub(r'\s+xmlns:p14="http://schemas\.microsoft\.com/office/powerpoint/2010/main"', '', block)
        return block

    out_str = re.sub(r'<mc:AlternateContent.*?</mc:AlternateContent>', _strip_p14_dur, out_str, flags=re.DOTALL)
    return out_str.encode("utf-8")


# ==============================================================================
# XML PROCESSING FOR MODE 'safe_ecma376'
# ==============================================================================

def fix_slide_xml_safe_ecma376(raw_xml: bytes, slide_idx: int = 1) -> bytes:
    """
    Process slide XML for 'safe_ecma376' mode:
    1. Removes <mc:AlternateContent> completely.
    2. Replaces it with pure ECMA-376 <p:transition> extracted from <mc:Fallback>
       (or standard push transition), without p14:dur or p159 extensions.
    3. Cleans mc:Ignorable="p159" from <p:sld> root if no other ignorable prefixes remain.
    4. Guarantees 100% pure standard ECMA-376 Part 1 schema compliance.
    """
    root = etree.fromstring(raw_xml)

    alt_nodes = root.findall(f".//{{{NS_MC}}}AlternateContent")
    for alt in alt_nodes:
        parent = alt.getparent()
        if parent is None:
            continue

        # Look for transition in Fallback
        fallback = alt.find(f"{{{NS_MC}}}Fallback")
        trans_node = None
        if fallback is not None:
            trans_node = fallback.find(f"{{{NS_P}}}transition")
            if trans_node is None:
                for ch in fallback:
                    if ch.tag.endswith("transition"):
                        trans_node = ch
                        break

        # If transition found in fallback, clone and clean it
        if trans_node is not None:
            spd = trans_node.get("spd", "med")
            adv_click = trans_node.get("advClick", "1")
            clean_trans = etree.Element(
                f"{{{NS_P}}}transition",
                attrib={"spd": spd, "advClick": adv_click},
            )

            # Copy standard ECMA-376 transition child elements (e.g., p:push, p:fade, p:wipe)
            for child in trans_node:
                # Avoid any p159 or p14 extensions
                if not child.tag.startswith(f"{{{NS_P159}}}") and not child.tag.startswith(f"{{{NS_P14}}}"):
                    clean_child = etree.SubElement(clean_trans, child.tag, attrib=dict(child.attrib))
                    clean_child.text = child.text
        else:
            # Default clean ECMA-376 push/safe transition
            tr_inner = SAFE_TRANSITIONS.get(slide_idx, '<p:push dir="l"/>')
            clean_trans = etree.fromstring(
                f'<p:transition xmlns:p="{NS_P}" spd="med" advClick="1">{tr_inner}</p:transition>'
            )

        # Strip any p14:dur or other extension attributes from clean_trans
        to_del = []
        for attr_k in clean_trans.attrib:
            if attr_k.endswith("}dur") or attr_k == "p14:dur":
                to_del.append(attr_k)
        for k in to_del:
            del clean_trans.attrib[k]

        # Replace AlternateContent with clean transition
        idx = parent.index(alt)
        parent.insert(idx, clean_trans)
        parent.remove(alt)

    # Clean any p14:dur from standalone transitions on the slide as well
    for trans in root.findall(f".//{{{NS_P}}}transition"):
        to_del = []
        for attr_k in trans.attrib:
            if attr_k.endswith("}dur") or attr_k == "p14:dur":
                to_del.append(attr_k)
        for k in to_del:
            del trans.attrib[k]

    # Ensure Slide 1 or any slide without transition gets a clean entrance transition
    if root.find(f"{{{NS_P}}}transition") is None and root.find(f".//{{{NS_MC}}}AlternateContent") is None:
        tr_inner = SAFE_TRANSITIONS.get(slide_idx, '<p:fade/>' if slide_idx == 1 else '<p:push dir="l"/>')
        clean_trans = etree.fromstring(
            f'<p:transition xmlns:p="{NS_P}" spd="med" advClick="1">{tr_inner}</p:transition>'
        )
        # Insert before timing or extLst
        tm = root.find(f"{{{NS_P}}}timing")
        ext = root.find(f"{{{NS_P}}}extLst")
        if tm is not None:
            root.insert(list(root).index(tm), clean_trans)
        elif ext is not None:
            root.insert(list(root).index(ext), clean_trans)
        else:
            root.append(clean_trans)

    # Clean mc:Ignorable if it contains p159
    ign_attr_qname = f"{{{NS_MC}}}Ignorable"
    if ign_attr_qname in root.attrib:
        prefixes = [p for p in root.attrib[ign_attr_qname].split() if p != "p159"]
        if prefixes:
            root.set(ign_attr_qname, " ".join(prefixes))
        else:
            del root.attrib[ign_attr_qname]

    # Re-order slide elements
    _ensure_element_order(root)

    # Reconstruct root with clean standard ECMA-376 nsmap
    nsmap = {}
    for prefix, uri in root.nsmap.items():
        if uri not in (NS_P159, NS_P14):
            if uri == NS_MC and not root.findall(f".//{{{NS_MC}}}*"):
                continue
            if prefix is not None:
                nsmap[prefix] = uri

    if "p" not in nsmap:
        nsmap["p"] = NS_P
    if "a" not in nsmap:
        nsmap["a"] = NS_A
    if "r" not in nsmap:
        nsmap["r"] = NS_R

    new_root = etree.Element(root.tag, attrib=root.attrib, nsmap=nsmap)
    new_root.extend(list(root))

    out_bytes = etree.tostring(
        new_root,
        xml_declaration=True,
        encoding="utf-8",
        standalone=True,
    )
    return out_bytes


# Alias for backward compatibility
fix_slide_xml_safe_compat = fix_slide_xml_safe_ecma376


# ==============================================================================
# MAIN PPTX POST-PROCESSING PIPELINE
# ==============================================================================

def fix_pptx_ooxml_namespaces(
    pptx_path: Union[str, Path],
    mode: str = "morph",
    out_path: Optional[Union[str, Path]] = None,
) -> Path:
    """
    Open a PPTX presentation as a ZIP archive, post-process all slide*.xml files
    according to the specified mode, and write back the validated package.

    Parameters:
      - pptx_path: Path to the input PPTX file.
      - mode: Processing mode:
          * 'morph': Guarantees xmlns:mc and xmlns:p159 on root <p:sld>
                     when mc:Ignorable contains 'p159', strips p14:dur from
                     <mc:Choice> and <mc:Fallback>.
          * 'safe_ecma376' (or 'safe'): Removes AlternateContent, replaces with
                     pure ECMA-376 <p:transition>, strips p159/p14 extensions.
      - out_path: Optional target path. If None, overwrites pptx_path in-place.

    Returns:
      Path to the saved PPTX file.
    """
    in_file = Path(pptx_path).resolve()
    if not in_file.exists():
        raise FileNotFoundError(f"Input PPTX file does not exist: {in_file}")

    target_file = Path(out_path).resolve() if out_path else in_file
    target_file.parent.mkdir(parents=True, exist_ok=True)

    norm_mode = mode.lower().strip()
    if norm_mode in ("safe", "ecma376", "pure", "safe_ecma376", "safe_compat"):
        effective_mode = "safe_ecma376"
    elif norm_mode in ("morph", "mce"):
        effective_mode = "morph"
    else:
        raise ValueError(f"Unknown mode '{mode}'. Choose 'morph' or 'safe_ecma376'.")

    # Create temporary zip archive in the same directory to avoid cross-drive move issues
    tmp_dir = target_file.parent
    tmp_fd, tmp_zip_path_str = tempfile.mkstemp(suffix=".pptx", dir=tmp_dir)
    os.close(tmp_fd)
    tmp_zip_path = Path(tmp_zip_path_str)

    slide_pattern = re.compile(r"^ppt/slides/slide(\d+)\.xml$")
    processed_slides = 0

    try:
        with zipfile.ZipFile(in_file, "r") as zin, zipfile.ZipFile(
            tmp_zip_path, "w", compression=zipfile.ZIP_DEFLATED
        ) as zout:
            for item in zin.infolist():
                data = zin.read(item.filename)
                m = slide_pattern.match(item.filename)
                if m:
                    slide_idx = int(m.group(1))
                    try:
                        if effective_mode == "morph":
                            data = fix_slide_xml_morph(data)
                        else:
                            data = fix_slide_xml_safe_ecma376(data, slide_idx=slide_idx)
                        processed_slides += 1
                    except Exception as err:
                        print(
                            f"  [Предупреждение] Ошибка обработки слайда {item.filename}: {err}. Оставлен без изменений."
                        )

                zout.writestr(item, data)

        # Safely move temporary file to target_file
        try:
            if target_file.exists():
                tmp_zip_path.replace(target_file)
            else:
                shutil.move(str(tmp_zip_path), str(target_file))
        except PermissionError:
            # File might be locked by PowerPoint or WPS Presentation
            fallback_target = target_file.with_name(
                f"{target_file.stem}_postproc{target_file.suffix}"
            )
            shutil.move(str(tmp_zip_path), str(fallback_target))
            print(
                f"  [Предупреждение] Целевой файл {target_file.name} заблокирован другим процессом. "
                f"Сохранено в: {fallback_target.name}"
            )
            return fallback_target

        print(
            f"  [OOXML PostProc Успех] Режим '{effective_mode}': обработано слайдов {processed_slides} -> {target_file.name}"
        )
        return target_file

    finally:
        if tmp_zip_path.exists():
            try:
                tmp_zip_path.unlink()
            except Exception:
                pass


# Backward compatibility alias
postprocess_pptx = fix_pptx_ooxml_namespaces


# ==============================================================================
# CLI INTERFACE
# ==============================================================================

def main():
    parser = argparse.ArgumentParser(
        description="OOXML Compatibility Post-Processor for SkillUp Cinema v2"
    )
    parser.add_argument("pptx_path", type=str, help="Path to input PPTX presentation")
    parser.add_argument(
        "--mode",
        choices=["morph", "safe_ecma376", "safe"],
        default="morph",
        help="Post-processing mode ('morph' or 'safe_ecma376')",
    )
    parser.add_argument(
        "--out",
        type=str,
        default=None,
        help="Optional path to output PPTX file (overwrites input if not set)",
    )

    args = parser.parse_args()
    res = fix_pptx_ooxml_namespaces(args.pptx_path, mode=args.mode, out_path=args.out)
    print(f"Готово: {res}")


if __name__ == "__main__":
    main()
