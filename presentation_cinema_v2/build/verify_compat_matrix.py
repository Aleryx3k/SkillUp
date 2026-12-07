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
import math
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
WEBRTC_COORDS_PATH = ROOT_DIR / "presentation_cinema_v2" / "build" / "assets" / "hd" / "webrtc_coords.json"

EMU = 914400.0
SLIDE_W = 13.333
SLIDE_H = 7.500

EXPECTED_SLIDES = 25
CLICK_SLIDES: Set[int] = set()

CANONICAL_MORPH_TAGS = {
    "!!logo_skill",
    "!!logo_up",
    "!!act_badge",
}
FORBIDDEN_TERM_PATTERNS: List[Tuple[str, re.Pattern]] = [
    ("медианная P99", re.compile(r"медианн\w*\s+(?:задержк\w*\s+)?p99", re.IGNORECASE)),
    ("ORDERING", re.compile(r"\bordering\b", re.IGNORECASE)),
    ("HttpOnly", re.compile(r"\bhttponly\b", re.IGNORECASE)),
    ("auth:api", re.compile(r"auth\s*:\s*api", re.IGNORECASE)),
    ("SFU RELAY ACTIVE", re.compile(r"sfu\s+relay\s+active", re.IGNORECASE)),
    ("/HEALTH = OK", re.compile(r"/health\s*=\s*ok", re.IGNORECASE)),
]
COMPANION_SUFFIXES = ("_accent_l", "_accent_t", "_pill", "_title", "_cap", "_img")
ANIM_MOTION_PATH_RE = re.compile(
    r"^M\s+([-+]?\d+(?:\.\d+)?)\s+([-+]?\d+(?:\.\d+)?)\s+L\s+([-+]?\d+(?:\.\d+)?)\s+([-+]?\d+(?:\.\d+)?)\s+E$"
)


def _build_card_groups_for_slide(slide_num: int) -> Dict[str, List[str]]:
    """Universal companion-based grouping is checked below; returns empty dict for dynamic 24-slide layout."""
    return {}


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
    fallback_summary: str = "none"
    fallback_spd: Optional[str] = None
    fallback_adv_click: Optional[str] = None
    has_p14_dur_in_choice: bool = False
    has_p14_dur_in_fallback: bool = False

    # Timing & Kinetic Animations
    has_timing: bool = False
    anim_element_count: int = 0
    anim_types_breakdown: Dict[str, int] = field(default_factory=dict)
    ctn_total_count: int = 0
    unique_ctn_ids: bool = True
    duplicate_ctn_ids: List[str] = field(default_factory=list)
    click_count: int = 0

    # Shape ID (spid) Integrity
    total_shapes_in_tree: int = 0
    spids_in_tree: Set[str] = field(default_factory=set)
    referenced_spids_in_timing: Set[str] = field(default_factory=set)
    dangling_spids: List[str] = field(default_factory=list)
    bldp_count: int = 0
    bldp_missing_anim_bg: List[str] = field(default_factory=list)
    orphan_shapes_count: int = 0

    # Morph & Entrance Conflicts
    morph_shapes_count: int = 0
    morph_shapes_meta: Dict[str, Dict[str, Any]] = field(default_factory=dict)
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
    cross_slide_errors: List[str] = field(default_factory=list)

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
    total_slides: int = EXPECTED_SLIDES,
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

    # 4. Extract Shapes from <p:spTree> (spid, names, geometry, text)
    shape_map: Dict[str, Dict[str, Any]] = {}
    name_to_sids: Dict[str, List[str]] = {}
    morph_name_counts: Dict[str, int] = {}
    for sp_el in root.xpath("./p:cSld/p:spTree/*[self::p:sp or self::p:pic or self::p:cxnSp or self::p:grpSp]", namespaces=NSMAP):
        cnv_list = sp_el.xpath(".//p:cNvPr", namespaces=NSMAP)
        if not cnv_list:
            continue
        cNvPr = cnv_list[0]
        sid = cNvPr.get("id")
        name = cNvPr.get("name", "")
        if not sid:
            continue
        tag = etree.QName(sp_el).localname
        prst_list = sp_el.xpath(".//a:prstGeom/@prst", namespaces=NSMAP)
        prst = prst_list[0] if prst_list else ""
        off_list = sp_el.xpath("./p:spPr/a:xfrm/a:off | ./p:grpSpPr/a:xfrm/a:off", namespaces=NSMAP)
        ext_list = sp_el.xpath("./p:spPr/a:xfrm/a:ext | ./p:grpSpPr/a:xfrm/a:ext", namespaces=NSMAP)
        x_in = int(off_list[0].get("x", "0")) / EMU if off_list else None
        y_in = int(off_list[0].get("y", "0")) / EMU if off_list else None
        w_in = int(ext_list[0].get("cx", "0")) / EMU if ext_list else None
        h_in = int(ext_list[0].get("cy", "0")) / EMU if ext_list else None
        txt_joined = "".join(sp_el.xpath(".//p:txBody//a:t/text()", namespaces=NSMAP)).strip()
        # Check forbidden legacy/hallucinated terms per shape (normalized whitespace)
        if txt_joined:
            para_texts = [
                "".join(p_el.xpath(".//a:t/text()", namespaces=NSMAP))
                for p_el in sp_el.xpath(".//p:txBody//a:p", namespaces=NSMAP)
            ]
            norm_shape_txt = re.sub(r"\s+", " ", "\n".join(para_texts) if para_texts else txt_joined).strip()
            for term_label, term_re in FORBIDDEN_TERM_PATTERNS:
                if term_re.search(norm_shape_txt):
                    res.errors.append(
                        f"Slide {slide_num:02d} [FORBIDDEN TERM]: Обнаружен запрещённый термин '{term_label}' в '{name or sid}'"
                    )
        is_morph = name.startswith("!!")

        info = {
            "id": sid,
            "name": name,
            "tag": tag,
            "prst": prst,
            "x": x_in,
            "y": y_in,
            "w": w_in,
            "h": h_in,
            "has_text": bool(txt_joined),
            "is_morph": is_morph,
        }
        shape_map[sid] = info
        res.spids_in_tree.add(sid)
        if name:
            name_to_sids.setdefault(name, []).append(sid)
        if is_morph:
            morph_name_counts[name] = morph_name_counts.get(name, 0) + 1
            res.morph_shapes_meta[name] = info

    # Fallback scan for any nested cNvPr not already captured (e.g. inside groups)
    for cNvPr in root.xpath(".//p:cSld/p:spTree//p:cNvPr", namespaces=NSMAP):
        sid = cNvPr.get("id")
        if sid and sid not in shape_map:
            name = cNvPr.get("name", "")
            shape_map[sid] = {
                "id": sid,
                "name": name,
                "tag": "nested",
                "prst": "",
                "x": None,
                "y": None,
                "w": None,
                "h": None,
                "has_text": False,
                "is_morph": name.startswith("!!"),
            }
            res.spids_in_tree.add(sid)

    res.total_shapes_in_tree = len(res.spids_in_tree)
    res.morph_shapes_count = sum(morph_name_counts.values())

    # Gate 5 (per-slide): canonical morph allowlist & duplicate !! check
    for m_name, cnt in sorted(morph_name_counts.items()):
        if m_name not in CANONICAL_MORPH_TAGS:
            res.errors.append(
                f"Slide {slide_num:02d} [MORPH GATE]: Non-canonical morph shape '{m_name}' "
                f"(allowed: {sorted(CANONICAL_MORPH_TAGS)})"
            )
        if cnt > 1:
            res.errors.append(
                f"Slide {slide_num:02d} [MORPH GATE]: Duplicate morph tag '{m_name}' ({cnt}x on slide)"
            )

    # 5. Slide Transition & MCE Inspection (Gate 6 transition spec)
    alt_elements = root.xpath("./mc:AlternateContent", namespaces=NSMAP)
    res.has_alternate_content = len(alt_elements) > 0

    trans_elements = root.xpath("./p:transition", namespaces=NSMAP)
    expected_spd = "med" if slide_num in (1, total_slides) else "fast"

    # Global slide-level check: forbid any p14 namespace or p14:dur anywhere in transitions
    for tr_any in root.xpath(".//p:transition", namespaces=NSMAP):
        for k in tr_any.attrib.keys():
            if "dur" in k or P14_NS in k:
                res.errors.append(f"Slide {slide_num:02d} [TRANSITION GATE]: Forbidden p14:dur attribute '{k}' in <p:transition>")

    if edition_mode == "safe_ecma376":
        # SafeCompat Mode: STRICTLY NO AlternateContent, NO p159:morph, NO mc:Ignorable
        if res.has_alternate_content:
            res.errors.append("Found <mc:AlternateContent> in SafeCompat mode (must be pure ECMA-376 Part 1)")
        if b"p159:morph" in raw_xml_bytes:
            res.errors.append("Found <p159:morph> in SafeCompat mode (not permitted in strict ECMA-376)")
        if res.root_has_mc_ignorable:
            res.errors.append("mc:Ignorable attribute found on <p:sld> in SafeCompat mode")

        if trans_elements:
            tr = trans_elements[0]
            res.transition_spd = tr.get("spd")
            res.fallback_spd = tr.get("spd")
            res.fallback_adv_click = tr.get("advClick")
            tr_children = [etree.QName(c).localname for c in tr if etree.QName(c).localname not in ("extLst",)]
            res.transition_summary = f"standard:{','.join(tr_children) if tr_children else 'none'}"
            res.fallback_summary = res.transition_summary

            if tr_children != ["fade"]:
                res.errors.append(
                    f"Slide {slide_num:02d} [TRANSITION GATE]: SafeCompat transition must be <p:fade/>, got {tr_children}"
                )
            if res.transition_spd != expected_spd:
                res.errors.append(
                    f"Slide {slide_num:02d} [TRANSITION GATE]: SafeCompat spd='{res.transition_spd}', expected '{expected_spd}'"
                )
            if res.fallback_adv_click != "1":
                res.errors.append(
                    f"Slide {slide_num:02d} [TRANSITION GATE]: SafeCompat missing advClick='1'"
                )
        else:
            res.errors.append(f"Slide {slide_num:02d} missing standard <p:transition>")

    else:
        # Morph Mode (SkillUp_Cinema_v2.pptx)
        if slide_num == 1:
            # Slide 01: Standard fade transition, NO AlternateContent, NO mc:Ignorable
            if res.has_alternate_content:
                res.errors.append("Slide 01 has unexpected <mc:AlternateContent> (Slide 01 must use standard transition)")
            if res.root_has_mc_ignorable:
                res.errors.append("Slide 01 has unexpected mc:Ignorable='p159' without AlternateContent")
            if trans_elements:
                tr = trans_elements[0]
                res.transition_spd = tr.get("spd")
                res.fallback_spd = tr.get("spd")
                res.fallback_adv_click = tr.get("advClick")
                tr_children = [etree.QName(c).localname for c in tr if etree.QName(c).localname not in ("extLst",)]
                res.transition_summary = f"standard:{','.join(tr_children) if tr_children else 'none'}"
                res.fallback_summary = res.transition_summary
                if tr_children != ["fade"]:
                    res.errors.append(f"Slide 01 [TRANSITION GATE]: Expected <p:fade/>, got {tr_children}")
                if res.transition_spd != expected_spd:
                    res.errors.append(f"Slide 01 [TRANSITION GATE]: Expected spd='{expected_spd}', got '{res.transition_spd}'")
                if res.fallback_adv_click != "1":
                    res.errors.append("Slide 01 [TRANSITION GATE]: Missing advClick='1'")
            else:
                res.transition_summary = "none"
                res.errors.append("Slide 01 missing standard <p:transition>")
        else:
            # Slides 02–16: Continuous Morph via <mc:AlternateContent> + <p:fade/> Fallback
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
                        opt = morph_el[0].get("option", "")
                        res.transition_summary = f"morph({opt or 'missing'})"
                        if opt != "byObject":
                            res.errors.append(f"Slide {slide_num:02d} [TRANSITION GATE]: <p159:morph> option='{opt}', expected 'byObject'")
                    else:
                        res.errors.append(f"Slide {slide_num:02d}: <mc:Choice> missing <p159:morph>")

                    choice_tr = choice.find(f"{{{P_NS}}}transition")
                    if choice_tr is None:
                        res.errors.append(f"Slide {slide_num:02d}: <mc:Choice> missing <p:transition>")
                    else:
                        res.transition_spd = choice_tr.get("spd")
                        if res.transition_spd != expected_spd:
                            res.errors.append(
                                f"Slide {slide_num:02d} [TRANSITION GATE]: Choice spd='{res.transition_spd}', expected '{expected_spd}'"
                            )
                        if choice_tr.get("advClick") != "1":
                            res.errors.append(f"Slide {slide_num:02d} [TRANSITION GATE]: Choice missing advClick='1'")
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
                        res.fallback_spd = fb_tr.get("spd")
                        res.fallback_adv_click = fb_tr.get("advClick")
                        fb_children = [etree.QName(c).localname for c in fb_tr if etree.QName(c).localname not in ("extLst",)]
                        res.fallback_summary = f"standard:{','.join(fb_children) if fb_children else 'none'}"
                        if fb_children != ["fade"]:
                            res.errors.append(
                                f"Slide {slide_num:02d} [TRANSITION GATE]: Fallback must be <p:fade/>, got {fb_children}"
                            )
                        if res.fallback_spd != expected_spd:
                            res.errors.append(
                                f"Slide {slide_num:02d} [TRANSITION GATE]: Fallback spd='{res.fallback_spd}', expected '{expected_spd}'"
                            )
                        if res.fallback_adv_click != "1":
                            res.errors.append(
                                f"Slide {slide_num:02d} [TRANSITION GATE]: Fallback missing advClick='1'"
                            )
                        for k in fb_tr.attrib.keys():
                            if "dur" in k or P14_NS in k:
                                res.has_p14_dur_in_fallback = True
                                res.errors.append(f"Slide {slide_num:02d}: Found non-standard p14:dur in <mc:Fallback>")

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

    # 7. Shape ID (spid) Integrity & bldLst 100% Coverage (Gate 6)
    sp_targets = tm.xpath(".//p:spTgt", namespaces=NSMAP)
    animated_spids_in_timing: Set[str] = set()
    for tgt in sp_targets:
        sid = tgt.get("spid")
        if sid:
            res.referenced_spids_in_timing.add(sid)
            animated_spids_in_timing.add(sid)
            if sid not in res.spids_in_tree:
                res.dangling_spids.append(sid)
                res.errors.append(f"Slide {slide_num:02d}: spTgt references non-existent spid='{sid}' in <p:spTree>")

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
                res.errors.append(f"Slide {slide_num:02d} [BLDLST GATE]: bldP spid='{sid}' missing animBg='1'")

    missing_bldp = sorted(animated_spids_in_timing - seen_bldp)
    if missing_bldp:
        res.errors.append(
            f"Slide {slide_num:02d} [BLDLST GATE]: {len(missing_bldp)} animated spids missing from <p:bldLst>: {missing_bldp[:6]}"
        )

    # 8. Contract QA Gates 1-6 on <p:timing>
    # 8a. Gate 6: Smart Hybrid Click Budget (1 on CLICK_SLIDES, 0 on auto-cascade slides) & Canonical withGroup Hierarchy
    click_ctns = tm.xpath(".//p:cTn[@nodeType='clickEffect']", namespaces=NSMAP)
    res.click_count = len(click_ctns)
    expected_clicks = 1 if slide_num in CLICK_SLIDES else 0
    if res.click_count != expected_clicks:
        res.errors.append(
            f"Slide {slide_num:02d} [CLICK GATE]: Expected {expected_clicks} clickEffect, found {res.click_count}"
        )

    main_seqs = tm.xpath(".//p:seq/p:cTn[@nodeType='mainSeq']", namespaces=NSMAP)
    if len(main_seqs) != 1:
        res.errors.append(f"Slide {slide_num:02d} [TIMING GATE]: Expected 1 mainSeq, found {len(main_seqs)}")
        step_pars = []
    else:
        step_pars = main_seqs[0].xpath("./p:childTnLst/p:par", namespaces=NSMAP)

    # Track entrance assignments per spid: spid -> list of (step_idx, delay_str, preset_id, node_type)
    entr_assignments: Dict[str, List[Tuple[int, str, str, str]]] = {}
    all_spid_steps: Dict[str, List[Tuple[int, str, str]]] = {}

    for step_idx, step_par in enumerate(step_pars):
        step_ctn = step_par.find(f"{{{P_NS}}}cTn")
        if step_ctn is None:
            continue
        grp_pars = step_ctn.xpath("./p:childTnLst/p:par", namespaces=NSMAP)
        if len(grp_pars) != 1:
            res.errors.append(
                f"Slide {slide_num:02d} [WITHGROUP GATE]: mainSeq step {step_idx} has {len(grp_pars)} level-2 <p:par> "
                f"(must have exactly 1 canonical withGroup <p:par>)"
            )
            eff_containers = grp_pars
        else:
            eff_containers = grp_pars

        for grp_par in eff_containers:
            grp_ctn = grp_par.find(f"{{{P_NS}}}cTn")
            if grp_ctn is None:
                continue
            eff_pars = grp_ctn.xpath("./p:childTnLst/p:par", namespaces=NSMAP)
            for eff_par in eff_pars:
                eff_ctn = eff_par.find(f"{{{P_NS}}}cTn")
                if eff_ctn is None:
                    continue
                # Check there isn't an extra nested withGroup inside level-3 effect par
                nested_pars = eff_ctn.xpath("./p:childTnLst/p:par", namespaces=NSMAP)
                if nested_pars:
                    res.errors.append(
                        f"Slide {slide_num:02d} [WITHGROUP GATE]: Unexpected nested <p:par> inside level-3 effect cTn@{eff_ctn.get('id')}"
                    )
                preset_cls = eff_ctn.get("presetClass", "")
                preset_id = eff_ctn.get("presetID", "")
                node_type = eff_ctn.get("nodeType", "")
                delays = eff_ctn.xpath("./p:stCondLst/p:cond/@delay", namespaces=NSMAP)
                delay_val = delays[0] if delays else "0"
                tgts = sorted({t.get("spid") for t in eff_ctn.xpath(".//p:spTgt", namespaces=NSMAP) if t.get("spid")})
                for sid in tgts:
                    all_spid_steps.setdefault(sid, []).append((step_idx, delay_val, preset_cls))
                    if preset_cls == "entr":
                        entr_assignments.setdefault(sid, []).append((step_idx, delay_val, preset_id, node_type))

    # Gate 6: Zero duplicate entr animations per spid
    for sid, entries in entr_assignments.items():
        if len(entries) > 1:
            sh_nm = shape_map.get(sid, {}).get("name", sid)
            res.errors.append(
                f"Slide {slide_num:02d} [DUP ENTR GATE]: Shape '{sh_nm}' (spid={sid}) has {len(entries)} entrance animations"
            )

    # 8b. Gate 5: ZERO animations of any kind on !! morph shapes (S01-S16)
    for sid in animated_spids_in_timing | seen_bldp:
        sh_info = shape_map.get(sid)
        if sh_info and sh_info["is_morph"]:
            conflict_msg = (
                f"Slide {slide_num:02d} [MORPH ANIM GATE]: Persistent morph shape '{sh_info['name']}' "
                f"(spid={sid}) MUST NOT have any animations/bldP in <p:timing>"
            )
            res.morph_entrance_conflicts.append(conflict_msg)
            res.errors.append(conflict_msg)

    # 8c. Gate 1: Zero Orphan Static Content Shapes (non-hud_, non-!!)
    for sid, info in shape_map.items():
        if info.get("tag") == "nested":
            continue
        nm = info["name"]
        if nm.startswith("hud_") or nm.startswith("!!"):
            continue
        if sid not in entr_assignments and sid not in all_spid_steps:
            res.orphan_shapes_count += 1
            res.errors.append(
                f"Slide {slide_num:02d} [ORPHAN GATE]: Content shape '{nm or sid}' (spid={sid}) is static (missing from <p:timing>)"
            )

    # 8d. Gate 2: Card Atomicity (same clickStep, same delay, same presetID across card sub-shapes)
    # Explicit per-slide logical groups
    for grp_label, member_names in _build_card_groups_for_slide(slide_num).items():
        found_sigs: List[Tuple[str, Tuple[int, str, str]]] = []
        missing_members: List[str] = []
        for m_name in member_names:
            sids = name_to_sids.get(m_name, [])
            if not sids:
                continue
            sid = sids[0]
            if sid not in entr_assignments:
                missing_members.append(m_name)
            else:
                st_idx, dly, pid, _ = entr_assignments[sid][0]
                found_sigs.append((m_name, (st_idx, dly, pid)))
        if missing_members:
            res.errors.append(
                f"Slide {slide_num:02d} [ATOMICITY GATE]: Group '{grp_label}' has un-animated members: {missing_members}"
            )
        if found_sigs:
            unique_sigs = {sig for _, sig in found_sigs}
            if len(unique_sigs) > 1:
                detail = ", ".join(f"{nm}@step{sig[0]}:{sig[1]}ms(p{sig[2]})" for nm, sig in found_sigs)
                res.errors.append(
                    f"Slide {slide_num:02d} [ATOMICITY GATE]: Group '{grp_label}' desynced/split: {detail}"
                )

    # Generic companion suffix & kpi_bar containment check
    for base_name, sids in name_to_sids.items():
        if not sids or base_name.startswith("hud_") or base_name.startswith("!!"):
            continue
        base_sid = sids[0]
        for suf in COMPANION_SUFFIXES:
            comp_name = f"{base_name}{suf}"
            if comp_name in name_to_sids:
                comp_sid = name_to_sids[comp_name][0]
                if base_sid in entr_assignments and comp_sid in entr_assignments:
                    b_sig = entr_assignments[base_sid][0][:3]
                    c_sig = entr_assignments[comp_sid][0][:3]
                    if b_sig != c_sig:
                        res.errors.append(
                            f"Slide {slide_num:02d} [ATOMICITY GATE]: Companion '{comp_name}' {c_sig} differs from '{base_name}' {b_sig}"
                        )

    # 8e. Gate 3: animMotion Syntax & S08 Packet Bounds
    motion_by_spid: Dict[str, Tuple[float, float]] = {}
    for am in tm.xpath(".//p:animMotion", namespaces=NSMAP):
        origin = am.get("origin", "")
        edit_mode = am.get("pathEditMode", "")
        pts_types = am.get("ptsTypes", "")
        path_str = am.get("path", "").strip()
        tgts = am.xpath(".//p:spTgt/@spid", namespaces=NSMAP)
        sid = tgts[0] if tgts else "?"
        sh_nm = shape_map.get(sid, {}).get("name", sid)

        if origin != "layout":
            res.errors.append(f"Slide {slide_num:02d} [MOTION GATE]: animMotion on '{sh_nm}' origin='{origin}', expected 'layout'")
        if edit_mode != "relative":
            res.errors.append(f"Slide {slide_num:02d} [MOTION GATE]: animMotion on '{sh_nm}' pathEditMode='{edit_mode}', expected 'relative'")
        if pts_types != "AA":
            res.errors.append(f"Slide {slide_num:02d} [MOTION GATE]: animMotion on '{sh_nm}' ptsTypes='{pts_types}', expected 'AA'")
        m_path = ANIM_MOTION_PATH_RE.match(path_str)
        if not m_path:
            res.errors.append(
                f"Slide {slide_num:02d} [MOTION GATE]: animMotion on '{sh_nm}' invalid path='{path_str}' (must match 'M x y L 0 0 E')"
            )
        elif sid != "?":
            motion_by_spid[sid] = (float(m_path.group(1)), float(m_path.group(2)))

    stage_names = [nm for nm in name_to_sids if nm.endswith("webrtc_stage_hd")]
    if stage_names:
        stage_sids = name_to_sids.get(stage_names[0], [])
        if stage_sids and stage_sids[0] in shape_map:
            st = shape_map[stage_sids[0]]
            pic_x, pic_y, pic_w, pic_h = st["x"], st["y"], st["w"], st["h"]
            for sh_name, sids in sorted(name_to_sids.items()):
                if not ("_pkt_" in sh_name or "_pass_" in sh_name):
                    continue
                sid = sids[0]
                info = shape_map[sid]
                if sid not in motion_by_spid:
                    res.errors.append(f"Slide {slide_num:02d} [PACKET GATE]: Packet '{sh_name}' missing valid animMotion")
                    continue
                if info["x"] is None or info["w"] is None:
                    continue
                tx = info["x"] + info["w"] / 2.0
                ty = info["y"] + info["h"] / 2.0
                mx, my = motion_by_spid[sid]
                sx = tx + mx * SLIDE_W
                sy = ty + my * SLIDE_H

                if not (pic_x <= tx <= pic_x + pic_w and pic_y <= ty <= pic_y + pic_h):
                    res.errors.append(
                        f"Slide {slide_num:02d} [PACKET GATE]: Packet '{sh_name}' end ({tx:.2f},{ty:.2f}) outside diagram bounds"
                    )
                if not (pic_x <= sx <= pic_x + pic_w and pic_y <= sy <= pic_y + pic_h):
                    res.errors.append(
                        f"Slide {slide_num:02d} [PACKET GATE]: Packet '{sh_name}' start ({sx:.2f},{sy:.2f}) outside diagram bounds"
                    )

    # 8f. Gate 4: animScale Safety Gate
    for asc in tm.xpath(".//p:animScale", namespaces=NSMAP):
        tgts = asc.xpath(".//p:spTgt/@spid", namespaces=NSMAP)
        sid = tgts[0] if tgts else "?"
        sh_info = shape_map.get(sid, {})
        sh_nm = sh_info.get("name", sid)

        if asc.get("zoomContents") != "1":
            res.errors.append(
                f"Slide {slide_num:02d} [SCALE GATE]: animScale on '{sh_nm}' missing zoomContents='1'"
            )
        if sh_info.get("tag") == "sp" and sh_info.get("has_text"):
            res.errors.append(
                f"Slide {slide_num:02d} [SCALE GATE]: Forbidden animScale on text shape '{sh_nm}' (spid={sid})"
            )

        # Check enclosing effect presetClass for emph -> autoRev="1"
        anc_ctns = asc.xpath("./ancestor::p:par/p:cTn[@presetClass]", namespaces=NSMAP)
        if anc_ctns and anc_ctns[-1].get("presetClass") == "emph":
            cb_ctn = asc.xpath("./p:cBhvr/p:cTn", namespaces=NSMAP)
            auto_rev = cb_ctn[0].get("autoRev") if cb_ctn else None
            if auto_rev != "1":
                res.errors.append(
                    f"Slide {slide_num:02d} [SCALE GATE]: Emph animScale on '{sh_nm}' missing autoRev='1'"
                )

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
            if report.total_slides != EXPECTED_SLIDES:
                # Flag incorrect slide count
                err = f"Expected exactly {EXPECTED_SLIDES} slide XMLs, found {report.total_slides}"
                report.cross_slide_errors.append(err)

            # Verify ppt/presentation.xml has p:sldSz@type == "screen16x9"
            if "ppt/presentation.xml" in zf.namelist():
                try:
                    pres_root = etree.fromstring(zf.read("ppt/presentation.xml"))
                    sld_sz = pres_root.find(f".//{{{P_NS}}}sldSz")
                    if sld_sz is None:
                        report.cross_slide_errors.append("ppt/presentation.xml missing <p:sldSz>")
                    elif sld_sz.get("type") != "screen16x9":
                        report.cross_slide_errors.append(
                            f"ppt/presentation.xml <p:sldSz type='{sld_sz.get('type')}'> != 'screen16x9'"
                        )
                except Exception as pres_exc:
                    report.cross_slide_errors.append(f"Failed to parse ppt/presentation.xml: {pres_exc}")
            else:
                report.cross_slide_errors.append("Missing ppt/presentation.xml in PPTX package")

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
                    total_slides=report.total_slides,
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

            # Cross-slide Gate 5: Morph Continuity, Geometry Match & Zero X-Collision
            cross_errs = _audit_cross_slide_morph_continuity(report.slides)
            report.cross_slide_errors.extend(cross_errs)

            report.timing_coverage = f"{total_timing_slides}/{report.total_slides}"
            exp_morph = max(0, report.total_slides - 1)
            report.morph_coverage = f"{total_morph_slides}/{exp_morph}" if effective_mode == "morph" else f"{total_morph_slides}/0"
            report.anim_total_count = total_anims
            report.morph_conflicts_count = total_conflicts
            report.total_errors = sum(len(s.errors) for s in report.slides) + len(report.cross_slide_errors)
            report.total_warnings = len(all_warnings)

            if total_referenced_spids > 0:
                report.spid_validity_pct = round((total_valid_spids / total_referenced_spids) * 100.0, 1)
            else:
                report.spid_validity_pct = 100.0

            is_pass = (
                report.total_errors == 0
                and report.total_slides == EXPECTED_SLIDES
                and total_timing_slides == EXPECTED_SLIDES
                and total_anims >= EXPECTED_SLIDES
                and total_conflicts == 0
                and report.spid_validity_pct == 100.0
            )
            if effective_mode == "morph" and total_morph_slides != (EXPECTED_SLIDES - 1):
                is_pass = False

            report.overall_status = "PASS" if is_pass else "FAIL"

    except Exception as exc:
        report.cross_slide_errors.append(f"Fatal audit exception: {exc}")
        report.total_errors += 1
        report.overall_status = "FAIL"

    return report


def _audit_cross_slide_morph_continuity(slides: List[SlideAuditResult]) -> List[str]:
    """Gate 5 cross-slide checks: neighbor continuity, geometry match, zero head-on X-collisions."""
    errors: List[str] = []
    if not slides:
        return errors

    for i, cur in enumerate(slides):
        prev_meta = slides[i - 1].morph_shapes_meta if i > 0 else {}
        next_meta = slides[i + 1].morph_shapes_meta if i + 1 < len(slides) else {}
        for m_name in sorted(cur.morph_shapes_meta.keys()):
            if m_name not in prev_meta and m_name not in next_meta:
                errors.append(
                    f"Slide {cur.slide_num:02d} [MORPH GATE]: Isolated morph tag '{m_name}' has no neighbor on Slide {cur.slide_num - 1:02d} or {cur.slide_num + 1:02d}"
                )

    for i in range(len(slides) - 1):
        s_a = slides[i]
        s_b = slides[i + 1]
        shared = sorted(set(s_a.morph_shapes_meta.keys()) & set(s_b.morph_shapes_meta.keys()))
        moves: List[Tuple[str, float, float, float, float]] = []
        for m_name in shared:
            ma = s_a.morph_shapes_meta[m_name]
            mb = s_b.morph_shapes_meta[m_name]
            if ma["tag"] != mb["tag"] or ma["prst"] != mb["prst"]:
                errors.append(
                    f"Transition {s_a.slide_num:02d}->{s_b.slide_num:02d} [MORPH GATE]: Geometry mismatch for '{m_name}': "
                    f"{ma['tag']}:{ma['prst']} -> {mb['tag']}:{mb['prst']}"
                )
            if ma["x"] is not None and mb["x"] is not None and ma["y"] is not None and mb["y"] is not None:
                moves.append((m_name, ma["x"], ma["y"], mb["x"], mb["y"]))

        # Check head-on X-collisions in same horizontal band
        for idx_1 in range(len(moves)):
            n1, x1a, y1a, x1b, y1b = moves[idx_1]
            dx1 = x1b - x1a
            for idx_2 in range(idx_1 + 1, len(moves)):
                n2, x2a, y2a, x2b, y2b = moves[idx_2]
                dx2 = x2b - x2a
                same_band = (abs(y1a - y2a) < 1.0) or (abs(y1b - y2b) < 1.0)
                opposite_x = (dx1 > 2.0 and dx2 < -2.0) or (dx1 < -2.0 and dx2 > 2.0)
                if same_band and opposite_x:
                    errors.append(
                        f"Transition {s_a.slide_num:02d}->{s_b.slide_num:02d} [MORPH COLLISION GATE]: "
                        f"Head-on X-collision between '{n1}' (dx={dx1:+.2f}\") and '{n2}' (dx={dx2:+.2f}\")"
                    )
    return errors


def verify_cross_edition_parity(
    morph_report: Optional[FileAuditReport],
    safe_report: Optional[FileAuditReport],
) -> List[str]:
    """Gate 6 cross-edition check: Morph Fallback == SafeCompat <p:transition> on all 16 slides."""
    errors: List[str] = []
    if not morph_report or not safe_report:
        return errors
    count = min(len(morph_report.slides), len(safe_report.slides))
    for i in range(count):
        ms = morph_report.slides[i]
        ss = safe_report.slides[i]
        m_sig = (ms.fallback_summary, ms.fallback_spd, ms.fallback_adv_click)
        s_sig = (ss.transition_summary, ss.transition_spd, ss.fallback_adv_click)
        if m_sig != s_sig:
            errors.append(
                f"Slide {ms.slide_num:02d} [PARITY GATE]: Morph Fallback {m_sig} != SafeCompat {s_sig}"
            )
    return errors


# ==============================================================================
# MATRIX TABLE FORMATTER & COMPARISON RENDERER
# ==============================================================================

SCENE_NAMES = {
    1: "Титульник КСТ им. М.Ф. Панова",
    2: "Титульный слайд проекта (09.02.07)",
    3: "Титульная витрина / SkillUp Platform",
    4: "Структура защиты / 5 блоков",
    5: "Цель, задачи ВКР & Аналоги",
    6: "Ценность & Ролевая модель RBAC",
    7: "Архитектура / Слои 1–2 (SPA и API)",
    8: "Архитектура / Слои 3–4 (WS и Данные)",
    9: "Укрупнённая ER-модель (41 таблица)",
    10: "Путь студента / 6 этапов обучения",
    11: "Живые экраны пути студента",
    12: "Личный кабинет студента (6 курсов)",
    13: "Рабочие места Teacher & Admin",
    14: "PDF-сертификаты А4 & QR-верификация",
    15: "WebRTC P2P + Workerman WS :5002",
    16: "Чат, опросы & Нагрузочный профиль",
    17: "QuizEngine (4 типа) & Урок HLS",
    18: "Защита доступа, 2FA & OWASP",
    19: "Медиаконвейер HLS AES-128 & Whisper",
    20: "Zero Trust файловое хранилище",
    21: "CI/CD, 52 теста PHPUnit & PHPStan",
    22: "Экономика внедрения (TCO & ROI)",
    23: "Дорожная карта развития Q1–Q4",
    24: "Open Server 5.4.3 & Воспроизводимость",
    25: "Итоги защиты проекта (126/41/52)",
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

    m_slides = f"{morph_report.total_slides if morph_report else 0} / {EXPECTED_SLIDES}"
    s_slides = f"{safe_report.total_slides if safe_report else 0} / {EXPECTED_SLIDES}"
    print(f"{'2. Количество слайдов (XML)':<36} | {m_slides:<25} | {s_slides:<25} | {str(EXPECTED_SLIDES):<8}")

    m_timing = f"{morph_report.timing_coverage if morph_report else '0/0'}"
    s_timing = f"{safe_report.timing_coverage if safe_report else '0/0'}"
    print(f"{'3. Наличие <p:timing> (покрытие)':<36} | {m_timing:<25} | {s_timing:<25} | {f'{EXPECTED_SLIDES}/{EXPECTED_SLIDES}':<8}")

    m_anims = f"{morph_report.anim_total_count if morph_report else 0} анимаций"
    s_anims = f"{safe_report.anim_total_count if safe_report else 0} анимаций"
    print(f"{'4. Кинетические эффекты (anim*)':<36} | {m_anims:<25} | {s_anims:<25} | {f'>= {EXPECTED_SLIDES}':<8}")

    m_morph = f"{morph_report.morph_coverage if morph_report else '0/0'} (byObject)"
    s_morph = f"{safe_report.morph_coverage if safe_report else '0/0'} (0 MCE)"
    print(f"{'5. Непрерывный Morph / MCE':<36} | {m_morph:<25} | {s_morph:<25} | {f'{EXPECTED_SLIDES-1} / 0':<8}")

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
    print(f"\n[ ПОСЛАЙДОВАЯ ДЕТАЛИЗАЦИЯ И СРАВНЕНИЕ ({EXPECTED_SLIDES} СЦЕН) ]")
    print("=" * 98)
    print(
        f"{'#':<3} | {'Сцена':<26} | {'Morph Trans':<14} | {'Safe Trans':<13} | "
        f"{'Timing':<6} | {'Anim (M/S)':<10} | {'Spid':<5} | {'Статус':<6}"
    )
    print("-" * 98)

    for idx in range(1, EXPECTED_SLIDES + 1):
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
        for err in morph_report.cross_slide_errors:
            print(f"  * {err}")

    if safe_report and safe_report.total_errors > 0:
        has_any_errors = True
        print(f"\n[ОШИБКИ SAFECOMPAT EDITION ({safe_report.total_errors})]:")
        for s in safe_report.slides:
            for err in s.errors:
                print(f"  * {err}")
        for err in safe_report.cross_slide_errors:
            print(f"  * {err}")

    parity_errs = verify_cross_edition_parity(morph_report, safe_report)
    if parity_errs:
        has_any_errors = True
        print(f"\n[ОШИБКИ ПАРИТЕТА MORPH <-> SAFECOMPAT ({len(parity_errs)})]:")
        for err in parity_errs:
            print(f"  * {err}")

    if not has_any_errors:
        print("\n>>> ВЕРДИКТ МАТРИЦЫ: 100% PASS! ОБЕ ВЕРСИИ ПОЛНОСТЬЮ СООТВЕТСТВУЮТ СТАНДАРТУ ECMA-376 И MOTION_CONTRACT <<<")
    else:
        print("\n>>> ВЕРДИКТ МАТРИЦЫ: FAIL! ОБНАРУЖЕНЫ КРИТИЧЕСКИЕ НАРУШЕНИЯ СХЕМЫ, АНИМАЦИЙ ИЛИ MOTION_CONTRACT <<<")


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
    parity_errs = verify_cross_edition_parity(morph_rep, safe_rep)

    overall_pass = bool(
        morph_rep and safe_rep and
        morph_rep.overall_status == "PASS" and
        safe_rep.overall_status == "PASS" and
        len(parity_errs) == 0
    )

    if args.json:
        data = {
            "morph_edition": _serialize_report(morph_rep),
            "safe_edition": _serialize_report(safe_rep),
            "parity_errors": parity_errs,
            "both_pass": overall_pass,
        }
        print(json.dumps(data, indent=2, ensure_ascii=False))
    else:
        print_comparative_matrix(morph_rep, safe_rep, verbose=args.verbose)

    sys.exit(0 if overall_pass else 1)


if __name__ == "__main__":
    main()
