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
3. Native Motion & Effects (PowerPoint + WPS + SafeCompat ECMA-376):
   - float_up: native <p:animMotion origin="layout" path="M 0 0.0180 L 0 0 E" ptsTypes="AA" rAng="0" pathEditMode="relative"/> + fade
   - zoom_pop: native <p:animScale zoomContents="1"> 96000 -> 100000 + fade (auto-degrades to fade on non-empty text p:sp)
   - fly_right / fly_left: directional motion vectors with path="... L 0 0 E", ptsTypes="AA", decel="75000"
   - packet_flight / stream_packets: path="M {-dx} {-dy} L 0 0 E", ptsTypes="AA", accel="25000" decel="55000", fade dur<=220ms
   - node_pulse: emphasis pulse via <p:animScale zoomContents="1" autoRev="1" repeatCount="3000"> (100% -> 108% -> 100%)
   - Canonical withGroup hierarchy: single level-2 <p:par> per mainSeq step containing level-3 effects
   - Atomic card grouping + _expand_companion_shapes + strict !!* exclusion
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


COMPANION_SUFFIXES = ("_accent_l", "_accent_t", "_pill", "_title", "_cap", "_img")


@dataclass
class _ShapeMeta:
    spid: int
    name: str
    left: float
    top: float
    width: float
    height: float
    is_text_sp: bool
    shape_obj: Any = None


def _is_text_shape_xml(el: Optional[etree._Element]) -> bool:
    """Return True if element is <p:sp> containing non-empty text."""
    if el is None:
        return False
    if etree.QName(el).localname != "sp":
        return False
    for t_el in el.iter(f"{{{A_NS}}}t"):
        if (t_el.text or "").strip():
            return True
    return False


def _collect_slide_shape_index(slide: Any) -> tuple[dict[int, _ShapeMeta], dict[str, list[_ShapeMeta]], list[_ShapeMeta]]:
    """Index all shapes on a slide (works with python-pptx Slide or raw <p:sld> XML)."""
    by_spid: dict[int, _ShapeMeta] = {}
    by_name: dict[str, list[_ShapeMeta]] = {}
    ordered: list[_ShapeMeta] = []

    if hasattr(slide, "shapes"):
        for sh in slide.shapes:
            try:
                spid = int(sh.shape_id)
            except Exception:
                continue
            name = getattr(sh, "name", "") or ""
            left = float(getattr(sh, "left", 0) or 0)
            top = float(getattr(sh, "top", 0) or 0)
            width = float(getattr(sh, "width", 0) or 0)
            height = float(getattr(sh, "height", 0) or 0)
            el = getattr(sh, "_element", None)
            is_text = _is_text_shape_xml(el)
            meta = _ShapeMeta(
                spid=spid,
                name=name,
                left=left,
                top=top,
                width=width,
                height=height,
                is_text_sp=is_text,
                shape_obj=sh,
            )
            by_spid[spid] = meta
            if name:
                by_name.setdefault(name, []).append(meta)
            ordered.append(meta)
        return by_spid, by_name, ordered

    sld = slide._element if hasattr(slide, "_element") else slide
    sp_tree = sld.find(f".//{{{P_NS}}}cSld/{{{P_NS}}}spTree")
    if sp_tree is None:
        return by_spid, by_name, ordered

    for el in sp_tree:
        local = etree.QName(el).localname
        if local not in ("sp", "pic", "cxnSp", "graphicFrame", "grpSp"):
            continue
        cNvPr = el.find(f".//{{{P_NS}}}cNvPr")
        if cNvPr is None or not cNvPr.get("id"):
            continue
        try:
            spid = int(cNvPr.get("id"))
        except ValueError:
            continue
        name = cNvPr.get("name", "") or ""
        xfrm = el.find(f".//{{{P_NS}}}spPr/{{{A_NS}}}xfrm")
        left = top = width = height = 0.0
        if xfrm is not None:
            off = xfrm.find(f"{{{A_NS}}}off")
            ext = xfrm.find(f"{{{A_NS}}}ext")
            if off is not None:
                left = float(off.get("x", 0) or 0)
                top = float(off.get("y", 0) or 0)
            if ext is not None:
                width = float(ext.get("cx", 0) or 0)
                height = float(ext.get("cy", 0) or 0)
        is_text = _is_text_shape_xml(el)
        meta = _ShapeMeta(
            spid=spid,
            name=name,
            left=left,
            top=top,
            width=width,
            height=height,
            is_text_sp=is_text,
            shape_obj=el,
        )
        by_spid[spid] = meta
        if name:
            by_name.setdefault(name, []).append(meta)
        ordered.append(meta)

    return by_spid, by_name, ordered


def _expand_companion_shapes(
    slide: Any,
    sh: Any,
    _index: Optional[tuple[dict[int, _ShapeMeta], dict[str, list[_ShapeMeta]], list[_ShapeMeta]]] = None,
) -> list[Any]:
    """
    Expand shape (or list/tuple of shapes) with its hidden companion shapes on the slide:
      - Suffix companions: {base}_accent_l, {base}_accent_t, {base}_pill, {base}_title, {base}_cap, {base}_img
      - Geometric KPI companions: for any shape with 'kpi' in base.lower(), any kpi_bar_*
        whose center (cx, cy) falls inside sh's bounding rectangle.
    """
    if sh is None:
        return []

    by_spid, by_name, ordered = _index if _index is not None else _collect_slide_shape_index(slide)

    if isinstance(sh, (list, tuple)):
        result: list[Any] = []
        seen_ids: set[int] = set()
        for sub in sh:
            for item in _expand_companion_shapes(slide, sub, _index=(by_spid, by_name, ordered)):
                sids = _resolve_spids(item)
                if sids:
                    sid = sids[0]
                    if sid in seen_ids:
                        continue
                    seen_ids.add(sid)
                result.append(item)
        return result

    sids = _resolve_spids(sh)
    if not sids:
        return []
    base_sid = sids[0]
    meta = by_spid.get(base_sid)

    if meta is None:
        return [sh]

    base_name = meta.name
    primary = meta.shape_obj if not isinstance(sh, (int, str)) else (meta.shape_obj if meta.shape_obj is not None else sh)
    if isinstance(sh, (int, str)):
        primary = sh if meta.shape_obj is None else meta.shape_obj
    else:
        primary = sh

    expanded: list[Any] = [primary]
    seen_ids = {base_sid}

    if base_name and not base_name.startswith("!!"):
        # 1. Suffix companions
        for sfx in COMPANION_SUFFIXES:
            cname = f"{base_name}{sfx}"
            for comp in by_name.get(cname, ()):
                if comp.spid not in seen_ids and not comp.name.startswith("!!"):
                    seen_ids.add(comp.spid)
                    expanded.append(comp.shape_obj if comp.shape_obj is not None else comp.spid)

        # 2. Geometric KPI bar companions
        if "kpi" in base_name.lower() and meta.width > 0 and meta.height > 0:
            x0, y0 = meta.left, meta.top
            x1, y1 = meta.left + meta.width, meta.top + meta.height
            for cand in ordered:
                if cand.spid in seen_ids or cand.name.startswith("!!"):
                    continue
                if cand.name.startswith("kpi_bar_"):
                    cx = cand.left + cand.width / 2.0
                    cy = cand.top + cand.height / 2.0
                    if x0 <= cx <= x1 and y0 <= cy <= y1:
                        seen_ids.add(cand.spid)
                        expanded.append(cand.shape_obj if cand.shape_obj is not None else cand.spid)

    return expanded


def _fmt_num(val: float) -> str:
    """Format coordinate float avoiding '-0.0000'."""
    if abs(val) < 5e-5:
        return "0.0000"
    return f"{val:.4f}"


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


def _is_emphasis_effect(effect: str) -> bool:
    eff_base = effect.split(":", 1)[0].strip() if ":" in effect else effect.strip()
    return eff_base in ("node_pulse", "pulse", "beacon_blink")


def _is_exit_effect(effect: str) -> bool:
    eff_base = effect.split(":", 1)[0].strip() if ":" in effect else effect.strip()
    return eff_base in ("fade_out", "fly_out_up", "fly_out_down", "fly_out_left", "fly_out_right")


def _build_effect_xml(
    id_gen,
    spid: int,
    effect: str,
    node_type: str,
    delay_ms: int,
    dur_ms: int = 360,
    param: Any = None,
    is_text_sp: bool = False,
) -> str:
    """
    Build a valid ECMA-376 Level-3 effect <p:par> for a single shape,
    to be placed directly inside the step's single Level-2 withGroup <p:par>.
    """
    id_eff_ctn = id_gen()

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

    # Safeguard: zoom_pop on non-empty text p:sp safely degrades to fade
    if eff_base == "zoom_pop" and is_text_sp:
        eff_base = "fade"

    motion_xml = ""
    is_emphasis = False
    is_exit = False
    fade_dur = int(dur_ms)

    # 1. Packet Flight Motion: starts at (-dx, -dy) and lands at (0, 0)
    if eff_base in ("packet_flight", "packet", "flow", "packet_pass"):
        preset_id, preset_sub = 2, 0
        filt = "fade"
        dur_ms = max(int(dur_ms), 400)
        fade_dur = min(dur_ms, 220)
        id_motion = id_gen()

        dx, dy = 0.08, 0.0
        if isinstance(param, (list, tuple)) and len(param) >= 2:
            dx, dy = float(param[0]), float(param[1])
        elif eff_param is not None:
            dx = eff_param

        motion_xml = f"""
        <p:animMotion origin="layout" path="M {_fmt_num(-dx)} {_fmt_num(-dy)} L 0 0 E" ptsTypes="AA" rAng="0" pathEditMode="relative">
          <p:cBhvr>
            <p:cTn id="{id_motion}" dur="{dur_ms}" fill="hold" accel="25000" decel="55000"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
        </p:animMotion>"""

    # 2. Node Pulsation (heartbeat pulse: 100% -> 108% -> 100% via autoRev="1")
    elif eff_base in ("node_pulse", "pulse", "beacon_blink"):
        is_emphasis = True
        preset_id, preset_sub = 13, 0
        dur_ms = 650 if int(dur_ms) < 450 else int(dur_ms)
        id_scale = id_gen()

        pulse_scale = 1.08
        repeat_count: Any = 3000
        if isinstance(param, dict):
            if param.get("scale") is not None:
                pulse_scale = float(param["scale"])
            if param.get("repeat_count") is not None:
                repeat_count = param["repeat_count"]
            elif param.get("repeatCount") is not None:
                repeat_count = param["repeatCount"]
        elif eff_param is not None and eff_param > 1.0:
            pulse_scale = eff_param

        pulse_pct = int(round(pulse_scale * 100000))

        motion_xml = f"""
        <p:animScale zoomContents="1">
          <p:cBhvr>
            <p:cTn id="{id_scale}" dur="{dur_ms}" fill="hold" autoRev="1" repeatCount="{repeat_count}"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
          <p:from x="100000" y="100000"/>
          <p:to x="{pulse_pct}" y="{pulse_pct}"/>
        </p:animScale>"""

    # 3. Standard Kinetic Entrance: float_up (path M 0 0.0180 L 0 0 E)
    elif eff_base == "float_up":
        preset_id, preset_sub = 42, 4
        filt = "fade"
        dur_ms = max(int(dur_ms), 150)
        fade_dur = dur_ms
        dy = eff_param if eff_param is not None else 0.0180
        id_motion = id_gen()
        motion_xml = f"""
        <p:animMotion origin="layout" path="M 0 {_fmt_num(dy)} L 0 0 E" ptsTypes="AA" rAng="0" pathEditMode="relative">
          <p:cBhvr>
            <p:cTn id="{id_motion}" dur="{dur_ms}" fill="hold" decel="75000"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
        </p:animMotion>"""

    # 4. Kinetic Entrance: zoom_pop (96% -> 100% with fade, zoomContents="1")
    elif eff_base == "zoom_pop":
        preset_id, preset_sub = 53, 16
        filt = "fade"
        dur_ms = max(int(dur_ms), 150)
        fade_dur = dur_ms
        scale_pct = int(round(eff_param * 100000)) if (eff_param is not None and eff_param < 1.0) else 96000
        id_scale = id_gen()
        motion_xml = f"""
        <p:animScale zoomContents="1">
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
        dur_ms = max(int(dur_ms), 150)
        fade_dur = dur_ms
        dx = eff_param if eff_param is not None else 0.0220
        id_motion = id_gen()
        motion_xml = f"""
        <p:animMotion origin="layout" path="M {_fmt_num(dx)} 0 L 0 0 E" ptsTypes="AA" rAng="0" pathEditMode="relative">
          <p:cBhvr>
            <p:cTn id="{id_motion}" dur="{dur_ms}" fill="hold" decel="75000"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
        </p:animMotion>"""

    elif eff_base == "fly_right":
        preset_id, preset_sub = 2, 2
        filt = "fade"
        dur_ms = max(int(dur_ms), 150)
        fade_dur = dur_ms
        dx = eff_param if eff_param is not None else 0.0200
        id_motion = id_gen()
        motion_xml = f"""
        <p:animMotion origin="layout" path="M {_fmt_num(-dx)} 0 L 0 0 E" ptsTypes="AA" rAng="0" pathEditMode="relative">
          <p:cBhvr>
            <p:cTn id="{id_motion}" dur="{dur_ms}" fill="hold" decel="75000"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
        </p:animMotion>"""

    elif eff_base == "fly_up":
        preset_id, preset_sub = 2, 4
        filt = "fade"
        dur_ms = max(int(dur_ms), 150)
        fade_dur = dur_ms
        dy = eff_param if eff_param is not None else 0.0240
        id_motion = id_gen()
        motion_xml = f"""
        <p:animMotion origin="layout" path="M 0 {_fmt_num(dy)} L 0 0 E" ptsTypes="AA" rAng="0" pathEditMode="relative">
          <p:cBhvr>
            <p:cTn id="{id_motion}" dur="{dur_ms}" fill="hold" decel="75000"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
        </p:animMotion>"""

    elif eff_base == "fly_down":
        preset_id, preset_sub = 2, 1
        filt = "fade"
        dur_ms = max(int(dur_ms), 150)
        fade_dur = dur_ms
        dy = eff_param if eff_param is not None else 0.0240
        id_motion = id_gen()
        motion_xml = f"""
        <p:animMotion origin="layout" path="M 0 {_fmt_num(-dy)} L 0 0 E" ptsTypes="AA" rAng="0" pathEditMode="relative">
          <p:cBhvr>
            <p:cTn id="{id_motion}" dur="{dur_ms}" fill="hold" decel="75000"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
        </p:animMotion>"""

    # 6. Wipes
    elif eff_base == "wipe_right":
        preset_id, preset_sub = 22, 8
        filt = "wipe(right)"
        dur_ms = max(int(dur_ms), 150)
        fade_dur = dur_ms

    elif eff_base == "wipe_left":
        preset_id, preset_sub = 22, 2
        filt = "wipe(left)"
        dur_ms = max(int(dur_ms), 150)
        fade_dur = dur_ms

    elif eff_base == "wipe_down":
        preset_id, preset_sub = 22, 4
        filt = "wipe(down)"
        dur_ms = max(int(dur_ms), 150)
        fade_dur = dur_ms

    elif eff_base == "wipe_up":
        preset_id, preset_sub = 22, 1
        filt = "wipe(up)"
        dur_ms = max(int(dur_ms), 150)
        fade_dur = dur_ms

    # 7. Exit / Replacement Animations (fade_out, fly_out_*)
    elif eff_base in ("fade_out", "fly_out_up", "fly_out_down", "fly_out_left", "fly_out_right"):
        is_exit = True
        dur_ms = max(int(dur_ms), 150)
        fade_dur = dur_ms
        filt = "fade"
        if eff_base == "fade_out":
            preset_id, preset_sub = 10, 0
        else:
            preset_id = 2
            dist = eff_param if eff_param is not None else 0.0450
            dx_out, dy_out = 0.0, 0.0
            if eff_base == "fly_out_up":
                preset_sub, dy_out = 1, -dist
            elif eff_base == "fly_out_down":
                preset_sub, dy_out = 4, dist
            elif eff_base == "fly_out_left":
                preset_sub, dx_out = 2, -dist
            else:
                preset_sub, dx_out = 8, dist
            id_motion = id_gen()
            motion_xml = f"""
            <p:animMotion origin="layout" path="M 0 0 L {_fmt_num(dx_out)} {_fmt_num(dy_out)} E" ptsTypes="AA" rAng="0" pathEditMode="relative">
              <p:cBhvr>
                <p:cTn id="{id_motion}" dur="{dur_ms}" fill="hold" accel="55000"/>
                <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
              </p:cBhvr>
            </p:animMotion>"""

    # 8. Default Fade
    else:
        preset_id, preset_sub = 10, 0
        filt = "fade"
        dur_ms = max(int(dur_ms), 100)
        fade_dur = dur_ms

    preset_class = "emph" if is_emphasis else ("exit" if is_exit else "entr")

    visibility_set_xml = ""
    fade_xml = ""
    if is_exit:
        id_set = id_gen()
        id_anim_eff = id_gen()
        fade_xml = f"""
        <p:animEffect transition="out" filter="{filt}">
          <p:cBhvr>
            <p:cTn id="{id_anim_eff}" dur="{fade_dur}"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
        </p:animEffect>"""
        visibility_set_xml = f"""
        <p:set>
          <p:cBhvr>
            <p:cTn id="{id_set}" dur="1" fill="hold">
              <p:stCondLst><p:cond delay="{dur_ms}"/></p:stCondLst>
            </p:cTn>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
            <p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst>
          </p:cBhvr>
          <p:to><p:strVal val="hidden"/></p:to>
        </p:set>"""
        return f"""
    <p:par>
      <p:cTn id="{id_eff_ctn}" presetID="{preset_id}" presetClass="exit" presetSubtype="{preset_sub}" fill="hold" grpId="0" nodeType="{node_type}">
        <p:stCondLst><p:cond delay="{delay_ms}"/></p:stCondLst>
        <p:childTnLst>
          {fade_xml}
          {motion_xml}
          {visibility_set_xml}
        </p:childTnLst>
      </p:cTn>
    </p:par>"""

    if not is_emphasis:
        id_set = id_gen()
        id_anim_eff = id_gen()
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
        fade_xml = f"""
        <p:animEffect transition="in" filter="{filt}">
          <p:cBhvr>
            <p:cTn id="{id_anim_eff}" dur="{fade_dur}"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
        </p:animEffect>"""

    return f"""
    <p:par>
      <p:cTn id="{id_eff_ctn}" presetID="{preset_id}" presetClass="{preset_class}" presetSubtype="{preset_sub}" fill="hold" grpId="0" nodeType="{node_type}">
        <p:stCondLst><p:cond delay="{delay_ms}"/></p:stCondLst>
        <p:childTnLst>
          {visibility_set_xml}
          {fade_xml}
          {motion_xml}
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
    Apply Cinema v2 kinetic animations to a slide using canonical withGroup timing,
    atomic group expansion (_expand_companion_shapes), strict !!* filtering,
    and max 1 entrance animation per spid.
    """
    sld = slide._element if hasattr(slide, "_element") else slide

    old_timing = sld.find(f"{{{P_NS}}}timing")
    if old_timing is not None:
        sld.remove(old_timing)

    shape_index = _collect_slide_shape_index(slide)
    by_spid = shape_index[0]

    parsed_auto: list[tuple[Any, str, int, int, Any]] = []
    if auto_items:
        for item in auto_items:
            if item is not None:
                parsed_auto.append(_parse_item(item))

    balanced_clicks = balance_click_steps(click_steps, max_clicks=max_clicks)
    parsed_clicks: list[list[tuple[Any, str, int, int, Any]]] = []
    for step in balanced_clicks:
        p_step = [_parse_item(item) for item in step if item is not None]
        if p_step:
            parsed_clicks.append(p_step)

    # Collect all explicitly scheduled spids across Auto and Click steps
    # so implicit companion expansion never steals a shape scheduled elsewhere.
    explicit_spids: set[int] = set()
    for sh, _, _, _, _ in parsed_auto:
        explicit_spids.update(_resolve_spids(sh))
    for p_step in parsed_clicks:
        for sh, _, _, _, _ in p_step:
            explicit_spids.update(_resolve_spids(sh))

    counter = [2]

    def next_id() -> int:
        counter[0] += 1
        return counter[0]

    seq_children: list[str] = []
    seen_spids: list[int] = []
    seen_set: set[int] = set()
    entr_spids: set[int] = set()
    claimed_companions: set[int] = set()

    def reg_bld_spid(sid: int) -> None:
        if sid not in seen_set:
            seen_set.add(sid)
            seen_spids.append(sid)

    def resolve_group_spids(sh: Any, eff: str) -> list[int]:
        """Resolve explicit + companion spids while enforcing !!* exclusion and entr uniqueness."""
        raw_sids = _resolve_spids(sh)
        raw_set = set(raw_sids)
        is_emph = _is_emphasis_effect(eff)
        is_exit = _is_exit_effect(eff)

        # Emphasis & explicit exit effects apply to explicit targets (or companions if exit is on a card)
        if is_emph:
            candidate_sids = raw_sids
        else:
            expanded = _expand_companion_shapes(slide, sh, _index=shape_index)
            candidate_sids = []
            seen_cand: set[int] = set()
            for obj in expanded:
                for sid in _resolve_spids(obj):
                    if sid in seen_cand:
                        continue
                    seen_cand.add(sid)
                    is_explicit = sid in raw_set
                    if not is_explicit and not is_exit:
                        # Do not hijack companions explicitly scheduled elsewhere or already claimed
                        if sid in explicit_spids or sid in claimed_companions:
                            continue
                        claimed_companions.add(sid)
                    candidate_sids.append(sid)

        filtered: list[int] = []
        for sid in candidate_sids:
            meta = by_spid.get(sid)
            if meta is not None and meta.name.startswith("!!"):
                continue
            if hasattr(sh, "name") and not isinstance(sh, (list, tuple)) and getattr(sh, "name", "").startswith("!!"):
                continue
            if not is_emph and not is_exit:
                if sid in entr_spids:
                    continue
                entr_spids.add(sid)
            reg_bld_spid(sid)
            filtered.append(sid)
        return filtered

    def build_step_par(step_items: list[tuple[Any, str, int, int, Any]], is_click: bool) -> Optional[str]:
        inner: list[str] = []
        item_counter = 0
        first_node_type = "clickEffect" if is_click else "afterEffect"

        for sh, eff, dly, dur, param in step_items:
            sids = resolve_group_spids(sh, eff)
            if not sids:
                continue
            eff_base = eff.split(":", 1)[0].strip() if ":" in eff else eff.strip()
            group_eff = eff
            if eff_base == "zoom_pop" and any(
                by_spid.get(sid) is not None and by_spid[sid].is_text_sp for sid in sids
            ):
                group_eff = "fade"
            for sid in sids:
                ntype = first_node_type if item_counter == 0 else "withEffect"
                meta = by_spid.get(sid)
                is_text = meta.is_text_sp if meta is not None else False
                if eff_base == "packet_pass":
                    inner.append(
                        _build_effect_xml(
                            next_id, sid, "packet_flight", ntype, dly, dur, param, is_text_sp=is_text
                        )
                    )
                    exit_delay = dly + max(120, int(dur) - 100)
                    inner.append(
                        _build_effect_xml(
                            next_id, sid, "fade_out", "withEffect", exit_delay, 200, None, is_text_sp=is_text
                        )
                    )
                else:
                    inner.append(
                        _build_effect_xml(
                            next_id, sid, group_eff, ntype, dly, dur, param, is_text_sp=is_text
                        )
                    )
                item_counter += 1

        if not inner:
            return None

        step_id = next_id()
        grp_id = next_id()
        step_delay = "indefinite" if is_click else "0"
        return f"""
        <p:par>
          <p:cTn id="{step_id}" fill="hold">
            <p:stCondLst><p:cond delay="{step_delay}"/></p:stCondLst>
            <p:childTnLst>
              <p:par>
                <p:cTn id="{grp_id}" fill="hold">
                  <p:stCondLst><p:cond delay="0"/></p:stCondLst>
                  <p:childTnLst>{''.join(inner)}</p:childTnLst>
                </p:cTn>
              </p:par>
            </p:childTnLst>
          </p:cTn>
        </p:par>"""

    # 1. Auto step (played automatically on slide transition end)
    if parsed_auto:
        auto_par = build_step_par(parsed_auto, is_click=False)
        if auto_par:
            seq_children.append(auto_par)

    # 2. Interactive Click steps (capped at max_clicks)
    for p_step in parsed_clicks:
        click_par = build_step_par(p_step, is_click=True)
        if click_par:
            seq_children.append(click_par)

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

        # Check if shape is a morph shape (!!* excluded on ALL slides S01-S16)
        is_morph = name.startswith("!!") or (spid in morph_id_set) or (name in morph_name_set)

        if not is_morph and slide_idx > 1:
            for pfx in PERSISTENT_MORPH_PREFIXES:
                if name.startswith(pfx):
                    is_morph = True
                    break

        # EXCLUDE morph shapes from animations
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
