import io
import os
import re
import sys
import zipfile
from pathlib import Path
from lxml import etree
from PIL import Image, ImageDraw, ImageFont
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR

ROOT = Path(r"c:\Users\rytov\Downloads\Skillup antigrav")
PPTX_PATH = Path(os.environ.get("SKILLUP_CINEMA_PPTX_PATH", str(ROOT / "presentation_cinema" / "SkillUp_Cinema_Presentation.pptx")))
OUT_PREV = ROOT / "presentation_cinema" / "build" / "previews_pptx"
OUT_PREV.mkdir(parents=True, exist_ok=True)

P_NS = "http://schemas.openxmlformats.org/presentationml/2006/main"
A_NS = "http://schemas.openxmlformats.org/drawingml/2006/main"
MC_NS = "http://schemas.openxmlformats.org/markup-compatibility/2006"
P159_NS = "http://schemas.microsoft.com/office/powerpoint/2015/09/main"

NS_MAP = {
    "p": P_NS,
    "a": A_NS,
    "mc": MC_NS,
    "p159": P159_NS,
}

EMU = 914400.0
SLIDE_W = 13.333
SLIDE_H = 7.5
DPI_AUDIT = 96.0
DPI_RENDER = 144.0  # 1920x1080 resolution (13.333 * 144 = 1920, 7.5 * 144 = 1080)

_FONTS = {}
_MEASURE_DRAW = ImageDraw.Draw(Image.new("RGB", (10, 10)))


def get_ttf(name: str, pt: float, bold: bool, dpi: float = 96.0):
    key = (name.lower(), round(pt, 2), bool(bold), round(dpi, 1))
    if key not in _FONTS:
        px = max(8, int(round(pt * dpi / 72.0)))
        nl = name.lower()
        if "bahnschrift" in nl and os.path.exists(r"C:\Windows\Fonts\bahnschrift.ttf"):
            path = r"C:\Windows\Fonts\bahnschrift.ttf"
        elif "arial" in nl and os.path.exists(r"C:\Windows\Fonts\arial.ttf"):
            path = r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf"
        elif bold and os.path.exists(r"C:\Windows\Fonts\segoeuib.ttf"):
            path = r"C:\Windows\Fonts\segoeuib.ttf"
        elif os.path.exists(r"C:\Windows\Fonts\segoeui.ttf"):
            path = r"C:\Windows\Fonts\segoeui.ttf"
        else:
            path = r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf"
        _FONTS[key] = ImageFont.truetype(path, px)
    return _FONTS[key]


def wrap_lines(text: str, font, max_px: float, width_factor: float = 1.0) -> list[str]:
    if not text:
        return [""]
    words = text.split(" ")
    lines = []
    cur = ""
    eff_max = max_px / width_factor
    for w in words:
        test = w if not cur else cur + " " + w
        if _MEASURE_DRAW.textlength(test, font=font) <= eff_max or not cur:
            cur = test
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


# ==============================================================================
# 1. OOXML & ECMA-376 SCHEMA AUDIT
# ==============================================================================

def audit_ooxml_schema(pptx_path: Path) -> list[str]:
    print("\n=== 1. OOXML ECMA-376 & MORPH SCHEMA AUDIT ===")
    errors = []
    valid_order = ["cSld", "clrMapOvr", "transition", "AlternateContent", "timing", "extLst"]

    if not pptx_path.exists():
        return [f"PPTX file not found: {pptx_path}"]

    with zipfile.ZipFile(pptx_path, "r") as zf:
        slide_names = sorted(
            [n for n in zf.namelist() if re.match(r"ppt/slides/slide\d+\.xml$", n)],
            key=lambda s: int(re.findall(r"\d+", s)[0]),
        )
        if len(slide_names) != 16:
            errors.append(f"Expected 16 slide XMLs, found {len(slide_names)}")

        morph_slide_count = 0
        alternate_content_count = 0

        for sname in slide_names:
            snum = int(re.findall(r"\d+", sname)[0])
            raw_xml = zf.read(sname)
            root = etree.fromstring(raw_xml)

            # Child order check in <p:sld>
            tags = [etree.QName(ch).localname for ch in root]
            order_indices = []
            for t in tags:
                if t in valid_order:
                    order_indices.append(valid_order.index(t))
                else:
                    errors.append(f"Slide {snum}: unexpected child tag <{t}> in <p:sld>")

            if order_indices != sorted(order_indices):
                errors.append(f"Slide {snum}: invalid <p:sld> child tag order: {tags}")

            # Collect valid spids in spTree
            spids = set()
            for el in root.xpath(".//p:cSld/p:spTree//p:cNvPr", namespaces=NS_MAP):
                sid = el.get("id")
                if sid:
                    spids.add(sid)

            # Transition and mc:AlternateContent check
            alt_contents = root.xpath(".//mc:AlternateContent", namespaces=NS_MAP)
            has_alt = len(alt_contents) > 0
            if has_alt:
                alternate_content_count += 1
                for alt in alt_contents:
                    # Validate mc:Choice
                    choices = alt.xpath("./mc:Choice", namespaces=NS_MAP)
                    if not choices:
                        errors.append(f"Slide {snum}: <mc:AlternateContent> missing <mc:Choice>")
                    else:
                        for ch in choices:
                            req = ch.get("Requires", "")
                            if "p159" not in req:
                                errors.append(f"Slide {snum}: <mc:Choice> Requires attribute '{req}' does not contain 'p159'")
                            # Check p159:morph
                            morphs = ch.xpath(".//p159:morph", namespaces=NS_MAP)
                            if morphs:
                                morph_slide_count += 1

                    # Validate mc:Fallback
                    fallbacks = alt.xpath("./mc:Fallback", namespaces=NS_MAP)
                    if not fallbacks:
                        errors.append(f"Slide {snum}: <mc:AlternateContent> missing <mc:Fallback>")

            # Check standard transition if no AlternateContent
            tr = root.find(f"{{{P_NS}}}transition")
            if tr is None and not has_alt:
                errors.append(f"Slide {snum}: missing transition (<p:transition> or <mc:AlternateContent>)")

            # Timing check
            tm = root.find(f"{{{P_NS}}}timing")
            if tm is None:
                errors.append(f"Slide {snum}: missing <p:timing>")
                continue

            # Unique cTn@id check
            ctn_ids = [el.get("id") for el in tm.xpath(".//p:cTn", namespaces=NS_MAP)]
            if len(ctn_ids) != len(set(ctn_ids)):
                errors.append(f"Slide {snum}: duplicate cTn@id found in <p:timing>")

            # Target shape existence in spTree
            for tgt in tm.xpath(".//p:spTgt", namespaces=NS_MAP):
                sid = tgt.get("spid")
                if sid not in spids:
                    errors.append(f"Slide {snum}: spTgt references non-existent spid='{sid}'")

            # bldLst & animBg="1" check
            bld_els = tm.xpath(".//p:bldLst/p:bldP", namespaces=NS_MAP)
            bld_spids = [el.get("spid") for el in bld_els]
            if len(bld_spids) != len(set(bld_spids)):
                errors.append(f"Slide {snum}: duplicate spid found in <p:bldLst>")
            for el in bld_els:
                sid = el.get("spid")
                if sid not in spids:
                    errors.append(f"Slide {snum}: bldP references non-existent spid='{sid}'")
                if el.get("animBg") != "1":
                    errors.append(f"Slide {snum}: bldP spid='{sid}' missing animBg='1'")

            # Check kinetic animations: animMotion / animScale (no legacy #ppt_y formula)
            raw_timing = etree.tostring(tm, encoding="unicode")
            if "#ppt_y" in raw_timing:
                errors.append(f"Slide {snum}: found legacy '#ppt_y' formula in <p:timing>")

            has_motion = len(tm.xpath(".//p:animMotion", namespaces=NS_MAP)) > 0
            has_scale = len(tm.xpath(".//p:animScale", namespaces=NS_MAP)) > 0
            has_effect = len(tm.xpath(".//p:animEffect", namespaces=NS_MAP)) > 0
            if not (has_motion or has_scale or has_effect):
                errors.append(f"Slide {snum}: expected kinetic animation (<p:animMotion>, <p:animScale>, or <p:animEffect>)")

            # Hybrid sequence check: 1 auto phase + click phases
            main_seq = tm.xpath(".//p:cTn[@nodeType='mainSeq']/p:childTnLst/p:par", namespaces=NS_MAP)
            auto_cnt = 0
            click_cnt = 0
            for st in main_seq:
                conds = st.xpath("./p:cTn/p:stCondLst/p:cond/@delay", namespaces=NS_MAP)
                if "0" in conds:
                    auto_cnt += 1
                elif "indefinite" in conds:
                    click_cnt += 1

            if auto_cnt < 1:
                errors.append(f"Slide {snum}: expected at least 1 auto phase in mainSeq, got {auto_cnt}")

            print(f"  Slide {snum:02d} XML OK: altContent={has_alt}, auto={auto_cnt}, clicks={click_cnt}, bldTargets={len(bld_spids)}")

    print(f"Total slides with mc:AlternateContent: {alternate_content_count}")
    print(f"Total slides with p159:morph transitions: {morph_slide_count}")
    return errors


# ==============================================================================
# 2. GEOMETRY, TRUE-TYPE RESERVES, MORPH STAGING & OVERLAP AUDIT
# ==============================================================================

def audit_geometry_and_fonts(prs: Presentation) -> tuple[list[str], list[str]]:
    print("\n=== 2. GEOMETRY, OVERLAPS & FONT METRICS AUDIT ===")
    hard_errors = []
    warnings = []

    # Morph pairs to verify
    required_morph_tags = [
        "!!morph_hero_card",
        "!!morph_cabinet_mockup",
        "!!morph_fin_card",
        "!!morph_offer_box",
    ]
    found_morph_tags = {}

    total_note_words = 0
    for sidx, slide in enumerate(prs.slides, 1):
        # 1. Speaker notes verification
        try:
            notes = slide.notes_slide.notes_text_frame.text.strip()
        except Exception:
            notes = ""
        if len(notes) < 40:
            hard_errors.append(f"Slide {sidx}: speaker notes missing or too short ({len(notes)} chars, expected >= 40)")
        total_note_words += len(notes.split())
        if "[КЛИК" not in notes:
            warnings.append(f"Slide {sidx}: speaker notes does not contain explicit '[КЛИК ...]' marker")

        text_boxes = []
        pictures_and_icons = []
        canvas_shapes = []

        for sh in slide.shapes:
            x = sh.left / EMU
            y = sh.top / EMU
            w = sh.width / EMU
            h = sh.height / EMU

            sh_name = sh.name or ""

            # Check morph tags
            for mtag in required_morph_tags:
                if mtag in sh_name:
                    found_morph_tags.setdefault(mtag, []).append(sidx)

            # Identify intentional off-canvas staging shapes
            is_offcanvas = (
                x < -0.05 or (x + w) > SLIDE_W + 0.05 or
                y < -0.05 or (y + h) > SLIDE_H + 0.05
            )
            is_intentional_staging = (
                "morph" in sh_name.lower() or
                "offcanvas" in sh_name.lower() or
                "staging" in sh_name.lower() or
                sh_name.startswith("!!")
            )

            if is_offcanvas:
                if is_intentional_staging:
                    print(f"  Slide {sidx:02d}: Detected intentional off-canvas staging shape '{sh_name}' at ({x:.2f}, {y:.2f})")
                    continue
                else:
                    hard_errors.append(f"Slide {sidx}: shape '{sh_name}' out of slide bounds ({x:.2f},{y:.2f} {w:.2f}x{h:.2f})")

            # Collect picture/arrow objects for overlap detection
            if sh.shape_type == 13:  # PICTURE
                try:
                    with Image.open(io.BytesIO(sh.image.blob)) as im:
                        im.verify()
                    pictures_and_icons.append((sh_name, x, y, x + w, y + h))
                except Exception as ex:
                    hard_errors.append(f"Slide {sidx}: invalid image blob in '{sh_name}': {ex}")
            elif sh.shape_type == 1:  # AUTO_SHAPE
                atype = sh.auto_shape_type
                if atype in (MSO_SHAPE.RIGHT_ARROW, MSO_SHAPE.DOWN_ARROW):
                    pictures_and_icons.append((sh_name, x, y, x + w, y + h))

            # Audit text frames for geometry & TrueType font metrics
            if sh.has_text_frame and sh.text_frame.text.strip():
                tf = sh.text_frame
                ml = (tf.margin_left or 0) / EMU
                mr = (tf.margin_right or 0) / EMU
                mt = (tf.margin_top or 0) / EMU
                mb = (tf.margin_bottom or 0) / EMU
                avail_w_px = max(1.0, (w - ml - mr) * DPI_AUDIT)
                avail_h_px = max(1.0, (h - mt - mb) * DPI_AUDIT)

                # TrueType buffer: Segoe UI (PowerPoint standard) and Arial (worst-case fallback)
                # Requirement: reserve >= 18% (width_factor and height_factor test expansion)
                for mode_name, w_fac, h_fac, force_font in [
                    ("Segoe UI", 1.06, 1.30, None),
                    ("Arial Fallback", 1.08, 1.35, "Arial"),
                ]:
                    total_h = 0.0
                    max_lw = 0.0
                    for p_idx, p in enumerate(tf.paragraphs):
                        if not p.runs:
                            continue
                        r0 = p.runs[0]
                        fname = force_font or (r0.font.name or "Segoe UI")
                        if r0.font.name and "bahnschrift" in r0.font.name.lower() and force_font is None:
                            fname = r0.font.name
                        fpt = r0.font.size.pt if r0.font.size else 11.0
                        fbold = bool(r0.font.bold)
                        font = get_ttf(fname, fpt, fbold, DPI_AUDIT)
                        ls = p.line_spacing if isinstance(p.line_spacing, float) else 1.15
                        line_h = (fpt * DPI_AUDIT / 72.0) * h_fac * ls
                        txt = p.text

                        if tf.word_wrap is False:
                            lw = _MEASURE_DRAW.textlength(txt, font=font) * w_fac
                            max_lw = max(max_lw, lw)
                            total_h += line_h
                        else:
                            wlines = wrap_lines(txt, font, avail_w_px, width_factor=w_fac)
                            for wl in wlines:
                                max_lw = max(max_lw, _MEASURE_DRAW.textlength(wl, font=font) * w_fac)
                            total_h += len(wlines) * line_h
                        if p.space_after and p_idx < len(tf.paragraphs) - 1:
                            total_h += p.space_after.pt * DPI_AUDIT / 72.0

                    h_ratio = total_h / avail_h_px
                    w_ratio = max_lw / avail_w_px

                    is_badge = (tf.word_wrap is False and len(tf.paragraphs) == 1 and h <= 0.65)
                    limit_h = 0.99 if is_badge else 0.88  # >= 18% reserve means ~0.82-0.88 max fill

                    if h_ratio > 1.00 or (tf.word_wrap is False and w_ratio > 1.00):
                        hard_errors.append(
                            f"Slide {sidx} [{mode_name}] OVERFLOW '{sh_name}' h_ratio={h_ratio:.2f} w_ratio={w_ratio:.2f} (box {w:.2f}x{h:.2f} in): {tf.text.strip().replace(chr(10),' | ')[:60]}"
                        )
                    elif h_ratio > limit_h or (tf.word_wrap is False and w_ratio > 0.92):
                        warnings.append(
                            f"Slide {sidx} [{mode_name}] TIGHT (<18% reserve) '{sh_name}' h_ratio={h_ratio:.2f} w_ratio={w_ratio:.2f}: {tf.text.strip().replace(chr(10),' | ')[:60]}"
                        )

                text_boxes.append((sh_name, tf.text.strip()[:30], x, y, x + w, y + h))

        # Check pair-wise overlaps among text-bearing shapes
        for i in range(len(text_boxes)):
            n1, t1, x1a, y1a, x1b, y1b = text_boxes[i]
            for j in range(i + 1, len(text_boxes)):
                n2, t2, x2a, y2a, x2b, y2b = text_boxes[j]
                ix = max(0.0, min(x1b, x2b) - max(x1a, x2a))
                iy = max(0.0, min(y1b, y2b) - max(y1a, y2a))
                area = ix * iy
                if area > 0.005:
                    hard_errors.append(
                        f"Slide {sidx}: text overlap ({area:.3f} in^2) between [{t1!r}] and [{t2!r}]"
                    )

        # Check overlaps between text boxes and standalone pictures/arrows
        for n1, t1, x1a, y1a, x1b, y1b in text_boxes:
            for n2, x2a, y2a, x2b, y2b in pictures_and_icons:
                ix = max(0.0, min(x1b, x2b) - max(x1a, x2a))
                iy = max(0.0, min(y1b, y2b) - max(y1a, y2a))
                area = ix * iy
                if area > 0.005:
                    hard_errors.append(
                        f"Slide {sidx}: text vs image/arrow overlap ({area:.3f} in^2) [{t1!r}] vs '{n2}'"
                    )

    # Check morph tags coverage
    print("\n--- Morph Tags Status ---")
    for mtag in required_morph_tags:
        slides = found_morph_tags.get(mtag, [])
        if len(slides) < 2:
            warnings.append(f"Morph tag '{mtag}' expected on 2 slides, but found on {slides}")
            print(f"  {mtag}: WARNING (found on slides {slides})")
        else:
            print(f"  {mtag}: OK (found on slides {slides})")

    print(f"\nTotal speaker notes words: {total_note_words}")
    print(f"Hard geometry/font/overlap errors: {len(hard_errors)}")
    print(f"Warnings / Tight paddings: {len(warnings)}")

    return hard_errors, warnings


# ==============================================================================
# 3. HIGH-DPI VISUAL RENDERER (1920x1080)
# ==============================================================================

def _rgb_from_fill(fill, default=None):
    try:
        if fill.type == 1:  # SOLID
            rgb = fill.fore_color.rgb
            return (rgb[0], rgb[1], rgb[2])
    except Exception:
        pass
    return default


def _rgb_from_line(line):
    try:
        if line.fill.type == 1:
            rgb = line.color.rgb
            w = max(1, int(round((line.width / 12700.0) * (DPI_RENDER / 72.0))))
            return (rgb[0], rgb[1], rgb[2]), w
    except Exception:
        pass
    return None, 0


def render_cinema_pptx_previews(prs: Presentation):
    print("\n=== 3. RENDERING 16 CINEMA PPTX PREVIEWS (1920x1080) ===")
    W_PX = int(round(SLIDE_W * DPI_RENDER))
    H_PX = int(round(SLIDE_H * DPI_RENDER))

    for sidx, slide in enumerate(prs.slides, 1):
        bg_rgb = _rgb_from_fill(slide.background.fill, (11, 15, 25))  # Default dark navy
        canvas = Image.new("RGB", (W_PX, H_PX), bg_rgb)
        dr = ImageDraw.Draw(canvas)

        for sh in slide.shapes:
            x0 = int(round((sh.left / EMU) * DPI_RENDER))
            y0 = int(round((sh.top / EMU) * DPI_RENDER))
            w_px = int(round((sh.width / EMU) * DPI_RENDER))
            h_px = int(round((sh.height / EMU) * DPI_RENDER))
            x1 = x0 + w_px
            y1 = y0 + h_px

            # Skip intentional off-canvas staging shapes from preview rendering canvas
            if x1 <= 0 or x0 >= W_PX or y1 <= 0 or y0 >= H_PX:
                continue

            # Picture
            if sh.shape_type == 13:
                try:
                    with Image.open(io.BytesIO(sh.image.blob)) as im:
                        im_rgba = im.convert("RGBA").resize((max(1, w_px), max(1, h_px)), Image.Resampling.LANCZOS)
                        canvas.paste(im_rgba, (x0, y0), im_rgba)
                except Exception:
                    pass
                continue

            # AutoShape
            fill_rgb = _rgb_from_fill(sh.fill)
            line_rgb, line_w = _rgb_from_line(sh.line)
            atype = sh.auto_shape_type if sh.shape_type == 1 else None

            if atype == MSO_SHAPE.RIGHT_ARROW and fill_rgb:
                cy = (y0 + y1) // 2
                head_w = max(6, int(w_px * 0.42))
                shaft_h = max(2, int(h_px * 0.44))
                sy0 = cy - shaft_h // 2
                sy1 = cy + shaft_h // 2
                hx = x1 - head_w
                pts = [(x0, sy0), (hx, sy0), (hx, y0), (x1, cy), (hx, y1), (hx, sy1), (x0, sy1)]
                dr.polygon(pts, fill=fill_rgb)
            elif atype == MSO_SHAPE.DOWN_ARROW and fill_rgb:
                cx = (x0 + x1) // 2
                head_h = max(6, int(h_px * 0.45))
                shaft_w = max(2, int(w_px * 0.42))
                sx0 = cx - shaft_w // 2
                sx1 = cx + shaft_w // 2
                hy = y1 - head_h
                pts = [(sx0, y0), (sx1, y0), (sx1, hy), (x1, hy), (cx, y1), (x0, hy), (sx0, hy)]
                dr.polygon(pts, fill=fill_rgb)
            elif atype == MSO_SHAPE.ROUNDED_RECTANGLE and (fill_rgb or line_rgb):
                adj = 0.06
                try:
                    adj = float(sh.adjustments[0])
                except Exception:
                    pass
                rad = max(2, int(round(min(w_px, h_px) * adj)))
                dr.rounded_rectangle(
                    [x0, y0, x1, y1],
                    radius=rad,
                    fill=fill_rgb,
                    outline=line_rgb,
                    width=line_w if line_rgb else 0,
                )
            elif (fill_rgb or line_rgb) and sh.shape_type != 17:
                dr.rectangle(
                    [x0, y0, x1, y1],
                    fill=fill_rgb,
                    outline=line_rgb,
                    width=line_w if line_rgb else 0,
                )

            # Text rendering
            if sh.has_text_frame and sh.text_frame.text.strip():
                tf = sh.text_frame
                ml = int(round(((tf.margin_left or 0) / EMU) * DPI_RENDER))
                mr = int(round(((tf.margin_right or 0) / EMU) * DPI_RENDER))
                mt = int(round(((tf.margin_top or 0) / EMU) * DPI_RENDER))
                mb = int(round(((tf.margin_bottom or 0) / EMU) * DPI_RENDER))
                tx0 = x0 + ml
                tx1 = max(tx0 + 4, x1 - mr)
                avail_w = tx1 - tx0

                rendered_lines = []
                total_h = 0.0
                for p_idx, p in enumerate(tf.paragraphs):
                    if not p.runs:
                        continue
                    r0 = p.runs[0]
                    fname = r0.font.name or "Segoe UI"
                    fpt = r0.font.size.pt if r0.font.size else 11.0
                    fbold = bool(r0.font.bold)
                    try:
                        fc = r0.font.color.rgb
                        fcol = (fc[0], fc[1], fc[2])
                    except Exception:
                        fcol = (248, 250, 252)  # Default light text
                    font = get_ttf(fname, fpt, fbold, DPI_RENDER)
                    ls = p.line_spacing if isinstance(p.line_spacing, float) else 1.15
                    line_h = (fpt * DPI_RENDER / 72.0) * 1.28 * ls
                    sp_px = (p.space_after.pt * DPI_RENDER / 72.0) if (p.space_after and p_idx < len(tf.paragraphs) - 1) else 0.0

                    if tf.word_wrap is False:
                        wlines = [p.text]
                    else:
                        words = p.text.split(" ")
                        wlines = []
                        cur = ""
                        for w in words:
                            test = w if not cur else cur + " " + w
                            if dr.textlength(test, font=font) <= avail_w or not cur:
                                cur = test
                            else:
                                wlines.append(cur)
                                cur = w
                        if cur or not wlines:
                            wlines.append(cur)

                    for li, wl in enumerate(wlines):
                        extra = sp_px if li == len(wlines) - 1 else 0.0
                        rendered_lines.append((wl, font, fcol, p.alignment, line_h, extra))
                        total_h += line_h + extra

                ty0 = y0 + mt
                ty1 = y1 - mb
                if tf.vertical_anchor == MSO_ANCHOR.MIDDLE:
                    cur_y = ty0 + max(0.0, ((ty1 - ty0) - total_h) / 2.0)
                elif tf.vertical_anchor == MSO_ANCHOR.BOTTOM:
                    cur_y = max(ty0, ty1 - total_h)
                else:
                    cur_y = ty0

                for wl, font, fcol, align, line_h, extra in rendered_lines:
                    lw = dr.textlength(wl, font=font)
                    if align == PP_ALIGN.CENTER:
                        lx = tx0 + (avail_w - lw) / 2.0
                    elif align == PP_ALIGN.RIGHT:
                        lx = tx1 - lw
                    else:
                        lx = tx0
                    dr.text((lx, cur_y), wl, font=font, fill=fcol)
                    cur_y += line_h + extra

        out_p = OUT_PREV / f"slide_{sidx:02d}.png"
        canvas.save(out_p, "PNG")

    print(f"Saved 16 PPTX previews to {OUT_PREV}")


# ==============================================================================
# MAIN VERIFICATION RUNNER
# ==============================================================================

def main():
    target_pptx = Path(sys.argv[1]) if len(sys.argv) > 1 else PPTX_PATH
    print("=" * 60)
    print(f"VERIFYING CINEMA PPTX: {target_pptx}")
    print("=" * 60)

    if not target_pptx.exists():
        print(f"ERROR: PPTX file does not exist yet at {target_pptx}")
        sys.exit(1)

    # 1. OOXML Schema validation
    ooxml_errors = audit_ooxml_schema(target_pptx)

    # 2. Geometry, TrueType font buffers, overlap audit
    prs = Presentation(str(target_pptx))
    geom_errors, warnings = audit_geometry_and_fonts(prs)

    # 3. High-DPI Previews
    render_cinema_pptx_previews(prs)

    # 4. Final summary
    total_errors = len(ooxml_errors) + len(geom_errors)

    print("\n" + "=" * 60)
    print("VERIFICATION SUMMARY REPORT")
    print("=" * 60)
    print(f"OOXML ECMA-376 Errors: {len(ooxml_errors)}")
    for e in ooxml_errors:
        print(f"  [OOXML ERR] {e}")

    print(f"Geometry & Overlap Errors: {len(geom_errors)}")
    for e in geom_errors:
        print(f"  [GEOM ERR] {e}")

    print(f"Warnings (Padding <18% / Stylistic): {len(warnings)}")
    for w in warnings[:15]:
        print(f"  [WARN] {w}")
    if len(warnings) > 15:
        print(f"  ... and {len(warnings) - 15} more warnings.")

    if total_errors == 0:
        print("\n>>> RESULT: SUCCESS! 0 ERRORS, 0 OVERLAPS <<<")
        sys.exit(0)
    else:
        print(f"\n>>> RESULT: FAILED! {total_errors} ERRORS DETECTED <<<")
        sys.exit(1)


if __name__ == "__main__":
    main()
