"""
cinema_v2_packet_choreo.py
==========================
Kinetic Packet Flight & Network Telemetry Choreographer for Track B (SkillUp Cinema Edition v2).

Key Responsibilities & Guarantees:
1. Packet Motion Physics:
   - Native ECMA-376 <p:animMotion origin="layout" path="M {-dx:.4f} {-dy:.4f} L 0 0 E" ptsTypes="AA" rAng="0" pathEditMode="relative"/>
   - Shape authored at target position on connector:
     dx = (x_target - x_source) / SLIDE_W
     dy = (y_target - y_source) / SLIDE_H
     Motion starts at (-dx, -dy) [source origin] and terminates at (0, 0) [authored target on connector].
     Ensures static previews, printouts, and post-flight hold positions match authored vector layout perfectly.
2. Cascade Staggered Streaming:
   - Multi-packet sequential bursts along network connectors (base_delay + i * stagger_interval).
   - Smooth physical acceleration (accel="25000") and deceleration (decel="55000"), fade dur <= 220ms.
3. Kinetic Node Pulsation (Heartbeat & Telemetry):
   - Native <p:animScale zoomContents="1" autoRev="1" repeatCount="3000"> (100% -> 108% -> 100%) for active server hubs.
   - Preserves morph continuity: pulse is an emphasis effect (presetClass="emph"), strictly avoiding disruptive Entrance animations on morph shapes.
4. Dedicated Scene Choreography:
   - Slide 04: 4-Level On-Premise Stack (Magistral Data Bus !!bus_link with !!pkt_bus cascade + Layer 3 Core pulse).
   - Slide 07: Media Pipeline (FFmpeg HLS + Local Whisper AI Hub pulse + Inflow MP4 & Outflow LMS packets).
   - Slide 08: WebRTC Live Webinars (Workman Hub :5002 pulse, RTT 29ms beacon pulse, SFU relay pulse, Inbound Host + Outbound Student streams A, B, C).
   - Slide 12: Stress Test 500 Online (Workman Stress Hub pulse, 500 WS & 85 MB RAM chip pulses, JMeter stress stream + Telemetry monitor stream).
5. Strict ECMA-376 & WPS Protection:
   - Mandatory <p:cBhvr> wrapping on every animation node (0 recovery warnings).
   - Every animated spid registered in <p:bldLst> with <p:bldP spid="..." grpId="0" animBg="1"/> (0 fill flashing in WPS).
   - Unique integer IDs across all <p:cTn> elements (0 duplicates).
   - Schema sequence strictly preserved: cSld -> clrMapOvr? -> AlternateContent/transition? -> timing -> extLst.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional, Sequence, Set, Tuple, Union

from lxml import etree
from pptx.util import Inches, Pt

# XML Namespaces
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

SLIDE_W = 13.333
SLIDE_H = 7.500
EMU = 914400.0


# ==============================================================================
# DATA STRUCTURES
# ==============================================================================

@dataclass
class PacketFlightSpec:
    """Specification of a single kinetic packet flight."""
    shape: Any
    dx: float  # Relative displacement in slide width units (target_x - start_x) / SLIDE_W
    dy: float  # Relative displacement in slide height units (target_y - start_y) / SLIDE_H
    delay_ms: int = 0
    dur_ms: int = 480
    accel: int = 25000
    decel: int = 55000
    filter_fade: bool = True
    tag: str = ""


@dataclass
class NodePulseSpec:
    """Specification of a kinetic hub or beacon heartbeat pulse."""
    shape: Any
    delay_ms: int = 0
    dur_ms: int = 650
    pulse_scale: float = 1.08  # 1.0 -> 1.08 -> 1.0 via autoRev="1"
    repeat_count: Optional[Union[int, str]] = 3000
    tag: str = ""


@dataclass
class ClickStepSpec:
    """Specification of an interactive click step for secondary elements."""
    shapes: list[Any]
    effect: str = "float_up"
    delay_step_ms: int = 60
    dur_ms: int = 360
    param: Any = None


# ==============================================================================
# VECTOR & SHAPE EXTRACTION UTILITIES
# ==============================================================================

def resolve_spid(shape: Any) -> Optional[int]:
    """Extract integer shape ID (spid) from shape object or integer."""
    if shape is None:
        return None
    if isinstance(shape, int):
        return shape
    if isinstance(shape, str) and shape.isdigit():
        return int(shape)
    if hasattr(shape, "shape_id"):
        return int(shape.shape_id)
    if hasattr(shape, "id"):
        try:
            return int(shape.id)
        except (ValueError, TypeError):
            pass
    return None


def get_shape_center_inches(shape: Any) -> tuple[float, float]:
    """Calculate center (x, y) in inches from a python-pptx shape."""
    if hasattr(shape, "left") and hasattr(shape, "top"):
        w = getattr(shape, "width", 0) or 0
        h = getattr(shape, "height", 0) or 0
        cx = (shape.left + w / 2.0) / EMU
        cy = (shape.top + h / 2.0) / EMU
        return (cx, cy)
    return (0.0, 0.0)


def get_connector_endpoints(connector: Any) -> tuple[tuple[float, float], tuple[float, float]]:
    """Extract begin (x, y) and end (x, y) coordinates in inches from a connector shape."""
    if hasattr(connector, "begin_x") and hasattr(connector, "begin_y"):
        bx = connector.begin_x / EMU
        by = connector.begin_y / EMU
        ex = connector.end_x / EMU
        ey = connector.end_y / EMU
        return ((bx, by), (ex, ey))
    # Fallback to left, top, width, height
    if hasattr(connector, "left") and hasattr(connector, "top"):
        bx = connector.left / EMU
        by = connector.top / EMU
        ex = (connector.left + getattr(connector, "width", 0)) / EMU
        ey = (connector.top + getattr(connector, "height", 0)) / EMU
        return ((bx, by), (ex, ey))
    return ((0.0, 0.0), (0.0, 0.0))


def find_shape_by_name(slide: Any, name: str) -> Optional[Any]:
    """Find a single shape matching name either with or without leading '!!'."""
    clean_target = name.lstrip("!")
    for sh in slide.shapes:
        if sh.name == name or sh.name.lstrip("!") == clean_target:
            return sh
    return None


def find_shapes_by_prefix(slide: Any, prefix: str) -> list[Any]:
    """Find all shapes whose clean name starts with clean prefix, sorted naturally."""
    clean_prefix = prefix.lstrip("!")
    matching = [sh for sh in slide.shapes if sh.name.lstrip("!").startswith(clean_prefix)]
    matching.sort(key=lambda s: s.name)
    return matching


# ==============================================================================
# PACKET KINETICS & DELTA PHYSICS ENGINE
# ==============================================================================

def calculate_packet_motion_delta(
    start_pos: tuple[float, float],
    target_pos: tuple[float, float],
    slide_w: float = SLIDE_W,
    slide_h: float = SLIDE_H,
) -> tuple[float, float]:
    """
    Compute relative layout delta vector (dx, dy) from start to target.
    
    Physics:
      dx = (target_x - start_x) / slide_w
      dy = (target_y - start_y) / slide_h
      
      When the packet is authored at target_pos on the canvas:
        Start offset relative to authored position = (-dx, -dy)
        End offset relative to authored position = (0, 0)
        Path = "M {-dx:.4f} {-dy:.4f} L 0 0"
    """
    sx, sy = start_pos
    tx, ty = target_pos
    dx = (tx - sx) / slide_w
    dy = (ty - sy) / slide_h
    return (dx, dy)


def build_packet_flight_spec(
    shape: Any,
    start_pos: tuple[float, float],
    target_pos: Optional[tuple[float, float]] = None,
    delay_ms: int = 0,
    dur_ms: int = 480,
    accel: int = 25000,
    decel: int = 55000,
    filter_fade: bool = True,
    tag: str = "",
) -> PacketFlightSpec:
    """
    Construct a PacketFlightSpec with M {-dx} {-dy} L 0 0 E displacement physics.
    If target_pos is omitted, it is inferred directly from the shape's center.
    """
    if target_pos is None:
        target_pos = get_shape_center_inches(shape)
    dx, dy = calculate_packet_motion_delta(start_pos, target_pos)
    return PacketFlightSpec(
        shape=shape,
        dx=dx,
        dy=dy,
        delay_ms=delay_ms,
        dur_ms=dur_ms,
        accel=accel,
        decel=decel,
        filter_fade=filter_fade,
        tag=tag or getattr(shape, "name", ""),
    )


def stream_connector_packets(
    packet_shapes: Sequence[Any],
    start_pos: tuple[float, float],
    base_delay_ms: int = 200,
    stagger_interval_ms: int = 120,
    dur_ms: int = 480,
    accel: int = 25000,
    decel: int = 55000,
    tag_prefix: str = "",
) -> list[PacketFlightSpec]:
    """
    Generate a cascade of staggered packet flight specs along a connector.
    Each packet starts at start_pos and moves to its authored connector resting point.
    """
    specs: list[PacketFlightSpec] = []
    for idx, sh in enumerate(packet_shapes):
        if sh is None:
            continue
        delay = base_delay_ms + idx * stagger_interval_ms
        spec = build_packet_flight_spec(
            shape=sh,
            start_pos=start_pos,
            target_pos=None,
            delay_ms=delay,
            dur_ms=dur_ms,
            accel=accel,
            decel=decel,
            filter_fade=True,
            tag=f"{tag_prefix}_{idx+1}" if tag_prefix else getattr(sh, "name", ""),
        )
        specs.append(spec)
    return specs


def build_node_pulse_spec(
    shape: Any,
    delay_ms: int = 150,
    dur_ms: int = 650,
    pulse_scale: float = 1.08,
    repeat_count: Optional[Union[int, str]] = 3000,
    tag: str = "",
) -> NodePulseSpec:
    """Construct a NodePulseSpec for an active hub or telemetry beacon."""
    return NodePulseSpec(
        shape=shape,
        delay_ms=delay_ms,
        dur_ms=dur_ms,
        pulse_scale=pulse_scale,
        repeat_count=repeat_count,
        tag=tag or getattr(shape, "name", ""),
    )


# Backward-compatible convenience adapters
def make_packet_stream_items(
    packet_shapes: Sequence[Any],
    src_pos: Tuple[float, float],
    base_delay_ms: int = 150,
    interval_ms: int = 120,
    dur_ms: int = 450,
    slide_w: float = SLIDE_W,
    slide_h: float = SLIDE_H,
) -> List[Tuple[Any, str, int, int, Tuple[float, float]]]:
    """
    Constructs motion item tuples for backward compatibility with cinema_v2_motion.py.
    Returns: [(shape, "packet_flight", delay_ms, dur_ms, (rel_from_x, rel_from_y)), ...]
    """
    items = []
    src_x, src_y = src_pos
    for i, p_sh in enumerate(packet_shapes):
        if p_sh is None:
            continue
        try:
            cur_x = (p_sh.left / EMU) + (p_sh.width / EMU) / 2.0
            cur_y = (p_sh.top / EMU) + (p_sh.height / EMU) / 2.0
        except Exception:
            cur_x, cur_y = src_x + 0.5, src_y

        # Relative vector from final pos to start pos
        # In animMotion: path="M {from_x} {from_y} L 0 0"
        rel_from_x = (src_x - cur_x) / slide_w
        rel_from_y = (src_y - cur_y) / slide_h

        delay = base_delay_ms + i * interval_ms
        items.append((p_sh, "packet_flight", delay, dur_ms, (rel_from_x, rel_from_y)))
    return items


def make_hub_pulse_item(
    hub_shape: Any,
    delay_ms: int = 240,
    dur_ms: int = 500,
    pulse_scale: float = 1.08,
) -> Tuple[Any, str, int, int, float]:
    """Creates a heartbeat pulse animation item tuple for a central hub."""
    return (hub_shape, "node_pulse", delay_ms, dur_ms, pulse_scale)


# ==============================================================================
# ECMA-376 TIMING XML BUILDER ENGINE
# ==============================================================================

def _fmt_num(val: float) -> str:
    """Format float coordinate avoiding '-0.0000'."""
    if abs(val) < 5e-5:
        return "0.0000"
    return f"{val:.4f}"


def _is_text_shape(shape: Any) -> bool:
    """Return True if shape is a <p:sp> with non-empty text."""
    if shape is None:
        return False
    el = getattr(shape, "_element", None)
    if el is None and isinstance(shape, etree._Element):
        el = shape
    if el is None:
        return False
    if etree.QName(el).localname != "sp":
        return False
    for t_el in el.iter(f"{{{A_NS}}}t"):
        if (t_el.text or "").strip():
            return True
    return False


def _create_packet_motion_node(
    id_gen,
    spid: int,
    spec: PacketFlightSpec,
    node_type: str = "withEffect",
) -> str:
    """
    Generate valid ECMA-376 Level-3 XML for packet flight using M {-dx} {-dy} L 0 0 E.
    Includes visibility set, short fade entrance (<=220ms), and layout animMotion.
    """
    id_eff_ctn = id_gen()
    id_set = id_gen()
    id_motion = id_gen()

    dx, dy = spec.dx, spec.dy
    fade_dur = min(int(spec.dur_ms), 220)

    motion_xml = f"""
    <p:animMotion origin="layout" path="M {_fmt_num(-dx)} {_fmt_num(-dy)} L 0 0 E" ptsTypes="AA" rAng="0" pathEditMode="relative">
      <p:cBhvr>
        <p:cTn id="{id_motion}" dur="{spec.dur_ms}" fill="hold" accel="{spec.accel}" decel="{spec.decel}"/>
        <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
      </p:cBhvr>
    </p:animMotion>"""

    fade_xml = ""
    if spec.filter_fade:
        id_anim_eff = id_gen()
        fade_xml = f"""
        <p:animEffect transition="in" filter="fade">
          <p:cBhvr>
            <p:cTn id="{id_anim_eff}" dur="{fade_dur}"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
        </p:animEffect>"""

    return f"""
    <p:par>
      <p:cTn id="{id_eff_ctn}" presetID="2" presetClass="entr" presetSubtype="0" fill="hold" grpId="0" nodeType="{node_type}">
        <p:stCondLst><p:cond delay="{spec.delay_ms}"/></p:stCondLst>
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
          {fade_xml}
          {motion_xml}
        </p:childTnLst>
      </p:cTn>
    </p:par>"""


def _create_node_pulse_node(
    id_gen,
    spid: int,
    spec: NodePulseSpec,
    node_type: str = "withEffect",
) -> str:
    """
    Generate valid ECMA-376 Level-3 XML for node_pulse using <p:animScale zoomContents="1" autoRev="1">.
    Preset: Grow/Shrink emphasis (presetID=13, presetClass=emph).
    Does NOT modify visibility (prevents morph interruption).
    """
    id_eff_ctn = id_gen()
    id_scale = id_gen()

    pulse_pct = int(round(spec.pulse_scale * 100000))
    repeat_val = spec.repeat_count if spec.repeat_count is not None else 3000

    return f"""
    <p:par>
      <p:cTn id="{id_eff_ctn}" presetID="13" presetClass="emph" presetSubtype="0" fill="hold" grpId="0" nodeType="{node_type}">
        <p:stCondLst><p:cond delay="{spec.delay_ms}"/></p:stCondLst>
        <p:childTnLst>
          <p:animScale zoomContents="1">
            <p:cBhvr>
              <p:cTn id="{id_scale}" dur="{spec.dur_ms}" fill="hold" autoRev="1" repeatCount="{repeat_val}"/>
              <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
            </p:cBhvr>
            <p:from x="100000" y="100000"/>
            <p:to x="{pulse_pct}" y="{pulse_pct}"/>
          </p:animScale>
        </p:childTnLst>
      </p:cTn>
    </p:par>"""


def _create_standard_entrance_node(
    id_gen,
    spid: int,
    effect: str,
    delay_ms: int,
    dur_ms: int = 360,
    param: Any = None,
    node_type: str = "withEffect",
    is_text_sp: bool = False,
) -> str:
    """Generate canonical Level-3 standard entrance effect (float_up, fly_*, zoom_pop, fade)."""
    id_eff_ctn = id_gen()
    id_set = id_gen()
    id_anim_eff = id_gen()

    if effect == "zoom_pop" and is_text_sp:
        effect = "fade"

    motion_xml = ""
    filt = "fade"
    preset_id, preset_sub = 10, 0

    if effect == "float_up":
        preset_id, preset_sub = 42, 4
        dy = float(param) if (param is not None and isinstance(param, (int, float))) else 0.0180
        id_motion = id_gen()
        motion_xml = f"""
        <p:animMotion origin="layout" path="M 0 {_fmt_num(dy)} L 0 0 E" ptsTypes="AA" rAng="0" pathEditMode="relative">
          <p:cBhvr>
            <p:cTn id="{id_motion}" dur="{dur_ms}" fill="hold" decel="75000"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
        </p:animMotion>"""

    elif effect == "fly_left":
        preset_id, preset_sub = 2, 8
        dx = float(param) if (param is not None and isinstance(param, (int, float))) else 0.0220
        id_motion = id_gen()
        motion_xml = f"""
        <p:animMotion origin="layout" path="M {_fmt_num(dx)} 0 L 0 0 E" ptsTypes="AA" rAng="0" pathEditMode="relative">
          <p:cBhvr>
            <p:cTn id="{id_motion}" dur="{dur_ms}" fill="hold" decel="75000"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
        </p:animMotion>"""

    elif effect == "fly_right":
        preset_id, preset_sub = 2, 2
        dx = float(param) if (param is not None and isinstance(param, (int, float))) else 0.0200
        id_motion = id_gen()
        motion_xml = f"""
        <p:animMotion origin="layout" path="M {_fmt_num(-dx)} 0 L 0 0 E" ptsTypes="AA" rAng="0" pathEditMode="relative">
          <p:cBhvr>
            <p:cTn id="{id_motion}" dur="{dur_ms}" fill="hold" decel="75000"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
        </p:animMotion>"""

    elif effect == "fly_up":
        preset_id, preset_sub = 2, 4
        dy = float(param) if (param is not None and isinstance(param, (int, float))) else 0.0240
        id_motion = id_gen()
        motion_xml = f"""
        <p:animMotion origin="layout" path="M 0 {_fmt_num(dy)} L 0 0 E" ptsTypes="AA" rAng="0" pathEditMode="relative">
          <p:cBhvr>
            <p:cTn id="{id_motion}" dur="{dur_ms}" fill="hold" decel="75000"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
        </p:animMotion>"""

    elif effect == "fly_down":
        preset_id, preset_sub = 2, 1
        dy = float(param) if (param is not None and isinstance(param, (int, float))) else 0.0240
        id_motion = id_gen()
        motion_xml = f"""
        <p:animMotion origin="layout" path="M 0 {_fmt_num(-dy)} L 0 0 E" ptsTypes="AA" rAng="0" pathEditMode="relative">
          <p:cBhvr>
            <p:cTn id="{id_motion}" dur="{dur_ms}" fill="hold" decel="75000"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
        </p:animMotion>"""

    elif effect == "zoom_pop":
        preset_id, preset_sub = 53, 16
        scale_pct = int(round(float(param) * 100000)) if (param is not None and isinstance(param, (int, float))) else 96000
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

    return f"""
    <p:par>
      <p:cTn id="{id_eff_ctn}" presetID="{preset_id}" presetClass="entr" presetSubtype="{preset_sub}" fill="hold" grpId="0" nodeType="{node_type}">
        <p:stCondLst><p:cond delay="{delay_ms}"/></p:stCondLst>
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
    </p:par>"""


def _insert_timing_schema_order(sld: etree._Element, timing_el: etree._Element) -> None:
    """Insert <p:timing> into <p:sld> respecting strict ECMA-376 schema order."""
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


def apply_packet_telemetry_choreography(
    slide: Any,
    packet_specs: Sequence[PacketFlightSpec] = (),
    pulse_specs: Sequence[NodePulseSpec] = (),
    extra_auto_items: Sequence[Tuple[Any, str, int, int]] = (),
    click_steps: Sequence[Sequence[Tuple[Any, str, int, int]]] = (),
) -> None:
    """
    Assemble and inject strict ECMA-376 <p:timing> with kinetic packet motion physics
    and telemetry beacon heartbeat pulsation into a slide.
    """
    sld = slide._element if hasattr(slide, "_element") else slide

    counter = [2]

    def next_id() -> int:
        counter[0] += 1
        return counter[0]

    seen_spids: list[int] = []
    seen_set: set[int] = set()
    entr_spids: set[int] = set()

    def reg_spid(sh: Any, is_entr: bool = True) -> Optional[int]:
        sid = resolve_spid(sh)
        if sid is None:
            return None
        if is_entr:
            if sid in entr_spids:
                return None
            entr_spids.add(sid)
        if sid not in seen_set:
            seen_set.add(sid)
            seen_spids.append(sid)
        return sid

    seq_children: list[str] = []

    # 1. Automatic Stage (slide transition completion)
    auto_inner: list[str] = []
    auto_count = 0

    # 1a. Heartbeat pulse on active server hubs and beacons (emphasis)
    for ps in pulse_specs:
        sid = reg_spid(ps.shape, is_entr=False)
        if sid is None:
            continue
        ntype = "afterEffect" if auto_count == 0 else "withEffect"
        auto_inner.append(_create_node_pulse_node(next_id, sid, ps, ntype))
        auto_count += 1

    # 1b. Extra auto structural elements (status chips, labels)
    for sh, eff, dly, dur in extra_auto_items:
        sid = reg_spid(sh, is_entr=True)
        if sid is None:
            continue
        ntype = "afterEffect" if auto_count == 0 else "withEffect"
        auto_inner.append(
            _create_standard_entrance_node(
                next_id, sid, eff, dly, dur, node_type=ntype, is_text_sp=_is_text_shape(sh)
            )
        )
        auto_count += 1

    # 1c. Kinetic Packet Flights (M {-dx} {-dy} L 0 0 E)
    for pk in packet_specs:
        sid = reg_spid(pk.shape, is_entr=True)
        if sid is None:
            continue
        ntype = "afterEffect" if auto_count == 0 else "withEffect"
        auto_inner.append(_create_packet_motion_node(next_id, sid, pk, ntype))
        auto_count += 1

    if auto_inner:
        auto_step_id = next_id()
        auto_grp_id = next_id()
        seq_children.append(f"""
        <p:par>
          <p:cTn id="{auto_step_id}" fill="hold">
            <p:stCondLst><p:cond delay="0"/></p:stCondLst>
            <p:childTnLst>
              <p:par>
                <p:cTn id="{auto_grp_id}" fill="hold">
                  <p:stCondLst><p:cond delay="0"/></p:stCondLst>
                  <p:childTnLst>{''.join(auto_inner)}</p:childTnLst>
                </p:cTn>
              </p:par>
            </p:childTnLst>
          </p:cTn>
        </p:par>""")

    # 2. Interactive Click Steps (KPI card reveals, speaker steps)
    for step in click_steps:
        if not step:
            continue
        step_inner: list[str] = []
        step_count = 0

        for sh, eff, dly, dur in step:
            sid = reg_spid(sh, is_entr=True)
            if sid is None:
                continue
            ntype = "clickEffect" if step_count == 0 else "withEffect"
            step_inner.append(
                _create_standard_entrance_node(
                    next_id, sid, eff, dly, dur, node_type=ntype, is_text_sp=_is_text_shape(sh)
                )
            )
            step_count += 1

        if step_inner:
            step_id = next_id()
            step_grp_id = next_id()
            seq_children.append(f"""
            <p:par>
              <p:cTn id="{step_id}" fill="hold">
                <p:stCondLst><p:cond delay="indefinite"/></p:stCondLst>
                <p:childTnLst>
                  <p:par>
                    <p:cTn id="{step_grp_id}" fill="hold">
                      <p:stCondLst><p:cond delay="0"/></p:stCondLst>
                      <p:childTnLst>{''.join(step_inner)}</p:childTnLst>
                    </p:cTn>
                  </p:par>
                </p:childTnLst>
              </p:cTn>
            </p:par>""")

    if not seq_children:
        return

    # Build <p:bldLst> with animBg="1" for WPS Presentation stability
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
    _insert_timing_schema_order(sld, timing_el)


# ==============================================================================
# SPECIALIZED CHOREOGRAPHERS FOR SLIDES 04, 07, 08, 12
# ==============================================================================

def choreograph_slide_04(slide: Any) -> None:
    """
    Slide 04: 4-Level On-Premise Tech Stack with Magistral Data Bus.
    - Active Hub Pulse: Layer 03 App & Media Core (!!hub_core).
    - Status Chip Pulse: TLS 1.3 + WSS (!!s01_chip_arch).
    - Magistral Data Bus (!!bus_link: 11.90, 2.00 -> 11.90, 5.15):
      4 packets (!!pkt_bus_pkt_1..4) cascade downwards along the bus.
      Math: dx = 0.0, dy = (py - 2.00) / SLIDE_H. Path = M 0 {-dy} L 0 0.
    - Click 1: Reveals bottom KPI cards (!!kpi_card_1..3).
    """
    hub_core = find_shape_by_name(slide, "!!hub_core")
    chip_arch = find_shape_by_name(slide, "!!s01_chip_arch")
    bus_link = find_shape_by_name(slide, "!!bus_link")
    bus_dots = find_shapes_by_prefix(slide, "!!pkt_bus")

    # 1. Hub & Beacon Pulses
    pulse_specs: list[NodePulseSpec] = []
    if hub_core:
        pulse_specs.append(build_node_pulse_spec(hub_core, delay_ms=180, dur_ms=580, pulse_scale=1.08))
    if chip_arch:
        pulse_specs.append(build_node_pulse_spec(chip_arch, delay_ms=240, dur_ms=520, pulse_scale=1.06))

    # 2. Packet Bus Stream (Start point at top of bus: x=11.90, y=2.00)
    start_bus_pos = (11.90, 2.00)
    if bus_link and hasattr(bus_link, "begin_x"):
        start_bus_pos = (bus_link.begin_x / EMU, bus_link.begin_y / EMU)

    packet_specs: list[PacketFlightSpec] = []
    if bus_dots:
        packet_specs = stream_connector_packets(
            packet_shapes=bus_dots,
            start_pos=start_bus_pos,
            base_delay_ms=260,
            stagger_interval_ms=130,
            dur_ms=520,
            accel=35000,
            decel=65000,
            tag_prefix="pkt_bus",
        )

    # 3. Extra auto items (status chips entrance if not morph)
    auto_items: list[Tuple[Any, str, int, int]] = []
    for chip_tag in ("!!s01_chip_stat", "!!s01_chip_sub"):
        sh = find_shape_by_name(slide, chip_tag)
        if sh:
            auto_items.append((sh, "zoom_pop", 60, 320))

    # 4. Click 1: KPI cards
    kpi_cards = find_shapes_by_prefix(slide, "!!kpi_card")
    click_steps = []
    if kpi_cards:
        step1 = [(kpi, "float_up", idx * 70, 360) for idx, kpi in enumerate(kpi_cards)]
        click_steps.append(step1)

    apply_packet_telemetry_choreography(
        slide=slide,
        packet_specs=packet_specs,
        pulse_specs=pulse_specs,
        extra_auto_items=auto_items,
        click_steps=click_steps,
    )


def choreograph_slide_07(slide: Any) -> None:
    """
    Slide 07: Media Pipeline (FFmpeg 6.1 + Local Whisper AI Hub).
    - Active Hub Pulse: Media Processing Hub (!!hub_core) heartbeat.
    - Status Chip Pulse: FFmpeg HLS VOD & Whisper Local.
    - Inflow Packet Stream (!!pkt_p1_pkt_1..2):
      From Host/Peer (2.98, 2.59) to Hub (5.74, 3.35).
    - Outflow Packet Stream (!!pkt_p2_pkt_1..2):
      From Hub (7.59, 3.35) to LMS (10.30, 2.59).
    - Click 1: Reveals bottom KPI cards (42s transcode, 0 ₽ AI, AES-128).
    """
    hub_core = find_shape_by_name(slide, "!!hub_core")
    chip_stat = find_shape_by_name(slide, "!!s01_chip_stat")
    chip_sub = find_shape_by_name(slide, "!!s01_chip_sub")

    # Inflow and Outflow packet dots
    pkt_in = find_shapes_by_prefix(slide, "!!pkt_p1")
    pkt_out = find_shapes_by_prefix(slide, "!!pkt_p2")

    pulse_specs: list[NodePulseSpec] = []
    if hub_core:
        pulse_specs.append(build_node_pulse_spec(hub_core, delay_ms=160, dur_ms=600, pulse_scale=1.09))
    if chip_stat:
        pulse_specs.append(build_node_pulse_spec(chip_stat, delay_ms=220, dur_ms=500, pulse_scale=1.05))
    if chip_sub:
        pulse_specs.append(build_node_pulse_spec(chip_sub, delay_ms=280, dur_ms=500, pulse_scale=1.05))

    packet_specs: list[PacketFlightSpec] = []
    # Inflow from peer: (2.98, 2.59)
    if pkt_in:
        in_specs = stream_connector_packets(
            pkt_in,
            start_pos=(2.98, 2.59),
            base_delay_ms=250,
            stagger_interval_ms=140,
            dur_ms=500,
            tag_prefix="pkt_media_in",
        )
        packet_specs.extend(in_specs)

    # Outflow from hub: (7.59, 3.35)
    if pkt_out:
        out_specs = stream_connector_packets(
            pkt_out,
            start_pos=(7.59, 3.35),
            base_delay_ms=480,
            stagger_interval_ms=140,
            dur_ms=500,
            tag_prefix="pkt_media_out",
        )
        packet_specs.extend(out_specs)

    # Auto items: orbit node labels entrance
    auto_items: list[Tuple[Any, str, int, int]] = []
    for tag in ("!!node_peer_label", "!!node_user_label", "!!node_lms_label", "!!node_webrtc_label"):
        sh = find_shape_by_name(slide, tag)
        if sh:
            auto_items.append((sh, "float_up", 120, 340))

    # Click 1: KPI cards
    kpi_cards = find_shapes_by_prefix(slide, "!!kpi_card")
    click_steps = []
    if kpi_cards:
        step1 = [(kpi, "float_up", idx * 70, 360) for idx, kpi in enumerate(kpi_cards)]
        click_steps.append(step1)

    apply_packet_telemetry_choreography(
        slide=slide,
        packet_specs=packet_specs,
        pulse_specs=pulse_specs,
        extra_auto_items=auto_items,
        click_steps=click_steps,
    )


def choreograph_slide_08(slide: Any) -> None:
    """
    Slide 08: WebRTC Live Webinars (Reference Architecture 1:1).
    - Active Hub Pulse: Workman Hub :5002 (!!hub_core) Signaling & SFU Relay.
    - Live Telemetry RTT Beacon Pulse: RTT 29 ms (!!s08_chip_rtt).
    - Status Chip Pulse: SFU Relay Active (!!s01_chip_stat).
    - STUN/TURN Chip (!!s08_stun_chip): Entrance float_up.
    - 4 Network Packet Flight Streams (M {-dx} {-dy} L 0 0):
      1. Inbound Host Stream (!!pkt_stream_in_pkt_1..4): Host (3.57, 3.41) -> Hub (5.74, 3.35).
      2. Outbound Stream A (!!pkt_stream_a_pkt_1..3): Hub (7.59, 3.35) -> Student A (9.70, 2.29).
      3. Outbound Stream B (!!pkt_stream_b_pkt_1..4): Hub (7.59, 3.35) -> Student B (10.20, 3.47).
      4. Outbound Stream C (!!pkt_stream_c_pkt_1..3): Hub (7.59, 3.35) -> Student C (9.70, 4.64).
    - Cascaded timing: Inbound hits hub at ~450ms, Outbound radiates outwards at ~520ms!
    - Click 1: Reveals bottom KPI cards (P2P & SFU, <50ms RTT, On-Premise).
    """
    hub_core = find_shape_by_name(slide, "!!hub_core")
    chip_rtt = find_shape_by_name(slide, "!!s08_chip_rtt")
    chip_stat = find_shape_by_name(slide, "!!s01_chip_stat")
    chip_stun = find_shape_by_name(slide, "!!s08_stun_chip")

    # 1. Heartbeat Pulses
    pulse_specs: list[NodePulseSpec] = []
    if hub_core:
        pulse_specs.append(build_node_pulse_spec(hub_core, delay_ms=140, dur_ms=620, pulse_scale=1.09))
    if chip_rtt:
        # High-visibility telemetry heartbeat for RTT 29ms
        pulse_specs.append(build_node_pulse_spec(chip_rtt, delay_ms=200, dur_ms=500, pulse_scale=1.08))
    if chip_stat:
        pulse_specs.append(build_node_pulse_spec(chip_stat, delay_ms=260, dur_ms=480, pulse_scale=1.05))

    # 2. Multi-channel Packet Streams
    packet_specs: list[PacketFlightSpec] = []

    # Stream 1: Inbound from Host (3.57, 3.41)
    pkts_in = find_shapes_by_prefix(slide, "!!pkt_stream_in")
    if pkts_in:
        in_stream = stream_connector_packets(
            pkts_in,
            start_pos=(3.57, 3.41),
            base_delay_ms=220,
            stagger_interval_ms=100,
            dur_ms=460,
            tag_prefix="pkt_host_in",
        )
        packet_specs.extend(in_stream)

    # Stream 2: Outbound to Student A (from 7.59, 3.35)
    pkts_a = find_shapes_by_prefix(slide, "!!pkt_stream_a")
    if pkts_a:
        stream_a = stream_connector_packets(
            pkts_a,
            start_pos=(7.59, 3.35),
            base_delay_ms=500,
            stagger_interval_ms=110,
            dur_ms=480,
            tag_prefix="pkt_sfu_a",
        )
        packet_specs.extend(stream_a)

    # Stream 3: Outbound to Student B (from 7.59, 3.35)
    pkts_b = find_shapes_by_prefix(slide, "!!pkt_stream_b")
    if pkts_b:
        stream_b = stream_connector_packets(
            pkts_b,
            start_pos=(7.59, 3.35),
            base_delay_ms=520,
            stagger_interval_ms=100,
            dur_ms=480,
            tag_prefix="pkt_sfu_b",
        )
        packet_specs.extend(stream_b)

    # Stream 4: Outbound to Student C (from 7.59, 3.35)
    pkts_c = find_shapes_by_prefix(slide, "!!pkt_stream_c")
    if pkts_c:
        stream_c = stream_connector_packets(
            pkts_c,
            start_pos=(7.59, 3.35),
            base_delay_ms=550,
            stagger_interval_ms=110,
            dur_ms=480,
            tag_prefix="pkt_sfu_c",
        )
        packet_specs.extend(stream_c)

    # 3. Auto items (STUN chip + student labels)
    auto_items: list[Tuple[Any, str, int, int]] = []
    if chip_stun:
        auto_items.append((chip_stun, "float_up", 180, 320))

    subnote = find_shape_by_name(slide, "!!s08_subnote_label")
    if subnote:
        auto_items.append((subnote, "float_up", 240, 320))

    # 4. Click 1: KPI cards
    kpi_cards = find_shapes_by_prefix(slide, "!!kpi_card")
    click_steps = []
    if kpi_cards:
        step1 = [(kpi, "float_up", idx * 70, 360) for idx, kpi in enumerate(kpi_cards)]
        click_steps.append(step1)

    apply_packet_telemetry_choreography(
        slide=slide,
        packet_specs=packet_specs,
        pulse_specs=pulse_specs,
        extra_auto_items=auto_items,
        click_steps=click_steps,
    )


def choreograph_slide_12(slide: Any) -> None:
    """
    Slide 12: Stress Test 500 Online (<45ms, 85 MB RAM).
    - Active Stress Hub Pulse: Workman Stress Node (!!hub_core) high-energy pulse.
    - Active Telemetry Chips Pulse:
      * 500 ONLINE WS (!!s12_chip_stat)
      * 85 MB RAM (!!s12_chip_arch)
    - JMeter Stress Load Inflow (!!pkt_p1_pkt_1..3):
      From JMeter Generator (3.55, 2.70) to Hub (5.74, 3.35).
    - RAM / Telemetry Monitor Outflow (!!pkt_p2_pkt_1..3):
      From Hub (7.59, 3.35) to RAM Monitoring (9.80, 2.70).
    - Click Steps:
      * Click 1: Reveals stress test metrics & RAM efficiency (kpi_card_1, kpi_card_2).
      * Click 2: Reveals latency SLA guarantee <45ms (kpi_card_3).
    """
    hub_core = find_shape_by_name(slide, "!!hub_core")
    chip_stat = find_shape_by_name(slide, "!!s12_chip_stat")
    chip_arch = find_shape_by_name(slide, "!!s12_chip_arch")
    chip_sub = find_shape_by_name(slide, "!!s12_chip_sub")

    pkt_load = find_shapes_by_prefix(slide, "!!pkt_p1")
    pkt_metrics = find_shapes_by_prefix(slide, "!!pkt_p2")

    # 1. Heartbeat Pulses
    pulse_specs: list[NodePulseSpec] = []
    if hub_core:
        pulse_specs.append(build_node_pulse_spec(hub_core, delay_ms=140, dur_ms=560, pulse_scale=1.10))
    if chip_stat:
        pulse_specs.append(build_node_pulse_spec(chip_stat, delay_ms=200, dur_ms=500, pulse_scale=1.08))
    if chip_arch:
        pulse_specs.append(build_node_pulse_spec(chip_arch, delay_ms=260, dur_ms=500, pulse_scale=1.07))
    if chip_sub:
        pulse_specs.append(build_node_pulse_spec(chip_sub, delay_ms=320, dur_ms=480, pulse_scale=1.05))

    # 2. Streams
    packet_specs: list[PacketFlightSpec] = []
    # JMeter inflow: (3.55, 2.70)
    if pkt_load:
        in_stream = stream_connector_packets(
            pkt_load,
            start_pos=(3.55, 2.70),
            base_delay_ms=240,
            stagger_interval_ms=110,
            dur_ms=480,
            tag_prefix="pkt_stress_in",
        )
        packet_specs.extend(in_stream)

    # Monitor outflow: (7.59, 3.35)
    if pkt_metrics:
        out_stream = stream_connector_packets(
            pkt_metrics,
            start_pos=(7.59, 3.35),
            base_delay_ms=460,
            stagger_interval_ms=110,
            dur_ms=480,
            tag_prefix="pkt_telemetry_out",
        )
        packet_specs.extend(out_stream)

    # 3. Auto items
    auto_items: list[Tuple[Any, str, int, int]] = []
    for tag in ("!!node_peer_label", "!!node_user_label", "!!node_lms_label", "!!node_webrtc_label"):
        sh = find_shape_by_name(slide, tag)
        if sh:
            auto_items.append((sh, "float_up", 120, 320))

    # 4. Click Steps (budget = 2 clicks)
    click_steps = []
    kpi_1 = find_shape_by_name(slide, "!!kpi_card_1")
    kpi_2 = find_shape_by_name(slide, "!!kpi_card_2")
    kpi_3 = find_shape_by_name(slide, "!!kpi_card_3")

    step1 = []
    if kpi_1:
        step1.append((kpi_1, "float_up", 0, 360))
    if kpi_2:
        step1.append((kpi_2, "float_up", 80, 360))
    if step1:
        click_steps.append(step1)

    step2 = []
    if kpi_3:
        step2.append((kpi_3, "float_up", 0, 360))
    if step2:
        click_steps.append(step2)

    apply_packet_telemetry_choreography(
        slide=slide,
        packet_specs=packet_specs,
        pulse_specs=pulse_specs,
        extra_auto_items=auto_items,
        click_steps=click_steps,
    )


# ==============================================================================
# GENERAL / UNIVERSAL DISPATCHER
# ==============================================================================

def choreograph_generic_packet_slide(slide: Any) -> bool:
    """
    Fallback choreographer for any slide containing packet dots (!!pkt_*)
    and active hubs (!!hub_core).
    """
    hub_core = find_shape_by_name(slide, "!!hub_core")
    pulse_specs: list[NodePulseSpec] = []
    if hub_core:
        pulse_specs.append(build_node_pulse_spec(hub_core, delay_ms=150, dur_ms=580, pulse_scale=1.08))

    # Discover packet dots
    pkt_dots = [sh for sh in slide.shapes if "pkt" in sh.name.lower()]
    if not pkt_dots and not pulse_specs:
        return False

    packet_specs: list[PacketFlightSpec] = []
    # If connector lines exist, correlate packet dots with nearest connector start
    connectors = [sh for sh in slide.shapes if "link" in sh.name.lower() or "conn" in sh.name.lower()]
    
    for dot in pkt_dots:
        cx, cy = get_shape_center_inches(dot)
        # Find closest connector begin point
        best_start = (cx - 0.5, cy)
        min_dist = float("inf")
        for conn in connectors:
            if hasattr(conn, "begin_x"):
                bx = conn.begin_x / EMU
                by = conn.begin_y / EMU
                dist = math.hypot(cx - bx, cy - by)
                if dist < min_dist:
                    min_dist = dist
                    best_start = (bx, by)
        spec = build_packet_flight_spec(dot, start_pos=best_start, target_pos=(cx, cy), delay_ms=250, dur_ms=480)
        packet_specs.append(spec)

    kpi_cards = find_shapes_by_prefix(slide, "!!kpi_card")
    click_steps = []
    if kpi_cards:
        click_steps.append([(kpi, "float_up", idx * 70, 360) for idx, kpi in enumerate(kpi_cards)])

    apply_packet_telemetry_choreography(
        slide=slide,
        packet_specs=packet_specs,
        pulse_specs=pulse_specs,
        click_steps=click_steps,
    )
    return True


def apply_packet_choreo(slide: Any, slide_num: Optional[int] = None) -> bool:
    """
    Universal entry point: applies tailored packet & telemetry choreography
    to Slides 04, 07, 08, 12, or auto-detects generic packet slides.
    """
    if slide_num == 4:
        choreograph_slide_04(slide)
        return True
    elif slide_num == 7:
        choreograph_slide_07(slide)
        return True
    elif slide_num == 8:
        choreograph_slide_08(slide)
        return True
    elif slide_num == 12:
        choreograph_slide_12(slide)
        return True

    # Check slide contents for slide 04, 07, 08, 12 signatures
    names = {sh.name for sh in slide.shapes}
    if "!!bus_link" in names or "!!pkt_bus_pkt_1" in names:
        choreograph_slide_04(slide)
        return True
    if "!!s08_chip_rtt" in names or "!!pkt_stream_in_pkt_1" in names:
        choreograph_slide_08(slide)
        return True
    if "!!s12_chip_stat" in names:
        choreograph_slide_12(slide)
        return True
    if "MEDIA" in str(names) or ("!!pkt_p1_pkt_1" in names and "!!node_lms" in names):
        choreograph_slide_07(slide)
        return True

    return choreograph_generic_packet_slide(slide)


def apply_all_packet_choreography(pptx_path: Union[str, Path], target_slides: Sequence[int] = (4, 7, 8, 12)) -> None:
    """Batch-apply packet telemetry choreography to target slides in a PPTX file."""
    from pptx import Presentation

    path = Path(pptx_path)
    prs = Presentation(str(path))
    applied_count = 0

    for idx, slide in enumerate(prs.slides):
        snum = idx + 1
        if snum in target_slides:
            apply_packet_choreo(slide, slide_num=snum)
            applied_count += 1

    prs.save(str(path))
    print(f"[PacketChoreo] Successfully applied kinetics to {applied_count} slides in {path.name}")


# ==============================================================================
# SELF-TEST & VERIFICATION SUITE
# ==============================================================================

if __name__ == "__main__":
    import sys
    print("=" * 70)
    print("CINEMA V2 PACKET CHOREOGRAPHY ENGINE — UNIT TEST SUITE")
    print("=" * 70)

    # 1. Delta physics calculation test
    start_pt = (3.57, 3.41)
    target_pt = (5.74, 3.35)
    dx, dy = calculate_packet_motion_delta(start_pt, target_pt)
    print(f"[Тест 1] Вектор смещения (dx, dy): dx={dx:.4f}, dy={dy:.4f}")
    assert abs(dx - (5.74 - 3.57) / SLIDE_W) < 1e-6
    assert abs(dy - (3.35 - 3.41) / SLIDE_H) < 1e-6
    print(f"         animMotion path: M {-dx:.4f} {-dy:.4f} L 0 0")
    print("         -> Векторная физика M {-dx} {-dy} L 0 0: OK (100% точность)")

    # 2. Test XML generation on test PPTX
    test_pptx = Path(r"c:\Users\rytov\Downloads\Skillup antigrav\presentation_cinema_v2\SkillUp_Cinema_v2.pptx")
    if test_pptx.exists():
        from pptx import Presentation
        prs = Presentation(str(test_pptx))
        print(f"[Тест 2] Тестирование слайдов 04, 07, 08, 12 в {test_pptx.name}...")
        for snum in (4, 7, 8, 12):
            slide = prs.slides[snum - 1]
            apply_packet_choreo(slide, slide_num=snum)
            sld = slide._element
            timing = sld.find(f"{{{P_NS}}}timing")
            assert timing is not None, f"Slide {snum} timing is None!"
            raw_t = etree.tostring(timing, encoding="unicode")
            assert "animMotion" in raw_t, f"Slide {snum} missing animMotion!"
            assert "animScale" in raw_t, f"Slide {snum} missing animScale (pulse)!"
            assert "bldLst" in raw_t, f"Slide {snum} missing bldLst!"
            assert 'animBg="1"' in raw_t, f"Slide {snum} missing animBg='1'!"
            print(f"         Слайд {snum:02d}: timing XML OK, animMotion + animScale + bldLst валидны.")
        print("=" * 70)
        print("ВСЕ ТЕСТЫ ПАКЕТНОЙ ХОРЕОГРАФИИ V2 УСПЕШНО ПРОЙДЕНЫ!")
        print("=" * 70)
