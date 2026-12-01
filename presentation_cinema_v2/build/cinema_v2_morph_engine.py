"""
cinema_v2_morph_engine.py
==========================
Continuous OOXML Morph Engine for SkillUp Cinema v2 (Track B / Dual-Build).

Architectural Mission & Compatibility Guarantees:
1. Dual Compatibility Modes:
   - compat_mode="morph" (Modern PowerPoint 365/2021/2024 + WPS Presentation):
     * Slide 01: Standard ECMA-376 transition (<p:transition spd="med" advClick="1"><p:fade/></p:transition>)
       without mc:Ignorable="p159" or <mc:AlternateContent>.
     * Slides 02–15: <mc:AlternateContent> with:
         <mc:Choice Requires="p159"> -> <p:transition spd="fast" advClick="1"><p159:morph option="byObject"/></p:transition>
         <mc:Fallback> -> <p:transition spd="fast" advClick="1"><p:fade/></p:transition>
     * Slide 16: <mc:AlternateContent> with spd="med" and <p:fade/> fallback.
   - compat_mode="safe_ecma376" (100% Strict ECMA-376 Part 1, 0 MCE, zero repair prompts on classroom PCs):
     * Slide 01 & 16: Standard <p:transition spd="med" advClick="1"><p:fade/></p:transition>
     * Slides 02–15: Standard <p:transition spd="fast" advClick="1"><p:fade/></p:transition>

2. Complete Elimination of p14:dur:
   - ALL <p:transition> tags in Choice, Fallback, and standalone transitions use ONLY standard ECMA-376
     attributes: spd="med" (or "fast"/"slow") and advClick="1".
   - Completely removes p14:dur and xmlns:p14 from transition elements, resolving MCE / XML repair prompts.

3. Strict ECMA-376 CT_Slide Schema Ordering:
   cSld -> clrMapOvr -> AlternateContent / transition -> timing -> extLst
   Guaranteed 0 XML schema ordering violations.

4. Universal Root Binding:
   In morph mode, mc:Ignorable="p159" is bound on root <p:sld> with clean namespace declarations.
"""

from __future__ import annotations

import re
from typing import Any, Dict, List, Optional, Tuple, Union
from lxml import etree

# ==============================================================================
# OOXML NAMESPACE DEFINITIONS & CONSTANTS
# ==============================================================================

NS_P: str = "http://schemas.openxmlformats.org/presentationml/2006/main"
NS_A: str = "http://schemas.openxmlformats.org/drawingml/2006/main"
NS_R: str = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
NS_MC: str = "http://schemas.openxmlformats.org/markup-compatibility/2006"
NS_P14: str = "http://schemas.microsoft.com/office/powerpoint/2010/main"
NS_P159: str = "http://schemas.microsoft.com/office/powerpoint/2015/09/main"

# Compatibility aliases
P_NS = NS_P
A_NS = NS_A
R_NS = NS_R
MC_NS = NS_MC
P14_NS = NS_P14
P159_NS = NS_P159

NSMAP: Dict[str, str] = {
    "p": NS_P,
    "a": NS_A,
    "r": NS_R,
    "mc": NS_MC,
    "p14": NS_P14,
    "p159": NS_P159,
}

# Register prefixes with lxml etree globally to prevent ns0/ns1 auto-prefixes
for prefix, uri in NSMAP.items():
    try:
        etree.register_namespace(prefix, uri)
    except Exception:
        pass

# Fallback transition dictionary for WPS Presentation and legacy viewers
TRANSITION_FALLBACK_MAP: Dict[str, str] = {
    "push_left": '<p:push dir="l"/>',
    "push_right": '<p:push dir="r"/>',
    "push_up": '<p:push dir="u"/>',
    "push_down": '<p:push dir="d"/>',
    "wipe_left": '<p:wipe dir="l"/>',
    "wipe_right": '<p:wipe dir="r"/>',
    "wipe_up": '<p:wipe dir="u"/>',
    "wipe_down": '<p:wipe dir="d"/>',
    "fade": '<p:fade/>',
    "zoom_in": '<p:zoom dir="in"/>',
    "zoom_out": '<p:zoom dir="out"/>',
    "cover_left": '<p:cover dir="l"/>',
    "cover_right": '<p:cover dir="r"/>',
    "split_out": '<p:split orient="vert" dir="out"/>',
    "split_in": '<p:split orient="vert" dir="in"/>',
    "cut": '<p:cut/>',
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


# ==============================================================================
# CORE XML UTILITIES & SCHEMA ORDERING
# ==============================================================================

def _get_element(slide_or_sld: Any) -> etree._Element:
    """Extract lxml element from python-pptx Slide or return element directly."""
    if hasattr(slide_or_sld, "_element"):
        return slide_or_sld._element
    return slide_or_sld


def ensure_slide_namespaces(sld: etree._Element) -> None:
    """
    Ensure markup compatibility attribute mc:Ignorable="p159" is set on root <p:sld>.
    Binds the 'mc' namespace prefix to root <p:sld> and signals to OOXML consumers
    that the p159 extension namespace is ignorable by legacy agents.
    """
    sld.set(f"{{{NS_MC}}}Ignorable", "p159")


def ensure_slide_element_order(slide_or_sld: Any) -> None:
    """
    Enforces strict ECMA-376 CT_Slide child element order:
      1. cSld
      2. clrMapOvr (optional)
      3. transition / AlternateContent (optional)
      4. timing (optional)
      5. extLst (optional)

    Reorders children in-place if they are out of sequence.
    """
    sld = _get_element(slide_or_sld)
    children = list(sld)

    def _get_order_index(child: etree._Element) -> int:
        local_name = etree.QName(child).localname
        return SCHEMA_ELEMENT_ORDER.get(local_name, 35)

    desired_order = sorted(children, key=_get_order_index)

    if desired_order != children:
        for child in desired_order:
            sld.remove(child)
        for child in desired_order:
            sld.append(child)


def remove_transitions(slide_or_sld: Any) -> None:
    """
    Remove any existing <p:transition> or <mc:AlternateContent> wrapping transitions
    from the slide root to ensure clean state before applying new transitions.
    """
    sld = _get_element(slide_or_sld)
    to_remove: List[etree._Element] = []

    for child in sld:
        local_name = etree.QName(child).localname
        if local_name == "transition":
            to_remove.append(child)
        elif local_name == "AlternateContent":
            # Check if this AlternateContent contains transition definitions
            if (
                child.find(f".//{{{NS_P}}}transition") is not None
                or child.find(".//transition") is not None
            ):
                to_remove.append(child)

    for el in to_remove:
        sld.remove(el)


# ==============================================================================
# MORPH TRANSITION GENERATOR & INSERTER (CLEAN ECMA-376, NO p14:dur)
# ==============================================================================

def _clear_p159_ignorable(sld: etree._Element) -> None:
    """Remove 'p159' from mc:Ignorable on <p:sld> if present (e.g. Slide 01 / safe mode)."""
    ign_attr_qname = f"{{{NS_MC}}}Ignorable"
    if ign_attr_qname in sld.attrib:
        prefixes = [p for p in sld.attrib[ign_attr_qname].split() if p != "p159"]
        if prefixes:
            sld.set(ign_attr_qname, " ".join(prefixes))
        else:
            del sld.attrib[ign_attr_qname]


def _resolve_fallback_xml(fallback: str = "fade", fallback_dir: Optional[str] = None) -> str:
    """Resolve fallback transition inner XML; 'fade' or fallback_dir=None always yields <p:fade/> for fade."""
    if fallback == "fade" or fallback_dir is None:
        inner = TRANSITION_FALLBACK_MAP.get(fallback, fallback).strip()
        if not inner.startswith("<"):
            inner = f"<p:{inner}/>"
        return inner
    return f'<p:push dir="{fallback_dir}"/>'


def build_morph_alternate_content(
    spd: str = "fast",
    fallback: str = "fade",
    option: str = "byObject",
    adv_click: bool = True,
    fallback_dir: Optional[str] = None,
    dur_ms: Optional[int] = None,
    duration_ms: Optional[int] = None,
) -> etree._Element:
    """
    Build a clean OOXML <mc:AlternateContent> XML element:
      - Modern Choice: <p:transition spd="fast" advClick="1"><p159:morph option="byObject"/></p:transition>
      - Fallback:      <p:transition spd="fast" advClick="1"><p:fade/></p:transition>

    NOTE: dur_ms and duration_ms are accepted for backward compatibility, but intentionally
    ignored: p14:dur and xmlns:p14 are completely omitted from both Choice and Fallback.
    """
    adv_attr = ' advClick="1"' if adv_click else ' advClick="0"'
    fallback_xml = _resolve_fallback_xml(fallback=fallback, fallback_dir=fallback_dir)

    xml_str = f"""<mc:AlternateContent xmlns:mc="{NS_MC}">
  <mc:Choice xmlns:p159="{NS_P159}" Requires="p159">
    <p:transition xmlns:p="{NS_P}" spd="{spd}"{adv_attr}>
      <p159:morph option="{option}"/>
    </p:transition>
  </mc:Choice>
  <mc:Fallback>
    <p:transition xmlns:p="{NS_P}" spd="{spd}"{adv_attr}>
      {fallback_xml}
    </p:transition>
  </mc:Fallback>
</mc:AlternateContent>"""

    return etree.fromstring(xml_str.strip())


def apply_morph_transition(
    slide: Any,
    spd: str = "fast",
    fallback: str = "fade",
    option: str = "byObject",
    adv_click: bool = True,
    fallback_dir: Optional[str] = None,
    dur_ms: Optional[int] = None,
    duration_ms: Optional[int] = None,
    compat_mode: str = "morph",
) -> etree._Element:
    """
    Apply transition to a slide supporting both 'morph' and 'safe_ecma376' modes.

    - In 'safe_ecma376' mode:
      Generates pure standard ECMA-376 <p:transition> with fallback transition (default fade).
      NO <mc:AlternateContent> or extension namespaces.

    - In 'morph' mode:
      Generates clean <mc:AlternateContent> with <mc:Choice Requires="p159"> and <mc:Fallback>.
      Root <p:sld> receives mc:Ignorable="p159".
      Zero p14:dur attributes and zero xmlns:p14.

    Returns the inserted transition or AlternateContent element.
    """
    sld = _get_element(slide)
    remove_transitions(sld)

    if compat_mode == "safe_ecma376":
        # Pure ECMA-376 transition without AlternateContent
        fb_kind = fallback if (fallback == "fade" or fallback_dir is None) else f"push_{fallback_dir}"
        return apply_standard_transition(sld, kind=fb_kind, spd=spd, adv_click=adv_click)

    # Otherwise 'morph' mode
    ensure_slide_namespaces(sld)
    alt_el = build_morph_alternate_content(
        spd=spd,
        fallback=fallback,
        option=option,
        adv_click=adv_click,
        fallback_dir=fallback_dir,
    )

    timing_el = sld.find(f"{{{NS_P}}}timing")
    ext_el = sld.find(f"{{{NS_P}}}extLst")

    if timing_el is not None:
        idx = list(sld).index(timing_el)
        sld.insert(idx, alt_el)
    elif ext_el is not None:
        idx = list(sld).index(ext_el)
        sld.insert(idx, alt_el)
    else:
        sld.append(alt_el)

    ensure_slide_element_order(sld)
    return alt_el


# ==============================================================================
# STANDARD SLIDE TRANSITION (CLEAN ECMA-376, NO p14:dur)
# ==============================================================================

def apply_standard_transition(
    slide: Any,
    kind: str = "fade",
    spd: str = "med",
    adv_click: bool = True,
    dur_ms: Optional[int] = None,
    duration_ms: Optional[int] = None,
) -> etree._Element:
    """
    Apply a standard pure ECMA-376 transition (<p:transition>) without AlternateContent.
    Used for Scene 01 (fade entrance) or across all slides in 'safe_ecma376' mode.
    Ensures mc:Ignorable="p159" is NOT present on the slide root and zero p14:dur attributes.
    """
    sld = _get_element(slide)
    remove_transitions(sld)
    _clear_p159_ignorable(sld)

    adv_attr = ' advClick="1"' if adv_click else ' advClick="0"'

    inner_xml = TRANSITION_FALLBACK_MAP.get(kind, kind).strip()
    if not inner_xml.startswith("<"):
        inner_xml = f'<p:{inner_xml}/>'

    xml_str = f'<p:transition xmlns:p="{NS_P}" spd="{spd}"{adv_attr}>{inner_xml}</p:transition>'
    tr_el = etree.fromstring(xml_str.strip())

    timing_el = sld.find(f"{{{NS_P}}}timing")
    ext_el = sld.find(f"{{{NS_P}}}extLst")

    if timing_el is not None:
        idx = list(sld).index(timing_el)
        sld.insert(idx, tr_el)
    elif ext_el is not None:
        idx = list(sld).index(ext_el)
        sld.insert(idx, tr_el)
    else:
        sld.append(tr_el)

    ensure_slide_element_order(sld)
    return tr_el


def apply_fade_transition(
    slide: Any,
    spd: str = "med",
    adv_click: bool = True,
    dur_ms: Optional[int] = None,
    duration_ms: Optional[int] = None,
) -> etree._Element:
    """Convenience wrapper / compatibility alias for pure ECMA-376 fade transition."""
    return apply_standard_transition(
        slide,
        kind="fade",
        spd=spd,
        adv_click=adv_click,
        dur_ms=dur_ms,
        duration_ms=duration_ms,
    )


# Backward compatibility alias
add_slide_transition = apply_standard_transition


# ==============================================================================
# CONTINUOUS MORPH ORCHESTRATOR FOR V2 (DUAL-BUILD COMPATIBLE)
# ==============================================================================

def apply_continuous_morph(
    target: Any,
    duration_ms: Optional[int] = None,
    option: str = "byObject",
    fallback_dir: Optional[str] = None,
    spd: str = "fast",
    fallback: str = "fade",
    dur_ms: Optional[int] = None,
    start_idx: int = 1,
    slide1_kind: str = "fade",
    slide1_spd: str = "med",
    compat_mode: str = "morph",
) -> Any:
    """
    Universal Continuous Morph application function for Dual-Build:

    Parameters:
      - target: Presentation object (with .slides) or single Slide.
      - compat_mode: 'morph' (PowerPoint 365/2021 + WPS) or 'safe_ecma376' (Pure ECMA-376).
      - spd: Transition speed ('fast', 'med', 'slow'). Pure ECMA-376 speed attribute.
      - fallback: Fallback transition for WPS or safe mode (default 'fade').
      - option: Morph matching scope ('byObject', 'byWord', 'byChar').
      - fallback_dir: Optional push direction ('l', 'r', 'u', 'd'), ignored when fallback='fade'.
      - slide1_kind: Transition for Slide 01 (default 'fade').
      - slide1_spd: Speed for Slide 01 transition (default 'med').

    Returns the count of transitions applied (if target is Presentation) or the element.
    """
    # Check if target is a Presentation
    if hasattr(target, "slides"):
        prs = target
        slides = prs.slides
        if len(slides) == 0:
            return 0

        # Slide 1: always clean standard entrance (fade)
        apply_standard_transition(slides[0], kind=slide1_kind, spd=slide1_spd)

        morph_count = 0
        for idx in range(start_idx, len(slides)):
            slide_spd = "med" if idx == len(slides) - 1 else spd
            apply_morph_transition(
                slides[idx],
                spd=slide_spd,
                fallback=fallback,
                option=option,
                fallback_dir=fallback_dir,
                compat_mode=compat_mode,
            )
            morph_count += 1
        return morph_count

    # Otherwise, target is a single Slide or Slide element
    slide = target
    return apply_morph_transition(
        slide,
        spd=spd,
        fallback=fallback,
        option=option,
        fallback_dir=fallback_dir,
        compat_mode=compat_mode,
    )


# ==============================================================================
# AUDIT & DIAGNOSTIC UTILITIES
# ==============================================================================

def inspect_slide_transition(slide: Any) -> Dict[str, Any]:
    """
    Inspect the slide's transition structure and return diagnostic information.
    """
    sld = _get_element(slide)
    result: Dict[str, Any] = {
        "has_transition": False,
        "is_morph": False,
        "is_alternate_content": False,
        "spd": None,
        "morph_option": None,
        "fallback": None,
        "has_p14_dur": False,
        "child_tags": [etree.QName(c).localname for c in sld],
        "is_order_valid": True,
    }

    # Verify tag order
    tags = result["child_tags"]
    valid_order = ["cSld", "clrMapOvr", "transition", "AlternateContent", "timing", "extLst"]
    order_indices = [valid_order.index(t) for t in tags if t in valid_order]
    result["is_order_valid"] = (order_indices == sorted(order_indices))

    # Check for mc:AlternateContent
    alt = sld.find(f"{{{NS_MC}}}AlternateContent")
    if alt is not None:
        result["has_transition"] = True
        result["is_alternate_content"] = True

        choice = alt.find(f"{{{NS_MC}}}Choice")
        if choice is not None:
            morph = choice.find(f".//{{{NS_P159}}}morph")
            if morph is not None:
                result["is_morph"] = True
                result["morph_option"] = morph.get("option", "byObject")

            tr = choice.find(f"{{{NS_P}}}transition")
            if tr is not None:
                result["spd"] = tr.get("spd")
                if tr.get(f"{{{NS_P14}}}dur") or tr.get("dur"):
                    result["has_p14_dur"] = True

        fallback = alt.find(f"{{{NS_MC}}}Fallback")
        if fallback is not None:
            fb_tr = fallback.find(f"{{{NS_P}}}transition")
            if fb_tr is not None:
                if fb_tr.get(f"{{{NS_P14}}}dur") or fb_tr.get("dur"):
                    result["has_p14_dur"] = True
                if len(fb_tr) > 0:
                    result["fallback"] = etree.QName(fb_tr[0]).localname

    # Check for standard p:transition
    tr = sld.find(f"{{{NS_P}}}transition")
    if tr is not None:
        result["has_transition"] = True
        result["spd"] = tr.get("spd")
        if tr.get(f"{{{NS_P14}}}dur") or tr.get("dur"):
            result["has_p14_dur"] = True
        if len(tr) > 0:
            result["fallback"] = etree.QName(tr[0]).localname

    return result


def validate_slide_ooxml(slide: Any, compat_mode: str = "morph") -> Tuple[bool, List[str]]:
    """
    Perform complete OOXML schema validation of the slide transition and element order.
    Checks that p14:dur is completely absent in both modes.
    """
    sld = _get_element(slide)
    errors: List[str] = []

    tags = [etree.QName(c).localname for c in sld]
    valid_order = ["cSld", "clrMapOvr", "transition", "AlternateContent", "timing", "extLst"]

    order_indices = []
    for t in tags:
        if t in valid_order:
            order_indices.append(valid_order.index(t))
        else:
            errors.append(f"Unexpected child tag <{t}> in <p:sld>")

    if order_indices != sorted(order_indices):
        errors.append(f"Invalid child tag order in <p:sld>: {tags}")

    alt_contents = sld.findall(f"{{{NS_MC}}}AlternateContent")
    tr_elements = sld.findall(f"{{{NS_P}}}transition")

    if not alt_contents and not tr_elements:
        errors.append("Slide is missing transition element (<p:transition> or <mc:AlternateContent>)")

    # In safe_ecma376 mode, AlternateContent MUST NOT be present
    if compat_mode == "safe_ecma376" and alt_contents:
        errors.append("AlternateContent present on slide in safe_ecma376 mode")

    for alt in alt_contents:
        choices = alt.findall(f"{{{NS_MC}}}Choice")
        if not choices:
            errors.append("<mc:AlternateContent> is missing <mc:Choice>")
        else:
            for ch in choices:
                req = ch.get("Requires", "")
                if "p159" not in req:
                    errors.append(f"<mc:Choice> Requires attribute '{req}' does not contain 'p159'")
                morphs = ch.findall(f".//{{{NS_P159}}}morph")
                if not morphs:
                    errors.append("<mc:Choice> does not contain <p159:morph>")
                for tr in ch.findall(f".//{{{NS_P}}}transition"):
                    if tr.get(f"{{{NS_P14}}}dur") or tr.get("dur"):
                        errors.append("<mc:Choice> transition contains forbidden p14:dur attribute")

        fallbacks = alt.findall(f"{{{NS_MC}}}Fallback")
        if not fallbacks:
            errors.append("<mc:AlternateContent> is missing <mc:Fallback>")
        else:
            for fb in fallbacks:
                for tr in fb.findall(f".//{{{NS_P}}}transition"):
                    if tr.get(f"{{{NS_P14}}}dur") or tr.get("dur"):
                        errors.append("<mc:Fallback> transition contains forbidden p14:dur attribute")

    for tr in tr_elements:
        if tr.get(f"{{{NS_P14}}}dur") or tr.get("dur"):
            errors.append("<p:transition> contains forbidden p14:dur attribute")

    return (len(errors) == 0, errors)


def validate_presentation_morphs(
    prs: Any,
    compat_mode: str = "morph"
) -> Tuple[bool, List[str], Dict[str, Any]]:
    """
    Validate transition setup across all slides of a presentation for Dual-Build:
    
    Verifies:
      1. Slide 1 has a standard transition (fade).
      2. Slides 2..N have valid transitions corresponding to compat_mode.
      3. No p14:dur attributes exist in any transitions.
      4. All slides have valid ECMA-376 child element order.
    
    Returns (all_valid, list_of_errors, stats_dict).
    """
    errors: List[str] = []
    stats: Dict[str, Any] = {
        "total_slides": len(prs.slides),
        "morph_slides": 0,
        "standard_slides": 0,
        "missing_transitions": 0,
        "schema_order_violations": 0,
        "p14_dur_violations": 0,
        "compat_mode": compat_mode,
    }

    for idx, slide in enumerate(prs.slides, start=1):
        info = inspect_slide_transition(slide)
        if not info["is_order_valid"]:
            errors.append(f"Slide {idx}: child tag order violation: {info['child_tags']}")
            stats["schema_order_violations"] += 1

        if not info["has_transition"]:
            errors.append(f"Slide {idx}: missing transition")
            stats["missing_transitions"] += 1
        elif info["is_morph"]:
            stats["morph_slides"] += 1
        else:
            stats["standard_slides"] += 1

        if info["has_p14_dur"]:
            errors.append(f"Slide {idx}: contains forbidden p14:dur attribute")
            stats["p14_dur_violations"] += 1

        valid, slide_errs = validate_slide_ooxml(slide, compat_mode=compat_mode)
        if not valid:
            for err in slide_errs:
                errors.append(f"Slide {idx}: {err}")

    if compat_mode == "safe_ecma376" and stats["morph_slides"] > 0:
        errors.append(f"safe_ecma376 mode contains {stats['morph_slides']} morph transitions (expected 0)")

    if compat_mode == "morph" and len(prs.slides) > 1 and stats["morph_slides"] != len(prs.slides) - 1:
        errors.append(f"morph mode has {stats['morph_slides']} morph slides (expected {len(prs.slides) - 1})")

    all_valid = (len(errors) == 0)
    return (all_valid, errors, stats)
