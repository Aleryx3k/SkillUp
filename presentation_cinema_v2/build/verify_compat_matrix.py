"""
verify_compat_matrix.py
=======================
Automated ECMA-376 & MCE Compatibility Matrix Verifier for SkillUp Cinema v2 (Track B).

Tests and validates BOTH editions:
  1. SkillUp_Cinema_v2.pptx            (Morph Edition: Modern PowerPoint 365/2019/2021/2024 + WPS Presentation)
  2. SkillUp_Cinema_v2_SafeCompat.pptx (Safe Compatibility Edition: 100% Strict ECMA-376 Part 1, 0 MCE)

Verification Dimensions:
  A. Slide Count & Package Integrity:
     - Exactly 16 slide XMLs (slide1.xml .. slide16.xml).
  B. OOXML ECMA-376 Schema & Child Ordering:
     - Strict sequence: cSld -> clrMapOvr -> transition / AlternateContent -> timing -> extLst.
     - 0 invalid or out-of-order XML tags inside <p:sld>.
  C. Root Namespace & MCE Declarations:
     - Morph Mode:
       * mc:Ignorable="p159" on <p:sld>
       * Explicit in-scope xmlns:mc and xmlns:p159 declared on <p:sld>
       * Elimination of non-standard p14:dur from <mc:Choice> and <mc:Fallback>
     - SafeCompat Mode:
       * 0 <mc:AlternateContent> elements (zero MCE wrapping)
       * 0 <p159:morph> elements
       * Clean pure standard ECMA-376 <p:transition> on all 16 slides
  D. Timing & Kinetic Animations (<p:timing> and anim* on all 16 slides):
     - <p:timing> present on ALL 16 slides (16/16)
     - anim* element count >= 1 on every slide (animMotion, animScale, animEffect, anim, set)
     - Unique cTn@id attributes across all <p:cTn> (0 duplicates)
     - <p:bldLst> contains <p:bldP spid="..." animBg="1"/> to prevent shape fill flicker
  E. Shape ID (spid) Integrity:
     - Every <p:spTgt spid="..."> and <p:bldP spid="..."> references a valid shape in <p:spTree>
     - 0 dangling / non-existent shape references
  F. Morph + Entrance Conflict Detection:
     - On Slides 02–16, shapes participating in continuous morph (names starting with '!!')
       MUST NOT have Entrance animations (presetClass="entr", animEffect transition="in", or visibility triggers).
     - Allows emphasis animations (node_pulse, heartbeat pulse) and connector packet motion.
     - Slide 01 allows initial entrance kinetics.
  G. Cross-Edition Comparative Compatibility Matrix:
     - Side-by-side comparative table with PASS/FAIL metrics across all 16 scenes.

CLI Usage:
  python verify_compat_matrix.py                      # Audits both editions and prints full matrix
  python verify_compat_matrix.py --morph <path>       # Audits specific morph file
  python verify_compat_matrix.py --safe <path>        # Audits specific safe compat file
  python verify_compat_matrix.py --json               # Outputs machine-readable JSON
  python verify_compat_matrix.py --verbose            # Prints detailed XML diagnostics
"""

from __future__ import annotations

import argparse
import io
import json
import os
import re
import sys
import zipfile
from dataclasses import dataclass, field, asdict
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

from lxml import etree

# ==============================================================================
# OOXML NAMESPACE CONSTANTS
# ==============================================================================

P_NS = "http://schemas.openxmlformats.org/presentationml/2006/main"
A_NS = "http://schemas.openxmlformats.org/drawingml/2006/main"
R_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
MC_NS = "http://schemas.openxmlformats.org/markup-compatibility/2006"
P14_NS = "http://schemas.microsoft.com/office/powerpoint/2010/main"
P159_NS = "http://schemas.microsoft.com/office/powerpoint/2015/09/main"

NSMAP = {
    "p": P_NS,
    "a": A_NS,
    "r": R_NS,
    "mc": MC_NS,
    "p14": P14_NS,
    "p159": P159_NS,
}

VALID_CHILD_ORDER = ["cSld", "clrMapOvr", "transition", "AlternateContent", "timing", "extLst"]

ROOT_DIR = Path(r"c:\Users\rytov\Downloads\Skillup antigrav")
DEFAULT_MORPH_PATH = ROOT_DIR / "presentation_cinema_v2" / "SkillUp_Cinema_v2.pptx"
DEFAULT_SAFE_PATH = ROOT_DIR / "presentation_cinema_v2" / "SkillUp_Cinema_v2_SafeCompat.pptx"


# ==============================================================================
# DATA MODELS FOR AUDIT RESULTS
# ==============================================================================

@dataclass
class SlideAuditResult:
    """Detailed audit metrics and validation findings for a single slide XML."""
    slide_num: int
    slide_filename: str

    # ECMA-376 Schema & Order
    schema_order_valid: bool = True
    child_tags: List[str] = field(default_factory=list)

    # Namespaces & Root Attributes
    root_has_mc_ns: bool = False
    root_has_p159_ns: bool = False
    root_has_mc_ignorable: bool = False

    # Transitions
    has_alternate_content: bool = False
    has_morph: bool = False
    transition_summary: str = "none"
    transition_spd: Optional[str] = None
    has_p14_dur_in_choice: bool = False
    has_p14_dur_in_fallback: bool = False

    # Timing & Kinetic Animations
    has_timing: bool = False
    anim_element_count: int = 0
    anim_types_breakdown: Dict[str, int] = field(default_factory=dict)
    ctn_total_count: int = 0
    unique_ctn_ids: bool = True
    duplicate_ctn_ids: List[str] = field(default_factory=list)

    # Shape ID (spid) Integrity
    total_shapes_in_tree: int = 0
    spids_in_tree: Set[str] = field(default_factory=set)
    referenced_spids_in_timing: Set[str] = field(default_factory=set)
    dangling_spids: List[str] = field(default_factory=list)
    bldp_count: int = 0
    bldp_missing_anim_bg: List[str] = field(default_factory=list)

    # Morph & Entrance Conflicts
    morph_shapes_count: int = 0
    morph_entrance_conflicts: List[str] = field(default_factory=list)

    # Error & Warning Logs
    errors: List[str] = field(default_factory=list)
    warnings: List[str] = field(default_factory=list)

    @property
    def is_valid(self) -> bool:
        return len(self.errors) == 0


@dataclass
class FileAuditReport:
    """Consolidated audit report for an entire presentation file."""
    file_path: str
    edition_mode: str  # 'morph' | 'safe_ecma376'
    file_exists: bool = False
    file_size_kb: float = 0.0
    total_slides: int = 0
    slides: List[SlideAuditResult] = field(default_factory=list)

    total_errors: int = 0
    total_warnings: int = 0

    timing_coverage: str = "0/0"
    morph_coverage: str = "0/0"
    spid_validity_pct: float = 100.0
    anim_total_count: int = 0
    morph_conflicts_count: int = 0

    overall_status: str = "UNKNOWN"  # "PASS" | "FAIL"


# ==============================================================================
# SLIDE AUDIT ENGINE
# ==============================================================================

def audit_single_slide_xml(
    raw_xml_bytes: bytes,
    slide_num: int,
    slide_filename: str,
    edition_mode: str = "morph",
) -> SlideAuditResult:
    """
    Exhaustively audit raw XML bytes of a slide against ECMA-376 and Cinema v2 standards.
    """
    res = SlideAuditResult(slide_num=slide_num, slide_filename=slide_filename)

    try:
        root = etree.fromstring(raw_xml_bytes)
    except Exception as exc:
        res.errors.append(f"Fatal XML parse error: {exc}")
        return res

    # 1. Root Element & Tag Validation
    if root.tag != f"{{{P_NS}}}sld":
        res.errors.append(f"Root tag is '{root.tag}', expected '{{{P_NS}}}sld'")

    # 2. Namespace & MCE Declarations on <p:sld>
    # Check in-scope root nsmap
    root_nsmap = root.nsmap or {}
    res.root_has_mc_ns = ("mc" in root_nsmap) or (MC_NS in root_nsmap.values())
    res.root_has_p159_ns = ("p159" in root_nsmap) or (P159_NS in root_nsmap.values())

    # Raw XML regex check to be 100% sure xmlns is literally in the <p:sld> opening tag
    sld_match = re.search(rb"<p:sld\b[^>]*>", raw_xml_bytes)
    sld_tag_bytes = sld_match.group(0) if sld_match else b""

    literal_mc = b"xmlns:mc=" in sld_tag_bytes
    literal_p159 = b"xmlns:p159=" in sld_tag_bytes
    literal_ignorable = b'mc:Ignorable="p159"' in sld_tag_bytes or b"mc:Ignorable='p159'" in sld_tag_bytes

    res.root_has_mc_ignorable = literal_ignorable or (f"{{{MC_NS}}}Ignorable" in root.attrib)

    # 3. Child Element Ordering inside <p:sld>
    child_tags = [etree.QName(ch).localname for ch in root]
    res.child_tags = child_tags

    order_indices = []
    for t in child_tags:
        if t in VALID_CHILD_ORDER:
            order_indices.append(VALID_CHILD_ORDER.index(t))
        else:
            res.errors.append(f"Unexpected child tag <{t}> inside <p:sld>")

    if order_indices != sorted(order_indices):
        res.schema_order_valid = False
        res.errors.append(f"Invalid child tag order in <p:sld>: {child_tags} (must follow ECMA-376 CT_Slide sequence)")

    # 4. Extract Shapes from <p:spTree> (spid and names)
    shape_map: Dict[str, Dict[str, Any]] = {}
    for cNvPr in root.xpath(".//p:cSld/p:spTree//p:cNvPr", namespaces=NSMAP):
        sid = cNvPr.get("id")
        name = cNvPr.get("name", "")
        if sid:
            shape_map[sid] = {
                "id": sid,
                "name": name,
                "is_morph": name.startswith("!!"),
            }
            res.spids_in_tree.add(sid)

    res.total_shapes_in_tree = len(res.spids_in_tree)
    res.morph_shapes_count = sum(1 for s in shape_map.values() if s["is_morph"])

    # 5. Slide Transition & MCE Inspection
    alt_elements = root.xpath("./mc:AlternateContent", namespaces=NSMAP)
    res.has_alternate_content = len(alt_elements) > 0

    trans_elements = root.xpath("./p:transition", namespaces=NSMAP)

    if edition_mode == "safe_ecma376":
        # SafeCompat Mode: STRICTLY NO AlternateContent, NO p159:morph
        if res.has_alternate_content:
            res.errors.append("Found <mc:AlternateContent> in SafeCompat mode (must be pure ECMA-376 Part 1)")
        if b"p159:morph" in raw_xml_bytes:
            res.errors.append("Found <p159:morph> in SafeCompat mode (not permitted in strict ECMA-376)")
        if res.root_has_mc_ignorable:
            res.errors.append("mc:Ignorable attribute found on <p:sld> in SafeCompat mode")

        # Must have pure standard <p:transition>
        if trans_elements:
            tr = trans_elements[0]
            res.transition_spd = tr.get("spd")
            # Determine transition type
            tr_children = [etree.QName(c).localname for c in tr if etree.QName(c).localname not in ("extLst",)]
            res.transition_summary = f"standard:{','.join(tr_children) if tr_children else 'none'}"
        else:
            if slide_num == 1:
                res.warnings.append("Slide 01 has no <p:transition> element")
            else:
                res.errors.append(f"Slide {slide_num:02d} missing standard <p:transition>")

    else:
        # Morph Mode (SkillUp_Cinema_v2.pptx)
        if slide_num == 1:
            # Slide 01: Standard entrance transition (e.g. fade), NO morph
            if res.has_alternate_content:
                res.errors.append("Slide 01 has unexpected <mc:AlternateContent> (Slide 01 must use standard transition)")
            if trans_elements:
                tr = trans_elements[0]
                res.transition_spd = tr.get("spd")
                tr_children = [etree.QName(c).localname for c in tr]
                res.transition_summary = f"standard:{','.join(tr_children)}"
            else:
                res.transition_summary = "none"
        else:
            # Slides 02–16: Must have Continuous Morph via <mc:AlternateContent>
            if not res.has_alternate_content:
                res.errors.append(f"Slide {slide_num:02d} missing <mc:AlternateContent> for continuous morph")
            else:
                alt = alt_elements[0]
                choice = alt.find(f"{{{MC_NS}}}Choice")
                fallback = alt.find(f"{{{MC_NS}}}Fallback")

                if choice is None:
                    res.errors.append(f"Slide {slide_num:02d}: <mc:AlternateContent> missing <mc:Choice>")
                else:
                    req = choice.get("Requires", "")
                    if "p159" not in req:
                        res.errors.append(f"Slide {slide_num:02d}: <mc:Choice> Requires attribute '{req}' does not contain 'p159'")

                    morph_el = choice.xpath(".//p159:morph", namespaces=NSMAP)
                    if morph_el:
                        res.has_morph = True
                        res.transition_summary = "morph(byObject)"
                    else:
                        res.errors.append(f"Slide {slide_num:02d}: <mc:Choice> missing <p159:morph>")

                    # Check for non-standard p14:dur in choice
                    choice_tr = choice.find(f"{{{P_NS}}}transition")
                    if choice_tr is not None:
                        res.transition_spd = choice_tr.get("spd")
                        for k in choice_tr.attrib.keys():
                            if "dur" in k or P14_NS in k:
                                res.has_p14_dur_in_choice = True
                                res.errors.append(f"Slide {slide_num:02d}: Found non-standard p14:dur attribute in <mc:Choice>")

                if fallback is None:
                    res.errors.append(f"Slide {slide_num:02d}: <mc:AlternateContent> missing <mc:Fallback>")
                else:
                    fb_tr = fallback.find(f"{{{P_NS}}}transition")
                    if fb_tr is None:
                        res.errors.append(f"Slide {slide_num:02d}: <mc:Fallback> missing <p:transition>")
                    else:
                        for k in fb_tr.attrib.keys():
                            if "dur" in k or P14_NS in k:
                                res.has_p14_dur_in_fallback = True
                                res.errors.append(f"Slide {slide_num:02d}: Found non-standard p14:dur in <mc:Fallback>")

            # Validate root xmlns bindings for Morph mode
            if res.has_alternate_content:
                if not literal_mc:
                    res.errors.append(f"Slide {slide_num:02d}: Root <p:sld> missing explicit xmlns:mc declaration")
                if not literal_p159:
                    res.errors.append(f"Slide {slide_num:02d}: Root <p:sld> missing explicit xmlns:p159 declaration for mc:Ignorable='p159'")
                if not literal_ignorable:
                    res.errors.append(f"Slide {slide_num:02d}: Root <p:sld> missing mc:Ignorable='p159' attribute")

    # 6. Timing & Kinetic Animations (<p:timing>)
    timing_nodes = root.xpath("./p:timing", namespaces=NSMAP)
    res.has_timing = len(timing_nodes) > 0

    if not res.has_timing:
        res.errors.append(f"Slide {slide_num:02d}: CRITICAL! Missing <p:timing> element (0 animations present)")
        return res

    tm = timing_nodes[0]

    # Count all animation nodes (animMotion, animScale, animEffect, anim, set, etc.)
    anim_nodes = [el for el in tm.iter() if etree.QName(el).localname.startswith("anim") or etree.QName(el).localname == "set"]
    res.anim_element_count = len(anim_nodes)

    breakdown: Dict[str, int] = {}
    for el in anim_nodes:
        lname = etree.QName(el).localname
        breakdown[lname] = breakdown.get(lname, 0) + 1
    res.anim_types_breakdown = breakdown

    if res.anim_element_count == 0:
        res.errors.append(f"Slide {slide_num:02d}: <p:timing> exists but contains 0 kinetic animation elements")

    # Verify unique cTn@id attributes across slide
    ctn_nodes = tm.xpath(".//p:cTn", namespaces=NSMAP)
    res.ctn_total_count = len(ctn_nodes)
    ctn_ids = [c.get("id") for c in ctn_nodes if c.get("id") is not None]

    seen_ctn: Set[str] = set()
    dup_ctn: List[str] = []
    for cid in ctn_ids:
        if cid in seen_ctn:
            dup_ctn.append(cid)
        seen_ctn.add(cid)

    if dup_ctn:
        res.unique_ctn_ids = False
        res.duplicate_ctn_ids = dup_ctn
        res.errors.append(f"Slide {slide_num:02d}: Found {len(dup_ctn)} duplicate cTn@id in <p:timing>: {dup_ctn[:5]}")

    # 7. Shape ID (spid) Integrity Verification
    # Check all <p:spTgt spid="...">
    sp_targets = tm.xpath(".//p:spTgt", namespaces=NSMAP)
    for tgt in sp_targets:
        sid = tgt.get("spid")
        if sid:
            res.referenced_spids_in_timing.add(sid)
            if sid not in res.spids_in_tree:
                res.dangling_spids.append(sid)
                res.errors.append(f"Slide {slide_num:02d}: spTgt references non-existent spid='{sid}' in <p:spTree>")

    # Check <p:bldLst>/<p:bldP spid="..." animBg="1"/>
    bldp_nodes = tm.xpath(".//p:bldLst/p:bldP", namespaces=NSMAP)
    res.bldp_count = len(bldp_nodes)

    seen_bldp: Set[str] = set()
    for bp in bldp_nodes:
        sid = bp.get("spid")
        if sid:
            res.referenced_spids_in_timing.add(sid)
            if sid not in res.spids_in_tree:
                res.dangling_spids.append(sid)
                res.errors.append(f"Slide {slide_num:02d}: bldP references non-existent spid='{sid}'")
            if sid in seen_bldp:
                res.errors.append(f"Slide {slide_num:02d}: Duplicate bldP spid='{sid}'")
            seen_bldp.add(sid)

            if bp.get("animBg") != "1":
                res.bldp_missing_anim_bg.append(sid)
                res.warnings.append(f"Slide {slide_num:02d}: bldP spid='{sid}' missing animBg='1' (may flicker fill in WPS)")

    # 8. Morph + Entrance Conflict Audit (Slides 02–16)
    # Shapes participating in morph (names starting with '!!') must NOT have entrance animations on slides 2..16.
    if slide_num >= 2:
        # Search all animation wrappers in timing
        for par in tm.xpath(".//p:par", namespaces=NSMAP):
            # Check cTn presetClass
            c_nodes = par.xpath("./p:cTn[@presetClass='entr']", namespaces=NSMAP)
            for c_entr in c_nodes:
                # Find targets inside this entrance node
                for tgt in c_entr.xpath(".//p:spTgt", namespaces=NSMAP):
                    sid = tgt.get("spid")
                    if sid and sid in shape_map:
                        sh_info = shape_map[sid]
                        if sh_info["is_morph"]:
                            conflict_msg = (
                                f"Slide {slide_num:02d}: Conflict! Persistent morph shape '{sh_info['name']}' "
                                f"(spid={sid}) has presetClass='entr' entrance animation"
                            )
                            res.morph_entrance_conflicts.append(conflict_msg)
                            res.errors.append(conflict_msg)

            # Check animEffect transition="in"
            for aff in par.xpath(".//p:animEffect[@transition='in']", namespaces=NSMAP):
                cbhvr = aff.find(f"{{{P_NS}}}cBhvr")
                if cbhvr is not None:
                    tgt = cbhvr.find(f"{{{P_NS}}}tgtEl/{{{P_NS}}}spTgt")
                    if tgt is not None:
                        sid = tgt.get("spid")
                        if sid and sid in shape_map:
                            sh_info = shape_map[sid]
                            if sh_info["is_morph"]:
                                conflict_msg = (
                                    f"Slide {slide_num:02d}: Conflict! Persistent morph shape '{sh_info['name']}' "
                                    f"(spid={sid}) has animEffect transition='in'"
                                )
                                res.morph_entrance_conflicts.append(conflict_msg)
                                res.errors.append(conflict_msg)

            # Check style.visibility visible
            for s_el in par.xpath(".//p:set", namespaces=NSMAP):
                cbhvr = s_el.find(f"{{{P_NS}}}cBhvr")
                if cbhvr is not None:
                    attr = cbhvr.xpath(".//p:attrNameLst/p:attrName", namespaces=NSMAP)
                    if attr and attr[0].text == "style.visibility":
                        tgt = cbhvr.find(f"{{{P_NS}}}tgtEl/{{{P_NS}}}spTgt")
                        if tgt is not None:
                            sid = tgt.get("spid")
                            if sid and sid in shape_map:
                                sh_info = shape_map[sid]
                                if sh_info["is_morph"]:
                                    conflict_msg = (
                                        f"Slide {slide_num:02d}: Conflict! Persistent morph shape '{sh_info['name']}' "
                                        f"(spid={sid}) has visibility entrance trigger"
                                    )
                                    res.morph_entrance_conflicts.append(conflict_msg)
                                    res.errors.append(conflict_msg)

    return res


# ==============================================================================
# PRESENTATION PACKAGE AUDITOR
# ==============================================================================

def audit_presentation_file(
    pptx_path: Path,
    mode: str = "auto",
) -> FileAuditReport:
    """
    Audit an entire PPTX package and return FileAuditReport.
    mode: 'morph' | 'safe_ecma376' | 'auto'
    """
    resolved_path = Path(pptx_path).resolve()
    report = FileAuditReport(
        file_path=str(resolved_path),
        edition_mode=mode,
        file_exists=resolved_path.exists(),
    )

    if not resolved_path.exists():
        report.overall_status = "FAIL"
        report.total_errors = 1
        return report

    report.file_size_kb = round(resolved_path.stat().st_size / 1024.0, 1)

    try:
        with zipfile.ZipFile(resolved_path, "r") as zf:
            slide_entries = [
                n for n in zf.namelist()
                if re.match(r"^ppt/slides/slide\d+\.xml$", n)
            ]
            slide_entries.sort(key=lambda x: int(re.search(r"slide(\d+)\.xml", x).group(1)))

            report.total_slides = len(slide_entries)
            if report.total_slides != 16:
                # Flag incorrect slide count
                err = f"Expected exactly 16 slide XMLs, found {report.total_slides}"
                report.total_errors += 1

            # Auto-detect mode if needed
            effective_mode = mode
            if mode == "auto":
                if "safe" in resolved_path.name.lower():
                    effective_mode = "safe_ecma376"
                else:
                    effective_mode = "morph"
            report.edition_mode = effective_mode

            total_timing_slides = 0
            total_morph_slides = 0
            total_anims = 0
            total_conflicts = 0
            all_errors: List[str] = []
            all_warnings: List[str] = []
            total_referenced_spids = 0
            total_valid_spids = 0

            for entry in slide_entries:
                s_num = int(re.search(r"slide(\d+)\.xml", entry).group(1))
                raw_bytes = zf.read(entry)
                s_res = audit_single_slide_xml(
                    raw_bytes,
                    slide_num=s_num,
                    slide_filename=entry,
                    edition_mode=effective_mode,
                )
                report.slides.append(s_res)

                if s_res.has_timing:
                    total_timing_slides += 1
                if s_res.has_morph:
                    total_morph_slides += 1
                total_anims += s_res.anim_element_count
                total_conflicts += len(s_res.morph_entrance_conflicts)

                all_errors.extend(s_res.errors)
                all_warnings.extend(s_res.warnings)

                ref_count = len(s_res.referenced_spids_in_timing)
                dangling_count = len(s_res.dangling_spids)
                total_referenced_spids += ref_count
                total_valid_spids += max(0, ref_count - dangling_count)

            report.timing_coverage = f"{total_timing_slides}/{report.total_slides}"
            report.morph_coverage = f"{total_morph_slides}/15" if effective_mode == "morph" else f"{total_morph_slides}/0"
            report.anim_total_count = total_anims
            report.morph_conflicts_count = total_conflicts
            report.total_errors = len(all_errors)
            report.total_warnings = len(all_warnings)

            if total_referenced_spids > 0:
                report.spid_validity_pct = round((total_valid_spids / total_referenced_spids) * 100.0, 1)
            else:
                report.spid_validity_pct = 100.0

            # Requirements for PASS:
            # 1. 0 errors
            # 2. total_slides == 16
            # 3. timing on 16/16 slides
            # 4. anim_total_count >= 16
            # 5. In morph mode: 15/15 morph transitions
            # 6. In safe mode: 0 morph transitions, 0 AlternateContent
            # 7. 0 morph conflicts
            # 8. spid validity 100%
            is_pass = (
                report.total_errors == 0
                and report.total_slides == 16
                and total_timing_slides == 16
                and total_anims >= 16
                and total_conflicts == 0
                and report.spid_validity_pct == 100.0
            )
            if effective_mode == "morph" and total_morph_slides != 15:
                is_pass = False

            report.overall_status = "PASS" if is_pass else "FAIL"

    except Exception as exc:
        report.total_errors += 1
        report.overall_status = "FAIL"

    return report


# ==============================================================================
# MATRIX TABLE FORMATTER & COMPARISON RENDERER
# ==============================================================================

SCENE_NAMES = {
    1: "Титульная витрина / SkillUp Platform",
    2: "Структура / 5 ключевых блоков",
    3: "Миссия & Ценность / Проблемы & Решение",
    4: "4-Слойная Архитектура и Стек",
    5: "Путь студента / 6 этапов & Скриншоты",
    6: "Личный кабинет (/cabinet) & Мотивация",
    7: "PDF-сертификаты А4 & QR-верификация",
    8: "WebRTC-вебинары / Workerman Hub :5002",
    9: "Интерактивный чат, опросы & Нагрузка",
    10: "QuizEngine / 4 типа тестов & /lesson",
    11: "Защита доступа / 152-ФЗ, 2FA, OWASP",
    12: "Медиаконвейер HLS AES-128 & FileStorage",
    13: "Стандарты безопасности & 48 тестов CI",
    14: "Экономика внедрения (TCO & ROI +257%)",
    15: "Дорожная карта развития (12–18 мес.)",
    16: "Итоги защиты проекта / /health = OK",
}


def print_comparative_matrix(
    morph_report: Optional[FileAuditReport],
    safe_report: Optional[FileAuditReport],
    verbose: bool = False,
) -> None:
    """
    Renders an ASCII compatibility matrix table comparing Morph and SafeCompat editions.
    """
    print("\n" + "=" * 98)
    print("                     SKILLUP CINEMA V2 — ECMA-376 COMPATIBILITY MATRIX")
    print("=" * 98)

    # 1. Executive Summary Table
    print("\n[ РЕЗЮМЕ ВЕРИФИКАЦИИ И СООТВЕТСТВИЯ СТАНДАРТУ ECMA-376 ]")
    print("-" * 98)
    print(f"{'Параметр проверки':<36} | {'Morph Edition (v2)':<25} | {'SafeCompat Edition':<25} | {'Целевой норматив':<8}")
    print("-" * 98)

    m_exists = f"{'Да' if morph_report and morph_report.file_exists else 'Нет'} ({morph_report.file_size_kb if morph_report else 0} КБ)"
    s_exists = f"{'Да' if safe_report and safe_report.file_exists else 'Нет'} ({safe_report.file_size_kb if safe_report else 0} КБ)"
    print(f"{'1. Наличие файла презентации':<36} | {m_exists:<25} | {s_exists:<25} | {'Оба файла':<8}")

    m_slides = f"{morph_report.total_slides if morph_report else 0} / 16"
    s_slides = f"{safe_report.total_slides if safe_report else 0} / 16"
    print(f"{'2. Количество слайдов (XML)':<36} | {m_slides:<25} | {s_slides:<25} | {'16':<8}")

    m_timing = f"{morph_report.timing_coverage if morph_report else '0/0'}"
    s_timing = f"{safe_report.timing_coverage if safe_report else '0/0'}"
    print(f"{'3. Наличие <p:timing> (покрытие)':<36} | {m_timing:<25} | {s_timing:<25} | {'16/16':<8}")

    m_anims = f"{morph_report.anim_total_count if morph_report else 0} анимаций"
    s_anims = f"{safe_report.anim_total_count if safe_report else 0} анимаций"
    print(f"{'4. Кинетические эффекты (anim*)':<36} | {m_anims:<25} | {s_anims:<25} | {'>= 16':<8}")

    m_morph = f"{morph_report.morph_coverage if morph_report else '0/0'} (byObject)"
    s_morph = f"{safe_report.morph_coverage if safe_report else '0/0'} (0 MCE)"
    print(f"{'5. Непрерывный Morph / MCE':<36} | {m_morph:<25} | {s_morph:<25} | {'15 / 0':<8}")

    m_spid = f"{morph_report.spid_validity_pct if morph_report else 0}% валидных"
    s_spid = f"{safe_report.spid_validity_pct if safe_report else 0}% валидных"
    print(f"{'6. Валидность ссылок spid':<36} | {m_spid:<25} | {s_spid:<25} | {'100.0%':<8}")

    m_conf = f"{morph_report.morph_conflicts_count if morph_report else 0} конфликтов"
    s_conf = f"{safe_report.morph_conflicts_count if safe_report else 0} конфликтов"
    print(f"{'7. Конфликты Morph+Entrance':<36} | {m_conf:<25} | {s_conf:<25} | {'0':<8}")

    m_err = f"{morph_report.total_errors if morph_report else 0} ошибок"
    s_err = f"{safe_report.total_errors if safe_report else 0} ошибок"
    print(f"{'8. Ошибки схемы ECMA-376':<36} | {m_err:<25} | {s_err:<25} | {'0':<8}")

    m_status = morph_report.overall_status if morph_report else "N/A"
    s_status = safe_report.overall_status if safe_report else "N/A"
    print("-" * 98)
    print(f"{'ИТОГОВЫЙ СТАТУС ВЕРИФИКАЦИИ':<36} | {m_status:<25} | {s_status:<25} | {'PASS':<8}")
    print("-" * 98)

    # 2. Slide-by-Slide Comparative Table
    print("\n[ ПОСЛАЙДОВАЯ ДЕТАЛИЗАЦИЯ И СРАВНЕНИЕ (16 СЦЕН) ]")
    print("=" * 98)
    print(
        f"{'#':<3} | {'Сцена':<26} | {'Morph Trans':<14} | {'Safe Trans':<13} | "
        f"{'Timing':<6} | {'Anim (M/S)':<10} | {'Spid':<5} | {'Статус':<6}"
    )
    print("-" * 98)

    for idx in range(1, 17):
        m_s = morph_report.slides[idx - 1] if (morph_report and len(morph_report.slides) >= idx) else None
        s_s = safe_report.slides[idx - 1] if (safe_report and len(safe_report.slides) >= idx) else None

        name = SCENE_NAMES.get(idx, f"Scene {idx}")[:25]
        m_tr = (m_s.transition_summary if m_s else "-")[:14]
        s_tr = (s_s.transition_summary if s_s else "-")[:13]

        timing_ok = "OK" if (
            (not m_s or m_s.has_timing) and
            (not s_s or s_s.has_timing) and
            (m_s or s_s)
        ) else "FAIL"
        anim_str = f"{m_s.anim_element_count if m_s else 0}/{s_s.anim_element_count if s_s else 0}"

        spid_ok = "100%" if (
            (not m_s or len(m_s.dangling_spids) == 0) and
            (not s_s or len(s_s.dangling_spids) == 0)
        ) else "ERR"

        slide_pass = (
            (not m_s or m_s.is_valid) and
            (not s_s or s_s.is_valid)
        )
        status_lbl = "PASS" if slide_pass else "ERR"

        print(
            f"{idx:02d}  | {name:<26} | {m_tr:<14} | {s_tr:<13} | "
            f"{timing_ok:<6} | {anim_str:<10} | {spid_ok:<5} | {status_lbl:<6}"
        )

    print("=" * 98)

    # 3. Detailed Error Reporting (if any)
    has_any_errors = False
    if morph_report and morph_report.total_errors > 0:
        has_any_errors = True
        print(f"\n[ОШИБКИ MORPH EDITION ({morph_report.total_errors})]:")
        for s in morph_report.slides:
            for err in s.errors:
                print(f"  * {err}")

    if safe_report and safe_report.total_errors > 0:
        has_any_errors = True
        print(f"\n[ОШИБКИ SAFECOMPAT EDITION ({safe_report.total_errors})]:")
        for s in safe_report.slides:
            for err in s.errors:
                print(f"  * {err}")

    if not has_any_errors:
        print("\n>>> ВЕРДИКТ МАТРИЦЫ: 100% PASS! ОБЕ ВЕРСИИ ПОЛНОСТЬЮ СООТВЕТСТВУЮТ СТАНДАРТУ ECMA-376 <<<")
    else:
        print("\n>>> ВЕРДИКТ МАТРИЦЫ: FAIL! ОБНАРУЖЕНЫ КРИТИЧЕСКИЕ НАРУШЕНИЯ СХЕМЫ ИЛИ АНИМАЦИЙ <<<")


# ==============================================================================
# CLI DISPATCHER
# ==============================================================================

def _serialize_report(rep: Optional[FileAuditReport]) -> Optional[Dict[str, Any]]:
    """Helper to convert FileAuditReport into fully JSON-serializable dict."""
    if rep is None:
        return None
    d = asdict(rep)
    for s in d.get("slides", []):
        if isinstance(s.get("spids_in_tree"), (set, list)):
            s["spids_in_tree"] = sorted(list(s["spids_in_tree"]))
        if isinstance(s.get("referenced_spids_in_timing"), (set, list)):
            s["referenced_spids_in_timing"] = sorted(list(s["referenced_spids_in_timing"]))
    return d


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Verify OOXML & ECMA-376 Compatibility Matrix for SkillUp Cinema v2 (Track B)"
    )
    parser.add_argument(
        "--morph",
        type=Path,
        default=DEFAULT_MORPH_PATH,
        help="Path to SkillUp_Cinema_v2.pptx (Morph Edition)",
    )
    parser.add_argument(
        "--safe",
        type=Path,
        default=DEFAULT_SAFE_PATH,
        help="Path to SkillUp_Cinema_v2_SafeCompat.pptx (SafeCompat Edition)",
    )
    parser.add_argument(
        "--file",
        type=Path,
        default=None,
        help="Audit a single PPTX file instead of both",
    )
    parser.add_argument(
        "--mode",
        type=str,
        default="auto",
        choices=["auto", "morph", "safe_ecma376"],
        help="Audit mode when checking a single file",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        help="Output raw JSON verification dictionary",
    )
    parser.add_argument(
        "--verbose",
        action="store_true",
        help="Print detailed diagnostic information",
    )

    args = parser.parse_args()

    # Single file audit
    if args.file is not None:
        rep = audit_presentation_file(args.file, mode=args.mode)
        if args.json:
            print(json.dumps(_serialize_report(rep), indent=2, ensure_ascii=False))
        else:
            if rep.edition_mode == "safe_ecma376":
                print_comparative_matrix(None, rep, verbose=args.verbose)
            else:
                print_comparative_matrix(rep, None, verbose=args.verbose)
        sys.exit(0 if rep.overall_status == "PASS" else 1)

    # Dual-file audit
    morph_rep = audit_presentation_file(args.morph, mode="morph") if args.morph.exists() else None
    safe_rep = audit_presentation_file(args.safe, mode="safe_ecma376") if args.safe.exists() else None

    if args.json:
        data = {
            "morph_edition": _serialize_report(morph_rep),
            "safe_edition": _serialize_report(safe_rep),
            "both_pass": bool(
                morph_rep and safe_rep and
                morph_rep.overall_status == "PASS" and
                safe_rep.overall_status == "PASS"
            ),
        }
        print(json.dumps(data, indent=2, ensure_ascii=False))
    else:
        print_comparative_matrix(morph_rep, safe_rep, verbose=args.verbose)

    overall_pass = bool(
        morph_rep and safe_rep and
        morph_rep.overall_status == "PASS" and
        safe_rep.overall_status == "PASS"
    )
    sys.exit(0 if overall_pass else 1)


if __name__ == "__main__":
    main()
