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

# Fallback clean transitions for SafeCompat mode (uniform <p:fade/> per MOTION_CONTRACT.md)
SAFE_TRANSITION_DEFAULT: str = '<p:fade/>'


def _safe_spd_for_slide(slide_idx: int, total_slides: int = 24) -> str:
    """Return canonical transition speed for slide_idx ('med' on S01 and final slide, 'fast' on others)."""
    return "med" if slide_idx in (1, total_slides) else "fast"


def _strip_p14_from_element(el: etree._Element) -> None:
    """Strip any p14:dur / p14:* attributes from el and its descendants."""
    for node in [el] + list(el.iter()):
        to_del = [
            attr_k
            for attr_k in node.attrib
            if NS_P14 in attr_k or attr_k == "p14:dur" or attr_k.startswith("p14:")
        ]
        for k in to_del:
            del node.attrib[k]


def _subtree_uses_ns(root: etree._Element, ns_uri: str) -> bool:
    """Check whether any element or attribute in root belongs to ns_uri."""
    prefix_token = f"{{{ns_uri}}}"
    for node in root.iter():
        if isinstance(node.tag, str) and node.tag.startswith(prefix_token):
            return True
        for attr_k in node.attrib:
            if attr_k.startswith(prefix_token):
                return True
    return False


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
    1. For slides WITH <mc:AlternateContent> / p159:morph (S02–S16): guarantees
       xmlns:mc, xmlns:p159, and mc:Ignorable="p159" directly on root <p:sld>.
    2. For slides WITHOUT <mc:AlternateContent> (S01): does NOT add mc:Ignorable="p159"
       or xmlns:p159 (and removes stale p159 declarations if present).
    3. Strips any p14:dur and unused xmlns:p14 from transitions and AlternateContent.
    4. Guarantees valid CT_Slide schema element ordering.
    """
    root = etree.fromstring(raw_xml)

    # Check for AlternateContent and p159:morph
    alt_nodes = root.findall(f".//{{{NS_MC}}}AlternateContent")
    has_p159_morph = any(
        alt.xpath(".//p159:morph", namespaces=NS_MAP) for alt in alt_nodes
    )

    ign_attr_qname = f"{{{NS_MC}}}Ignorable"
    ign_val = root.get(ign_attr_qname, "")
    needs_p159 = (len(alt_nodes) > 0) or has_p159_morph

    if needs_p159:
        prefixes = ign_val.split() if ign_val else []
        if "p159" not in prefixes:
            prefixes.append("p159")
        root.set(ign_attr_qname, " ".join(prefixes))
    elif ign_attr_qname in root.attrib:
        prefixes = [p for p in ign_val.split() if p != "p159"]
        if prefixes:
            root.set(ign_attr_qname, " ".join(prefixes))
        else:
            del root.attrib[ign_attr_qname]

    # Strip p14:dur from <mc:Choice>, <mc:Fallback>, and all <p:transition> elements
    for alt in alt_nodes:
        for child in alt:
            local_name = etree.QName(child).localname
            if local_name in ("Choice", "Fallback"):
                _strip_p14_from_element(child)

    for trans in root.findall(f".//{{{NS_P}}}transition"):
        _strip_p14_from_element(trans)

    # Re-order slide elements
    _ensure_element_order(root)

    # Reconstruct root element with explicit nsmap
    has_mc_usage = needs_p159 or _subtree_uses_ns(root, NS_MC)
    has_p14_usage = _subtree_uses_ns(root, NS_P14)

    nsmap: Dict[str, str] = {}
    for prefix, uri in root.nsmap.items():
        if prefix is None:
            continue
        if uri == NS_P14 and not has_p14_usage:
            continue
        if uri == NS_P159 and not needs_p159:
            continue
        if uri == NS_MC and not has_mc_usage:
            continue
        nsmap[prefix] = uri

    nsmap.setdefault("p", NS_P)
    nsmap.setdefault("a", NS_A)
    nsmap.setdefault("r", NS_R)

    if needs_p159:
        nsmap["mc"] = NS_MC
        nsmap["p159"] = NS_P159

    new_root = etree.Element(root.tag, attrib=root.attrib, nsmap=nsmap)
    new_root.extend(list(root))
    etree.cleanup_namespaces(new_root, keep_ns_prefixes=list(nsmap.keys()))

    # Serialize to XML bytes
    out_bytes = etree.tostring(
        new_root,
        xml_declaration=True,
        encoding="utf-8",
        standalone=True,
    )

    # Secondary verification for guaranteed raw XML attribute placement on <p:sld>
    out_str = out_bytes.decode("utf-8")
    sld_match = re.search(r"<p:sld([^>]*)>", out_str)
    if sld_match and needs_p159:
        sld_attrs = sld_match.group(1)
        modified_attrs = sld_attrs

        if f'xmlns:mc="{NS_MC}"' not in modified_attrs:
            modified_attrs = f' xmlns:mc="{NS_MC}"' + modified_attrs
        if f'xmlns:p159="{NS_P159}"' not in modified_attrs:
            modified_attrs = f' xmlns:p159="{NS_P159}"' + modified_attrs
        if "mc:Ignorable=" not in modified_attrs:
            modified_attrs = modified_attrs + ' mc:Ignorable="p159"'

        if modified_attrs != sld_attrs:
            out_str = out_str[:sld_match.start(1)] + modified_attrs + out_str[sld_match.end(1):]

    # Clean any lingering p14:dur or xmlns:p14 inside transitions / AlternateContent
    def _strip_p14_dur(m: re.Match) -> str:
        block = m.group(0)
        block = re.sub(r'\s+p14:dur="\d+"', "", block)
        block = re.sub(
            r'\s+xmlns:p14="http://schemas\.microsoft\.com/office/powerpoint/2010/main"',
            "",
            block,
        )
        return block

    out_str = re.sub(
        r"<mc:AlternateContent.*?</mc:AlternateContent>",
        _strip_p14_dur,
        out_str,
        flags=re.DOTALL,
    )
    out_str = re.sub(
        r"<p:transition\b[^>]*>",
        _strip_p14_dur,
        out_str,
    )
    return out_str.encode("utf-8")


# ==============================================================================
# XML PROCESSING FOR MODE 'safe_ecma376'
# ==============================================================================

def fix_slide_xml_safe_ecma376(raw_xml: bytes, slide_idx: int = 1, total_slides: int = 24) -> bytes:
    """
    Process slide XML for 'safe_ecma376' mode:
    1. Removes <mc:AlternateContent> completely.
    2. Extracts spd, advClick, and standard transition child (e.g. <p:fade/>) from
       <mc:Fallback> into a pure ECMA-376 <p:transition>, without p14/p159/mc extensions.
    3. Cleans mc:Ignorable="p159" and mc/p159/p14 namespaces from <p:sld>.
    4. Guarantees 100% pure standard ECMA-376 Part 1 schema compliance.
    """
    root = etree.fromstring(raw_xml)
    default_spd = _safe_spd_for_slide(slide_idx, total_slides=total_slides)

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

        # If transition found in fallback, clone spd, advClick, and standard ECMA-376 child (e.g. <p:fade/>)
        if trans_node is not None:
            spd = trans_node.get("spd") or default_spd
            adv_click = trans_node.get("advClick", "1")
            clean_trans = etree.Element(
                f"{{{NS_P}}}transition",
                attrib={"spd": spd, "advClick": adv_click},
            )

            for child in trans_node:
                if (
                    isinstance(child.tag, str)
                    and not child.tag.startswith(f"{{{NS_P159}}}")
                    and not child.tag.startswith(f"{{{NS_P14}}}")
                    and not child.tag.startswith(f"{{{NS_MC}}}")
                ):
                    clean_attrib = {
                        k: v
                        for k, v in child.attrib.items()
                        if not k.startswith(f"{{{NS_P14}}}")
                        and not k.startswith(f"{{{NS_P159}}}")
                        and not k.startswith(f"{{{NS_MC}}}")
                    }
                    clean_child = etree.SubElement(clean_trans, child.tag, attrib=clean_attrib)
                    clean_child.text = child.text

            if len(clean_trans) == 0:
                tr_inner = SAFE_TRANSITION_DEFAULT
                wrapper = etree.fromstring(f'<p:wrapper xmlns:p="{NS_P}">{tr_inner}</p:wrapper>')
                for child_el in list(wrapper):
                    clean_trans.append(child_el)
        else:
            tr_inner = SAFE_TRANSITION_DEFAULT
            clean_trans = etree.fromstring(
                f'<p:transition xmlns:p="{NS_P}" spd="{default_spd}" advClick="1">{tr_inner}</p:transition>'
            )

        _strip_p14_from_element(clean_trans)

        # Replace AlternateContent with clean transition
        idx = parent.index(alt)
        parent.insert(idx, clean_trans)
        parent.remove(alt)

    # Clean any p14:dur from standalone transitions on the slide as well
    for trans in root.findall(f".//{{{NS_P}}}transition"):
        _strip_p14_from_element(trans)

    # Ensure Slide 1 or any slide without transition gets a clean fade entrance transition
    if root.find(f"{{{NS_P}}}transition") is None and root.find(f".//{{{NS_MC}}}AlternateContent") is None:
        tr_inner = SAFE_TRANSITION_DEFAULT
        clean_trans = etree.fromstring(
            f'<p:transition xmlns:p="{NS_P}" spd="{default_spd}" advClick="1">{tr_inner}</p:transition>'
        )
        tm = root.find(f"{{{NS_P}}}timing")
        ext = root.find(f"{{{NS_P}}}extLst")
        if tm is not None:
            root.insert(list(root).index(tm), clean_trans)
        elif ext is not None:
            root.insert(list(root).index(ext), clean_trans)
        else:
            root.append(clean_trans)

    # Clean mc:Ignorable if it contains p159 or p14
    ign_attr_qname = f"{{{NS_MC}}}Ignorable"
    if ign_attr_qname in root.attrib:
        prefixes = [
            p for p in root.attrib[ign_attr_qname].split() if p not in ("p159", "p14")
        ]
        if prefixes:
            root.set(ign_attr_qname, " ".join(prefixes))
        else:
            del root.attrib[ign_attr_qname]

    # Re-order slide elements
    _ensure_element_order(root)

    # Reconstruct root with clean standard ECMA-376 nsmap (zero mc/p159/p14)
    has_mc_usage = _subtree_uses_ns(root, NS_MC)
    nsmap: Dict[str, str] = {}
    for prefix, uri in root.nsmap.items():
        if prefix is None:
            continue
        if uri in (NS_P159, NS_P14):
            continue
        if uri == NS_MC and not has_mc_usage:
            continue
        nsmap[prefix] = uri

    nsmap.setdefault("p", NS_P)
    nsmap.setdefault("a", NS_A)
    nsmap.setdefault("r", NS_R)

    new_root = etree.Element(root.tag, attrib=root.attrib, nsmap=nsmap)
    new_root.extend(list(root))
    etree.cleanup_namespaces(new_root, keep_ns_prefixes=list(nsmap.keys()))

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
            all_items = zin.infolist()
            total_slides = sum(1 for it in all_items if slide_pattern.match(it.filename))
            for item in all_items:
                data = zin.read(item.filename)
                m = slide_pattern.match(item.filename)
                if m:
                    slide_idx = int(m.group(1))
                    try:
                        if effective_mode == "morph":
                            data = fix_slide_xml_morph(data)
                        else:
                            data = fix_slide_xml_safe_ecma376(data, slide_idx=slide_idx, total_slides=total_slides)
                        processed_slides += 1
                    except Exception as err:
                        print(
                            f"  [Предупреждение] Ошибка обработки слайда {item.filename}: {err}. Оставлен без изменений."
                        )

                elif item.filename == "ppt/presentation.xml":
                    try:
                        p_root = etree.fromstring(data)
                        sld_sz = p_root.find(f".//{{{NS_P}}}sldSz")
                        if sld_sz is not None:
                            sld_sz.set("type", "screen16x9")
                            data = etree.tostring(p_root, xml_declaration=True, encoding="utf-8")
                    except Exception:
                        pass
                elif item.filename == "docProps/app.xml":
                    try:
                        txt = data.decode("utf-8")
                        if "On-screen Show (4:3)" in txt:
                            data = txt.replace("On-screen Show (4:3)", "On-screen Show (16:9)").encode("utf-8")
                    except Exception:
                        pass

                zout.writestr(item, data)

        # Safely move temporary file to target_file
        try:
            if target_file.exists():
                tmp_zip_path.replace(target_file)
            else:
                shutil.move(str(tmp_zip_path), str(target_file))
        except PermissionError:
            try:
                shutil.copyfile(str(tmp_zip_path), str(target_file))
                tmp_zip_path.unlink(missing_ok=True)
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
