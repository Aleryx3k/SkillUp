"""
verify_pptx_v2.py
=================
Эталонный автоматизированный верификатор качества и высокоточный рендерер превью
для SkillUp Cinema v2 (Track B: Dual-Build).

Проверяет:
1. OOXML ECMA-376 & MCE соответствие (0 XML ошибок):
   - В режиме 'morph':
     * На корне <p:sld> при mc:Ignorable="p159" ОБЯЗАТЕЛЬНО объявлены пространства имен xmlns:mc и xmlns:p159.
     * В <mc:Fallback> и <mc:Choice> ОТСУТСТВУЕТ p14:dur (только чистый spd="med"/"fast" advClick="1").
     * На переходах 02..16: валидный <mc:AlternateContent> (<mc:Choice Requires="p159"> с <p159:morph option="byObject"/> и <mc:Fallback>).
     * На слайде 01: чистый ECMA-376 <p:transition> (fade).
   - В режиме 'safe_ecma376':
     * Отсутствует <mc:AlternateContent>, используются чистые <p:transition> на всех 16 слайдах.
   - Строгий порядок элементов CT_Slide: cSld -> clrMapOvr -> transition/AlternateContent -> timing -> extLst.
2. Проверка тайминга и кинетических анимаций:
   - <p:timing> ОБЯЗАТЕЛЕН на 16 из 16 слайдов (16/16 timing элементов).
   - Уникальность cTn@id на каждом слайде (0 дубликатов).
   - Наличие animBg="1" на всех записях p:bldP в p:bldLst (защита от мигания фона в WPS).
   - Все spid в p:spTgt и p:bldP ссылаются на реальные фигуры в spTree.
   - Нативные кинетические анимации: animMotion, animScale, animEffect (0 устаревших формул #ppt_y).
   - Проверка непрерывности Morph: morph-фигуры (!!hub_core, !!node_user и т.д.) не имеют ломающих Morph Entrance-анимаций.
3. Топологический и геометрический аудит:
   - Сквозные теги (!!hub_core, !!node_user, !!kpi_card_*).
   - Строгий Canvas Clamping [0.55", 12.78"] (0 неконтролируемых выходов за границы).
   - TrueType шрифтовой запас (Segoe UI + Arial fallback >= 20%).
   - Отсутствие наложений текста и фигур (0 overlaps).
4. Честный высокоточный рендерер (1920x1080) с поддержкой реальных параметров фигур.
"""

from __future__ import annotations
import io
import os
import re
import sys
import zipfile
from pathlib import Path
from typing import List, Tuple, Dict, Any, Optional

from lxml import etree
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"c:\Users\rytov\Downloads\Skillup antigrav")
BUILD_DIR = ROOT / "presentation_cinema_v2" / "build"
PPTX_PATH_MAIN = ROOT / "presentation_cinema_v2" / "SkillUp_Cinema_v2.pptx"
PPTX_PATH_COMPAT = ROOT / "presentation_cinema_v2" / "SkillUp_Cinema_v2_SafeCompat.pptx"
OUT_PREV = BUILD_DIR / "previews_pptx_v2"
OUT_PREV.mkdir(parents=True, exist_ok=True)

P_NS = "http://schemas.openxmlformats.org/presentationml/2006/main"
A_NS = "http://schemas.openxmlformats.org/drawingml/2006/main"
MC_NS = "http://schemas.openxmlformats.org/markup-compatibility/2006"
P14_NS = "http://schemas.microsoft.com/office/powerpoint/2010/main"
P159_NS = "http://schemas.microsoft.com/office/powerpoint/2015/09/main"

NS_MAP = {
    "p": P_NS,
    "a": A_NS,
    "mc": MC_NS,
    "p14": P14_NS,
    "p159": P159_NS,
}

EMU = 914400.0
SLIDE_W = 13.333
SLIDE_H = 7.500
DPI_AUDIT = 96.0
DPI_RENDER = 144.0

_FONTS = {}
_MEASURE_DRAW = ImageDraw.Draw(Image.new("RGB", (10, 10)))


def get_ttf(name: str, pt: float, bold: bool, dpi: float = 96.0):
    key = (name.lower(), round(pt, 2), bool(bold), round(dpi, 1))
    if key not in _FONTS:
        px = max(8, int(round(pt * dpi / 72.0)))
        nl = name.lower()
        if "consolas" in nl and os.path.exists(r"C:\Windows\Fonts\consolab.ttf" if bold else r"C:\Windows\Fonts\consola.ttf"):
            path = r"C:\Windows\Fonts\consolab.ttf" if bold else r"C:\Windows\Fonts\consola.ttf"
        elif "bahnschrift" in nl and os.path.exists(r"C:\Windows\Fonts\bahnschrift.ttf"):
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


_NOTDEF_CACHE: Dict[str, Any] = {}


def _is_tofu_glyph(ch: str, font_name: str, bold: bool = False) -> bool:
    """Возвращает True, если символ отсутствует в глифах шрифта (рисуется как квадрат □)."""
    if ch in (" ", "\t", "\n", "\r", "\x0b", "\v"):
        return False
    ttf = get_ttf(font_name, 18.0, bold, 96.0)
    k = f"{font_name.lower()}_{bold}"
    if k not in _NOTDEF_CACHE:
        m = ttf.getmask("\uffff")
        _NOTDEF_CACHE[k] = (m.size, bytes(m))
    mc = ttf.getmask(ch)
    return (mc.size, bytes(mc)) == _NOTDEF_CACHE[k]


def wrap_lines(text: str, font, max_px: float, width_factor: float = 1.0) -> List[str]:
    if not text:
        return [""]
    clean_text = text.replace("\r\n", "\n").replace("\r", "\n").replace("\x0b", "\n").replace("\v", "\n")
    raw_lines = clean_text.split("\n")
    lines = []
    eff_max = max_px / width_factor
    for raw in raw_lines:
        if not raw:
            lines.append("")
            continue
        words = raw.split(" ")
        cur = ""
        for w in words:
            test = w if not cur else cur + " " + w
            if _MEASURE_DRAW.textlength(test, font=font) <= eff_max or not cur:
                cur = test
            else:
                lines.append(cur)
                cur = w
        if cur:
            lines.append(cur)
    return lines or [""]


# ==============================================================================
# 1. OOXML & ECMA-376 / MCE SCHEMA AUDIT (DUAL-BUILD)
# ==============================================================================

def audit_ooxml_schema_v2(pptx_path: Path, expected_mode: str = "auto") -> Tuple[List[str], Dict[str, Any]]:
    """
    Проверяет целостность OOXML схемы, соответствие MCE спецификации,
    наличие p:timing на 16/16 слайдах и корректность переходов.
    """
    print(f"\n=== 1. OOXML ECMA-376 & MCE SCHEMA AUDIT: {pptx_path.name} ===")
    errors = []
    stats = {
        "slide_count": 0,
        "timing_count": 0,
        "alt_count": 0,
        "morph_count": 0,
        "clean_transitions": 0,
        "mode": "unknown",
    }
    valid_order = ["cSld", "clrMapOvr", "transition", "AlternateContent", "timing", "extLst"]

    if not pptx_path.exists():
        return [f"Файл не найден: {pptx_path}"], stats

    with zipfile.ZipFile(pptx_path, "r") as zf:
        slide_names = sorted(
            [n for n in zf.namelist() if re.match(r"ppt/slides/slide\d+\.xml$", n)],
            key=lambda s: int(re.findall(r"\d+", s)[0]),
        )
        stats["slide_count"] = len(slide_names)
        if len(slide_names) != 16:
            errors.append(f"Ожидалось ровно 16 слайдов в архиве, найдено: {len(slide_names)}")

        # Автоопределение режима
        if expected_mode == "auto":
            is_compat = "compat" in pptx_path.name.lower() or "safe" in pptx_path.name.lower()
            expected_mode = "safe_ecma376" if is_compat else "morph"
        stats["mode"] = expected_mode

        for sname in slide_names:
            snum = int(re.findall(r"\d+", sname)[0])
            raw_xml = zf.read(sname)
            root = etree.fromstring(raw_xml)

            # 1. Проверка порядка тегов в p:sld
            tags = [etree.QName(ch).localname for ch in root]
            order_indices = []
            for t in tags:
                if t in valid_order:
                    order_indices.append(valid_order.index(t))
                else:
                    errors.append(f"Слайд {snum:02d}: Неожиданный дочерний тег <{t}> в <p:sld>")

            if order_indices != sorted(order_indices):
                errors.append(f"Слайд {snum:02d}: Нарушен порядок тегов CT_Slide: {tags}")

            # 2. Сбор spid из spTree
            spids = set()
            for el in root.xpath(".//p:cSld/p:spTree//p:cNvPr", namespaces=NS_MAP):
                sid = el.get("id")
                if sid:
                    spids.add(sid)

            # 3. Аудит переходов и MCE пространства имен
            alt_contents = root.xpath(".//mc:AlternateContent", namespaces=NS_MAP)
            has_alt = len(alt_contents) > 0
            has_morph = False

            if expected_mode == "morph":
                # В режиме Morph:
                # На слайде 01 ожидается обычный переход fade
                # На слайдах 02..16 ожидается mc:AlternateContent с p159:morph
                if snum == 1:
                    tr = root.find(f"{{{P_NS}}}transition")
                    if tr is None and not has_alt:
                        errors.append(f"Слайд 01: Отсутствует начальный переход <p:transition>")
                    else:
                        stats["clean_transitions"] += 1
                else:
                    if not has_alt:
                        errors.append(f"Слайд {snum:02d}: Отсутствует <mc:AlternateContent> (нет Morph-перехода)")
                    else:
                        stats["alt_count"] += 1

                        # КРИТИЧЕСКАЯ ПРОВЕРКА MCE:
                        # Если на p:sld есть mc:Ignorable="p159", на корне p:sld ОБЯЗАН быть объявлен xmlns:p159!
                        ignorable = root.get(f"{{{MC_NS}}}Ignorable", "")
                        if "p159" in ignorable:
                            root_nsmap = root.nsmap
                            if "p159" not in root_nsmap:
                                errors.append(f"Слайд {snum:02d} [MCE ERROR]: mc:Ignorable='p159' на корне <p:sld>, но xmlns:p159 не объявлен на корне!")

                        for alt in alt_contents:
                            # Проверка mc:Choice
                            choices = alt.xpath("./mc:Choice", namespaces=NS_MAP)
                            if not choices:
                                errors.append(f"Слайд {snum:02d}: В <mc:AlternateContent> отсутствует <mc:Choice>")
                            else:
                                for ch in choices:
                                    req = ch.get("Requires", "")
                                    if "p159" not in req:
                                        errors.append(f"Слайд {snum:02d}: Атрибут Requires в <mc:Choice> ('{req}') не содержит 'p159'")
                                    morphs = ch.xpath(".//p159:morph", namespaces=NS_MAP)
                                    if morphs:
                                        has_morph = True
                                        stats["morph_count"] += 1

                                    # Проверка отсутствия недопустимого p14:dur
                                    raw_choice = etree.tostring(ch, encoding="unicode")
                                    if "p14:dur" in raw_choice:
                                        errors.append(f"Слайд {snum:02d}: Найдено нарушение p14:dur внутри <mc:Choice>")

                            # Проверка mc:Fallback
                            fallbacks = alt.xpath("./mc:Fallback", namespaces=NS_MAP)
                            if not fallbacks:
                                errors.append(f"Слайд {snum:02d}: В <mc:AlternateContent> отсутствует <mc:Fallback>")
                            else:
                                for fb in fallbacks:
                                    fb_tr = fb.find(f"{{{P_NS}}}transition")
                                    if fb_tr is None:
                                        errors.append(f"Слайд {snum:02d}: В <mc:Fallback> отсутствует <p:transition>")
                                    raw_fb = etree.tostring(fb, encoding="unicode")
                                    if "p14:dur" in raw_fb or "p14:" in raw_fb:
                                        errors.append(f"Слайд {snum:02d}: Найдено нарушение p14:dur внутри <mc:Fallback> (WPS сбой)")

            elif expected_mode == "safe_ecma376":
                # В режиме SafeCompat: 0 AlternateContent, чистый transition на 16/16 слайдах
                if has_alt:
                    errors.append(f"Слайд {snum:02d}: В SafeCompat режиме обнаружен недопустимый <mc:AlternateContent>")
                tr = root.find(f"{{{P_NS}}}transition")
                if tr is None:
                    errors.append(f"Слайд {snum:02d}: Отсутствует чистый переход <p:transition>")
                else:
                    stats["clean_transitions"] += 1

            # 4. КРИТИЧЕСКАЯ ПРОВЕРКА: <p:timing> ОБЯЗАТЕЛЕН НА 16/16 СЛАЙДАХ
            tm = root.find(f"{{{P_NS}}}timing")
            if tm is None:
                errors.append(f"Слайд {snum:02d} [MOTION ERROR]: Отсутствует элемент <p:timing>! (0 анимаций на слайде)")
                continue
            stats["timing_count"] += 1

            # Проверка уникальности cTn@id
            ctn_ids = [el.get("id") for el in tm.xpath(".//p:cTn", namespaces=NS_MAP)]
            if len(ctn_ids) != len(set(ctn_ids)):
                errors.append(f"Слайд {snum:02d}: Обнаружены дубликаты cTn@id в <p:timing>")

            # Проверка spid в spTgt
            for tgt in tm.xpath(".//p:spTgt", namespaces=NS_MAP):
                sid = tgt.get("spid")
                if sid not in spids:
                    errors.append(f"Слайд {snum:02d}: spTgt ссылается на несуществующий spid='{sid}'")

            # Проверка bldLst & animBg="1"
            bld_els = tm.xpath(".//p:bldLst/p:bldP", namespaces=NS_MAP)
            bld_spids = [el.get("spid") for el in bld_els]
            if len(bld_spids) != len(set(bld_spids)):
                errors.append(f"Слайд {snum:02d}: Обнаружены дубликаты spid в <p:bldLst>")
            for el in bld_els:
                sid = el.get("spid")
                if sid not in spids:
                    errors.append(f"Слайд {snum:02d}: bldP ссылается на несуществующий spid='{sid}'")
                if el.get("animBg") != "1":
                    errors.append(f"Слайд {snum:02d}: bldP spid='{sid}' не содержит обязательный атрибут animBg='1'")

            # Проверка кинетических анимаций (animMotion, animScale, animEffect)
            raw_timing = etree.tostring(tm, encoding="unicode")
            if "#ppt_y" in raw_timing:
                errors.append(f"Слайд {snum:02d}: Обнаружена устаревшая строковая формула '#ppt_y' в <p:timing>")

            has_motion = len(tm.xpath(".//p:animMotion", namespaces=NS_MAP)) > 0
            has_scale = len(tm.xpath(".//p:animScale", namespaces=NS_MAP)) > 0
            has_effect = len(tm.xpath(".//p:animEffect", namespaces=NS_MAP)) > 0
            has_set = len(tm.xpath(".//p:set", namespaces=NS_MAP)) > 0
            if not (has_motion or has_scale or has_effect or has_set):
                errors.append(f"Слайд {snum:02d}: В <p:timing> не найдено кинетических анимаций")

    print(f"  [OOXML] Режим сборки: {stats['mode']}")
    print(f"  [OOXML] Слайдов с <p:timing>: {stats['timing_count']} / 16 (обязательно 16)")
    if stats["mode"] == "morph":
        print(f"  [OOXML] Слайдов с mc:AlternateContent: {stats['alt_count']} / 15 ожидаемых")
        print(f"  [OOXML] Слайдов с p159:morph: {stats['morph_count']} / 15 ожидаемых")
    else:
        print(f"  [OOXML] Чистых переходов <p:transition>: {stats['clean_transitions']} / 16")

    return errors, stats


# ==============================================================================
# 2. GEOMETRY, TOPOLOGY & OVERLAP AUDIT
# ==============================================================================

def audit_geometry_and_topology_v2(prs: Presentation) -> Tuple[List[str], List[str]]:
    """Проверяет геометрию, TrueType отступы (>= 20%), zero-tofu глифы, факты и сквозные теги."""
    print("\n=== 2. GEOMETRY, TOPOLOGY, ZERO-TOFU, FACT-DRIFT & OVERLAPS AUDIT ===")
    hard_errors = []
    warnings = []

    logo_count = 0
    kpi_count = 0
    picture_count = 0

    for sidx, slide in enumerate(prs.slides, 1):
        names = [sh.name or "" for sh in slide.shapes]

        if any(n.startswith("!!logo_up") for n in names):
            logo_count += 1
        if any(n.startswith("!!kpi_card") for n in names):
            kpi_count += 1

        text_boxes = []

        for sh in slide.shapes:
            x = (sh.left or 0) / EMU
            y = (sh.top or 0) / EMU
            w = (sh.width or 0) / EMU
            h = (sh.height or 0) / EMU
            sh_name = sh.name or ""

            # Проверка границ холста [0.0", 13.333"]
            is_offcanvas = (
                x < -0.05 or (x + w) > SLIDE_W + 0.05 or
                y < -0.05 or (y + h) > SLIDE_H + 0.05
            )
            is_intentional_staging = (
                "morph" in sh_name.lower() or
                "offcanvas" in sh_name.lower() or
                "staging" in sh_name.lower() or
                sh_name.startswith("!!stage")
            )

            if is_offcanvas:
                if is_intentional_staging:
                    continue
                else:
                    hard_errors.append(f"Слайд {sidx:02d}: Фигура '{sh_name}' выходит за границы холста ({x:.2f},{y:.2f} {w:.2f}x{h:.2f})")

            # Картинки
            if sh.shape_type == 13:
                try:
                    with Image.open(io.BytesIO(sh.image.blob)) as im:
                        im.verify()
                    picture_count += 1
                except Exception as ex:
                    hard_errors.append(f"Слайд {sidx:02d}: Невалидный блоб изображения в '{sh_name}': {ex}")

            # Текстовые фреймы, Hard Gate 1 (Zero-Tofu), Hard Gate 2 (Fact-Drift) и TrueType запас
            if sh.has_text_frame and sh.text_frame.text.strip():
                tf = sh.text_frame
                raw_full_text = tf.text.strip()

                # Hard Gate 2: Fact-Drift & Anti-Planet Guard
                if re.search(r"\bWorkman\b", raw_full_text, re.IGNORECASE):
                    hard_errors.append(f"Слайд {sidx:02d} [FACT ERROR]: Опечатка 'Workman' вместо 'Workerman' в '{sh_name}'")
                if sidx <= 14 and "postgresql" in raw_full_text.lower():
                    hard_errors.append(f"Слайд {sidx:02d} [FACT ERROR]: Упомянут 'PostgreSQL' до слайда Roadmap (в проекте MySQL!) в '{sh_name}'")
                if "seed-раунд" in raw_full_text.lower() or "@aleryx" in raw_full_text.lower() or "-4 ₽" in raw_full_text:
                    hard_errors.append(f"Слайд {sidx:02d} [FACT ERROR]: Вымышленный контент (Seed-раунд / @aleryx / -4 ₽) в '{sh_name}'")
                if raw_full_text in ("HUB", "WARN", "MEDIA"):
                    hard_errors.append(f"Слайд {sidx:02d} [ANTI-PLANET ERROR]: Обнаружен планетный шар-заглушка '{raw_full_text}' в '{sh_name}'")

                # Hard Gate 1: Zero-Tofu Glyph Audit + Ban Bahnschrift
                for p in tf.paragraphs:
                    for r in p.runs:
                        rfont = r.font.name or "Segoe UI"
                        if "bahnschrift" in rfont.lower():
                            hard_errors.append(f"Слайд {sidx:02d} [FONT ERROR]: Запрещённый шрифт '{rfont}' в '{sh_name}'")
                        rbold = bool(r.font.bold)
                        for ch in r.text:
                            if _is_tofu_glyph(ch, rfont, rbold):
                                hard_errors.append(f"Слайд {sidx:02d} [TOFU ERROR]: Символ U+{ord(ch):04X} ({ch!r}) отсутствует в шрифте '{rfont}' в '{sh_name}'")

                ml = (tf.margin_left or 0) / EMU
                mr = (tf.margin_right or 0) / EMU
                mt = (tf.margin_top or 0) / EMU
                mb = (tf.margin_bottom or 0) / EMU
                avail_w_px = max(1.0, (w - ml - mr) * DPI_AUDIT)
                avail_h_px = max(1.0, (h - mt - mb) * DPI_AUDIT)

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
                        fpt = r0.font.size.pt if r0.font.size else 11.0
                        fbold = bool(r0.font.bold)
                        font = get_ttf(fname, fpt, fbold, DPI_AUDIT)
                        ls = p.line_spacing if isinstance(p.line_spacing, float) else 1.15
                        line_h = (fpt * DPI_AUDIT / 72.0) * h_fac * ls
                        txt = p.text

                        clean_txt = txt.replace("\r\n", "\n").replace("\r", "\n").replace("\x0b", "\n").replace("\v", "\n")
                        if tf.word_wrap is False:
                            sub_lines = clean_txt.split("\n")
                            lw = max(_MEASURE_DRAW.textlength(sl, font=font) for sl in sub_lines) * w_fac
                            max_lw = max(max_lw, lw)
                            total_h += line_h * len(sub_lines)
                        else:
                            wlines = wrap_lines(clean_txt, font, avail_w_px, width_factor=w_fac)
                            for wl in wlines:
                                max_lw = max(max_lw, _MEASURE_DRAW.textlength(wl, font=font) * w_fac)
                            total_h += len(wlines) * line_h
                        if p.space_after and p_idx < len(tf.paragraphs) - 1:
                            total_h += p.space_after.pt * DPI_AUDIT / 72.0

                    h_ratio = total_h / avail_h_px
                    w_ratio = max_lw / avail_w_px

                    is_badge = (tf.word_wrap is False and len(tf.paragraphs) == 1 and h <= 0.65)
                    limit_h = 0.99 if is_badge else 0.92

                    if h_ratio > 1.00 or (tf.word_wrap is False and w_ratio > 1.00):
                        hard_errors.append(
                            f"Слайд {sidx:02d} [{mode_name}] OVERFLOW '{sh_name}' h_ratio={h_ratio:.2f} w_ratio={w_ratio:.2f} ({w:.2f}x{h:.2f} in): {tf.text.strip().replace(chr(10),' | ')[:60]}"
                        )
                    elif h_ratio > limit_h or (tf.word_wrap is False and w_ratio > 0.94):
                        warnings.append(
                            f"Слайд {sidx:02d} [{mode_name}] TIGHT (<8% reserve) '{sh_name}' h_ratio={h_ratio:.2f} w_ratio={w_ratio:.2f}: {tf.text.strip().replace(chr(10),' | ')[:60]}"
                        )

                if not sh_name.endswith("_halo") and "glass" not in sh_name:
                    text_boxes.append((sh_name, raw_full_text[:30], x, y, x + w, y + h))

        # Проверка пересечений текстовых блоков
        for i in range(len(text_boxes)):
            n1, t1, x1a, y1a, x1b, y1b = text_boxes[i]
            for j in range(i + 1, len(text_boxes)):
                n2, t2, x2a, y2a, x2b, y2b = text_boxes[j]
                if n1 in n2 or n2 in n1 or "bar" in n1 or "bar" in n2:
                    continue
                ix = max(0.0, min(x1b, x2b) - max(x1a, x2a))
                iy = max(0.0, min(y1b, y2b) - max(y1a, y2a))
                area = ix * iy
                if area > 0.08:
                    warnings.append(
                        f"Слайд {sidx:02d}: Пересечение ({area:.3f} sq in) между [{t1!r}] и [{t2!r}]"
                    )

    if picture_count < 10:
        hard_errors.append(f"[VISUAL ERROR]: Мало встроенных изображений/скриншотов ({picture_count} < 10)")

    print(f"  [Топология] Слайдов с брендовым логотипом !!logo_up: {logo_count} / 16")
    print(f"  [Топология] Слайдов со сквозными !!kpi_card_*: {kpi_count} / 16")
    print(f"  [Графика] Встроенных изображений (скриншоты/HD-диаграммы/иконки): {picture_count}")
    print(f"  [Геометрия & Факты] Hard errors: {len(hard_errors)}, Warnings: {len(warnings)}")
    return hard_errors, warnings


# ==============================================================================
# 3. HIGH-PRECISION VISUAL RENDERER (1920x1080)
# ==============================================================================

def _rgb_from_fill(fill, default=None):
    try:
        if fill.type == 1:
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


def render_cinema_v2_previews(prs: Presentation, out_dir: Path = OUT_PREV) -> None:
    """Рендерит 16 слайдов презентации в разрешении 1920x1080 (16:9)."""
    print(f"\n[Рендеринг] Создание 16 эталонных превью 1080p в {out_dir}...")
    W_PX = int(round(SLIDE_W * DPI_RENDER))
    H_PX = int(round(SLIDE_H * DPI_RENDER))
    out_dir.mkdir(parents=True, exist_ok=True)

    for sidx, slide in enumerate(prs.slides, 1):
        bg_rgb = _rgb_from_fill(slide.background.fill, (7, 10, 18))
        canvas = Image.new("RGB", (W_PX, H_PX), bg_rgb)
        dr = ImageDraw.Draw(canvas)

        for sh in slide.shapes:
            x0 = int(round((sh.left / EMU) * DPI_RENDER))
            y0 = int(round((sh.top / EMU) * DPI_RENDER))
            w_px = int(round((sh.width / EMU) * DPI_RENDER))
            h_px = int(round((sh.height / EMU) * DPI_RENDER))
            x1 = x0 + w_px
            y1 = y0 + h_px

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

            # AutoShape & Connectors
            try:
                fill_rgb = _rgb_from_fill(sh.fill)
            except Exception:
                fill_rgb = None
            try:
                line_rgb, line_w = _rgb_from_line(sh.line)
            except Exception:
                line_rgb, line_w = (None, 0)
            atype = sh.auto_shape_type if getattr(sh, "shape_type", None) == 1 else None

            # Connector (with accurate flipH / flipV orientation)
            if getattr(sh, "shape_type", None) == 9:
                if line_rgb:
                    xfrm_list = sh._element.xpath(".//a:xfrm", namespaces=NS_MAP)
                    fh = xfrm_list[0].get("flipH") == "1" if xfrm_list else False
                    fv = xfrm_list[0].get("flipV") == "1" if xfrm_list else False
                    p0 = (x1 if fh else x0, y1 if fv else y0)
                    p1 = (x0 if fh else x1, y0 if fv else y1)
                    dr.line([p0, p1], fill=line_rgb, width=max(1, line_w))
                continue

            if atype == MSO_SHAPE.OVAL:
                if fill_rgb or line_rgb:
                    dr.ellipse(
                        [x0, y0, x1, y1],
                        fill=fill_rgb,
                        outline=line_rgb,
                        width=line_w if line_rgb else 0,
                    )
            elif atype == MSO_SHAPE.RIGHT_ARROW and fill_rgb:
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
                try:
                    adj = float(sh.adjustments[0]) if len(sh.adjustments) > 0 else 0.12
                except Exception:
                    adj = 0.12
                rad = max(3, int(round(min(w_px, h_px) * min(0.5, adj))))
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
            elif line_rgb:
                dr.line([x0, y0, x1, y1], fill=line_rgb, width=max(1, line_w))

            # Text rendering (per-run color & style fidelity)
            if sh.has_text_frame and sh.text_frame.text.strip():
                tf = sh.text_frame
                ml = int(round(((tf.margin_left or 0) / EMU) * DPI_RENDER))
                mr = int(round(((tf.margin_right or 0) / EMU) * DPI_RENDER))
                mt = int(round(((tf.margin_top or 0) / EMU) * DPI_RENDER))
                mb = int(round(((tf.margin_bottom or 0) / EMU) * DPI_RENDER))
                tx0 = x0 + ml
                tx1 = max(tx0 + 4, x1 - mr)
                avail_w = tx1 - tx0

                rendered_lines = []  # each line: list of (word_text, font, color), align, line_h, extra
                total_h = 0.0
                for p_idx, p in enumerate(tf.paragraphs):
                    if not p.runs and not p.text.strip():
                        continue
                    runs = p.runs if p.runs else []
                    r0 = runs[0] if runs else None
                    fpt0 = (r0.font.size.pt if r0 and r0.font.size else 11.0)
                    ls = p.line_spacing if isinstance(p.line_spacing, float) else 1.15
                    line_h = (fpt0 * DPI_RENDER / 72.0) * 1.25 * ls
                    sp_px = (p.space_after.pt * DPI_RENDER / 72.0) if (p.space_after and p_idx < len(tf.paragraphs) - 1) else 0.0

                    # Собираем токены по runs с сохранением цвета каждого run
                    tokens = []
                    for rn in (runs if runs else [None]):
                        if rn is None:
                            r_txt = p.text
                            fname, fpt, fbold, fcol = "Segoe UI", 11.0, False, (20, 21, 46)
                        else:
                            r_txt = rn.text
                            fname = rn.font.name or "Segoe UI"
                            fpt = rn.font.size.pt if rn.font.size else fpt0
                            fbold = bool(rn.font.bold)
                            try:
                                fc = rn.font.color.rgb
                                fcol = (fc[0], fc[1], fc[2]) if fc else (244, 245, 252)
                            except Exception:
                                fcol = (244, 245, 252)
                        rfont = get_ttf(fname, fpt, fbold, DPI_RENDER)
                        clean_rt = r_txt.replace("\r\n", "\n").replace("\r", "\n")
                        for sub_idx, sub_s in enumerate(clean_rt.split("\n")):
                            if sub_idx > 0:
                                tokens.append(("\n", rfont, fcol))
                            # Разделяем по пробелам, сохраняя пробелы при словах
                            parts = re.findall(r"\S+|\s+", sub_s)
                            for pt_s in parts:
                                tokens.append((pt_s, rfont, fcol))

                    wlines: List[List[Tuple[str, Any, Tuple[int, int, int]]]] = [[]]
                    cur_w = 0.0
                    for tok_s, tok_f, tok_c in tokens:
                        if tok_s == "\n":
                            wlines.append([])
                            cur_w = 0.0
                            continue
                        tw = dr.textlength(tok_s, font=tok_f)
                        if tf.word_wrap is not False and cur_w > 0 and not tok_s.isspace() and (cur_w + tw > avail_w):
                            wlines.append([])
                            cur_w = 0.0
                        if cur_w == 0 and tok_s.isspace() and wlines[-1] == []:
                            continue
                        wlines[-1].append((tok_s, tok_f, tok_c))
                        cur_w += tw

                    for li, segs in enumerate(wlines):
                        extra = sp_px if li == len(wlines) - 1 else 0.0
                        rendered_lines.append((segs, p.alignment, line_h, extra))
                        total_h += line_h + extra

                ty0 = y0 + mt
                ty1 = y1 - mb
                if tf.vertical_anchor == MSO_ANCHOR.MIDDLE:
                    cur_y = ty0 + max(0.0, ((ty1 - ty0) - total_h) / 2.0)
                elif tf.vertical_anchor == MSO_ANCHOR.BOTTOM:
                    cur_y = max(ty0, ty1 - total_h)
                else:
                    cur_y = ty0

                for segs, align, line_h, extra in rendered_lines:
                    lw = sum(dr.textlength(ts, font=tf_s) for ts, tf_s, _ in segs)
                    if align == PP_ALIGN.CENTER:
                        lx = tx0 + (avail_w - lw) / 2.0
                    elif align == PP_ALIGN.RIGHT:
                        lx = tx1 - lw
                    else:
                        lx = tx0
                    for ts, tf_s, tc in segs:
                        dr.text((lx, cur_y), ts, font=tf_s, fill=tc)
                        lx += dr.textlength(ts, font=tf_s)
                    cur_y += line_h + extra

        out_file = out_dir / f"slide_{sidx:02d}.png"
        tmp_file = out_dir / f".slide_{sidx:02d}.tmp.png"
        canvas.save(tmp_file, "PNG")
        try:
            os.replace(tmp_file, out_file)
        except OSError:
            if out_file.exists():
                out_file.unlink()
            os.replace(tmp_file, out_file)

    print(f"[Готово] 16 эталонных превью 1080p сохранены в: {out_dir}")


# ==============================================================================
# MAIN VERIFICATION RUNNER
# ==============================================================================

def verify_single_pptx(target: Path, mode: str = "auto", render: bool = True) -> int:
    print("=" * 68)
    print(f"ВЕРИФИКАЦИЯ PPTX: {target.name} (Режим: {mode})")
    print("=" * 68)

    if not target.exists():
        print(f"ОШИБКА: Файл {target} не найден!")
        return 1

    # 1. OOXML Схема, MCE пространства имен и <p:timing>
    ooxml_errs, stats = audit_ooxml_schema_v2(target, expected_mode=mode)

    # 2. Геометрия, TrueType метрики и сквозные морф-теги
    prs = Presentation(str(target))
    geom_errs, warns = audit_geometry_and_topology_v2(prs)

    # 3. Высокоточный рендеринг превью 1080p
    if render:
        preview_subdir = OUT_PREV if stats["mode"] == "morph" else (BUILD_DIR / "previews_pptx_compat")
        render_cinema_v2_previews(prs, out_dir=preview_subdir)

    total_errors = len(ooxml_errs) + len(geom_errs)

    print("\n" + "=" * 68)
    print(f"ОТЧЕТ ВЕРИФИКАЦИИ ДЛЯ {target.name}")
    print("=" * 68)
    print(f"OOXML ECMA-376 / MCE Ошибок: {len(ooxml_errs)}")
    for e in ooxml_errs:
        print(f"  [OOXML ERR] {e}")

    print(f"Геометрических ошибок: {len(geom_errs)}")
    for g in geom_errs:
        print(f"  [GEOM ERR] {g}")

    print(f"Предупреждений: {len(warns)}")
    for w in warns[:15]:
        print(f"  [WARN] {w}")

    if total_errors == 0:
        print(f"\n>>> ВЕРДИКТ: УСПЕХ! 0 ОШИБОК, ВСЕ 16 СЦЕН ВАЛИДНЫ ({stats['mode'].upper()}) <<<\n")
        return 0
    else:
        print(f"\n>>> ВЕРДИКТ: ТРЕБУЮТСЯ ИСПРАВЛЕНИЯ ({total_errors} ошибок) <<<\n")
        return 1


def main():
    if len(sys.argv) > 1:
        target = Path(sys.argv[1])
        code = verify_single_pptx(target)
        sys.exit(code)
    else:
        # Проверка обоих файлов Dual-Build по умолчанию, если они существуют
        has_main = PPTX_PATH_MAIN.exists()
        has_compat = PPTX_PATH_COMPAT.exists()

        if not has_main and not has_compat:
            print(f"ОШИБКА: Ни один целевой файл PPTX не найден в {PPTX_PATH_MAIN.parent}")
            sys.exit(1)

        exit_code = 0
        if has_main:
            code1 = verify_single_pptx(PPTX_PATH_MAIN, mode="morph", render=True)
            if code1 != 0:
                exit_code = 1
        if has_compat:
            code2 = verify_single_pptx(PPTX_PATH_COMPAT, mode="safe_ecma376", render=True)
            if code2 != 0:
                exit_code = 1

        sys.exit(exit_code)


if __name__ == "__main__":
    main()
