"""
cinema_ooxml_motion.py
Kinetic OOXML Animation Choreographer for Track B (SkillUp Cinema Edition).

Key Responsibilities & Guarantees:
1. 100% Native ECMA-376 <p:animMotion origin="layout" path="M 0 0.024 L 0 0" ptsTypes="" rAng="0"/>
   Eliminates all non-standard string formulas (e.g. '#ppt_y+0.024') for full compatibility
   across Microsoft PowerPoint (365/2021) and WPS Presentation.
2. Kinetic zoom_pop effect:
   Simultaneous scale from 0.95 to 1.0 (<p:animScale> from 95000 to 100000) and fade in.
3. Directional kinetic motions:
   fly_right (-0.048 -> 0) and fly_left (+0.048 -> 0) for pipeline cards and process arrows.
4. Correct <p:bldLst> bindings with animBg="1" on every animated spid:
   Prevents background flicker / flashing of shape fills in WPS Presentation.
5. Click budget balancer:
   Auto-cascade on slide entry (auto_items) with staggered delays, and 1 to 2 balanced
   interactive click steps (click_steps), strictly enforcing <= 2 clicks per slide.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Any, Iterable, List, Optional, Sequence, Tuple, Union
from lxml import etree

P_NS = "http://schemas.openxmlformats.org/presentationml/2006/main"
A_NS = "http://schemas.openxmlformats.org/drawingml/2006/main"
R_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
MC_NS = "http://schemas.openxmlformats.org/markup-compatibility/2006"
P159_NS = "http://schemas.microsoft.com/office/powerpoint/2015/09/main"

NSMAP = {
    "p": P_NS,
    "a": A_NS,
    "r": R_NS,
    "mc": MC_NS,
    "p159": P159_NS,
}


@dataclass
class CinemaMotionItem:
    """Specification of a kinetic entrance animation item."""
    shape: Any
    effect: str = "float_up"
    delay_ms: int = 0
    dur_ms: int = 360


def _resolve_spids(sh: Any) -> list[int]:
    """Extract integer shape IDs (spid) from shape object or sequence."""
    if sh is None:
        return []
    if isinstance(sh, int):
        return [sh]
    if isinstance(sh, str) and sh.isdigit():
        return [int(sh)]
    if hasattr(sh, "shape_id"):
        return [int(sh.shape_id)]
    if hasattr(sh, "id"):
        try:
            return [int(sh.id)]
        except (ValueError, TypeError):
            pass
    if isinstance(sh, (list, tuple)):
        spids = []
        for item in sh:
            spids.extend(_resolve_spids(item))
        return spids
    return []


def _parse_item(item: Any) -> tuple[Any, str, int, int]:
    """
    Parse motion item specification into (shape, effect, delay_ms, dur_ms).
    Supports CinemaMotionItem, tuples (shape, effect), (shape, effect, delay),
    (shape, effect, delay, dur), or dicts.
    """
    if isinstance(item, CinemaMotionItem):
        return item.shape, item.effect, item.delay_ms, item.dur_ms
    if isinstance(item, dict):
        return (
            item.get("shape"),
            item.get("effect", "float_up"),
            item.get("delay_ms", item.get("delay", 0)),
            item.get("dur_ms", item.get("dur", 360)),
        )
    if isinstance(item, (list, tuple)):
        if len(item) == 2:
            return item[0], item[1], 0, 360
        elif len(item) == 3:
            return item[0], item[1], int(item[2]), 360
        elif len(item) >= 4:
            return item[0], item[1], int(item[2]), int(item[3])
    # Fallback single shape
    return item, "float_up", 0, 360


def _build_effect_xml(
    id_gen,
    spid: int,
    effect: str,
    node_type: str,
    delay_ms: int,
    dur_ms: int = 360,
) -> str:
    """
    Build a valid ECMA-376 2-level wrapper + effect <p:par> for a single shape.

    Effects:
      - 'float_up': Native <p:animMotion origin="layout" path="M 0 0.024 L 0 0" ptsTypes="" rAng="0"/> + fade
      - 'zoom_pop': Native <p:animScale> 0.95 -> 1.0 (95000 -> 100000) + fade
      - 'fly_right': Native <p:animMotion origin="layout" path="M -0.048 0 L 0 0" ptsTypes="" rAng="0"/> + fade
      - 'fly_left': Native <p:animMotion origin="layout" path="M 0.048 0 L 0 0" ptsTypes="" rAng="0"/> + fade
      - 'fly_up': Native <p:animMotion origin="layout" path="M 0 0.048 L 0 0" ptsTypes="" rAng="0"/> + fade
      - 'fly_down': Native <p:animMotion origin="layout" path="M 0 -0.048 L 0 0" ptsTypes="" rAng="0"/> + fade
      - 'wipe_right', 'wipe_left', 'wipe_down', 'wipe_up': Clean directional wipes
      - 'fade': Pure fade in
    """
    id_wrap = id_gen()
    id_eff_ctn = id_gen()
    id_set = id_gen()
    id_anim_eff = id_gen()

    # Parse optional magnitude suffix e.g. 'float_up:0.036' or 'fly_right:0.06'
    eff_base = effect
    eff_param = None
    if ":" in effect:
        parts = effect.split(":", 1)
        eff_base = parts[0].strip()
        try:
            eff_param = float(parts[1].strip())
        except ValueError:
            eff_param = None

    motion_xml = ""

    if eff_base == "float_up":
        preset_id, preset_sub = 42, 4
        filt = "fade"
        dur_ms = max(dur_ms, 300)
        dy = eff_param if eff_param is not None else 0.024
        id_motion = id_gen()
        # ECMA-376 Native animMotion (no string formula '#ppt_y+0.024')
        motion_xml = f"""
        <p:animMotion origin="layout" path="M 0 {dy:.4f} L 0 0" ptsTypes="" rAng="0" pathEditMode="relative">
          <p:cBhvr>
            <p:cTn id="{id_motion}" dur="{dur_ms}" fill="hold" decel="75000"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
        </p:animMotion>"""

    elif eff_base == "zoom_pop":
        preset_id, preset_sub = 53, 16
        filt = "fade"
        dur_ms = max(dur_ms, 320)
        # 0.95 -> 1.0 (95000 -> 100000 in per mille of %)
        scale_pct = int(round(eff_param * 100000)) if (eff_param is not None and eff_param < 1.0) else 95000
        id_scale = id_gen()
        motion_xml = f"""
        <p:animScale>
          <p:cBhvr>
            <p:cTn id="{id_scale}" dur="{dur_ms}" fill="hold" decel="75000"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
          <p:from x="{scale_pct}" y="{scale_pct}"/>
          <p:to x="100000" y="100000"/>
        </p:animScale>"""

    elif eff_base == "fly_left":
        preset_id, preset_sub = 2, 8
        filt = "fade"
        dur_ms = max(dur_ms, 320)
        dx = eff_param if eff_param is not None else 0.048
        id_motion = id_gen()
        # Starts from right (+dx) and settles at original position (0)
        motion_xml = f"""
        <p:animMotion origin="layout" path="M {dx:.4f} 0 L 0 0" ptsTypes="" rAng="0" pathEditMode="relative">
          <p:cBhvr>
            <p:cTn id="{id_motion}" dur="{dur_ms}" fill="hold" decel="80000"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
        </p:animMotion>"""

    elif eff_base == "fly_right":
        preset_id, preset_sub = 2, 2
        filt = "fade"
        dur_ms = max(dur_ms, 320)
        dx = eff_param if eff_param is not None else 0.048
        id_motion = id_gen()
        # Starts from left (-dx) and settles at original position (0)
        motion_xml = f"""
        <p:animMotion origin="layout" path="M -{dx:.4f} 0 L 0 0" ptsTypes="" rAng="0" pathEditMode="relative">
          <p:cBhvr>
            <p:cTn id="{id_motion}" dur="{dur_ms}" fill="hold" decel="80000"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
        </p:animMotion>"""

    elif eff_base == "fly_up":
        preset_id, preset_sub = 2, 4
        filt = "fade"
        dur_ms = max(dur_ms, 320)
        dy = eff_param if eff_param is not None else 0.048
        id_motion = id_gen()
        motion_xml = f"""
        <p:animMotion origin="layout" path="M 0 {dy:.4f} L 0 0" ptsTypes="" rAng="0" pathEditMode="relative">
          <p:cBhvr>
            <p:cTn id="{id_motion}" dur="{dur_ms}" fill="hold" decel="80000"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
        </p:animMotion>"""

    elif eff_base == "fly_down":
        preset_id, preset_sub = 2, 1
        filt = "fade"
        dur_ms = max(dur_ms, 320)
        dy = eff_param if eff_param is not None else 0.048
        id_motion = id_gen()
        motion_xml = f"""
        <p:animMotion origin="layout" path="M 0 -{dy:.4f} L 0 0" ptsTypes="" rAng="0" pathEditMode="relative">
          <p:cBhvr>
            <p:cTn id="{id_motion}" dur="{dur_ms}" fill="hold" decel="80000"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
        </p:animMotion>"""

    elif eff_base == "wipe_right":
        preset_id, preset_sub = 22, 8
        filt = "wipe(right)"
        dur_ms = max(dur_ms, 260)

    elif eff_base == "wipe_left":
        preset_id, preset_sub = 22, 2
        filt = "wipe(left)"
        dur_ms = max(dur_ms, 260)

    elif eff_base == "wipe_down":
        preset_id, preset_sub = 22, 4
        filt = "wipe(down)"
        dur_ms = max(dur_ms, 260)

    elif eff_base == "wipe_up":
        preset_id, preset_sub = 22, 1
        filt = "wipe(up)"
        dur_ms = max(dur_ms, 260)

    else:  # 'fade' and generic fallback
        preset_id, preset_sub = 10, 0
        filt = "fade"
        dur_ms = max(dur_ms, 280)

    return f"""
    <p:par>
      <p:cTn id="{id_wrap}" fill="hold">
        <p:stCondLst><p:cond delay="{delay_ms}"/></p:stCondLst>
        <p:childTnLst>
          <p:par>
            <p:cTn id="{id_eff_ctn}" presetID="{preset_id}" presetClass="entr" presetSubtype="{preset_sub}" fill="hold" grpId="0" nodeType="{node_type}">
              <p:stCondLst><p:cond delay="0"/></p:stCondLst>
              <p:childTnLst>
                <p:set>
                  <p:cBhvr>
                    <p:cTn id="{id_set}" dur="1" fill="hold">
                      <p:stCondLst><p:cond delay="0"/></p:stCondLst>
                    </p:cTn>
                    <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
                    <p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst>
                  </p:cBhvr>
                  <p:to><p:strVal val="visible"/></p:to>
                </p:set>
                <p:animEffect transition="in" filter="{filt}">
                  <p:cBhvr>
                    <p:cTn id="{id_anim_eff}" dur="{dur_ms}"/>
                    <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
                  </p:cBhvr>
                </p:animEffect>
                {motion_xml}
              </p:childTnLst>
            </p:cTn>
          </p:par>
        </p:childTnLst>
      </p:cTn>
    </p:par>"""


def _insert_timing_in_order(sld: etree._Element, timing_el: etree._Element) -> None:
    """
    Insert <p:timing> into <p:sld> respecting strict ECMA-376 schema order:
    (cSld, clrMapOvr?, transition?, timing?, extLst?)
    Also handles <mc:AlternateContent> wrapping <p:transition>.
    """
    ext_el = sld.find(f"{{{P_NS}}}extLst")
    if ext_el is not None:
        idx = list(sld).index(ext_el)
        sld.insert(idx, timing_el)
        return

    # If extLst is absent, insert after mc:AlternateContent or p:transition if present
    alt_el = sld.find(f"{{{MC_NS}}}AlternateContent")
    if alt_el is not None:
        idx = list(sld).index(alt_el) + 1
        sld.insert(idx, timing_el)
        return

    tr_el = sld.find(f"{{{P_NS}}}transition")
    if tr_el is not None:
        idx = list(sld).index(tr_el) + 1
        sld.insert(idx, timing_el)
        return

    # Default fallback: append to slide element
    sld.append(timing_el)


def balance_click_steps(
    click_steps: Optional[Sequence[Sequence[Any]]],
    max_clicks: int = 2,
) -> list[list[Any]]:
    """
    Enforce click budget: ensure number of interactive clicks per slide is <= max_clicks (1-2).
    If click_steps exceeds max_clicks, merge excess steps into the last allowed click step
    with appropriate delay offsets.
    """
    if not click_steps:
        return []

    clean_steps: list[list[Any]] = []
    for step in click_steps:
        if step:
            clean_steps.append(list(step))

    if len(clean_steps) <= max_clicks:
        return clean_steps

    # Merge excess steps into step index (max_clicks - 1)
    target_idx = max_clicks - 1
    result = clean_steps[:max_clicks]

    max_delay = 0
    for item in result[target_idx]:
        _, _, dly, _ = _parse_item(item)
        if dly > max_delay:
            max_delay = dly

    offset = max_delay + 120
    for excess_step in clean_steps[max_clicks:]:
        for item in excess_step:
            sh, eff, dly, dur = _parse_item(item)
            result[target_idx].append(CinemaMotionItem(sh, eff, dly + offset, dur))
        offset += 160

    return result


def apply_cinema_animations(
    slide: Any,
    auto_items: Optional[Sequence[Any]] = None,
    click_steps: Optional[Sequence[Sequence[Any]]] = None,
    max_clicks: int = 2,
) -> None:
    """
    Apply kinetic cinema entrance animations to a slide.

    Parameters:
      - slide: python-pptx Slide object or slide XML element.
      - auto_items: list of items playing automatically upon slide entrance.
                    Each item: (shape, effect, delay_ms) or CinemaMotionItem.
      - click_steps: list of lists for click interactions:
                     [ [(shape, effect, delay_ms), ...], ... ]
                     Strictly capped at max_clicks (default 2).
      - max_clicks: maximum interactive click steps (default 2).
    """
    sld = slide._element if hasattr(slide, "_element") else slide

    # Remove any existing timing element to guarantee clean state
    old_timing = sld.find(f"{{{P_NS}}}timing")
    if old_timing is not None:
        sld.remove(old_timing)

    counter = [2]

    def next_id() -> int:
        counter[0] += 1
        return counter[0]

    seq_children: list[str] = []
    seen_spids: list[int] = []
    seen_set: set[int] = set()

    def reg_spid(sh: Any) -> list[int]:
        sids = _resolve_spids(sh)
        registered = []
        for sid in sids:
            if sid not in seen_set:
                seen_set.add(sid)
                seen_spids.append(sid)
            registered.append(sid)
        return registered

    # 1. Auto items (played automatically on slide transition end)
    if auto_items:
        auto_step_id = next_id()
        inner: list[str] = []
        item_counter = 0

        for item in auto_items:
            if item is None:
                continue
            sh, eff, dly, dur = _parse_item(item)
            sids = reg_spid(sh)
            for sid in sids:
                ntype = "afterEffect" if item_counter == 0 else "withEffect"
                inner.append(_build_effect_xml(next_id, sid, eff, ntype, dly, dur))
                item_counter += 1

        if inner:
            seq_children.append(f"""
            <p:par>
              <p:cTn id="{auto_step_id}" fill="hold">
                <p:stCondLst><p:cond delay="0"/></p:stCondLst>
                <p:childTnLst>{''.join(inner)}</p:childTnLst>
              </p:cTn>
            </p:par>""")

    # 2. Interactive Click steps (capped at max_clicks)
    balanced_clicks = balance_click_steps(click_steps, max_clicks=max_clicks)

    for step in balanced_clicks:
        if not step:
            continue
        step_id = next_id()
        inner: list[str] = []
        step_counter = 0

        for item in step:
            if item is None:
                continue
            sh, eff, dly, dur = _parse_item(item)
            sids = reg_spid(sh)
            for sid in sids:
                ntype = "clickEffect" if step_counter == 0 else "withEffect"
                inner.append(_build_effect_xml(next_id, sid, eff, ntype, dly, dur))
                step_counter += 1

        if inner:
            seq_children.append(f"""
            <p:par>
              <p:cTn id="{step_id}" fill="hold">
                <p:stCondLst><p:cond delay="indefinite"/></p:stCondLst>
                <p:childTnLst>{''.join(inner)}</p:childTnLst>
              </p:cTn>
            </p:par>""")

    if not seq_children:
        return

    # Critical ECMA-376 binding for WPS Presentation & PowerPoint:
    # animBg="1" prevents shape background flash/blink before animation triggers
    bld_xml = "".join(f'<p:bldP spid="{sid}" grpId="0" animBg="1"/>' for sid in seen_spids)

    timing_xml = f"""
    <p:timing xmlns:p="{P_NS}">
      <p:tnLst>
        <p:par>
          <p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot">
            <p:childTnLst>
              <p:seq concurrent="1" nextAc="seek">
                <p:cTn id="2" dur="indefinite" nodeType="mainSeq">
                  <p:childTnLst>
                    {''.join(seq_children)}
                  </p:childTnLst>
                </p:cTn>
                <p:prevCondLst>
                  <p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond>
                </p:prevCondLst>
                <p:nextCondLst>
                  <p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond>
                </p:nextCondLst>
              </p:seq>
            </p:childTnLst>
          </p:cTn>
        </p:par>
      </p:tnLst>
      <p:bldLst>
        {bld_xml}
      </p:bldLst>
    </p:timing>"""

    timing_el = etree.fromstring(timing_xml.strip())
    _insert_timing_in_order(sld, timing_el)


# Backward compatibility alias
apply_hybrid_animations = apply_cinema_animations


# ==============================================================================
# CINEMA MOTION STAGGER & CHOREOGRAPHY HELPERS
# ==============================================================================

def stagger(
    shapes: Sequence[Any],
    effect: str = "float_up",
    start_delay: int = 0,
    step_delay: int = 60,
    dur_ms: int = 360,
) -> list[CinemaMotionItem]:
    """
    Produce a cascade of kinetic motion items with uniform delay step.
    Ideal for cards, metrics, or bullet points.
    """
    items = []
    for i, sh in enumerate(shapes):
        if sh is None:
            continue
        delay = start_delay + i * step_delay
        items.append(CinemaMotionItem(sh, effect, delay, dur_ms))
    return items


def motion_item(shape: Any, effect: str = "float_up", delay_ms: int = 0, dur_ms: int = 360) -> CinemaMotionItem:
    """Convenience constructor for a kinetic motion item."""
    return CinemaMotionItem(shape=shape, effect=effect, delay_ms=delay_ms, dur_ms=dur_ms)


def validate_motion_xml(slide: Any) -> dict[str, Any]:
    """
    Validate the timing XML structure of a slide for:
    - Well-formed ECMA-376 timing structure
    - Unique cTn@id with 0 duplicates
    - Presence of <p:bldLst> with animBg="1"
    - Presence of native <p:animMotion> without non-standard formulas
    - Valid zoom_pop scale values (95000 -> 100000)
    - Valid insertion order in CT_Slide
    """
    sld = slide._element if hasattr(slide, "_element") else slide
    timing_el = sld.find(f"{{{P_NS}}}timing")
    if timing_el is None:
        return {"has_timing": False, "valid": True, "issues": []}

    issues: list[str] = []

    # 1. Check order in parent
    children = list(sld)
    timing_idx = children.index(timing_el)
    ext_el = sld.find(f"{{{P_NS}}}extLst")
    if ext_el is not None and timing_idx > children.index(ext_el):
        issues.append("timing must precede extLst in CT_Slide")

    # 2. Check unique cTn IDs
    ctn_ids = [ctn.get("id") for ctn in timing_el.iter(f"{{{P_NS}}}cTn")]
    dups = [cid for cid in ctn_ids if ctn_ids.count(cid) > 1]
    if dups:
        issues.append(f"Duplicate cTn IDs found: {set(dups)}")

    # 3. Check bldLst animBg="1"
    bld_lst = timing_el.find(f"{{{P_NS}}}bldLst")
    bld_p_count = 0
    if bld_lst is not None:
        for bld in bld_lst.iter(f"{{{P_NS}}}bldP"):
            bld_p_count += 1
            if bld.get("animBg") != "1":
                issues.append(f"bldP spid={bld.get('spid')} missing animBg='1'")
    else:
        issues.append("Missing <p:bldLst> in <p:timing>")

    # 4. Check for legacy formula #ppt_y
    timing_str = etree.tostring(timing_el, encoding="unicode")
    if "#ppt_y" in timing_str:
        issues.append("Found legacy string formula '#ppt_y', should use native animMotion")

    # 5. Check animScale from zoom_pop
    for scale in timing_el.iter(f"{{{P_NS}}}animScale"):
        from_el = scale.find(f"{{{P_NS}}}from")
        to_el = scale.find(f"{{{P_NS}}}to")
        if from_el is not None and from_el.get("x") == "95000":
            if to_el is None or to_el.get("x") != "100000":
                issues.append("zoom_pop scale target should be 100000")

    return {
        "has_timing": True,
        "valid": len(issues) == 0,
        "ctn_count": len(ctn_ids),
        "bld_count": bld_p_count,
        "issues": issues,
    }
