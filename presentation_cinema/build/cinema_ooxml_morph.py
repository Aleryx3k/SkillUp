"""
cinema_ooxml_morph.py
======================
OOXML Morph Transition Architect for Track B (PowerPoint Cinema Edition).

Key Responsibilities & OOXML Standards:
1. XML Namespaces:
   - p159: http://schemas.microsoft.com/office/powerpoint/2015/09/main
   - mc:   http://schemas.openxmlformats.org/markup-compatibility/2006
   - p:    http://schemas.openxmlformats.org/presentationml/2006/main
   - a:    http://schemas.openxmlformats.org/drawingml/2006/main
   - p14:  http://schemas.microsoft.com/office/powerpoint/2010/main

2. Dual-Engine OOXML Transition via <mc:AlternateContent>:
   - Modern PowerPoint 365/2021:
     <mc:Choice Requires="p159">
       <p:transition spd="med" advClick="1">
         <p159:morph option="byObject"/>
       </p:transition>
     </mc:Choice>
   - Legacy PowerPoint / WPS Presentation Fallback:
     <mc:Fallback>
       <p:transition spd="med" advClick="1">
         <p:push dir="l"/>
       </p:transition>
     </mc:Fallback>

3. Strict ECMA-376 Slide Schema Ordering in <p:sld>:
   cSld -> clrMapOvr -> transition / AlternateContent -> timing -> extLst

4. Universal root binding:
   Registers 'mc' and 'p159' namespaces and binds mc:Ignorable="p159" on root <p:sld>.
"""

from __future__ import annotations

import re
from typing import Any, Dict, List, Optional, Tuple, Union
from lxml import etree

# ==============================================================================
# OOXML NAMESPACE DEFINITIONS & CONSTANTS
# ==============================================================================

P_NS: str = "http://schemas.openxmlformats.org/presentationml/2006/main"
A_NS: str = "http://schemas.openxmlformats.org/drawingml/2006/main"
R_NS: str = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
MC_NS: str = "http://schemas.openxmlformats.org/markup-compatibility/2006"
P14_NS: str = "http://schemas.microsoft.com/office/powerpoint/2010/main"
P159_NS: str = "http://schemas.microsoft.com/office/powerpoint/2015/09/main"

NS_MAP: Dict[str, str] = {
    "p": P_NS,
    "a": A_NS,
    "r": R_NS,
    "mc": MC_NS,
    "p14": P14_NS,
    "p159": P159_NS,
}

# Register prefixes with lxml etree globally to avoid ns0/ns1 auto-prefixes
for prefix, uri in NS_MAP.items():
    try:
        etree.register_namespace(prefix, uri)
    except Exception:
        pass

# Fallback transition dictionary for WPS Presentation & legacy PowerPoint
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
    This binds the 'mc' namespace prefix to root <p:sld> and signals to OOXML consumers
    that the p159 extension namespace is ignorable by non-supporting agents.
    """
    sld.set(f"{{{MC_NS}}}Ignorable", "p159")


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
                child.find(f".//{{{P_NS}}}transition") is not None
                or child.find(".//transition") is not None
            ):
                to_remove.append(child)

    for el in to_remove:
        sld.remove(el)


# ==============================================================================
# MORPH TRANSITION GENERATOR & INSERTER
# ==============================================================================

def build_morph_alternate_content(
    spd: str = "med",
    fallback: str = "push_left",
    option: str = "byObject",
    dur_ms: Optional[int] = None,
    adv_click: bool = True,
) -> etree._Element:
    """
    Build an OOXML <mc:AlternateContent> XML element containing:
      - Modern PowerPoint Choice: <p:transition><p159:morph option="..."/></p:transition>
      - WPS / Fallback:          <p:transition>...fallback standard transition...</p:transition>

    Parameters:
      - spd: Transition speed ('fast', 'med', 'slow').
      - fallback: Fallback transition key ('push_left', 'wipe_right', 'fade', etc.)
                  or a raw XML string snippet like '<p:push dir="l"/>'.
      - option: Morph matching scope ('byObject', 'byWord', 'byChar').
      - dur_ms: Optional explicit duration in milliseconds via p14:dur (PowerPoint 2010+).
      - adv_click: Whether to advance on click (default True).
    """
    adv_attr = ' advClick="1"' if adv_click else ' advClick="0"'
    dur_attr = f' xmlns:p14="{P14_NS}" p14:dur="{dur_ms}"' if dur_ms is not None else ""

    fallback_xml = TRANSITION_FALLBACK_MAP.get(fallback, fallback).strip()
    if not fallback_xml.startswith("<"):
        fallback_xml = f'<p:{fallback_xml}/>'

    xml_str = f"""<mc:AlternateContent xmlns:mc="{MC_NS}">
  <mc:Choice xmlns:p159="{P159_NS}" Requires="p159">
    <p:transition xmlns:p="{P_NS}" spd="{spd}"{dur_attr}{adv_attr}>
      <p159:morph option="{option}"/>
    </p:transition>
  </mc:Choice>
  <mc:Fallback>
    <p:transition xmlns:p="{P_NS}" spd="{spd}"{dur_attr}{adv_attr}>
      {fallback_xml}
    </p:transition>
  </mc:Fallback>
</mc:AlternateContent>"""

    return etree.fromstring(xml_str.strip())


def apply_morph_transition(
    slide: Any,
    spd: str = "med",
    fallback: str = "push_left",
    option: str = "byObject",
    dur_ms: Optional[int] = None,
    adv_click: bool = True,
) -> etree._Element:
    """
    Apply a cinematic Morph transition wrapped in <mc:AlternateContent> to a slide.
    
    Guarantees:
      1. Root <p:sld> receives mc:Ignorable="p159" namespace binding.
      2. Choice Requires="p159" contains <p159:morph option="{option}"/>.
      3. Fallback contains standard WPS/PowerPoint transition ({fallback}).
      4. Cleans up any existing slide transitions.
      5. Strict OOXML schema element ordering: cSld -> clrMapOvr -> AlternateContent -> timing -> extLst.
    
    Returns the created <mc:AlternateContent> etree element.
    """
    sld = _get_element(slide)
    ensure_slide_namespaces(sld)
    remove_transitions(sld)

    alt_el = build_morph_alternate_content(
        spd=spd,
        fallback=fallback,
        option=option,
        dur_ms=dur_ms,
        adv_click=adv_click,
    )

    # Insert before timing or extLst if present
    timing_el = sld.find(f"{{{P_NS}}}timing")
    ext_el = sld.find(f"{{{P_NS}}}extLst")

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
# STANDARD SLIDE TRANSITION (FOR NON-MORPH SCENES)
# ==============================================================================

def apply_standard_transition(
    slide: Any,
    kind: str = "fade",
    spd: str = "med",
    dur_ms: Optional[int] = None,
    adv_click: bool = True,
) -> etree._Element:
    """
    Apply a standard ECMA-376 transition (<p:transition>) without AlternateContent.
    Typically used for Scene 01 (title slide) or non-interpolated scene transitions.
    """
    sld = _get_element(slide)
    remove_transitions(sld)

    adv_attr = ' advClick="1"' if adv_click else ' advClick="0"'
    dur_attr = f' xmlns:p14="{P14_NS}" p14:dur="{dur_ms}"' if dur_ms is not None else ""

    inner_xml = TRANSITION_FALLBACK_MAP.get(kind, kind).strip()
    if not inner_xml.startswith("<"):
        inner_xml = f'<p:{inner_xml}/>'

    xml_str = f'<p:transition xmlns:p="{P_NS}" spd="{spd}"{dur_attr}{adv_attr}>{inner_xml}</p:transition>'
    tr_el = etree.fromstring(xml_str.strip())

    timing_el = sld.find(f"{{{P_NS}}}timing")
    ext_el = sld.find(f"{{{P_NS}}}extLst")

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


# Backward compatibility alias
add_slide_transition = apply_standard_transition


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
        "child_tags": [etree.QName(c).localname for c in sld],
        "is_order_valid": True,
    }

    # Verify tag order
    tags = result["child_tags"]
    valid_order = ["cSld", "clrMapOvr", "transition", "AlternateContent", "timing", "extLst"]
    order_indices = [valid_order.index(t) for t in tags if t in valid_order]
    result["is_order_valid"] = (order_indices == sorted(order_indices))

    # Check for mc:AlternateContent
    alt = sld.find(f"{{{MC_NS}}}AlternateContent")
    if alt is not None:
        result["has_transition"] = True
        result["is_alternate_content"] = True

        choice = alt.find(f"{{{MC_NS}}}Choice")
        if choice is not None:
            morph = choice.find(f".//{{{P159_NS}}}morph")
            if morph is not None:
                result["is_morph"] = True
                result["morph_option"] = morph.get("option", "byObject")

            tr = choice.find(f"{{{P_NS}}}transition")
            if tr is not None:
                result["spd"] = tr.get("spd")

        fallback = alt.find(f"{{{MC_NS}}}Fallback")
        if fallback is not None:
            fb_tr = fallback.find(f"{{{P_NS}}}transition")
            if fb_tr is not None and len(fb_tr) > 0:
                result["fallback"] = etree.QName(fb_tr[0]).localname

    # Check for standard p:transition
    tr = sld.find(f"{{{P_NS}}}transition")
    if tr is not None:
        result["has_transition"] = True
        result["spd"] = tr.get("spd")
        if len(tr) > 0:
            result["fallback"] = etree.QName(tr[0]).localname

    return result


def validate_slide_ooxml(slide: Any) -> Tuple[bool, List[str]]:
    """
    Perform a complete OOXML schema validation of the slide transition and element order.
    Returns (is_valid, list_of_errors).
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

    # Verify transition
    alt_contents = sld.findall(f"{{{MC_NS}}}AlternateContent")
    tr_elements = sld.findall(f"{{{P_NS}}}transition")

    if not alt_contents and not tr_elements:
        errors.append("Slide is missing transition element (<p:transition> or <mc:AlternateContent>)")

    for alt in alt_contents:
        choices = alt.findall(f"{{{MC_NS}}}Choice")
        if not choices:
            errors.append("<mc:AlternateContent> is missing <mc:Choice>")
        else:
            for ch in choices:
                req = ch.get("Requires", "")
                if "p159" not in req:
                    errors.append(f"<mc:Choice> Requires attribute '{req}' does not contain 'p159'")
                morphs = ch.findall(f".//{{{P159_NS}}}morph")
                if not morphs:
                    errors.append("<mc:Choice> does not contain <p159:morph>")

        fallbacks = alt.findall(f"{{{MC_NS}}}Fallback")
        if not fallbacks:
            errors.append("<mc:AlternateContent> is missing <mc:Fallback>")

    return (len(errors) == 0, errors)
