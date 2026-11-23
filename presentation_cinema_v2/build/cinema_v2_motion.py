"""
cinema_v2_motion.py
Kinetic OOXML Animation Choreographer for Track B (SkillUp Cinema Edition v2).

Key Responsibilities & Guarantees for v2:
1. Strict ECMA-376 OOXML Schema (Synchronized with presentation/SkillUp_Presentation.pptx):
   - Every effect has required <p:cBhvr> wrapping <p:cTn> and <p:tgtEl>.
   - Unique sequential integer IDs on all <p:cTn> nodes (0 duplicates).
   - <p:bldLst> contains <p:bldP spid="{sid}" grpId="0" animBg="1"/> for all animated shapes,
     eliminating background flicker/flash in WPS Presentation and Microsoft PowerPoint.
   - Exact element ordering in CT_Slide:
     cSld -> clrMapOvr -> transition / mc:AlternateContent -> timing -> extLst.
2. Auto-Choreography Engine (auto_choreograph_slide):
   - Automatically inspects slide shapes, classifies them into semantic roles,
     and choreographs cinematic entrance cascades.
   - CRITICAL MORPH INTEGRATION: All Morph-participating shapes are STRICTLY EXCLUDED
     from entrance animations, preventing interference with PowerPoint's native Morph transition.
3. Native Motion & Effects:
   - float_up: native <p:animMotion path="M 0 0.0240 L 0 0"/> + fade
   - zoom_pop: native <p:animScale> 95000 -> 100000 + fade
   - fly_right / fly_left: directional motion vectors with ease-out decel
   - packet_flight / stream_packets: native trajectory motion along connectors
   - node_pulse: emphasis pulse via <p:animScale autoRev="1"> (100% -> 108% -> 100%)
4. Click Budget Balancer:
   - Auto-entrance for background & scene structure.
   - 1 to 2 interactive click steps for bottom KPI cards and key takeaways.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Any, Iterable, List, Optional, Sequence, Set, Tuple, Union
from lxml import etree

P_NS = "http://schemas.openxmlformats.org/presentationml/2006/main"
A_NS = "http://schemas.openxmlformats.org/drawingml/2006/main"
R_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
MC_NS = "http://schemas.openxmlformats.org/markup-compatibility/2006"
P159_NS = "http://schemas.microsoft.com/office/powerpoint/2015/09/main"

# Compatibility aliases
NS_P = P_NS
NS_A = A_NS

NSMAP = {
    "p": P_NS,
    "a": A_NS,
    "r": R_NS,
    "mc": MC_NS,
    "p159": P159_NS,
}

SLIDE_W = 13.333
SLIDE_H = 7.5

# Persistent cross-slide Morph entities that must NOT receive entrance animations
PERSISTENT_MORPH_PREFIXES = (
    "!!logo_skill",
    "!!logo_up",
    "!!act_badge",
    "!!kpi_card",
    "!!cta_banner",
    "!!hub_core",
    "!!node_user",
    "!!node_peer",
    "!!node_webrtc",
    "!!bus_link",
    "!!beacon",
    "!!s06_cab_frame",
    "!!s08_stun_chip",
    "!!morph_",
)


@dataclass
class CinemaV2MotionItem:
    """Specification of a kinetic animation item in Cinema v2."""
    shape: Any
    effect: str = "float_up"
    delay_ms: int = 0
    dur_ms: int = 360
    param: Any = None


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


def _parse_item(item: Any) -> tuple[Any, str, int, int, Any]:
    """
    Parse motion item specification into (shape, effect, delay_ms, dur_ms, param).
    """
    if isinstance(item, CinemaV2MotionItem):
        return item.shape, item.effect, item.delay_ms, item.dur_ms, item.param
    if isinstance(item, dict):
        return (
            item.get("shape"),
            item.get("effect", "float_up"),
            item.get("delay_ms", item.get("delay", 0)),
            item.get("dur_ms", item.get("dur", 360)),
            item.get("param", None),
        )
    if isinstance(item, (list, tuple)):
        if len(item) == 2:
            return item[0], item[1], 0, 360, None
        elif len(item) == 3:
            return item[0], item[1], int(item[2]), 360, None
        elif len(item) == 4:
            return item[0], item[1], int(item[2]), int(item[3]), None
        elif len(item) >= 5:
            return item[0], item[1], int(item[2]), int(item[3]), item[4]
    return item, "float_up", 0, 360, None


def _build_effect_xml(
    id_gen,
    spid: int,
    effect: str,
    node_type: str,
    delay_ms: int,
    dur_ms: int = 360,
    param: Any = None,
) -> str:
    """
    Build a valid ECMA-376 2-level wrapper + effect <p:par> for a single shape.
    Strictly synchronised with presentation/SkillUp_Presentation.pptx scheme.
    """
    id_wrap = id_gen()
    id_eff_ctn = id_gen()
    id_set = id_gen()
    id_anim_eff = id_gen()

    eff_base = effect
    eff_param = None
    if ":" in effect:
        parts = effect.split(":", 1)
        eff_base = parts[0].strip()
        try:
            eff_param = float(parts[1].strip())
        except ValueError:
            eff_param = None

    if param is not None and eff_param is None and isinstance(param, (int, float)):
        eff_param = float(param)

    motion_xml = ""
    is_emphasis = False

    # 1. Packet Flight Motion (moves from 0,0 to dx,dy or along vector)
    if eff_base in ("packet_flight", "packet", "flow"):
        preset_id, preset_sub = 2, 0
        filt = "fade"
        dur_ms = max(dur_ms, 400)
        id_motion = id_gen()

        dx, dy = 0.08, 0.0
        if isinstance(param, (list, tuple)) and len(param) >= 2:
            dx, dy = float(param[0]), float(param[1])
        elif eff_param is not None:
            dx = eff_param

        motion_xml = f"""
        <p:animMotion origin="layout" path="M 0 0 L {dx:.4f} {dy:.4f}" ptsTypes="" rAng="0" pathEditMode="relative">
          <p:cBhvr>
            <p:cTn id="{id_motion}" dur="{dur_ms}" fill="hold" decel="60000" accel="40000"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
        </p:animMotion>"""

    # 2. Node Pulsation (heartbeat pulse: 100% -> 108% -> 100% via autoRev="1")
    elif eff_base in ("node_pulse", "pulse", "beacon_blink"):
        is_emphasis = True
        preset_id, preset_sub = 13, 0  # Grow/Shrink emphasis preset
        dur_ms = max(dur_ms, 450)
        id_scale = id_gen()
        pulse_pct = int(round(eff_param * 100000)) if (eff_param is not None and eff_param > 1.0) else 108000

        motion_xml = f"""
        <p:animScale>
          <p:cBhvr>
            <p:cTn id="{id_scale}" dur="{dur_ms}" fill="hold" autoRev="1"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
          <p:from x="100000" y="100000"/>
          <p:to x="{pulse_pct}" y="{pulse_pct}"/>
        </p:animScale>"""

    # 3. Standard Kinetic Entrance: float_up (path M 0 0.0240 L 0 0)
    elif eff_base == "float_up":
        preset_id, preset_sub = 42, 4
        filt = "fade"
        dur_ms = max(dur_ms, 300)
        dy = eff_param if eff_param is not None else 0.024
        id_motion = id_gen()
        motion_xml = f"""
        <p:animMotion origin="layout" path="M 0 {dy:.4f} L 0 0" ptsTypes="" rAng="0" pathEditMode="relative">
          <p:cBhvr>
            <p:cTn id="{id_motion}" dur="{dur_ms}" fill="hold" decel="75000"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
        </p:animMotion>"""

    # 4. Kinetic Entrance: zoom_pop (95% -> 100% with fade)
    elif eff_base == "zoom_pop":
        preset_id, preset_sub = 53, 16
        filt = "fade"
        dur_ms = max(dur_ms, 320)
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

    # 5. Directional Motions: fly_right, fly_left, fly_up, fly_down
    elif eff_base == "fly_left":
        preset_id, preset_sub = 2, 8
        filt = "fade"
        dur_ms = max(dur_ms, 320)
        dx = eff_param if eff_param is not None else 0.048
        id_motion = id_gen()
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

    # 6. Wipes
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

    # 7. Default Fade
    else:
        preset_id, preset_sub = 10, 0
        filt = "fade"
        dur_ms = max(dur_ms, 280)

    preset_class = "emph" if is_emphasis else "entr"

    visibility_set_xml = ""
    if not is_emphasis:
        visibility_set_xml = f"""
        <p:set>
          <p:cBhvr>
            <p:cTn id="{id_set}" dur="1" fill="hold">
              <p:stCondLst><p:cond delay="0"/></p:stCondLst>
            </p:cTn>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
            <p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst>
          </p:cBhvr>
          <p:to><p:strVal val="visible"/></p:to>
        </p:set>"""

    fade_xml = ""
    if not is_emphasis:
        fade_xml = f"""
        <p:animEffect transition="in" filter="{filt}">
          <p:cBhvr>
            <p:cTn id="{id_anim_eff}" dur="{dur_ms}"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
        </p:animEffect>"""

    return f"""
    <p:par>
      <p:cTn id="{id_wrap}" fill="hold">
        <p:stCondLst><p:cond delay="{delay_ms}"/></p:stCondLst>
        <p:childTnLst>
          <p:par>
            <p:cTn id="{id_eff_ctn}" presetID="{preset_id}" presetClass="{preset_class}" presetSubtype="{preset_sub}" fill="hold" grpId="0" nodeType="{node_type}">
              <p:stCondLst><p:cond delay="0"/></p:stCondLst>
              <p:childTnLst>
                {visibility_set_xml}
                {fade_xml}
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
    """
    old_timing = sld.find(f"{{{P_NS}}}timing")
    if old_timing is not None:
        sld.remove(old_timing)

    ext_el = sld.find(f"{{{P_NS}}}extLst")
    if ext_el is not None:
        idx = list(sld).index(ext_el)
        sld.insert(idx, timing_el)
        return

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

    sld.append(timing_el)


def balance_click_steps(
    click_steps: Optional[Sequence[Sequence[Any]]],
    max_clicks: int = 2,
) -> list[list[Any]]:
    """
    Enforce click budget: ensure number of interactive clicks per slide is <= max_clicks (1-2).
    """
    if not click_steps:
        return []

    clean_steps: list[list[Any]] = []
    for step in click_steps:
        if step:
            clean_steps.append(list(step))

    if len(clean_steps) <= max_clicks:
        return clean_steps

    target_idx = max_clicks - 1
    result = clean_steps[:max_clicks]

    max_delay = 0
    for item in result[target_idx]:
        _, _, dly, _, _ = _parse_item(item)
        if dly > max_delay:
            max_delay = dly

    offset = max_delay + 120
    for excess_step in clean_steps[max_clicks:]:
        for item in excess_step:
            sh, eff, dly, dur, param = _parse_item(item)
            result[target_idx].append(CinemaV2MotionItem(sh, eff, dly + offset, dur, param))
        offset += 160

    return result


def apply_cinema_animations(
    slide: Any,
    auto_items: Optional[Sequence[Any]] = None,
    click_steps: Optional[Sequence[Sequence[Any]]] = None,
    max_clicks: int = 2,
) -> None:
    """
    Apply Cinema v2 kinetic animations to a slide.
    Strictly synchronised with presentation/SkillUp_Presentation.pptx scheme.
    """
    sld = slide._element if hasattr(slide, "_element") else slide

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
            sh, eff, dly, dur, param = _parse_item(item)
            sids = reg_spid(sh)
            for sid in sids:
                ntype = "afterEffect" if item_counter == 0 else "withEffect"
                inner.append(_build_effect_xml(next_id, sid, eff, ntype, dly, dur, param))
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
            sh, eff, dly, dur, param = _parse_item(item)
            sids = reg_spid(sh)
            for sid in sids:
                ntype = "clickEffect" if step_counter == 0 else "withEffect"
                inner.append(_build_effect_xml(next_id, sid, eff, ntype, dly, dur, param))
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
# AUTO-CHOREOGRAPHY ENGINE
# ==============================================================================

def auto_choreograph_slide(
    slide: Any,
    morph_spids: Optional[Union[Iterable[Any], Set[int]]] = None,
    slide_idx: Optional[int] = None,
    click_budget: int = 1,
    force: bool = False,
) -> None:
    """
    Automatically choreograph kinetic entrance animations for non-morph shapes on a slide.

    Rules:
      1. Morph-participating shapes are STRICTLY EXCLUDED from entrance animations
         to prevent interfering with native PowerPoint OOXML Morph transitions.
      2. If morph_spids is provided, any shape with spid or name in morph_spids is excluded.
         If morph_spids is None, persistent cross-slide morph shapes
         (e.g. !!hub_core, !!node_user, !!node_peer, !!kpi_card_*, !!bus_link, !!beacon_*)
         are automatically detected and excluded.
      3. Non-morph shapes are structured into:
         - Auto items (headers, telemetry chips, structural boxes, connectors)
           with staggered cinema timing (0ms, 40ms, 80ms, 120ms...).
         - Interactive Click steps (KPI cards, detailed bullet cards, takeaway badges)
           capped at click_budget (<= 2 clicks).
      4. Injects valid ECMA-376 <p:timing> with unique cTn IDs and <p:bldLst animBg="1">.
    """
    sld = slide._element if hasattr(slide, "_element") else slide

    # If timing already exists and force is False, keep existing choreography
    if not force and sld.find(f"{{{P_NS}}}timing") is not None:
        return

    # Determine slide index if not provided
    if slide_idx is None:
        try:
            # Try finding slide index in presentation
            prs = slide.part.package.presentation_part.presentation
            slide_idx = list(prs.slides).index(slide) + 1
        except Exception:
            slide_idx = 2

    # Collect morph shape IDs and names to exclude
    morph_id_set: set[int] = set()
    morph_name_set: set[str] = set()

    if morph_spids is not None:
        for item in morph_spids:
            if isinstance(item, int):
                morph_id_set.add(item)
            elif isinstance(item, str):
                if item.isdigit():
                    morph_id_set.add(int(item))
                else:
                    morph_name_set.add(item)
            elif hasattr(item, "shape_id"):
                morph_id_set.add(int(item.shape_id))
            elif hasattr(item, "name"):
                morph_name_set.add(item.name)

    # Inspect all shapes on the slide
    auto_items: list[Any] = []
    click1_items: list[Any] = []
    click2_items: list[Any] = []

    chips_stagger = 60
    content_stagger = 80
    conn_stagger = 120

    for sh in slide.shapes:
        spid = int(sh.shape_id)
        name = getattr(sh, "name", "")

        # Check if shape is a morph shape
        is_morph = (spid in morph_id_set) or (name in morph_name_set)

        # Automatic detection of persistent morph shapes on slides 2..16
        if not is_morph and slide_idx > 1:
            for pfx in PERSISTENT_MORPH_PREFIXES:
                if name.startswith(pfx):
                    is_morph = True
                    break

        # EXCLUDE morph shapes from entrance animations on slides 2..16
        if is_morph:
            continue

        # Extract geometry coordinates in inches
        x = getattr(sh, "left", 0) / 914400.0 if hasattr(sh, "left") else 0.0
        y = getattr(sh, "top", 0) / 914400.0 if hasattr(sh, "top") else 0.0
        w = getattr(sh, "width", 0) / 914400.0 if hasattr(sh, "width") else 0.0
        h = getattr(sh, "height", 0) / 914400.0 if hasattr(sh, "height") else 0.0

        lname = name.lower()

        # 1. Header elements (y < 1.30)
        if y < 1.30:
            if "hud_act" in lname or "act_pill" in lname or "tag" in lname:
                auto_items.append((sh, "fade", 0))
            elif "title" in lname or "header" in lname:
                auto_items.append((sh, "fly_right", 40))
            else:
                auto_items.append((sh, "fade", 20))
            continue

        # 2. Telemetry status chips (1.30 <= y <= 1.80, small height)
        if 1.30 <= y <= 1.80 and h <= 0.45:
            auto_items.append((sh, "zoom_pop", chips_stagger))
            chips_stagger += 40
            continue

        # 3. Bottom KPI cards / Takeaways (y >= 5.40)
        if y >= 5.40:
            if click_budget >= 1:
                click1_items.append((sh, "float_up", len(click1_items) * 60))
            else:
                auto_items.append((sh, "float_up", 220 + len(click1_items) * 60))
            continue

        # 4. Connectors / Lines / Streams
        if "link" in lname or "connector" in lname or "pkt" in lname or "stream" in lname or "line" in lname:
            auto_items.append((sh, "fade", conn_stagger))
            conn_stagger += 30
            continue

        # 5. Content Cards / Nodes / Mockups
        if x < 4.5:
            auto_items.append((sh, "fly_right", content_stagger))
        elif x > 8.5:
            auto_items.append((sh, "fly_left", content_stagger))
        else:
            auto_items.append((sh, "zoom_pop", content_stagger))
        content_stagger += 50

    click_steps: list[list[Any]] = []
    if click1_items:
        click_steps.append(click1_items)
    if click2_items:
        click_steps.append(click2_items)

    apply_cinema_animations(slide, auto_items=auto_items, click_steps=click_steps, max_clicks=max(1, click_budget))


# ==============================================================================
# CONVENIENT SCENE ANIMATION ORCHESTRATOR
# ==============================================================================

def auto_animate_scene(
    slide: Any,
    auto_shapes: Optional[Sequence[Any]] = None,
    click1_shapes: Optional[Sequence[Any]] = None,
    click2_shapes: Optional[Sequence[Any]] = None,
    hub_shape: Any = None,
    packet_shapes: Optional[Sequence[Any]] = None,
) -> None:
    """
    High-level single-call animator for complete scenes.
    - auto_shapes: elements entering on slide enter (staggered zoom_pop/float_up).
    - hub_shape: central node entering with zoom_pop + node_pulse.
    - click1_shapes: revealed on click 1.
    - click2_shapes: revealed on click 2.
    """
    auto_items: list[Any] = []
    if hub_shape is not None:
        auto_items.append((hub_shape, "zoom_pop", 0))
        auto_items.append((hub_shape, "node_pulse", 280))

    if auto_shapes:
        for idx, sh in enumerate(auto_shapes):
            if sh is None:
                continue
            eff = "zoom_pop" if idx % 2 == 0 else "float_up"
            auto_items.append((sh, eff, 40 + idx * 50))

    if packet_shapes:
        for idx, psh in enumerate(packet_shapes):
            if psh is None:
                continue
            auto_items.append((psh, "packet_flight", 200 + idx * 100))

    click_steps: list[list[Any]] = []
    if click1_shapes:
        step1 = [(sh, "float_up", idx * 60) for idx, sh in enumerate(click1_shapes) if sh is not None]
        if step1:
            click_steps.append(step1)

    if click2_shapes:
        step2 = [(sh, "float_up", idx * 60) for idx, sh in enumerate(click2_shapes) if sh is not None]
        if step2:
            click_steps.append(step2)

    apply_cinema_animations(slide, auto_items=auto_items, click_steps=click_steps)


# ==============================================================================
# TOPOLOGY & PACKET STREAM HELPERS
# ==============================================================================

def create_packet_flight(
    packet_shape: Any,
    start_x: float,
    start_y: float,
    target_x: float,
    target_y: float,
    delay_ms: int = 0,
    dur_ms: int = 500,
    slide_w: float = SLIDE_W,
    slide_h: float = SLIDE_H,
) -> CinemaV2MotionItem:
    """
    Construct a CinemaV2MotionItem for a packet flying from (start_x, start_y)
    to (target_x, target_y) in inches.
    """
    dx = (target_x - start_x) / slide_w
    dy = (target_y - start_y) / slide_h
    return CinemaV2MotionItem(
        shape=packet_shape,
        effect="packet_flight",
        delay_ms=delay_ms,
        dur_ms=dur_ms,
        param=(dx, dy),
    )


def stream_packets(
    packet_shapes: Sequence[Any],
    start_pos: tuple[float, float],
    target_pos: tuple[float, float],
    base_delay_ms: int = 0,
    interval_ms: int = 140,
    dur_ms: int = 480,
    slide_w: float = SLIDE_W,
    slide_h: float = SLIDE_H,
) -> list[CinemaV2MotionItem]:
    """
    Generate a stream of packets flying sequentially along a network connector.
    """
    items = []
    x0, y0 = start_pos
    x1, y1 = target_pos
    dx = (x1 - x0) / slide_w
    dy = (y1 - y0) / slide_h

    for i, p_sh in enumerate(packet_shapes):
        if p_sh is None:
            continue
        delay = base_delay_ms + i * interval_ms
        items.append(
            CinemaV2MotionItem(
                shape=p_sh,
                effect="packet_flight",
                delay_ms=delay,
                dur_ms=dur_ms,
                param=(dx, dy),
            )
        )
    return items


def stagger(
    shapes: Sequence[Any],
    effect: str = "float_up",
    start_delay: int = 0,
    step_delay: int = 60,
    dur_ms: int = 360,
    param: Any = None,
) -> list[CinemaV2MotionItem]:
    """
    Produce a cascade of kinetic motion items with uniform delay step.
    """
    items = []
    for i, sh in enumerate(shapes):
        if sh is None:
            continue
        delay = start_delay + i * step_delay
        items.append(CinemaV2MotionItem(sh, effect, delay, dur_ms, param))
    return items


def motion_item(
    shape: Any,
    effect: str = "float_up",
    delay_ms: int = 0,
    dur_ms: int = 360,
    param: Any = None,
) -> CinemaV2MotionItem:
    """Convenience constructor for a kinetic motion item."""
    return CinemaV2MotionItem(shape=shape, effect=effect, delay_ms=delay_ms, dur_ms=dur_ms, param=param)


# ==============================================================================
# COMPATIBILITY WRAPPERS
# ==============================================================================

def add_packet_drift_motion(
    slide: Any,
    shape_id: int,
    dx_emu: float,
    dy_emu: float,
    delay_ms: int = 200,
    dur_ms: int = 1400,
) -> None:
    """
    Compatibility helper: adds native linear animMotion to slide.
    """
    norm_x = dx_emu / (SLIDE_W * 914400.0)
    norm_y = dy_emu / (SLIDE_H * 914400.0)
    apply_cinema_animations(
        slide,
        auto_items=[
            CinemaV2MotionItem(
                shape=shape_id,
                effect="packet_flight",
                delay_ms=delay_ms,
                dur_ms=dur_ms,
                param=(norm_x, norm_y),
            )
        ],
    )


def add_click_step(
    slide: Any,
    shape_ids: List[int],
    click_index: int = 1,
) -> None:
    """
    Compatibility helper: registers shapes to click interaction with animBg="1".
    """
    step_items = [(sid, "float_up", i * 60) for i, sid in enumerate(shape_ids)]
    apply_cinema_animations(slide, auto_items=[], click_steps=[step_items])


def validate_motion_xml(slide: Any) -> dict[str, Any]:
    """
    Validate the timing XML structure of a slide for Cinema v2.
    """
    sld = slide._element if hasattr(slide, "_element") else slide
    timing_el = sld.find(f"{{{P_NS}}}timing")
    if timing_el is None:
        return {"has_timing": False, "valid": True, "issues": []}

    issues: list[str] = []

    children = list(sld)
    timing_idx = children.index(timing_el)
    ext_el = sld.find(f"{{{P_NS}}}extLst")
    if ext_el is not None and timing_idx > children.index(ext_el):
        issues.append("timing must precede extLst in CT_Slide")

    ctn_ids = [ctn.get("id") for ctn in timing_el.iter(f"{{{P_NS}}}cTn")]
    dups = [cid for cid in ctn_ids if ctn_ids.count(cid) > 1]
    if dups:
        issues.append(f"Duplicate cTn IDs found: {set(dups)}")

    bld_lst = timing_el.find(f"{{{P_NS}}}bldLst")
    bld_p_count = 0
    if bld_lst is not None:
        for bld in bld_lst.iter(f"{{{P_NS}}}bldP"):
            bld_p_count += 1
            if bld.get("animBg") != "1":
                issues.append(f"bldP spid={bld.get('spid')} missing animBg='1'")
    else:
        issues.append("Missing <p:bldLst> in <p:timing>")

    timing_str = etree.tostring(timing_el, encoding="unicode")
    if "#ppt_y" in timing_str:
        issues.append("Found legacy string formula '#ppt_y', should use native animMotion")

    return {
        "has_timing": True,
        "valid": len(issues) == 0,
        "ctn_count": len(ctn_ids),
        "bld_count": bld_p_count,
        "issues": issues,
    }
