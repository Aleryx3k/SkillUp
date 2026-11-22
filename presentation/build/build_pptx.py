import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from lxml import etree
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR, MSO_AUTO_SIZE
from pptx.enum.shapes import MSO_SHAPE

ROOT = Path(r"c:\Users\rytov\Downloads\Skillup antigrav")
ASSETS_DIR = ROOT / "presentation" / "build" / "assets"
OUT_PPTX = Path(os.environ.get("SKILLUP_PPTX_PATH", str(ROOT / "presentation" / "SkillUp_Presentation.pptx")))

SLIDE_W = 13.333
SLIDE_H = 7.5

P_NS = "http://schemas.openxmlformats.org/presentationml/2006/main"

# Palette from skillup2/figma-mockup/tokens.json
C = {
    "light_bg": RGBColor(0xF2, 0xF4, 0xFB),
    "surface": RGBColor(0xFF, 0xFF, 0xFF),
    "text": RGBColor(0x14, 0x15, 0x2E),
    "muted": RGBColor(0x5B, 0x5E, 0x78),
    "line": RGBColor(0xDF, 0xE2, 0xF0),
    "slate100": RGBColor(0xE9, 0xEC, 0xF7),
    "slate300": RGBColor(0xC9, 0xCD, 0xE2),
    "cobalt": RGBColor(0x2F, 0x4B, 0xFF),
    "cobalt_hover": RGBColor(0x22, 0x38, 0xD6),
    "cobalt_soft": RGBColor(0xE8, 0xEC, 0xFF),
    "indigo": RGBColor(0x5B, 0x4B, 0xFF),
    "indigo_soft": RGBColor(0xEC, 0xE9, 0xFF),
    "lemon": RGBColor(0xFF, 0xE4, 0x5C),
    "pink": RGBColor(0xD8, 0x1B, 0x7A),
    "pink_soft": RGBColor(0xFD, 0xE7, 0xF2),
    "danger": RGBColor(0xC2, 0x26, 0x4B),
    "ok": RGBColor(0x0B, 0x5C, 0x41),
    "ok_bg": RGBColor(0xD6, 0xF5, 0xE8),
    # Dark theme
    "dark_bg": RGBColor(0x0F, 0x10, 0x20),
    "dark_surface": RGBColor(0x17, 0x19, 0x32),
    "dark_line": RGBColor(0x29, 0x2A, 0x4A),
    "dark_text": RGBColor(0xF1, 0xF2, 0xFB),
    "dark_muted": RGBColor(0xA3, 0xA7, 0xC8),
    "dark_cobalt": RGBColor(0x8F, 0xA3, 0xFF),
    "dark_cobalt_soft": RGBColor(0x1D, 0x23, 0x50),
    "dark_indigo": RGBColor(0xB7, 0xA6, 0xFF),
    "dark_indigo_bg": RGBColor(0x23, 0x1F, 0x4D),
    "dark_pink": RGBColor(0xFF, 0x80, 0xBF),
    "dark_pink_soft": RGBColor(0x3A, 0x18, 0x30),
    "dark_ok": RGBColor(0x8F, 0xE3, 0xBE),
    "dark_ok_bg": RGBColor(0x11, 0x3D, 0x31),
    "white": RGBColor(0xFF, 0xFF, 0xFF),
}

FONT_MAIN = "Segoe UI"
FONT_NUM = "Bahnschrift"

_FONT_CACHE = {}
_MEASURE_DRAW = ImageDraw.Draw(Image.new("RGB", (10, 10)))


def _get_ttf(font_name: str, pt: float, bold: bool):
    key = (font_name.lower(), round(pt, 2), bool(bold))
    if key not in _FONT_CACHE:
        px = max(8, int(round(pt * 96.0 / 72.0)))
        if "bahnschrift" in font_name.lower() and os.path.exists(r"C:\Windows\Fonts\bahnschrift.ttf"):
            path = r"C:\Windows\Fonts\bahnschrift.ttf"
        elif bold and os.path.exists(r"C:\Windows\Fonts\segoeuib.ttf"):
            path = r"C:\Windows\Fonts\segoeuib.ttf"
        elif os.path.exists(r"C:\Windows\Fonts\segoeui.ttf"):
            path = r"C:\Windows\Fonts\segoeui.ttf"
        else:
            path = r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf"
        _FONT_CACHE[key] = ImageFont.truetype(path, px)
    return _FONT_CACHE[key]


def measure_text_width_in(text: str, pt: float, bold: bool = False, font_name: str = FONT_MAIN) -> float:
    font = _get_ttf(font_name, pt, bold)
    return float(_MEASURE_DRAW.textlength(text, font=font)) / 96.0


def calc_badge_width(text: str, pt: float = 9.0, bold: bool = True, min_w: float = 0.50, max_w: float = 5.5) -> float:
    needed = measure_text_width_in(text, pt, bold, FONT_MAIN) * 1.24 + 0.30
    return max(min_w, min(max_w, round(needed, 2)))


# ==============================================================================
# SHAPE HELPERS
# ==============================================================================

def set_bg(slide, color: RGBColor):
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = color


def set_round_radius(shape, radius_val: float = 0.06):
    try:
        shape.adjustments[0] = radius_val
    except Exception:
        pass


def disable_shadow(shape):
    try:
        shape.shadow.inherit = False
    except Exception:
        pass


def add_card(
    slide,
    x: float,
    y: float,
    w: float,
    h: float,
    fill: RGBColor,
    border: RGBColor = None,
    border_pt: float = 1.0,
    radius: float = 0.06,
):
    sh = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE,
        Inches(x),
        Inches(y),
        Inches(w),
        Inches(h),
    )
    disable_shadow(sh)
    set_round_radius(sh, radius)
    sh.fill.solid()
    sh.fill.fore_color.rgb = fill
    if border is not None:
        sh.line.color.rgb = border
        sh.line.width = Pt(border_pt)
    else:
        sh.line.fill.background()
    return sh


def add_rect(
    slide,
    x: float,
    y: float,
    w: float,
    h: float,
    fill: RGBColor,
    border: RGBColor = None,
    border_pt: float = 1.0,
):
    sh = slide.shapes.add_shape(
        MSO_SHAPE.RECTANGLE,
        Inches(x),
        Inches(y),
        Inches(w),
        Inches(h),
    )
    disable_shadow(sh)
    sh.fill.solid()
    sh.fill.fore_color.rgb = fill
    if border is not None:
        sh.line.color.rgb = border
        sh.line.width = Pt(border_pt)
    else:
        sh.line.fill.background()
    return sh


def add_text(
    slide,
    x: float,
    y: float,
    w: float,
    h: float,
    text: str,
    size: float = 11.5,
    color: RGBColor = None,
    bold: bool = False,
    font_name: str = FONT_MAIN,
    align=PP_ALIGN.LEFT,
    valign=MSO_ANCHOR.TOP,
    line_spacing: float = 1.15,
    margin_lr: float = 0.04,
    margin_tb: float = 0.02,
    space_after_pt: float = 2.5,
    word_wrap: bool = True,
):
    if color is None:
        color = C["text"]
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = word_wrap
    tf.auto_size = MSO_AUTO_SIZE.NONE
    tf.vertical_anchor = valign
    tf.margin_left = Inches(margin_lr)
    tf.margin_right = Inches(margin_lr)
    tf.margin_top = Inches(margin_tb)
    tf.margin_bottom = Inches(margin_tb)

    lines = text.split("\n")
    for idx, line in enumerate(lines):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = line_spacing
        p.space_after = Pt(space_after_pt) if idx < len(lines) - 1 else Pt(0)
        run = p.add_run()
        run.text = line
        run.font.name = font_name
        run.font.size = Pt(size)
        run.font.bold = bold
        run.font.color.rgb = color
    return tb


def add_rich_paragraphs(
    slide,
    x: float,
    y: float,
    w: float,
    h: float,
    items: list[tuple[str, float, RGBColor, bool, float, str]],
    align=PP_ALIGN.LEFT,
    valign=MSO_ANCHOR.TOP,
    line_spacing: float = 1.14,
    margin_lr: float = 0.04,
    margin_tb: float = 0.02,
):
    """
    items: list of (text, pt_size, color, bold, space_after_pt[, font_name])
    Supporting 5-tuples (default FONT_MAIN) or 6-tuples.
    """
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.auto_size = MSO_AUTO_SIZE.NONE
    tf.vertical_anchor = valign
    tf.margin_left = Inches(margin_lr)
    tf.margin_right = Inches(margin_lr)
    tf.margin_top = Inches(margin_tb)
    tf.margin_bottom = Inches(margin_tb)

    first = True
    for item in items:
        if len(item) == 5:
            txt, sz, col, bld, sp = item
            fname = FONT_MAIN
        else:
            txt, sz, col, bld, sp, fname = item
        sub_lines = txt.split("\n")
        for s_idx, sub in enumerate(sub_lines):
            p = tf.paragraphs[0] if first else tf.add_paragraph()
            first = False
            p.alignment = align
            p.line_spacing = line_spacing
            p.space_after = Pt(sp if s_idx == len(sub_lines) - 1 else min(sp, 2.0))
            r = p.add_run()
            r.text = sub
            r.font.name = fname
            r.font.size = Pt(sz)
            r.font.bold = bld
            r.font.color.rgb = col
    return tb


def add_badge(
    slide,
    x: float,
    y: float,
    w: float,
    h: float,
    text: str,
    bg: RGBColor,
    fg: RGBColor,
    size: float = 9.0,
    bold: bool = True,
    border: RGBColor = None,
    auto_fit: bool = True,
):
    if auto_fit:
        w = max(w, calc_badge_width(text, size, bold, min_w=w))
    sh = add_card(slide, x, y, w, h, fill=bg, border=border, border_pt=0.8, radius=0.5)
    tf = sh.text_frame
    tf.word_wrap = False
    tf.auto_size = MSO_AUTO_SIZE.NONE
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = Inches(0.06)
    tf.margin_right = Inches(0.06)
    tf.margin_top = Inches(0.01)
    tf.margin_bottom = Inches(0.01)
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = text
    r.font.name = FONT_MAIN
    r.font.size = Pt(size)
    r.font.bold = bold
    r.font.color.rgb = fg
    return sh


def add_logo(slide, x: float, y: float, dark: bool = False, scale: float = 1.0):
    skill_col = C["white"] if dark else C["text"]
    w1 = 0.66 * scale
    h1 = 0.44 * scale
    w2 = 0.54 * scale
    h2 = 0.38 * scale
    s1 = add_text(
        slide,
        x,
        y,
        w1,
        h1,
        "Skill",
        size=18 * scale,
        color=skill_col,
        bold=True,
        valign=MSO_ANCHOR.MIDDLE,
        margin_lr=0.0,
        margin_tb=0.0,
        word_wrap=False,
    )
    pill = add_card(
        slide,
        x + 0.68 * scale,
        y + 0.03 * scale,
        w2,
        h2,
        fill=C["lemon"],
        border=None,
        radius=0.25,
    )
    tf = pill.text_frame
    tf.word_wrap = False
    tf.auto_size = MSO_AUTO_SIZE.NONE
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.margin_left = Inches(0.02)
    tf.margin_right = Inches(0.02)
    tf.margin_top = Inches(0.0)
    tf.margin_bottom = Inches(0.0)
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = "Up"
    r.font.name = FONT_MAIN
    r.font.size = Pt(15.5 * scale)
    r.font.bold = True
    r.font.color.rgb = C["text"]
    return [s1, pill]


def add_header(
    slide,
    block_label: str,
    title: str,
    slide_num: int,
    total: int = 16,
    dark: bool = False,
    badge_bg: RGBColor = None,
    badge_fg: RGBColor = None,
):
    set_bg(slide, C["dark_bg"] if dark else C["light_bg"])
    if badge_bg is None:
        badge_bg = C["dark_cobalt_soft"] if dark else C["cobalt_soft"]
    if badge_fg is None:
        badge_fg = C["dark_cobalt"] if dark else C["cobalt"]

    bw = calc_badge_width(block_label, 9.0, True, min_w=2.1)
    badge_sh = add_badge(slide, 0.55, 0.30, bw, 0.34, block_label, badge_bg, badge_fg, size=9.0, bold=True)
    # Logo right-aligned cleanly within 12.78 right margin
    add_logo(slide, 11.61, 0.27, dark=dark, scale=0.92)

    title_col = C["dark_text"] if dark else C["text"]
    title_sh = add_text(slide, 0.55, 0.68, 12.23, 0.56, title, size=21.2, color=title_col, bold=True, line_spacing=1.08)

    line_col = C["dark_line"] if dark else C["line"]
    add_rect(slide, 0.55, 1.29, 12.23, 0.015, fill=line_col)

    # Footer (static)
    add_rect(slide, 0.55, 7.02, 12.23, 0.012, fill=line_col)
    foot_col = C["dark_muted"] if dark else C["muted"]
    add_text(
        slide,
        0.55,
        7.08,
        9.5,
        0.30,
        "SkillUp · Удобное онлайн-образование с защищённым доступом",
        size=9.2,
        color=foot_col,
        bold=False,
    )
    add_text(
        slide,
        11.2,
        7.08,
        1.58,
        0.30,
        f"{slide_num:02d} / {total:02d}",
        size=9.2,
        color=title_col,
        bold=True,
        align=PP_ALIGN.RIGHT,
    )
    return [badge_sh, title_sh]


def add_image_fit(slide, img_path: Path, box_x: float, box_y: float, box_w: float, box_h: float, center: bool = True):
    with Image.open(img_path) as im:
        pw, ph = im.size
    ratio = pw / ph
    box_ratio = box_w / box_h
    if ratio > box_ratio:
        w = box_w
        h = w / ratio
    else:
        h = box_h
        w = h * ratio
    x = box_x + (box_w - w) / 2.0 if center else box_x
    y = box_y + (box_h - h) / 2.0 if center else box_y
    return slide.shapes.add_picture(str(img_path), Inches(x), Inches(y), width=Inches(w), height=Inches(h))


def add_arrow_right(slide, x: float, y: float, w: float, h: float, fill: RGBColor):
    sh = slide.shapes.add_shape(MSO_SHAPE.RIGHT_ARROW, Inches(x), Inches(y), Inches(w), Inches(h))
    disable_shadow(sh)
    sh.fill.solid()
    sh.fill.fore_color.rgb = fill
    sh.line.fill.background()
    return sh


def add_arrow_down(slide, x: float, y: float, w: float, h: float, fill: RGBColor):
    sh = slide.shapes.add_shape(MSO_SHAPE.DOWN_ARROW, Inches(x), Inches(y), Inches(w), Inches(h))
    disable_shadow(sh)
    sh.fill.solid()
    sh.fill.fore_color.rgb = fill
    sh.line.fill.background()
    return sh


def set_notes(slide, text: str):
    notes_slide = slide.notes_slide
    tf = notes_slide.notes_text_frame
    tf.text = text.strip()


# ==============================================================================
# OOXML TRANSITIONS & HYBRID ANIMATIONS (PowerPoint + WPS Presentation)
# ==============================================================================

def add_slide_transition(slide, kind: str = "fade", spd: str = "fast"):
    """Insert valid ECMA-376 <p:transition> into <p:sld> after <p:clrMapOvr> and before <p:timing>/<p:extLst>."""
    sld = slide._element
    for tag in ("transition",):
        old = sld.find(f"{{{P_NS}}}{tag}")
        if old is not None:
            sld.remove(old)

    tr_map = {
        "push_left": '<p:push dir="l"/>',
        "wipe_left": '<p:wipe dir="l"/>',
        "wipe_down": '<p:wipe dir="d"/>',
        "cover_left": '<p:cover dir="l"/>',
        "split_out": '<p:split orient="vert" dir="out"/>',
        "zoom_in": '<p:zoom dir="in"/>',
        "fade": "<p:fade/>",
    }
    inner_tr = tr_map.get(kind, "<p:fade/>")
    xml = f'<p:transition xmlns:p="{P_NS}" spd="{spd}" advClick="1">{inner_tr}</p:transition>'
    tr_el = etree.fromstring(xml)

    # Order in CT_Slide: cSld, clrMapOvr, transition, timing, extLst
    timing_el = sld.find(f"{{{P_NS}}}timing")
    ext_el = sld.find(f"{{{P_NS}}}extLst")
    if timing_el is not None:
        sld.insert(list(sld).index(timing_el), tr_el)
    elif ext_el is not None:
        sld.insert(list(sld).index(ext_el), tr_el)
    else:
        sld.append(tr_el)


def _build_effect_xml(id_gen, spid: int, effect: str, node_type: str, delay_ms: int, dur_ms: int = 360) -> str:
    """
    Build a 2-level wrapper + effect <p:par> for a single shape.
    Supported effects: 'fade', 'float_up', 'zoom_pop', 'fly_left', 'fly_right', 'wipe_right', 'wipe_down'.
    """
    id_wrap = id_gen()
    id_eff_ctn = id_gen()
    id_set = id_gen()
    id_anim_eff = id_gen()

    motion_xml = ""
    if effect == "float_up":
        preset_id, preset_sub = 42, 4
        filt = "fade"
        dur_ms = max(dur_ms, 360)
        id_motion = id_gen()
        motion_xml = f"""
        <p:animMotion origin="layout" path="M 0 0.036 L 0 0" pathEditMode="relative" rAng="0" ptsTypes="">
          <p:cBhvr>
            <p:cTn id="{id_motion}" dur="{dur_ms}" fill="hold" decel="75000"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
        </p:animMotion>"""
    elif effect == "zoom_pop":
        preset_id, preset_sub = 53, 16
        filt = "fade"
        dur_ms = max(dur_ms, 360)
        id_scale = id_gen()
        motion_xml = f"""
        <p:animScale>
          <p:cBhvr>
            <p:cTn id="{id_scale}" dur="{dur_ms}" fill="hold" decel="75000"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
          <p:from x="86000" y="86000"/>
          <p:to x="100000" y="100000"/>
        </p:animScale>"""
    elif effect == "fly_left":
        preset_id, preset_sub = 2, 8
        filt = "fade"
        dur_ms = max(dur_ms, 360)
        id_motion = id_gen()
        motion_xml = f"""
        <p:animMotion origin="layout" path="M 0.048 0 L 0 0" pathEditMode="relative" rAng="0" ptsTypes="">
          <p:cBhvr>
            <p:cTn id="{id_motion}" dur="{dur_ms}" fill="hold" decel="80000"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
        </p:animMotion>"""
    elif effect == "fly_right":
        preset_id, preset_sub = 2, 2
        filt = "fade"
        dur_ms = max(dur_ms, 360)
        id_motion = id_gen()
        motion_xml = f"""
        <p:animMotion origin="layout" path="M -0.048 0 L 0 0" pathEditMode="relative" rAng="0" ptsTypes="">
          <p:cBhvr>
            <p:cTn id="{id_motion}" dur="{dur_ms}" fill="hold" decel="80000"/>
            <p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>
          </p:cBhvr>
        </p:animMotion>"""
    elif effect == "wipe_right":
        preset_id, preset_sub = 22, 8
        filt = "wipe(right)"
        dur_ms = 280
    elif effect == "wipe_down":
        preset_id, preset_sub = 22, 4
        filt = "wipe(down)"
        dur_ms = 280
    else:
        preset_id, preset_sub = 10, 0
        filt = "fade"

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


def apply_hybrid_animations(
    slide,
    auto_items: list[tuple[object, str, int]],
    click_steps: list[list[tuple[object, str, int]]],
):
    """
    Add valid ECMA-376 <p:timing> for hybrid entrance animations:
      - auto_items: [(shape, effect, delay_ms), ...] play automatically on slide enter
      - click_steps: [ [(shape, effect, delay_ms), ...], ... ] play per click
    """
    sld = slide._element
    old = sld.find(f"{{{P_NS}}}timing")
    if old is not None:
        sld.remove(old)

    counter = [2]

    def next_id() -> int:
        counter[0] += 1
        return counter[0]

    seq_children = []
    seen_spids = []
    seen_set = set()

    def reg_spid(sh) -> int:
        sid = int(sh.shape_id)
        if sid not in seen_set:
            seen_set.add(sid)
            seen_spids.append(sid)
        return sid

    # Phase 1: Auto items upon slide open (afterEffect + withEffect cascade)
    if auto_items:
        auto_step_id = next_id()
        inner = []
        for idx, (sh, eff, dly) in enumerate(auto_items):
            if sh is None:
                continue
            sid = reg_spid(sh)
            ntype = "afterEffect" if idx == 0 else "withEffect"
            inner.append(_build_effect_xml(next_id, sid, eff, ntype, dly))
        if inner:
            seq_children.append(f"""
            <p:par>
              <p:cTn id="{auto_step_id}" fill="hold">
                <p:stCondLst><p:cond delay="0"/></p:stCondLst>
                <p:childTnLst>{''.join(inner)}</p:childTnLst>
              </p:cTn>
            </p:par>""")

    # Phase 2: Interactive click steps
    for step in click_steps:
        if not step:
            continue
        step_id = next_id()
        inner = []
        for idx, (sh, eff, dly) in enumerate(step):
            if sh is None:
                continue
            sid = reg_spid(sh)
            ntype = "clickEffect" if idx == 0 else "withEffect"
            inner.append(_build_effect_xml(next_id, sid, eff, ntype, dly))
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

    timing_el = etree.fromstring(timing_xml)
    ext_el = sld.find(f"{{{P_NS}}}extLst")
    if ext_el is not None:
        sld.insert(list(sld).index(ext_el), timing_el)
    else:
        sld.append(timing_el)


# ==============================================================================
# SLIDES 1..16
# ==============================================================================

def build_slide_01(prs):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_bg(slide, C["dark_bg"])
    add_rect(slide, 0.0, 0.0, SLIDE_W, 0.06, fill=C["cobalt"])

    add_logo(slide, 0.65, 0.48, dark=True, scale=1.22)
    b_tag = add_badge(
        slide,
        0.65,
        1.22,
        4.65,
        0.36,
        "ОБРАЗОВАТЕЛЬНАЯ ПЛАТФОРМА · ЗАЩИТА ПРОЕКТА",
        C["dark_cobalt_soft"],
        C["dark_cobalt"],
        size=9.0,
        bold=True,
        border=C["dark_line"],
    )

    h1 = add_text(
        slide,
        0.65,
        1.76,
        6.05,
        2.12,
        "SkillUp — удобное\nонлайн-образование\nс защищённым доступом",
        size=28.0,
        color=C["white"],
        bold=True,
        line_spacing=1.08,
    )

    sub = add_text(
        slide,
        0.65,
        3.98,
        5.95,
        1.25,
        "Автономная LMS-платформа полного цикла: курсы, встроенные WebRTC-вебинары, защищённое HLS\u00A0AES-128 видео, автопроверка знаний и\u00A0PDF-сертификаты с\u00A0QR-верификацией.",
        size=12.5,
        color=C["dark_muted"],
        line_spacing=1.25,
    )

    # Right hero mockup
    m_card = add_card(slide, 6.85, 0.68, 5.90, 4.48, fill=C["dark_surface"], border=C["dark_line"], radius=0.04)
    m_img = add_image_fit(slide, ASSETS_DIR / "mockup_landing_dark.png", 6.95, 0.80, 5.70, 4.24)

    # Bottom 4 KPI cards (Click 1)
    kpis = [
        ("112", "API-маршрутов /v1/*", "22 API-контроллера Laravel", C["dark_cobalt"]),
        ("38", "таблиц данных MySQL", "+ migrations, ключи UUIDv7", C["lemon"]),
        ("AES-128", "шифрование видео", "HLS + подписанные ключи", C["dark_ok"]),
        ("0 ₽", "на лицензии ВКС", "свой WebRTC поверх WS", C["dark_pink"]),
    ]
    kw = 2.86
    gap = 0.20
    start_x = 0.65
    kpi_step = []
    for i, (num, title, sub_t, acc) in enumerate(kpis):
        kx = start_x + i * (kw + gap)
        kc = add_card(slide, kx, 5.48, kw, 1.50, fill=C["dark_surface"], border=C["dark_line"], radius=0.08)
        kb = add_rect(slide, kx + 0.18, 5.66, 0.44, 0.05, fill=acc)
        kt = add_rich_paragraphs(
            slide,
            kx + 0.14,
            5.78,
            kw - 0.28,
            1.12,
            [
                (num, 22, acc, True, 3, FONT_NUM),
                (title, 11.2, C["white"], True, 2),
                (sub_t, 9.4, C["dark_muted"], False, 0),
            ],
            line_spacing=1.12,
        )
        dly = i * 90
        kpi_step.extend([(kc, "zoom_pop", dly), (kb, "wipe_right", dly + 40), (kt, "float_up", dly + 20)])

    add_slide_transition(slide, "fade", spd="med")
    apply_hybrid_animations(
        slide,
        auto_items=[
            (b_tag, "fade", 0),
            (h1, "fly_right", 50),
            (sub, "fly_right", 130),
            (m_card, "zoom_pop", 140),
            (m_img, "zoom_pop", 160),
        ],
        click_steps=[kpi_step],
    )

    set_notes(
        slide,
        "Здравствуйте, уважаемые члены комиссии! Представляю автономную образовательную платформу SkillUp.\n"
        "Её главная цель — удобное онлайн-образование с защищённым доступом без зависимости от зарубежных облачных сервисов.\n"
        "[КЛИК 1] В основе проекта — 112 маршрутов REST API на Laravel, 38 таблиц MySQL, потоковое видео с шифрованием AES-128 и собственный WebRTC-движок для вебинаров. Разберём продукт по пяти ключевым блокам."
    )


def build_slide_02(prs):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    hdr = add_header(slide, "СТРУКТУРА ПРЕЗЕНТАЦИИ", "Пять ключевых блоков презентации SkillUp", 2)

    blocks = [
        ("01", "Обзор платформы и миссия", "Слайды 3–4",
         "Формулировка миссии, решение проблем типовых LMS, ролевая модель и\u00A04-слойная архитектура системы.",
         C["cobalt"], C["cobalt_soft"], C["cobalt"]),
        ("02", "Путь студента", "Слайды 5–7",
         "Этапы от\u00A0регистрации и\u00A0выбора курса до\u00A0кабинета, трекинга прогресса, XP-рейтинга и\u00A0PDF-сертификата с\u00A0QR.",
         C["ok"], C["ok_bg"], C["ok"]),
        ("03", "Интерактивные технологии", "Слайды 8–10",
         "Живые вебинары на\u00A0своём WebRTC-сигналинге (Workerman\u00A0WS), антифлуд-чат, 4\u00A0типа тестов и\u00A0практикумы.",
         C["pink"], C["pink_soft"], C["pink"]),
        ("04", "Надёжность и безопасность", "Слайды 11–13",
         "JWT HS256 + 2FA TOTP, защита доступа, шифрование видео HLS\u00A0AES-128, magic bytes файлов, меры 152-ФЗ и\u00A0OWASP.",
         C["indigo"], C["indigo_soft"], C["indigo"]),
        ("05", "Окупаемость и развитие", "Слайды 14–15",
         "Сравнение TCO (−82% затрат к\u00A0SaaS), точка окупаемости (6,7\u00A0мес., ROI\u00A0257%\u00A0за\u00A024\u00A0мес.) и\u00A0план на\u00A012–18\u00A0мес.",
         C["lemon"], C["lemon"], C["text"]),
    ]

    positions = [
        (0.55, 1.54, 3.90, 2.50),
        (4.71, 1.54, 3.90, 2.50),
        (8.87, 1.54, 3.90, 2.50),
        (1.65, 4.26, 4.85, 2.50),
        (6.82, 4.26, 4.85, 2.50),
    ]

    auto_blocks = [(hdr[0], "fade", 0), (hdr[1], "fly_right", 40)]
    click_blocks = []
    for idx, ((num, title, rng, desc, acc, soft, badge_fg), (x, y, w, h)) in enumerate(zip(blocks, positions)):
        c_sh = add_card(slide, x, y, w, h, fill=C["surface"], border=C["line"], radius=0.07)
        l_sh = add_rect(slide, x, y + 0.24, 0.08, h - 0.48, fill=acc)
        b1 = add_badge(slide, x + 0.24, y + 0.20, 0.62, 0.34, num, soft, badge_fg, size=11.5, bold=True)
        rng_w = calc_badge_width(rng, 8.8, True, min_w=1.10)
        b2 = add_badge(slide, x + w - rng_w - 0.22, y + 0.22, rng_w, 0.30, rng, C["slate100"], C["muted"], size=8.8, bold=True)
        tb = add_rich_paragraphs(
            slide,
            x + 0.22,
            y + 0.68,
            w - 0.44,
            h - 0.80,
            [
                (title, 13.5, C["text"], True, 6),
                (desc, 10.2, C["muted"], False, 0),
            ],
            line_spacing=1.20,
        )
        grp = [c_sh, l_sh, b1, b2, tb]
        if idx < 3:
            dly = 90 + idx * 95
            auto_blocks.extend([(g, "zoom_pop", dly) for g in grp])
        else:
            dly = (idx - 3) * 110
            click_blocks.extend([(g, "zoom_pop", dly) for g in grp])

    add_slide_transition(slide, "wipe_left", spd="fast")
    apply_hybrid_animations(
        slide,
        auto_items=auto_blocks,
        click_steps=[click_blocks],
    )

    set_notes(
        slide,
        "Презентация выстроена от ценности продукта к его архитектуре и экономике.\n"
        "В первом блоке рассмотрим миссию и 4-слойный стек, во втором — путь студента до QR-сертификата, в третьем — встроенный WebRTC и автопроверку тестов.\n"
        "[КЛИК 1] Четвёртый блок посвящён надёжности и шифрованию контента, а завершает защиту экономика окупаемости и план развития на 18 месяцев."
    )


def build_slide_03(prs):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    hdr = add_header(slide, "БЛОК 01 · ОБЗОР ПЛАТФОРМЫ", "Миссия и ценностное предложение SkillUp", 3)

    # Left top: Mission hero card (auto)
    m_bg = add_card(slide, 0.55, 1.44, 7.15, 1.48, fill=C["cobalt"], border=None, radius=0.07)
    m_bdg = add_badge(slide, 0.78, 1.56, 1.95, 0.28, "МИССИЯ ПЛАТФОРМЫ", C["lemon"], C["text"], size=8.5, bold=True)
    m_txt = add_text(
        slide,
        0.78,
        1.88,
        6.70,
        0.96,
        "Удобное онлайн-образование с защищённым доступом — единая среда без\u00A0утечки контента и\u00A0зависимости от\u00A0внешних ВКС.",
        size=12.2,
        color=C["white"],
        bold=True,
        line_spacing=1.15,
    )

    # Problem vs Solution comparison (Click 1)
    p_bg = add_card(slide, 0.55, 3.02, 3.48, 2.48, fill=C["surface"], border=C["line"], radius=0.07)
    p_bdg = add_badge(slide, 0.72, 3.14, 2.05, 0.28, "ПРОБЛЕМЫ ТИПОВЫХ LMS", C["pink_soft"], C["danger"], size=8.5, bold=True)
    p_txt = add_text(
        slide,
        0.70,
        3.47,
        3.18,
        1.96,
        "• Разрозненный стек: LMS + ВКС + видео\n"
        "• Блокировки и\u00A0оплата зарубежных ВКС\n"
        "• Скачивание платных видео по\u00A0прямой ссылке\n"
        "• Ежемесячные SaaS-комиссии за\u00A0учеников",
        size=9.5,
        color=C["muted"],
        line_spacing=1.12,
        space_after_pt=2.0,
    )

    s_bg = add_card(slide, 4.22, 3.02, 3.48, 2.48, fill=C["surface"], border=C["ok"], border_pt=1.2, radius=0.07)
    s_bdg = add_badge(slide, 4.39, 3.14, 1.80, 0.28, "РЕШЕНИЕ SKILLUP", C["ok_bg"], C["ok"], size=8.5, bold=True)
    s_txt = add_text(
        slide,
        4.37,
        3.47,
        3.18,
        1.96,
        "• Единое окно: уроки, чат, тесты, практика\n"
        "• Свой WebRTC поверх WS (STUN РФ; TURN)\n"
        "• HLS AES-128 + HMAC-ссылки и\u00A0водяной знак\n"
        "• Полное владение (self-hosted) и\u00A0свой бренд",
        size=9.5,
        color=C["text"],
        line_spacing=1.12,
        space_after_pt=2.0,
    )

    # Bottom 3 roles cards (Click 2)
    roles = [
        ("STUDENT", "Студент", "Курсы, эфиры, тесты, задания, XP и\u00A0сертификаты", C["cobalt"]),
        ("TEACHER", "Преподаватель", "Курсы, вебинары, проверка работ и\u00A0отчёты", C["ok"]),
        ("ADMIN", "Администратор", "Роли, аудит доступа, сброс 2FA и\u00A0заявки", C["pink"]),
    ]
    rw = 2.26
    role_step = []
    for i, (code, name, desc, acc) in enumerate(roles):
        rx = 0.55 + i * (rw + 0.185)
        rc = add_card(slide, rx, 5.62, rw, 1.30, fill=C["surface"], border=C["line"], radius=0.07)
        rt = add_rich_paragraphs(
            slide,
            rx + 0.12,
            5.68,
            rw - 0.24,
            1.18,
            [
                (code, 8.2, acc, True, 1.0),
                (name, 10.6, C["text"], True, 2.5),
                (desc, 9.2, C["muted"], False, 0),
            ],
            line_spacing=1.10,
        )
        dly = i * 95
        role_step.extend([(rc, "zoom_pop", dly), (rt, "zoom_pop", dly)])

    # Right column: landing light mockup + highlights (auto)
    r_bg = add_card(slide, 7.90, 1.44, 4.88, 5.48, fill=C["surface"], border=C["line"], radius=0.06)
    r_hd = add_text(slide, 8.12, 1.56, 4.44, 0.34, "Промо-витрина и точка входа студента", size=11.5, color=C["text"], bold=True)
    r_im = add_image_fit(slide, ASSETS_DIR / "mockup_landing_light.png", 8.08, 1.94, 4.52, 3.34)
    r_sb = add_card(slide, 8.12, 5.38, 4.44, 1.40, fill=C["slate100"], border=None, radius=0.08)
    r_st = add_text(
        slide,
        8.24,
        5.44,
        4.20,
        1.28,
        "• Автономная поставка: единый домен для\u00A0SPA и\u00A0REST API /v1/*\n"
        "• Светлая и\u00A0тёмная темы интерфейса\n"
        "• Быстрый запуск на Open Server 5.4.3 или Linux-сервере",
        size=9.4,
        color=C["text"],
        line_spacing=1.14,
        space_after_pt=2.5,
    )

    add_slide_transition(slide, "push_left", spd="fast")
    apply_hybrid_animations(
        slide,
        auto_items=[
            (hdr[0], "fade", 0),
            (hdr[1], "fly_right", 40),
            (m_bg, "fly_right", 90), (m_bdg, "fly_right", 90), (m_txt, "fly_right", 90),
            (r_bg, "zoom_pop", 140), (r_hd, "zoom_pop", 140), (r_im, "zoom_pop", 160), (r_sb, "float_up", 180), (r_st, "float_up", 180),
        ],
        click_steps=[
            [
                (p_bg, "fly_right", 0), (p_bdg, "fly_right", 0), (p_txt, "fly_right", 0),
                (s_bg, "fly_left", 110), (s_bdg, "fly_left", 110), (s_txt, "fly_left", 110),
            ],
            role_step,
        ],
    )

    set_notes(
        slide,
        "Миссия SkillUp — удобное онлайн-образование с защищённым доступом.\n"
        "[КЛИК 1] Школам обычно приходится объединять три платных сервиса: конструктор курсов, внешний вебинарный сервис и видеохостинг. SkillUp закрывает все сценарии в одном контуре на сервере заказчика.\n"
        "[КЛИК 2] Платформа разделена на три чёткие роли: студент, преподаватель и администратор."
    )


def build_slide_04(prs):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    hdr = add_header(slide, "БЛОК 01 · ОБЗОР ПЛАТФОРМЫ", "Архитектура и технологический стек", 4)

    layers = [
        ("СЛОЙ 1 · КЛИЕНТ И UX", C["cobalt"], C["cobalt_soft"], [
            ("React SPA + Промо", "Собранный бандл в\u00A0public/assets/, светлая и\u00A0тёмная темы, экран 375–2560\u00A0px."),
            ("Промо-лендинги", "landing.html и\u00A0landing2.html: каталог, спикеры, заявки с\u00A0капчей."),
            ("WebRTC-модуль", "Автономный public/webinar-rtc.js: видео, экран, опросы, запись .webm."),
        ]),
        ("СЛОЙ 2 · ПРИЛОЖЕНИЕ И API", C["ok"], C["ok_bg"], [
            ("Laravel 8 · PHP 7.4", "22\u00A0API-контроллера (24\u00A0всего), 112\u00A0маршрутов /v1/*, JSON UTF-8."),
            ("Доступ и защита", "Stateless JWT HS256, 2FA TOTP, Laravel Policies и\u00A0AtomicThrottle."),
            ("Оценка и дипломы", "QuizEngine (4\u00A0типа), Dompdf + Endroid QR (PDF A4), журнал Audit."),
        ]),
        ("СЛОЙ 3 · REAL-TIME И ОЧЕРЕДИ", C["pink"], C["pink_soft"], [
            ("Workerman WS (:5002)", "WebinarHub (1\u00A0процесс): до\u00A0500\u00A0чел./тип комнаты, WSS в\u00A0prod."),
            ("Queue: ProcessVideo", "Проверка ffprobe, нарезка HLS + шифрование AES-128-CBC."),
            ("Queue: Whisper & Notify", "Субтитры .vtt через локальный Whisper и\u00A0очередь уведомлений."),
        ]),
        ("СЛОЙ 4 · ДАННЫЕ И ФАЙЛЫ", C["indigo"], C["indigo_soft"], [
            ("MySQL 5.7 / 8.0", "38\u00A0таблиц (+ migrations), UUIDv7, время UTC и\u00A0уникальные индексы."),
            ("Кэш и пагинация", "PublicCatalogCache (10\u00A0мин без tags) и\u00A0OptionalPagination списков."),
            ("Локальное хранилище", "Диск storage/app/files вне\u00A0public/, выдача по\u00A0HMAC (S3\u00A0— в\u00A0Roadmap)."),
        ]),
    ]

    y = 1.44
    row_h = 1.16
    gap = 0.11
    auto_layers = [(hdr[0], "fade", 0), (hdr[1], "fly_right", 40)]
    click_layers = []
    for l_idx, (title, acc, soft, cols) in enumerate(layers):
        row_bg = add_card(slide, 0.55, y, 12.23, row_h, fill=C["surface"], border=C["line"], radius=0.06)
        pill_bg = add_card(slide, 0.67, y + 0.12, 2.32, row_h - 0.24, fill=soft, border=None, radius=0.08)
        pill_tx = add_text(slide, 0.75, y + 0.18, 2.16, row_h - 0.36, title, size=10.2, color=acc, bold=True, valign=MSO_ANCHOR.MIDDLE, align=PP_ALIGN.CENTER, line_spacing=1.14)

        base_dly = 90 + l_idx * 90 if l_idx < 2 else (l_idx - 2) * 140
        step_items = [(row_bg, "fly_right", base_dly), (pill_bg, "zoom_pop", base_dly + 20), (pill_tx, "zoom_pop", base_dly + 20)]
        cw = 3.00
        for j, (ctitle, cdesc) in enumerate(cols):
            cx = 3.16 + j * (cw + 0.16)
            col_tb = add_rich_paragraphs(
                slide,
                cx,
                y + 0.08,
                cw,
                row_h - 0.14,
                [
                    (ctitle, 10.6, C["text"], True, 2.5),
                    (cdesc, 9.4, C["muted"], False, 0),
                ],
                line_spacing=1.12,
            )
            step_items.append((col_tb, "fly_right", base_dly + 50 + j * 45))

        if l_idx < 2:
            auto_layers.extend(step_items)
        else:
            click_layers.extend(step_items)
        y += row_h + gap

    # Bottom Engineering quality strip (attached to Click 1)
    qa_bg = add_card(slide, 0.55, 6.50, 12.23, 0.44, fill=C["dark_bg"], border=None, radius=0.2)
    qa_tx = add_text(
        slide,
        0.70,
        6.53,
        11.93,
        0.38,
        "Контроль качества: PHPUnit (48\u00A0тестов, 10\u00A0файлов, SQLite\u00A0:memory:)  •  PHPStan Level\u00A05  •  CI GitHub Actions  •  Open Server 5.4.3 / MySQL",
        size=9.2,
        color=C["lemon"],
        bold=True,
        align=PP_ALIGN.CENTER,
        valign=MSO_ANCHOR.MIDDLE,
        word_wrap=False,
    )
    click_layers.extend([(qa_bg, "zoom_pop", 300), (qa_tx, "zoom_pop", 300)])

    add_slide_transition(slide, "wipe_down", spd="fast")
    apply_hybrid_animations(
        slide,
        auto_items=auto_layers,
        click_steps=[click_layers],
    )

    set_notes(
        slide,
        "На слайде представлена 4-слойная архитектура SkillUp. Верхние два слоя — клиент на React со встроенным WebRTC-модулем и бэкенд на Laravel 8 со 112 маршрутами REST API, проверкой прав и генерацией дипломов.\n"
        "[КЛИК 1] Третий и четвёртый слои отвечают за реальное время на базе WebSocket-хаба и очередей видео, субтитров и уведомлений, а также хранение в MySQL на 38 таблиц и локальном изолированном диске. Надёжность кода проверяется 48 автотестами и статическим анализом."
    )


def build_slide_05(prs):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    hdr = add_header(slide, "БЛОК 02 · ПУТЬ СТУДЕНТА", "Путь студента: 6 этапов от старта до сертификата", 5, badge_bg=C["ok_bg"], badge_fg=C["ok"])

    steps = [
        ("01", "Регистрация и вход", "JWT-сессия, капча и\u00A0защита входа через 2FA\u00A0TOTP", C["cobalt"]),
        ("02", "Выбор курса", "Кэшируемый каталог, модули, отзывы и\u00A0заявка", C["cobalt_hover"]),
        ("03", "Изучение уроков", "HLS-видео AES-128, .vtt, файлы 512\u00A0МБ, заметки", C["ok"]),
        ("04", "Практика и эфиры", "WebRTC-вебинары, тесты (4\u00A0типа), ДЗ\u00A0128\u00A0МБ", C["pink"]),
        ("05", "Трекинг прогресса", "Дашборд %, календарь активностей, XP\u00A0и\u00A0рейтинг", C["indigo"]),
        ("06", "Сертификат", "Автовыдача PDF\u00A0A4 и\u00A0QR-проверка подлинности", C["ok"]),
    ]

    sw = 1.88
    gap = 0.19
    sx0 = 0.55
    auto_steps = [(hdr[0], "fade", 0), (hdr[1], "fly_right", 40)]
    for i, (num, stitle, sdesc, acc) in enumerate(steps):
        sx = sx0 + i * (sw + gap)
        sc = add_card(slide, sx, 1.44, sw, 2.08, fill=C["surface"], border=C["line"], radius=0.07)
        sr = add_rect(slide, sx, 1.44, sw, 0.08, fill=acc)
        sb = add_badge(slide, sx + 0.14, 1.62, 0.50, 0.28, num, C["slate100"], acc, size=9.5, bold=True)
        st = add_rich_paragraphs(
            slide,
            sx + 0.12,
            1.96,
            sw - 0.24,
            1.48,
            [
                (stitle, 10.6, C["text"], True, 4),
                (sdesc, 9.3, C["muted"], False, 0),
            ],
            line_spacing=1.14,
        )
        arr = add_arrow_right(slide, sx + sw + 0.03, 2.36, 0.13, 0.18, C["slate300"]) if i < 5 else None

        dly = 80 + i * 75
        auto_steps.extend([(sc, "zoom_pop", dly), (sr, "wipe_right", dly + 20), (sb, "zoom_pop", dly), (st, "float_up", dly + 20)])
        if arr is not None:
            auto_steps.append((arr, "wipe_right", dly + 45))

    # Bottom 3 UI previews (Click 1)
    previews = [
        ("Этап 01 · Регистрация и капча", ASSETS_DIR / "mockup_register.png", "POST /v1/auth/register + /v1/public/captcha"),
        ("Этап 02 · Программа курса и вебинары", ASSETS_DIR / "mockup_catalog.png", "Модули, уроки, прогресс 67%, форум"),
        ("Этапы 03–06 · Кабинет (тёмная тема)", ASSETS_DIR / "mockup_cabinet_dark.png", "Дашборд прогресса, ближайший эфир, заметки"),
    ]
    pw = 3.92
    pgap = 0.235
    click_previews = []
    for i, (ptitle, pimg, psub) in enumerate(previews):
        px = 0.55 + i * (pw + pgap)
        pc = add_card(slide, px, 3.70, pw, 3.20, fill=C["surface"], border=C["line"], radius=0.06)
        ph = add_text(slide, px + 0.14, 3.78, pw - 0.28, 0.34, ptitle, size=10.2, color=C["text"], bold=True)
        pi = add_image_fit(slide, pimg, px + 0.12, 4.14, pw - 0.24, 2.38)
        ps = add_text(slide, px + 0.14, 6.56, pw - 0.28, 0.28, psub, size=9.1, color=C["muted"], align=PP_ALIGN.CENTER)
        dly = i * 100
        click_previews.extend([(pc, "zoom_pop", dly), (ph, "fade", dly), (pi, "zoom_pop", dly + 30), (ps, "fade", dly + 40)])

    add_slide_transition(slide, "push_left", spd="fast")
    apply_hybrid_animations(
        slide,
        auto_items=auto_steps,
        click_steps=[click_previews],
    )

    set_notes(
        slide,
        "Второй блок — путь студента, разделённый на 6 этапов: от защищённой регистрации и выбора курса в кэшируемом каталоге до изучения видеоуроков, вебинаров, отслеживания прогресса и выпуска диплома.\n"
        "[КЛИК 1] На реальных экранах интерфейса показаны форма регистрации с капчей, структура программы курса и тёмная тема личного кабинета."
    )


def build_slide_06(prs):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    hdr = add_header(slide, "БЛОК 02 · ПУТЬ СТУДЕНТА", "Личный кабинет, прогресс и мотивация", 6, badge_bg=C["ok_bg"], badge_fg=C["ok"])

    # Left: large cabinet screenshot (auto)
    l_bg = add_card(slide, 0.55, 1.44, 7.20, 5.44, fill=C["surface"], border=C["line"], radius=0.06)
    l_hd = add_text(slide, 0.78, 1.56, 4.45, 0.34, "Рабочий экран студента (/cabinet)", size=11.5, color=C["text"], bold=True)
    bw = calc_badge_width("Light + Dark темы", 8.8, True, min_w=1.80)
    l_bd = add_badge(slide, 7.55 - bw, 1.56, bw, 0.30, "Light + Dark темы", C["cobalt_soft"], C["cobalt"], size=8.8, bold=True)
    l_im = add_image_fit(slide, ASSETS_DIR / "mockup_cabinet.png", 0.72, 1.96, 6.86, 4.78)

    # Right: 3 feature cards (1 click cascade)
    cards = [
        ("Единый дашборд прогресса", C["cobalt"], C["cobalt_soft"], "DASHBOARD",
         "• Сводка активных курсов и\u00A0% прохождения по\u00A0модулям\n"
         "• Вход в\u00A0ближайший вебинар в\u00A01\u00A0клик прямо с\u00A0главной\n"
         "• Недельное расписание занятий и\u00A0событий с\u00A0RSVP"),
        ("Геймификация и удержание", C["ok"], C["ok_bg"], "XP & RATING",
         "• Начисление опыта\u00A0(XP) за\u00A0уроки и\u00A0улучшение оценок\n"
         "• Календарь ежедневной учебной активности (Activity)\n"
         "• Таблица лидеров (Rating) с\u00A0кэшированием на\u00A030\u00A0с"),
        ("Инструменты глубокой работы", C["pink"], C["pink_soft"], "WORKFLOW",
         "• Личные заметки к\u00A0каждому уроку (до\u00A05\u00A0000\u00A0символов)\n"
         "• Форум курса для\u00A0вопросов преподавателю и\u00A0группе\n"
         "• Фоновые уведомления (SendCourseNotification) о\u00A0дедлайнах"),
    ]
    cy = 1.44
    ch = 1.70
    cgap = 0.17
    click_cards = []
    for idx, (title, acc, soft, tag, body) in enumerate(cards):
        cc = add_card(slide, 7.95, cy, 4.83, ch, fill=C["surface"], border=C["line"], radius=0.07)
        cb = add_badge(slide, 8.13, cy + 0.12, 1.25, 0.27, tag, soft, acc, size=8.2, bold=True)
        ct = add_rich_paragraphs(
            slide,
            8.11,
            cy + 0.42,
            4.51,
            ch - 0.46,
            [
                (title, 11.8, C["text"], True, 2.5),
                (body, 9.5, C["muted"], False, 0),
            ],
            line_spacing=1.12,
        )
        dly = idx * 115
        click_cards.extend([(cc, "fly_left", dly), (cb, "zoom_pop", dly + 20), (ct, "fly_left", dly)])
        cy += ch + cgap

    add_slide_transition(slide, "cover_left", spd="fast")
    apply_hybrid_animations(
        slide,
        auto_items=[
            (hdr[0], "fade", 0), (hdr[1], "fly_right", 40),
            (l_bg, "zoom_pop", 90), (l_hd, "fade", 90), (l_bd, "zoom_pop", 90), (l_im, "zoom_pop", 120),
        ],
        click_steps=[click_cards],
    )

    set_notes(
        slide,
        "На экране — реальный интерфейс личного кабинета SkillUp: студент видит прогресс по каждому курсу, ближайший вебинар со входом в один клик и расписание на неделю.\n"
        "[КЛИК 1] Для удержания мотивации встроен опыт XP за прохождение уроков, тепловой календарь активности и рейтинг, а также приватные заметки и форум курса."
    )


def build_slide_07(prs):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    hdr = add_header(slide, "БЛОК 02 · ПУТЬ СТУДЕНТА", "Автоматические PDF-сертификаты и QR-верификация", 7, badge_bg=C["ok_bg"], badge_fg=C["ok"])

    # Left: Certificate mockup (auto) using cert_qr.png
    c_card = add_card(slide, 0.55, 1.48, 6.75, 5.14, fill=C["white"], border=C["line"], radius=0.04)
    blue_outer = RGBColor(0x25, 0x63, 0xEB)
    blue_inner = RGBColor(0x1E, 0x3A, 0x8A)
    c_out = add_rect(slide, 0.80, 1.72, 6.25, 4.66, fill=C["white"], border=blue_outer, border_pt=3.2)
    c_in = add_rect(slide, 0.94, 1.86, 5.97, 4.38, fill=C["white"], border=blue_inner, border_pt=1.0)

    c_main = add_rich_paragraphs(
        slide,
        1.15,
        2.06,
        5.55,
        2.62,
        [
            ("СЕРТИФИКАТ", 23, blue_inner, True, 4),
            ("ОБ УСПЕШНОМ ОКОНЧАНИИ КУРСА", 10.2, C["muted"], True, 16),
            ("Мария Александровна Студентова", 17, C["text"], True, 10),
            ("Успешно прошёл(а) программу обучения:", 10.2, C["muted"], False, 6),
            ("«Figma: прототипы и анимации»", 14.5, blue_outer, True, 0),
        ],
        align=PP_ALIGN.CENTER,
        line_spacing=1.15,
    )

    c_div = add_rect(slide, 2.20, 4.72, 3.45, 0.015, fill=C["slate300"])
    c_ver = add_text(
        slide,
        1.55,
        4.78,
        4.75,
        0.34,
        "Верифицировано платформой SkillUp",
        size=9.2,
        color=blue_inner,
        bold=True,
        align=PP_ALIGN.CENTER,
        valign=MSO_ANCHOR.MIDDLE,
    )

    c_meta = add_text(
        slide,
        1.18,
        5.42,
        3.90,
        0.62,
        "Код проверки: A4F9E21C880B7D31\nДата выдачи: 21.11.2026",
        size=9.2,
        color=C["muted"],
        line_spacing=1.25,
    )
    c_qr = add_image_fit(slide, ASSETS_DIR / "cert_qr.png", 5.66, 5.14, 0.92, 0.92)
    c_cap = add_text(slide, 0.55, 6.68, 6.75, 0.28, "Серверный макет CertificatePdf.php (формат A4 альбомный, шрифт DejaVu Sans)", size=9.0, color=C["muted"], align=PP_ALIGN.CENTER)

    # Right: 4 engineering cards (2 clicks: cards 1-2, then cards 3-4)
    props = [
        ("Условие и маршрут выпуска", C["cobalt"],
         "Автовыдача через POST /v1/courses/{id}/certificate после 100% уроков (порог теста сейчас не блокирует выдачу — опция в\u00A0Roadmap)."),
        ("Идемпотентность при нагрузке", C["ok"],
         "Индекс UNIQUE(user_id, course_id): повторный клик возвращает готовый диплом; рендер PDF вынесен за пределы транзакции БД."),
        ("Безопасный рендеринг PDF", C["pink"],
         "Dompdf с кириллицей DejaVu Sans, экранированием HTML и\u00A0флагами isRemoteEnabled=false, isPhpEnabled=false."),
        ("Мгновенная QR-верификация", C["indigo"],
         "Endroid QR кодирует <public_url>/verify?code=<16-hex> (random_bytes). Работодатель проверяет диплом по публичной ссылке."),
    ]
    py = 1.48
    ph = 1.24
    pgap = 0.14
    step1, step2 = [], []
    for idx, (title, acc, body) in enumerate(props):
        pc = add_card(slide, 7.55, py, 5.23, ph, fill=C["surface"], border=C["line"], radius=0.07)
        pl = add_rect(slide, 7.55, py + 0.18, 0.07, ph - 0.36, fill=acc)
        pt = add_rich_paragraphs(
            slide,
            7.76,
            py + 0.10,
            4.86,
            ph - 0.18,
            [
                (title, 11.4, C["text"], True, 3),
                (body, 9.5, C["muted"], False, 0),
            ],
            line_spacing=1.14,
        )
        dly = (idx % 2) * 115
        grp = [(pc, "fly_left", dly), (pl, "wipe_down", dly + 30), (pt, "fly_left", dly)]
        if idx < 2:
            step1.extend(grp)
        else:
            step2.extend(grp)
        py += ph + pgap

    add_slide_transition(slide, "zoom_in", spd="fast")
    apply_hybrid_animations(
        slide,
        auto_items=[
            (hdr[0], "fade", 0), (hdr[1], "fly_right", 40),
            (c_card, "zoom_pop", 90), (c_out, "zoom_pop", 90), (c_in, "zoom_pop", 90),
            (c_main, "fade", 120), (c_div, "wipe_right", 140), (c_ver, "fade", 140),
            (c_meta, "fade", 150), (c_qr, "zoom_pop", 160), (c_cap, "fade", 160),
        ],
        click_steps=[step1, step2],
    )

    set_notes(
        slide,
        "Финал пути студента — именной PDF-сертификат. Слева представлен серверный макет бланка.\n"
        "[КЛИК 1] После завершения всех уроков курса диплом выпускается автоматически, при этом уникальный индекс в базе исключает дубли при двойном клике, а рендер PDF не блокирует базу.\n"
        "[КЛИК 2] Для безопасности в Dompdf отключены сетевые запросы и вставка PHP-кода, а на бланк наносится 16-символьный криптостойкий код и QR для мгновенной проверки подлинности работодателем."
    )


def build_slide_08(prs):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    hdr = add_header(
        slide,
        "БЛОК 03 · ИНТЕРАКТИВНЫЕ ФИШКИ",
        "Живые вебинары и автономный WebRTC-сигналинг",
        8,
        dark=True,
        badge_bg=C["dark_pink_soft"],
        badge_fg=C["dark_pink"],
    )

    # Top banner (auto) - subtle dark callout instead of button-like blue box
    b_card = add_card(slide, 0.55, 1.44, 12.23, 0.74, fill=C["dark_surface"], border=C["dark_line"], border_pt=1.0, radius=0.07)
    b_bar = add_rect(slide, 0.55, 1.56, 0.08, 0.50, fill=C["dark_cobalt"])
    b_txt = add_text(
        slide,
        0.78,
        1.48,
        11.82,
        0.66,
        "Полная независимость от Zoom и\u00A0публичных серверов Jitsi: встроенный WebRTC-клиент (public/webinar-rtc.js) + Workerman WS (skillup:ws, порт\u00A05002)",
        size=11.0,
        color=C["white"],
        bold=True,
        valign=MSO_ANCHOR.MIDDLE,
        line_spacing=1.18,
    )

    # Vector WebRTC Signaling Diagram (Click 1: cascade left -> right)
    d_bg = add_card(slide, 0.55, 2.32, 12.23, 2.24, fill=C["dark_surface"], border=C["dark_line"], radius=0.06)
    d_hd = add_text(slide, 0.78, 2.41, 6.2, 0.34, "Схема WebRTC-сигналинга и медиапотоков (P2P-mesh)", size=11.0, color=C["lemon"], bold=True)

    sp_bg = add_card(slide, 0.85, 2.82, 2.75, 1.52, fill=C["cobalt"], border=None, radius=0.08)
    sp_tx = add_rich_paragraphs(
        slide,
        0.97,
        2.92,
        2.51,
        1.32,
        [
            ("Преподаватель / Спикер", 11.2, C["white"], True, 5),
            ("Камера, микрофон, демонстрация экрана, выдача слова (floor), запись .webm", 9.3, C["cobalt_soft"], False, 0),
        ],
        align=PP_ALIGN.CENTER,
        valign=MSO_ANCHOR.MIDDLE,
        line_spacing=1.15,
    )

    a1 = add_arrow_right(slide, 3.72, 3.46, 0.55, 0.22, C["lemon"])
    a1_t = add_text(slide, 3.60, 3.12, 0.80, 0.28, "SDP / ICE", size=8.6, color=C["dark_muted"], align=PP_ALIGN.CENTER, bold=True)

    hb_bg = add_card(slide, 4.40, 2.82, 3.95, 1.52, fill=C["dark_bg"], border=C["lemon"], border_pt=1.3, radius=0.08)
    hb_tx = add_rich_paragraphs(
        slide,
        4.54,
        2.90,
        3.67,
        1.36,
        [
            ("Workerman WebinarHub (:5002)", 11.2, C["lemon"], True, 4),
            ("• Обмен rtc-offer / answer / ice в\u00A0WS-канале\n• РФ STUN: sipnet.ru, zadarma.com (обмен IP)\n• Закрытые сети: свой TURN (coturn) в\u00A0контуре", 9.3, C["dark_text"], False, 0),
        ],
        line_spacing=1.16,
    )

    a2 = add_arrow_right(slide, 8.48, 3.46, 0.55, 0.22, C["dark_ok"])
    a2_t = add_text(slide, 8.36, 3.12, 0.80, 0.28, "P2P Media", size=8.6, color=C["dark_muted"], align=PP_ALIGN.CENTER, bold=True)

    st_bg = add_card(slide, 9.16, 2.82, 3.35, 1.52, fill=C["dark_ok_bg"], border=C["dark_ok"], border_pt=1.0, radius=0.08)
    st_tx = add_rich_paragraphs(
        slide,
        9.28,
        2.92,
        3.11,
        1.32,
        [
            ("Студенты в комнате", 11.2, C["dark_ok"], True, 5),
            ("Просмотр эфира, «поднять руку» (hand), выход в\u00A0эфир по\u00A0слову ведущего, реакции", 9.3, C["dark_text"], False, 0),
        ],
        align=PP_ALIGN.CENTER,
        valign=MSO_ANCHOR.MIDDLE,
        line_spacing=1.15,
    )

    step1 = [
        (d_bg, "fade", 0), (d_hd, "fade", 0),
        (sp_bg, "fly_right", 40), (sp_tx, "fly_right", 40),
        (a1, "wipe_right", 160), (a1_t, "fade", 160),
        (hb_bg, "zoom_pop", 240), (hb_tx, "zoom_pop", 240),
        (a2, "wipe_right", 360), (a2_t, "fade", 360),
        (st_bg, "fly_left", 440), (st_tx, "fly_left", 440),
    ]

    # Bottom 3 feature cards (Click 2)
    feats = [
        ("Интерактив и границы P2P", C["dark_pink"],
         "• Поднятие руки, выдача слова ведущим, реакции и\u00A0экран в\u00A0браузере\n"
         "• Топология P2P-mesh оптимальна для\u00A0живых групп до\u00A010–30\u00A0зрителей"),
        ("Локальная запись до 4 ГБ", C["lemon"],
         "• Запись эфира на\u00A0стороне ведущего в\u00A0.webm с\u00A0загрузкой на\u00A0сервер\n"
         "• Проверка разрешённых форматов записи и\u00A0доступ по\u00A0HMAC-ссылке"),
        ("Контроль посещаемости", C["dark_ok"],
         "• AttendanceService фиксирует вход, периодический heartbeat и\u00A0выход\n"
         "• Защита от\u00A0завышения интервала и\u00A0идемпотентность (без трекинга фокуса)"),
    ]
    fw = 3.92
    fgap = 0.235
    step2 = []
    for i, (ft, acc, fb) in enumerate(feats):
        fx = 0.55 + i * (fw + fgap)
        fc = add_card(slide, fx, 4.72, fw, 2.12, fill=C["dark_surface"], border=C["dark_line"], radius=0.07)
        fr = add_rect(slide, fx + 0.18, 4.90, 0.48, 0.05, fill=acc)
        ftb = add_rich_paragraphs(
            slide,
            fx + 0.16,
            5.02,
            fw - 0.32,
            1.70,
            [
                (ft, 11.6, C["white"], True, 5),
                (fb, 9.5, C["dark_muted"], False, 0),
            ],
            line_spacing=1.18,
        )
        dly = i * 100
        step2.extend([(fc, "zoom_pop", dly), (fr, "wipe_right", dly + 30), (ftb, "float_up", dly + 20)])

    add_slide_transition(slide, "split_out", spd="fast")
    apply_hybrid_animations(
        slide,
        auto_items=[
            (hdr[0], "fade", 0), (hdr[1], "fly_right", 40),
            (b_card, "fly_right", 90), (b_bar, "wipe_down", 100), (b_txt, "fly_right", 90),
        ],
        click_steps=[step1, step2],
    )

    set_notes(
        slide,
        "Третий блок посвящён интерактивным возможностям платформы — и главная особенность здесь собственный движок вебинаров без подписки на Zoom.\n"
        "[КЛИК 1] Сигналинг работает через наш WebSocket-сервер: он соединяет спикера и студентов через российские STUN-серверы и, при необходимости, локальный TURN в закрытых сетях.\n"
        "[КЛИК 2] В эфире можно поднимать руку и выходить в голос; прямое соединение без медиасервера подходит для групп до 10–30 зрителей, запись сохраняется до 4 гигабайт, а посещаемость учитывается по контрольным отметкам активности."
    )


def build_slide_09(prs):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    hdr = add_header(slide, "БЛОК 03 · ИНТЕРАКТИВНЫЕ ФИШКИ", "Чат реального времени, опросы и модерация", 9, badge_bg=C["pink_soft"], badge_fg=C["pink"])

    # Top protocol bar (auto) - clean two-row aligned layout
    p_bg = add_card(slide, 0.55, 1.44, 12.23, 1.06, fill=C["surface"], border=C["line"], radius=0.07)
    pb1 = add_badge(slide, 0.75, 1.56, 1.80, 0.30, "ВХОДЯЩИЕ /WS", C["cobalt_soft"], C["cobalt"], size=8.6, bold=True, auto_fit=False)
    p_in = add_text(
        slide,
        2.68,
        1.54,
        9.92,
        0.34,
        "join  •  message  •  typing  •  hand  •  floor  •  mod  •  rtc-offer / answer / ice  •  ping",
        size=9.8,
        color=C["text"],
        bold=True,
        valign=MSO_ANCHOR.MIDDLE,
    )
    pb2 = add_badge(slide, 0.75, 2.02, 1.80, 0.30, "ИСХОДЯЩИЕ /WS", C["pink_soft"], C["pink"], size=8.6, bold=True, auto_fit=False)
    p_out = add_text(
        slide,
        2.68,
        2.00,
        9.92,
        0.34,
        "presence  •  roster  •  chat  •  typing  •  hand  •  floor  •  mod  •  error  (история в\u00A0MySQL; опросы\u00A0— HTTP /poll)",
        size=9.6,
        color=C["muted"],
        valign=MSO_ANCHOR.MIDDLE,
    )

    # 2x2 grid (2 clicks: top row, then bottom row)
    boxes = [
        ("До 500 подключений и 100 гостей", "МАСШТАБ И ЗАЩИТА ОТ ДДОС", C["cobalt"], C["cobalt_soft"],
         "• MAX_ROOM = 500 на\u00A0тип канала (chat/rtc) в\u00A01\u00A0процессе (модератор вне\u00A0лимита)\n"
         "• Гости без\u00A0токена (MAX_GUESTS = 100) ограничены режимом только чтения\n"
         "• Список presence до\u00A0100\u00A0имён; в\u00A0prod поверх HTTPS нужен WSS (reverse proxy)"),
        ("6 сообщений / 10 сек на юзера", "АНТИФЛУД И ЛИМИТЫ КАДРОВ", C["pink"], C["pink_soft"],
         "• Счётчик сообщений привязан к\u00A0user_id — переподключение его не\u00A0сбрасывает\n"
         "• Антифлуд кадрами: MAX_FRAMES = 60 за\u00A0окно (для RTC-сигналинга\u00A0— 600)\n"
         "• Текст до\u00A02\u00A0000\u00A0символов, макс.\u00A0размер фрейма\u00A0— 16\u00A0/\u00A064\u00A0КБ"),
        ("Mute, Ban и проверка прав", "МОДЕРАЦИЯ И КОНТРОЛЬ ДОСТУПА", C["ok"], C["ok_bg"],
         "• Ведущий\u00A0— только администратор, спикер эфира или\u00A0владелец курса\n"
         "• Проверка активной записи на\u00A0курс и\u00A0отсев 2FA pending-токенов\n"
         "• Мгновенный mute/ban в\u00A0комнате и\u00A0удаление сообщений модератором"),
        ("Опросы, форум и RSVP-события", "ВОВЛЕЧЕНИЕ АУДИТОРИИ", C["indigo"], C["indigo_soft"],
         "• Живые опросы на\u00A0вебинаре через HTTP-маршрут /v1/webinars/{id}/poll\n"
         "• Постоянный форум курса (ForumController) для\u00A0асинхронных вопросов\n"
         "• Календарь открытых событий и\u00A0встреч с\u00A0регистрацией участников (RSVP)"),
    ]

    bw = 5.98
    bh = 2.04
    coords = [
        (0.55, 2.66),
        (6.80, 2.66),
        (0.55, 4.84),
        (6.80, 4.84),
    ]
    step1, step2 = [], []
    for idx, ((title, tag, acc, soft, body), (bx, by)) in enumerate(zip(boxes, coords)):
        bc = add_card(slide, bx, by, bw, bh, fill=C["surface"], border=C["line"], radius=0.07)
        tw = calc_badge_width(tag, 8.3, True, min_w=2.1)
        bb = add_badge(slide, bx + 0.20, by + 0.16, tw, 0.28, tag, soft, acc, size=8.3, bold=True)
        bt = add_rich_paragraphs(
            slide,
            bx + 0.18,
            by + 0.50,
            bw - 0.36,
            bh - 0.58,
            [
                (title, 12.2, C["text"], True, 3.5),
                (body, 9.4, C["muted"], False, 0),
            ],
            line_spacing=1.16,
        )
        dly = (idx % 2) * 110
        eff = "fly_right" if (idx % 2 == 0) else "fly_left"
        grp = [(bc, eff, dly), (bb, "zoom_pop", dly + 25), (bt, eff, dly)]
        if idx < 2:
            step1.extend(grp)
        else:
            step2.extend(grp)

    add_slide_transition(slide, "wipe_left", spd="fast")
    apply_hybrid_animations(
        slide,
        auto_items=[
            (hdr[0], "fade", 0), (hdr[1], "fly_right", 40),
            (p_bg, "fly_right", 90), (pb1, "zoom_pop", 100), (p_in, "fly_right", 100), (pb2, "zoom_pop", 130), (p_out, "fly_right", 130),
        ],
        click_steps=[step1, step2],
    )

    set_notes(
        slide,
        "Чат реального времени в WebinarHub защищён от флуда и спама.\n"
        "[КЛИК 1] Комната принимает до 500 подключений на канал при лимите 100 гостей в режиме чтения. Частота сообщений — до 6 за 10 секунд на аккаунт, так что переподключение не сбрасывает ограничение.\n"
        "[КЛИК 2] Права модератора проверяются строго на сервере, доступны мут, бан, живые опросы через API, форум курса и календарь событий."
    )


def build_slide_10(prs):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    hdr = add_header(slide, "БЛОК 03 · ИНТЕРАКТИВНЫЕ ФИШКИ", "Система проверки знаний и среда урока", 10, badge_bg=C["pink_soft"], badge_fg=C["pink"])

    # Left top: QuizEngine (Click 1)
    q_bg = add_card(slide, 0.55, 1.44, 5.75, 3.34, fill=C["surface"], border=C["line"], radius=0.07)
    q_bd = add_badge(slide, 0.78, 1.58, 2.25, 0.28, "QUIZENGINE.PHP · 4 ТИПА", C["cobalt_soft"], C["cobalt"], size=8.5, bold=True)
    q_hd = add_text(slide, 0.78, 1.90, 5.30, 0.40, "Автоматическая проверка тестов", size=13.0, color=C["text"], bold=True)

    q_types = [
        ("SINGLE_CHOICE", "один верный вариант из\u00A0списка"),
        ("MULTIPLE_CHOICE", "точное совпадение множества ответов"),
        ("MATCHING", "сопоставление пар (HMAC-ID, QUIZ_ID_SECRET)"),
        ("OPEN_ANSWER", "проверка текста (trim, без\u00A0регистра по\u00A0умолч.)"),
    ]
    qy = 2.34
    step1 = [(q_bg, "fly_right", 0), (q_bd, "zoom_pop", 20), (q_hd, "fly_right", 20)]
    for idx, (code, desc) in enumerate(q_types):
        qc = add_card(slide, 0.78, qy, 5.28, 0.42, fill=C["slate100"], border=None, radius=0.15)
        qt1 = add_text(slide, 0.84, qy + 0.04, 1.50, 0.34, code, size=8.6, color=C["cobalt"], bold=True, valign=MSO_ANCHOR.MIDDLE, word_wrap=False)
        qt2 = add_text(slide, 2.36, qy + 0.04, 3.62, 0.34, desc, size=8.9, color=C["text"], valign=MSO_ANCHOR.MIDDLE, word_wrap=False)
        dly = 55 + idx * 55
        step1.extend([(qc, "fly_right", dly), (qt1, "zoom_pop", dly + 15), (qt2, "fly_right", dly + 15)])
        qy += 0.48

    q_ft = add_text(
        slide,
        0.78,
        4.30,
        5.30,
        0.40,
        "Лимит: QUIZ_MAX_ATTEMPTS = 3 · Санитизация QuizPublic · XP за\u00A0рост",
        size=9.0,
        color=C["ok"],
        bold=True,
        valign=MSO_ANCHOR.MIDDLE,
        word_wrap=False,
    )
    step1.append((q_ft, "zoom_pop", 270))

    # Left bottom: Practice & Whisper (Click 2)
    p_bg = add_card(slide, 0.55, 4.92, 5.75, 1.96, fill=C["surface"], border=C["line"], radius=0.07)
    p_bd = add_badge(slide, 0.78, 5.06, 2.35, 0.28, "ПРАКТИКА И МУЛЬТИМЕДИА", C["ok_bg"], C["ok"], size=8.5, bold=True)
    p_tx = add_text(
        slide,
        0.78,
        5.40,
        5.30,
        1.40,
        "• Домашние задания: решения до\u00A0128\u00A0МБ, оценка и\u00A0отзыв преподавателя\n"
        "• Практикумы (Lab): пошаговые задачи с\u00A0автопроверкой (LabAnswers)\n"
        "• Субтитры .vtt: очередь GenerateSubtitles на\u00A0базе локального Whisper",
        size=9.5,
        color=C["text"],
        line_spacing=1.18,
    )
    step2 = [(p_bg, "float_up", 0), (p_bd, "zoom_pop", 20), (p_tx, "float_up", 20)]

    # Right: Lesson screenshot (auto)
    r_bg = add_card(slide, 6.50, 1.44, 6.28, 5.44, fill=C["surface"], border=C["line"], radius=0.06)
    r_hd = add_text(slide, 6.72, 1.56, 3.85, 0.34, "Экран урока с плеером и заданиями", size=11.5, color=C["text"], bold=True)
    bw = calc_badge_width("HLS (AES-128) + VTT", 8.8, True, min_w=1.80)
    r_bd = add_badge(slide, 12.56 - bw, 1.56, bw, 0.30, "HLS (AES-128) + VTT", C["ok_bg"], C["ok"], size=8.8, bold=True)
    r_im = add_image_fit(slide, ASSETS_DIR / "mockup_lesson.png", 6.66, 1.94, 5.96, 4.18)
    r_sb = add_card(slide, 6.72, 6.20, 5.84, 0.54, fill=C["slate100"], border=None, radius=0.15)
    r_st = add_text(
        slide,
        6.84,
        6.23,
        5.60,
        0.48,
        "На экране урока: защищённый HLS-плеер с субтитрами, отметка прохождения, заметки, материалы и домашние задания.",
        size=9.1,
        color=C["muted"],
        valign=MSO_ANCHOR.MIDDLE,
        line_spacing=1.12,
    )

    add_slide_transition(slide, "cover_left", spd="fast")
    apply_hybrid_animations(
        slide,
        auto_items=[
            (hdr[0], "fade", 0), (hdr[1], "fly_right", 40),
            (r_bg, "zoom_pop", 90), (r_hd, "fade", 90), (r_bd, "zoom_pop", 90),
            (r_im, "zoom_pop", 120), (r_sb, "float_up", 140), (r_st, "float_up", 140),
        ],
        click_steps=[step1, step2],
    )

    set_notes(
        slide,
        "Справа показан реальный экран урока: здесь работают защищённый HLS-плеер с субтитрами, заметки и загрузка домашних работ.\n"
        "[КЛИК 1] Движок тестов поддерживает 4 формата вопросов, при этом эталонные ответы никогда не уходят в браузер, а пары для сопоставления защищены подписью HMAC.\n"
        "[КЛИК 2] Дополнительно реализованы практические задания до 128 мегабайт, интерактивные практикумы и автосубтитры через локальный Whisper."
    )


def build_slide_11(prs):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    hdr = add_header(
        slide,
        "БЛОК 04 · НАДЁЖНОСТЬ И БЕЗОПАСНОСТЬ",
        "Защита доступа, аккаунтов и персональных данных",
        11,
        dark=True,
        badge_bg=C["dark_indigo_bg"],
        badge_fg=C["dark_indigo"],
    )

    pillars = [
        ("01 · JWT HS256", "Stateless-токены со сверкой роли", C["dark_cobalt"], C["dark_cobalt_soft"],
         "• Ключ подписи ≥\u00A032\u00A0байт, срок жизни токена\u00A0— 7\u00A0дней\n"
         "• Актуальная роль сверяется по\u00A0БД при\u00A0каждом запросе (отзыв прав сразу)\n"
         "• Стоп-проверка дефолтных секретов и\u00A0APP_KEY (без блок-листа JWT)"),
        ("02 · 2FA TOTP", "Двухфакторная защита аккаунта", C["lemon"], C["dark_cobalt_soft"],
         "• Секреты TOTP шифруются ключом APP_KEY до\u00A0сохранения в\u00A0БД\n"
         "• Одноразовый pending-токен (TTL\u00A010\u00A0мин) перед вводом 6-значного кода\n"
         "• Безопасная смена: старая 2FA активна до\u00A0подтверждения новой"),
        ("03 · RBAC & Policies", "Гранулярная авторизация Laravel", C["dark_ok"], C["dark_ok_bg"],
         "• Политики CoursePolicy, LessonPolicy, WebinarPolicy и\u00A0AssignmentPolicy\n"
         "• Сервис CourseAccess проверяет активное зачисление (active) и\u00A0владение\n"
         "• Строгая изоляция личных кабинетов, оценок и\u00A0приватных решений"),
        ("04 · Антибрутфорс и Аудит", "Атомарные лимиты и трассировка", C["dark_pink"], C["dark_pink_soft"],
         "• AtomicThrottle: 5\u00A0входов/email, 5\u00A0попыток 2FA, 5\u00A0заявок/IP в\u00A0минуту\n"
         "• Подписанная арифметическая капча на\u00A0регистрации и\u00A0публичных заявках\n"
         "• Журнал Audit фиксирует действия администраторов и\u00A0критичные события"),
    ]

    pw = 5.98
    ph = 2.54
    coords = [
        (0.55, 1.48),
        (6.80, 1.48),
        (0.55, 4.22),
        (6.80, 4.22),
    ]
    step1, step2 = [], []
    for idx, ((tag, title, acc, soft, body), (px, py)) in enumerate(zip(pillars, coords)):
        pc = add_card(slide, px, py, pw, ph, fill=C["dark_surface"], border=C["dark_line"], radius=0.07)
        pl = add_rect(slide, px, py + 0.20, 0.08, ph - 0.40, fill=acc)
        tw = calc_badge_width(tag, 9.0, True, min_w=1.7)
        pb = add_badge(slide, px + 0.24, py + 0.18, tw, 0.30, tag, soft, acc, size=9.0, bold=True)
        pt = add_rich_paragraphs(
            slide,
            px + 0.22,
            py + 0.56,
            pw - 0.44,
            ph - 0.68,
            [
                (title, 13.0, C["white"], True, 6),
                (body, 9.8, C["dark_muted"], False, 0),
            ],
            line_spacing=1.20,
        )
        dly = (idx % 2) * 110
        eff = "fly_right" if (idx % 2 == 0) else "fly_left"
        grp = [(pc, eff, dly), (pl, "wipe_down", dly + 25), (pb, "zoom_pop", dly + 20), (pt, eff, dly)]
        if idx < 2:
            step1.extend(grp)
        else:
            step2.extend(grp)

    add_slide_transition(slide, "split_out", spd="fast")
    apply_hybrid_animations(
        slide,
        auto_items=[(hdr[0], "fade", 0), (hdr[1], "fly_right", 40)],
        click_steps=[step1, step2],
    )

    set_notes(
        slide,
        "Переходим к четвёртому блоку — надёжности и защите персональных данных.\n"
        "[КЛИК 1] Первый рубеж — собственная авторизация JWT со сверкой роли по базе при каждом запросе и обязательная защита продакшена от слабых ключей, дополненная двухфакторной аутентификацией TOTP.\n"
        "[КЛИК 2] Далее доступ проверяется политиками Laravel с учётом активного статуса зачисления, а от перебора паролей защищают атомарные лимиты и журнал аудита."
    )


def build_slide_12(prs):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    hdr = add_header(slide, "БЛОК 04 · НАДЁЖНОСТЬ И БЕЗОПАСНОСТЬ", "Шифрование видео (HLS AES-128) и защита файлов", 12, badge_bg=C["indigo_soft"], badge_fg=C["indigo"])

    # Left: VideoPipeline schema (Click 1)
    l_bg = add_card(slide, 0.55, 1.44, 6.10, 5.42, fill=C["surface"], border=C["line"], radius=0.07)
    l_bd = add_badge(slide, 0.78, 1.58, 2.55, 0.28, "VIDEOPIPELINE.PHP · HLS AES-128", C["cobalt_soft"], C["cobalt"], size=8.5, bold=True)
    l_hd = add_text(slide, 0.78, 1.90, 5.65, 0.40, "Конвейер шифрования видеоуроков", size=13.0, color=C["text"], bold=True)

    psteps = [
        ("1. Проверка контейнера и локальный fallback", "Файл до\u00A02\u00A0ГБ проверяет ffprobe (-protocol_whitelist file против SSRF). Если ffmpeg не\u00A0установлен, возможен откат на\u00A0mode=original.", C["slate100"], C["text"]),
        ("2. Нарезка HLS и шифрование AES-128-CBC", "Очередь ProcessVideo режет видео в\u00A0.ts и\u00A0шифрует AES-128 с\u00A0одним случайным ключом (16\u00A0байт) и\u00A0случайным IV на\u00A0урок (video_keys).", C["cobalt_soft"], C["cobalt"]),
        ("3. Защита выдачи от выкачивания (не DRM)", "Плейлист, ключ /key (TTL\u00A0300\u00A0с) и\u00A0сегменты (7200\u00A0с) проверяют CourseAccess и\u00A0HMAC; запись экрана клиента не\u00A0блокируется.", C["ok_bg"], C["ok"]),
    ]
    step1 = [(l_bg, "fly_right", 0), (l_bd, "zoom_pop", 20), (l_hd, "fly_right", 20)]
    py = 2.38
    for idx, (stitle, sdesc, bg, acc) in enumerate(psteps):
        sc = add_card(slide, 0.78, py, 5.64, 1.28, fill=bg, border=C["line"], radius=0.08)
        st = add_rich_paragraphs(
            slide,
            0.94,
            py + 0.08,
            5.32,
            1.12,
            [
                (stitle, 10.6, acc, True, 3),
                (sdesc, 9.4, C["text"], False, 0),
            ],
            line_spacing=1.13,
        )
        dly = 50 + idx * 120
        step1.extend([(sc, "fly_right", dly), (st, "fly_right", dly)])
        if idx < 2:
            arr_d = add_arrow_down(slide, 3.48, py + 1.32, 0.24, 0.16, C["slate300"])
            step1.append((arr_d, "wipe_down", dly + 70))
        py += 1.53

    # Right: FileStorage security (Click 2)
    r_bg = add_card(slide, 6.85, 1.44, 5.93, 5.42, fill=C["surface"], border=C["line"], radius=0.07)
    r_bd = add_badge(slide, 7.08, 1.58, 2.65, 0.28, "FILESTORAGE.PHP · ZERO TRUST", C["pink_soft"], C["danger"], size=8.5, bold=True)
    r_hd = add_text(slide, 7.08, 1.90, 5.48, 0.40, "Защита от вредоносных загрузок", size=13.0, color=C["text"], bold=True)

    fblocks = [
        ("Блокировка расширений и конфигов сервера", C["danger"],
         "Запрещены 25\u00A0исполняемых расширений (.php, .phtml, .phar, .exe, .sh, .ps1), включая двойные (report.php.txt), и\u00A0конфиги .htaccess / web.config."),
        ("Инспекция реальных байтов (Magic Bytes)", C["cobalt"],
         "Расширению и\u00A0MIME из\u00A0запроса сервер не\u00A0доверяет: проверяются первые 512\u00A0байт на\u00A0скрытый PHP-код (<?php), ELF, Windows PE\u00A0(MZ), shebang (#!) и\u00A0PHAR."),
        ("Изоляция путей и приватная раздача", C["ok"],
         "Имя файла формирует только сервер; хранилище лежит вне\u00A0public/ на\u00A0диске storage/app/files (S3\u00A0— в\u00A0плане), а\u00A0скачивание идёт по\u00A0HMAC FileLinks (3\u00A0ч)."),
    ]
    step2 = [(r_bg, "fly_left", 0), (r_bd, "zoom_pop", 20), (r_hd, "fly_left", 20)]
    fy = 2.40
    for idx, (ftitle, acc, fdesc) in enumerate(fblocks):
        fc = add_card(slide, 7.08, fy, 5.47, 1.34, fill=C["light_bg"], border=C["line"], radius=0.08)
        fl = add_rect(slide, 7.08, fy + 0.16, 0.07, 1.02, fill=acc)
        ft = add_rich_paragraphs(
            slide,
            7.26,
            fy + 0.08,
            5.14,
            1.18,
            [
                (ftitle, 10.6, C["text"], True, 3),
                (fdesc, 9.4, C["muted"], False, 0),
            ],
            line_spacing=1.14,
        )
        dly = 50 + idx * 115
        step2.extend([(fc, "fly_left", dly), (fl, "wipe_down", dly + 25), (ft, "fly_left", dly)])
        fy += 1.50

    add_slide_transition(slide, "wipe_down", spd="fast")
    apply_hybrid_animations(
        slide,
        auto_items=[(hdr[0], "fade", 0), (hdr[1], "fly_right", 40)],
        click_steps=[step1, step2],
    )

    set_notes(
        slide,
        "Отдельное внимание уделено защите учебных видео и безопасной загрузке файлов.\n"
        "[КЛИК 1] При загрузке видеоконтейнер проверяется на локальный файл без сетевых вставок, а затем шифруется по стандарту HLS AES-128 с уникальным ключом и вектором инициализации на каждый урок; ключ живёт по подписанной ссылке 300 секунд. Это не аппаратный DRM от записи экрана, но надёжный барьер от прямого выкачивания.\n"
        "[КЛИК 2] В хранилище файлов блокируются 25 опасных расширений, анализируются первые 512 байт содержимого, а выдача происходит строго из изолированной папки по HMAC-ссылкам."
    )


def build_slide_13(prs):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    hdr = add_header(slide, "БЛОК 04 · НАДЁЖНОСТЬ И БЕЗОПАСНОСТЬ", "Соответствие стандартам безопасности и контроль качества", 13, badge_bg=C["indigo_soft"], badge_fg=C["indigo"])

    cols = [
        ("Меры защиты по 152-ФЗ", "ЛОКАЛИЗАЦИЯ В РФ", C["cobalt"], C["cobalt_soft"], [
            ("Хранение данных в РФ", "База MySQL и\u00A0хранилище файлов разворачиваются на\u00A0сервере заказчика без зарубежного SaaS."),
            ("Технические меры и оговорки", "Свой WebRTC и\u00A0РФ STUN-серверы; для\u00A0полного комплаенса 152-ФЗ школа добавляет чекбокс согласия и\u00A0регламенты."),
            ("Минимизация и аудит", "Доступ к\u00A0ПДн разграничен по\u00A0ролям, в\u00A0публичных API поля скрыты, действия пишутся в\u00A0Audit."),
        ]),
        ("OWASP Top 10 · Практика защиты", "ВЕБ-БЕЗОПАСНОСТЬ", C["ok"], C["ok_bg"], [
            ("A01 · Access Control", "Laravel Policies, CourseAccess и\u00A0сверка активной роли по\u00A0БД на\u00A0каждом запросе."),
            ("A03 / A10 · Injection и SSRF", "ORM Eloquent + FormRequest, экранирование PDF, запрет сети в\u00A0Dompdf и\u00A0белый список ffprobe."),
            ("A05 / A06 · Конфиг и EOL-стек", "Лимиты JSON, AtomicThrottle. Baseline PHP\u00A07.4 / Laravel\u00A08\u00A0(EOL) запланирован к\u00A0апгрейду в\u00A0Q1–Q2."),
        ]),
        ("Тестирование и CI-конвейер", "КАЧЕСТВО И НАДЁЖНОСТЬ", C["indigo"], C["indigo_soft"], [
            ("48 автотестов PHPUnit", "10\u00A0файлов: 18 Feature-тестов (ApiSmoke, Access, CertificateFlow) и\u00A030 Unit-тестов (Quiz, Files, Hub)."),
            ("Статический анализ и CI", "Конвейер GitHub Actions (.github/workflows/ci.yml): php\u00A0-l, PHPUnit и\u00A0PHPStan Level\u00A05."),
            ("Предсказуемость схемы", "Идемпотентность дипломов и\u00A0посещаемости, автосверка БД через skillup:schema-diff."),
        ]),
    ]

    cw = 3.92
    cgap = 0.235
    auto_cols = [(hdr[0], "fade", 0), (hdr[1], "fly_right", 40)]
    click_cols = []
    for i, (title, tag, acc, soft, items) in enumerate(cols):
        cx = 0.55 + i * (cw + cgap)
        cc = add_card(slide, cx, 1.44, cw, 5.42, fill=C["surface"], border=C["line"], radius=0.07)
        cr = add_rect(slide, cx, 1.44, cw, 0.08, fill=acc)
        tw = calc_badge_width(tag, 8.5, True, min_w=1.8)
        cb = add_badge(slide, cx + 0.20, 1.64, tw, 0.28, tag, soft, acc, size=8.5, bold=True)
        ct = add_text(slide, cx + 0.18, 1.98, cw - 0.36, 0.62, title, size=11.8, color=C["text"], bold=True, line_spacing=1.10)

        base_dly = 90 if i == 0 else (i - 1) * 160
        col_eff = "zoom_pop" if i == 0 else "fly_left"
        grp = [(cc, col_eff, base_dly), (cr, "wipe_right", base_dly + 20), (cb, "zoom_pop", base_dly + 20), (ct, col_eff, base_dly)]
        iy = 2.66
        for j, (it_title, it_desc) in enumerate(items):
            ic = add_card(slide, cx + 0.18, iy, cw - 0.36, 1.28, fill=C["light_bg"], border=C["line"], radius=0.08)
            it = add_rich_paragraphs(
                slide,
                cx + 0.30,
                iy + 0.08,
                cw - 0.60,
                1.12,
                [
                    (it_title, 10.4, acc, True, 2.5),
                    (it_desc, 9.3, C["text"], False, 0),
                ],
                line_spacing=1.13,
            )
            dly = base_dly + 50 + j * 70
            grp.extend([(ic, "float_up", dly), (it, "float_up", dly)])
            iy += 1.38

        if i == 0:
            auto_cols.extend(grp)
        else:
            click_cols.extend(grp)

    add_slide_transition(slide, "wipe_left", spd="fast")
    apply_hybrid_animations(
        slide,
        auto_items=auto_cols,
        click_steps=[click_cols],
    )

    set_notes(
        slide,
        "Надёжность платформы подкреплена техническими мерами защиты персональных данных по 152-ФЗ: база и файлы локализуются на сервере школы, а чекбоксы согласия оператор оформляет на витрине.\n"
        "[КЛИК 1] По OWASP Top 10 закрыты контроль доступа, SQL-инъекции, SSRF и лимиты запросов, а обновление стека с PHP 7.4 и Laravel 8 вынесено в ближайший этап дорожной карты. Стабильность кода подтверждают 48 автотестов PHPUnit и CI с PHPStan уровня 5."
    )


def build_slide_14(prs):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    hdr = add_header(slide, "БЛОК 05 · ОКУПАЕМОСТЬ И РАЗВИТИЕ", "Экономика внедрения и срок окупаемости", 14, badge_bg=C["lemon"], badge_fg=C["text"])

    # Charts (auto)
    c1 = add_card(slide, 0.55, 1.42, 6.00, 3.84, fill=C["surface"], border=C["line"], radius=0.06)
    i1 = add_image_fit(slide, ASSETS_DIR / "chart_tco.png", 0.66, 1.50, 5.78, 3.68)

    c2 = add_card(slide, 6.78, 1.42, 6.00, 3.84, fill=C["surface"], border=C["line"], radius=0.06)
    i2 = add_image_fit(slide, ASSETS_DIR / "chart_payback.png", 6.89, 1.50, 5.78, 3.68)

    # Bottom 3 KPI cards (Click 1)
    kpis = [
        ("−82%", "Экономия на инфраструктуре", "135\u00A0тыс.\u00A0₽/год вместо ~760\u00A0тыс. за\u00A0SaaS + ВКС + видео", C["ok"], C["ok_bg"]),
        ("6,7 мес.", "Окупаемость внедрения (TCO)", "Экономия 625\u00A0тыс.\u00A0₽/год (~52\u00A0тыс./мес.) покрывает 350\u00A0тыс.", C["cobalt"], C["cobalt_soft"]),
        ("+257%", "Чистый ROI за 24 месяца", "Эффект +900\u00A0тыс.\u00A0₽ за\u00A02\u00A0года; ~36\u00A0курсов по\u00A015\u00A0тыс.\u00A0₽", C["text"], C["lemon"]),
    ]
    kw = 3.92
    kgap = 0.235
    step1 = []
    for i, (val, title, desc, acc, soft) in enumerate(kpis):
        kx = 0.55 + i * (kw + kgap)
        kc = add_card(slide, kx, 5.38, kw, 1.24, fill=C["surface"], border=C["line"], radius=0.07)
        kb = add_badge(slide, kx + 0.12, 5.75, 1.16, 0.48, val, soft, acc, size=12.0, bold=True, auto_fit=False)
        kt = add_rich_paragraphs(
            slide,
            kx + 1.36,
            5.40,
            kw - 1.46,
            1.20,
            [
                (title, 10.4, C["text"], True, 2.5),
                (desc, 9.0, C["muted"], False, 0),
            ],
            valign=MSO_ANCHOR.MIDDLE,
            line_spacing=1.12,
        )
        dly = i * 95
        step1.extend([(kc, "zoom_pop", dly), (kb, "zoom_pop", dly + 30), (kt, "float_up", dly + 20)])

    note_sh = add_text(
        slide,
        0.55,
        6.68,
        12.23,
        0.28,
        "* Расчёт для центра на 150–300 активных студентов (РФ): SaaS 760 тыс. vs SkillUp 135 тыс. ₽/год. Cash-flow-окупаемость ~36 курсов при марже 65% без рекламы.",
        size=8.6,
        color=C["muted"],
    )
    step1.append((note_sh, "fade", 300))

    add_slide_transition(slide, "push_left", spd="fast")
    apply_hybrid_animations(
        slide,
        auto_items=[
            (hdr[0], "fade", 0), (hdr[1], "fly_right", 40),
            (c1, "fly_right", 90), (i1, "zoom_pop", 110),
            (c2, "fly_left", 140), (i2, "zoom_pop", 160),
        ],
        click_steps=[step1],
    )

    set_notes(
        slide,
        "Переходим к пятому блоку — экономической модели на базе сравнения стоимости владения для центра на 150–300 студентов.\n"
        "Слева видно, что связка внешнего LMS, видеоконференций и видеохостинга обходится в 760 тысяч рублей в год, а собственный сервер со SkillUp — в 135 тысяч, это 82 процента экономии.\n"
        "[КЛИК 1] При бюджете внедрения 350 тысяч рублей точка пересечения затрат наступает через 6,7 месяца, чистая экономия за два года составляет 900 тысяч — 257 процентов ROI. По выручке это эквивалентно примерно 36 продажам курсов."
    )


def build_slide_15(prs):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    hdr = add_header(slide, "БЛОК 05 · ОКУПАЕМОСТЬ И РАЗВИТИЕ", "Дорожная карта развития платформы (12–18 месяцев)", 15, badge_bg=C["lemon"], badge_fg=C["text"])

    # Timeline connector line (trimmed precisely between center of Q1-Q2 and Q4+)
    t_line = add_rect(slide, 1.99, 2.08, 9.35, 0.05, fill=C["slate300"])

    quarters = [
        ("Q1–Q2", "Ядро и актуальный стек", C["cobalt"], C["cobalt_soft"], [
            "Апгрейд PHP\u00A08.2+ и\u00A0Laravel\u00A010/11 (закрытие OWASP\u00A0A06\u00A0EOL)",
            "Redis-адаптер WebinarHub (> 500\u00A0чел.) + Docker Compose",
            "Подключение промышленного S3-хранилища для\u00A0HLS-видео",
        ]),
        ("Q2–Q3", "Видео и ВКС Pro", C["ok"], C["ok_bg"], [
            "Self-hosted SFU (LiveKit / Mediasoup) на\u00A01000+\u00A0зрителей",
            "Адаптивный битрейт HLS (360p/720p/1080p) и\u00A0пороги для\u00A0диплома",
            "Автоматическое микширование записи эфира в\u00A0MP4/HLS",
        ]),
        ("Q3–Q4", "Платежи и мобильность", C["pink"], C["pink_soft"], [
            "Интеграция ЮKassa / СБП с\u00A0автозачислением и\u00A0чеками 54-ФЗ",
            "Чекбоксы согласия на\u00A0ПДн и\u00A0инструменты комплаенса 152-ФЗ",
            "PWA и\u00A0мобильный клиент с\u00A0Telegram-ботом и\u00A0CRM",
        ]),
        ("Q4+", "AI-инструменты обучения", C["lemon"], C["lemon"], [
            "AI-тьютор с\u00A0поиском ответов по\u00A0транскриптам Whisper",
            "Автогенерация черновиков тестов по\u00A0материалам лекций",
            "Предиктивная аналитика риска отчисления студентов",
        ]),
    ]

    qw = 2.88
    qgap = 0.235
    auto_road = [(hdr[0], "fade", 0), (hdr[1], "fly_right", 40), (t_line, "wipe_right", 90)]
    click_road = []
    for i, (qnum, qtitle, acc, soft, bullets) in enumerate(quarters):
        qx = 0.55 + i * (qw + qgap)
        qp = add_badge(slide, qx + 0.72, 1.88, 1.44, 0.44, qnum, acc if soft != C["lemon"] else C["lemon"], C["white"] if soft != C["lemon"] else C["text"], size=12.5, bold=True)
        qc = add_card(slide, qx, 2.50, qw, 3.68, fill=C["surface"], border=C["line"], radius=0.07)
        qr = add_rect(slide, qx, 2.50, qw, 0.08, fill=acc)
        qt = add_text(slide, qx + 0.14, 2.66, qw - 0.28, 0.46, qtitle, size=11.6, color=C["text"], bold=True, line_spacing=1.10)

        base_dly = 110 + i * 110 if i < 2 else (i - 2) * 140
        grp = [(qp, "zoom_pop", base_dly), (qc, "zoom_pop", base_dly + 20), (qr, "wipe_right", base_dly + 30), (qt, "float_up", base_dly + 20)]
        by = 3.20
        for b in bullets:
            bc = add_card(slide, qx + 0.14, by, qw - 0.28, 0.90, fill=C["light_bg"], border=None, radius=0.08)
            bt = add_text(slide, qx + 0.20, by + 0.05, qw - 0.40, 0.80, "• " + b, size=9.2, color=C["text"], line_spacing=1.13, valign=MSO_ANCHOR.MIDDLE)
            grp.extend([(bc, "float_up", base_dly + 45), (bt, "float_up", base_dly + 45)])
            by += 0.98

        if i < 2:
            auto_road.extend(grp)
        else:
            click_road.extend(grp)

    # Bottom readiness note (on Click 1)
    r_bar = add_card(slide, 0.55, 6.36, 12.23, 0.50, fill=C["cobalt_soft"], border=C["cobalt"], border_pt=0.8, radius=0.15)
    r_txt = add_text(
        slide,
        0.70,
        6.40,
        11.93,
        0.42,
        "Задел в коде: FileStorage готов к\u00A0S3, транскрибация Whisper работает в\u00A0GenerateSubtitles, схема масштабирования WebinarHub спроектирована.",
        size=9.3,
        color=C["cobalt_hover"],
        bold=True,
        align=PP_ALIGN.CENTER,
        valign=MSO_ANCHOR.MIDDLE,
    )
    click_road.extend([(r_bar, "float_up", 240), (r_txt, "float_up", 240)])

    add_slide_transition(slide, "wipe_left", spd="fast")
    apply_hybrid_animations(
        slide,
        auto_items=auto_road,
        click_steps=[click_road],
    )

    set_notes(
        slide,
        "План развития на 12–18 месяцев строится последовательно. В первые полгода закрываем обновление стека на PHP 8.2 и Laravel 11, добавляем Redis для масштабирования вебинаров, S3-хранилище, а далее переходим к медиасерверу SFU на тысячу зрителей и адаптивному битрейту.\n"
        "[КЛИК 1] На следующих этапах подключаем оплату через СБП и ЮKassa с формами согласия по 152-ФЗ, PWA-клиент и AI-тьютора поверх уже работающей транскрибации Whisper."
    )


def build_slide_16(prs):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    set_bg(slide, C["dark_bg"])
    add_rect(slide, 0.0, 0.0, SLIDE_W, 0.06, fill=C["lemon"])

    add_logo(slide, 0.65, 0.44, dark=True, scale=1.18)
    bdg = add_badge(slide, 9.75, 0.46, 2.95, 0.34, "ИТОГИ ЗАЩИТЫ ПРОЕКТА", C["dark_cobalt_soft"], C["dark_cobalt"], size=9.2, bold=True)

    h2 = add_text(
        slide,
        0.65,
        1.06,
        12.03,
        1.02,
        "SkillUp — готовая российская LMS с\u00A0защитой контента,\nсобственными вебинарами и\u00A0быстрой окупаемостью",
        size=20.0,
        color=C["white"],
        bold=True,
        line_spacing=1.12,
    )

    summaries = [
        ("01 · Платформа", "Единый self-hosted стек на\u00A0Laravel\u00A08 + React + MySQL (112\u00A0API\u00A0/v1/*, 38\u00A0таблиц) без\u00A0SaaS-привязки.", C["dark_cobalt"], "Laravel · React · MySQL"),
        ("02 · Студент", "Бесшовный путь от\u00A0регистрации и\u00A0каталога до\u00A0XP-рейтинга и\u00A0PDF-сертификата с\u00A0QR-проверкой.", C["dark_ok"], "JWT · XP · QR A4"),
        ("03 · Интерактив", "Встроенный WebRTC (Workerman\u00A0WS), антифлуд-чат, 4\u00A0типа тестов, практикумы и\u00A0Whisper.", C["dark_pink"], "WS :5002 · QuizEngine"),
        ("04 · Надёжность", "JWT\u00A0HS256, 2FA\u00A0TOTP, Policies, видео HLS\u00A0AES-128, magic bytes, меры 152-ФЗ и\u00A0OWASP.", C["dark_indigo"], "AES-128 · 152-ФЗ"),
        ("05 · Экономика", "Снижение TCO на\u00A082%, окупаемость внедрения за\u00A06,7\u00A0мес. (ROI\u00A0257% за\u00A024\u00A0мес.) и\u00A0план на\u00A018\u00A0мес.", C["lemon"], "−82% TCO · 6,7 мес."),
    ]

    sw = 2.30
    sgap = 0.16
    auto_final = [(bdg, "zoom_pop", 0), (h2, "fly_right", 50)]
    for i, (stitle, sdesc, acc, ftag) in enumerate(summaries):
        sx = 0.65 + i * (sw + sgap)
        sc = add_card(slide, sx, 2.24, sw, 2.74, fill=C["dark_surface"], border=C["dark_line"], radius=0.07)
        sr = add_rect(slide, sx + 0.16, 2.42, 0.48, 0.06, fill=acc)
        st = add_rich_paragraphs(
            slide,
            sx + 0.14,
            2.58,
            sw - 0.28,
            1.88,
            [
                (stitle, 11.8, acc, True, 6),
                (sdesc, 9.6, C["dark_text"], False, 0),
            ],
            line_spacing=1.18,
        )
        sl_tag = add_rect(slide, sx + 0.16, 4.52, sw - 0.32, 0.012, fill=C["dark_line"])
        sf = add_text(slide, sx + 0.14, 4.58, sw - 0.28, 0.30, ftag, size=8.8, color=C["dark_muted"], bold=True)
        dly = 100 + i * 75
        auto_final.extend([
            (sc, "zoom_pop", dly), (sr, "wipe_right", dly + 25),
            (st, "float_up", dly + 15), (sl_tag, "wipe_right", dly + 30), (sf, "fade", dly + 40),
        ])

    # Final CTA box (Click 1)
    cta_bg = add_card(slide, 0.65, 5.30, 12.03, 1.46, fill=C["cobalt"], border=None, radius=0.08)
    cta_tx = add_rich_paragraphs(
        slide,
        0.95,
        5.46,
        8.00,
        1.14,
        [
            ("Спасибо за внимание! Готов ответить на вопросы.", 18.5, C["white"], True, 6),
            ("Автономная сборка · Open Server 5.4.3 / Linux · PHP 7.4 / Laravel 8 · MySQL 5.7+ · React SPA", 10.6, C["cobalt_soft"], False, 0),
        ],
        valign=MSO_ANCHOR.MIDDLE,
        line_spacing=1.18,
    )
    cta_pill = add_badge(slide, 9.20, 5.75, 3.20, 0.56, "SKILLUP · /HEALTH = OK", C["lemon"], C["text"], size=11.5, bold=True, auto_fit=False)

    add_slide_transition(slide, "zoom_in", spd="med")
    apply_hybrid_animations(
        slide,
        auto_items=auto_final,
        click_steps=[[(cta_bg, "zoom_pop", 0), (cta_tx, "fly_right", 40), (cta_pill, "zoom_pop", 120)]],
    )

    set_notes(
        slide,
        "Подведём итог: SkillUp объединяет в одном автономном контуре удобный путь студента с QR-сертификатами, встроенный WebRTC-интерактив, шифрование видео AES-128 и снижение инфраструктурных затрат на 82 процента с окупаемостью внедрения за 6,7 месяца.\n"
        "[КЛИК 1] Спасибо за внимание! Готов ответить на вопросы комиссии."
    )


def main():
    prs = Presentation()
    prs.slide_width = Inches(SLIDE_W)
    prs.slide_height = Inches(SLIDE_H)

    builders = [
        build_slide_01,
        build_slide_02,
        build_slide_03,
        build_slide_04,
        build_slide_05,
        build_slide_06,
        build_slide_07,
        build_slide_08,
        build_slide_09,
        build_slide_10,
        build_slide_11,
        build_slide_12,
        build_slide_13,
        build_slide_14,
        build_slide_15,
        build_slide_16,
    ]
    for fn in builders:
        fn(prs)

    OUT_PPTX.parent.mkdir(parents=True, exist_ok=True)
    prs.save(str(OUT_PPTX))
    print(f"Saved PPTX: {OUT_PPTX} ({len(prs.slides)} slides)")


if __name__ == "__main__":
    main()
