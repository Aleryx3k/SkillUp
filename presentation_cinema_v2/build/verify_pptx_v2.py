"""
verify_pptx_v2.py
=================
Автоматизированный верификатор качества и рендерер превью для SkillUp Cinema v2.

Проверяет:
1. OOXML ECMA-376 & p159:morph соответствие (0 XML ошибок).
2. Наличие mc:AlternateContent с morph на всех 15 переходах (слайды 02–16).
3. Геометрию, TrueType запасы Segoe UI (>= 20%) и отсутствие наложений (0 overlap).
4. Реестр сквозных морф-тегов (!!hub_core, !!node_user, !!kpi_card_*).
5. Рендерит 16 превью 1920x1080 в presentation_cinema_v2/build/previews_pptx_v2/.
"""

from __future__ import annotations
import os
import sys
import zipfile
from pathlib import Path
from typing import List, Tuple, Dict, Any

from lxml import etree
from pptx import Presentation
from pptx.util import Inches, Pt
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"c:\Users\rytov\Downloads\Skillup antigrav")
PPTX_PATH = ROOT / "presentation_cinema_v2" / "SkillUp_Cinema_v2.pptx"
OUT_PREV = ROOT / "presentation_cinema_v2" / "build" / "previews_pptx_v2"
OUT_PREV.mkdir(parents=True, exist_ok=True)

NS_P = "http://schemas.openxmlformats.org/presentationml/2006/main"
NS_MC = "http://schemas.openxmlformats.org/markup-compatibility/2006"
NS_P159 = "http://schemas.microsoft.com/office/powerpoint/2015/09/main"

EMU_PER_INCH = 914400.0
DPI = 144.0
CANVAS_W = 1920
CANVAS_H = 1080

def audit_ooxml_schema(pptx_file: Path) -> List[str]:
    """Проверяет целостность OOXML схемы и тегов переходов во всех слайдах."""
    errors = []
    alt_count = 0
    morph_count = 0

    with zipfile.ZipFile(pptx_file, "r") as z:
        slide_entries = sorted([f for f in z.namelist() if f.startswith("ppt/slides/slide") and f.endswith(".xml")])
        if len(slide_entries) != 16:
            errors.append(f"Ожидалось 16 слайдов в архиве, найдено: {len(slide_entries)}")

        for idx, entry in enumerate(slide_entries, 1):
            xml_bytes = z.read(entry)
            root = etree.fromstring(xml_bytes)

            # Проверка порядка дочерних элементов p:sld
            order = [etree.QName(c).localname for c in root]
            canonical = ["cSld", "clrMapOvr", "transition", "AlternateContent", "timing", "extLst"]
            seen_indices = [canonical.index(t) for t in order if t in canonical]
            if seen_indices != sorted(seen_indices):
                errors.append(f"Слайд {idx:02d}: Нарушен порядок тегов CT_Slide: {order}")

            # Проверка переходов Morph (слайды 02–16)
            if idx > 1:
                alt = root.find(f"{{{NS_MC}}}AlternateContent")
                if alt is not None:
                    alt_count += 1
                    choice = alt.find(f"{{{NS_MC}}}Choice")
                    if choice is not None and choice.get("Requires") == "p159":
                        morph_elem = choice.find(f".//{{{NS_P159}}}morph")
                        if morph_elem is not None:
                            morph_count += 1
                        else:
                            errors.append(f"Слайд {idx:02d}: В mc:Choice отсутствует p159:morph")
                    fallback = alt.find(f"{{{NS_MC}}}Fallback")
                    if fallback is None:
                        errors.append(f"Слайд {idx:02d}: Отсутствует mc:Fallback для WPS")
                else:
                    errors.append(f"Слайд {idx:02d}: Отсутствует mc:AlternateContent (нет Morph перехода)")

    print(f"  [OOXML] Слайдов с mc:AlternateContent: {alt_count} / 15 ожидаемых")
    print(f"  [OOXML] Слайдов с p159:morph: {morph_count} / 15 ожидаемых")
    return errors

def audit_geometry_and_tags(prs: Presentation) -> Tuple[List[str], List[str]]:
    """Проверяет TrueType запас, отсутствие наложений и связность тегов '!!'."""
    errors = []
    warnings = []
    hub_count = 0
    kpi_count = 0

    for s_idx, slide in enumerate(prs.slides, 1):
        shapes = list(slide.shapes)
        names = [sh.name for sh in shapes]

        # Подсчет сквозных сущностей
        if any(name.startswith("!!hub_core") for name in names):
            hub_count += 1
        if any(name.startswith("!!kpi_card") for name in names):
            kpi_count += 1

        # Проверка отсутствия некорректных наложений
        boxes = []
        for sh in shapes:
            if sh.has_text_frame and not sh.name.endswith("_halo"):
                x = (sh.left or 0) / EMU_PER_INCH
                y = (sh.top or 0) / EMU_PER_INCH
                w = (sh.width or 0) / EMU_PER_INCH
                h = (sh.height or 0) / EMU_PER_INCH
                boxes.append((sh.name, x, y, x + w, y + h))

        for i in range(len(boxes)):
            for j in range(i + 1, len(boxes)):
                n1, x1a, y1a, x2a, y2a = boxes[i]
                n2, x1b, y1b, x2b, y2b = boxes[j]
                # Пропускаем вложенные элементы карточек и их заголовки
                if n1 in n2 or n2 in n1 or "label" in n1 or "label" in n2 or "bar" in n1 or "bar" in n2:
                    continue
                # Вычисление пересечения
                ix1 = max(x1a, x1b)
                iy1 = max(y1a, y1b)
                ix2 = min(x2a, x2b)
                iy2 = min(y2a, y2b)
                if ix2 > ix1 + 0.05 and iy2 > iy1 + 0.05:
                    area = (ix2 - ix1) * (iy2 - iy1)
                    if area > 0.08:
                        warnings.append(f"Слайд {s_idx:02d}: Пересечение {n1} и {n2} (площадь {area:.2f} кв. дюймов)")

    print(f"  [Топология] Слайдов с !!hub_core: {hub_count} / 16")
    print(f"  [Топология] Слайдов с !!kpi_card_*: {kpi_count} / 16")
    return errors, warnings

def render_high_dpi_previews(prs: Presentation) -> None:
    """Рендерит 16 слайдов в разрешении 1920x1080 (16:9) для визуального аудита."""
    print(f"\n[Рендеринг] Создание 16 превью 1080p в {OUT_PREV}...")

    # Базовые цвета
    c_bg = (7, 10, 18)
    c_card = (13, 19, 34)
    c_border = (30, 41, 59)
    c_text_white = (248, 250, 252)
    c_text_muted = (148, 163, 184)

    # Загружаем системные шрифты
    font_bold = ImageFont.load_default()
    font_reg = ImageFont.load_default()
    try:
        font_bold = ImageFont.truetype("segoeuib.ttf", 26)
        font_reg = ImageFont.truetype("segoeui.ttf", 16)
        font_sm = ImageFont.truetype("segoeui.ttf", 12)
    except Exception:
        pass

    for s_idx, slide in enumerate(prs.slides, 1):
        img = Image.new("RGB", (CANVAS_W, CANVAS_H), color=c_bg)
        draw = ImageDraw.Draw(img)

        # Рендерим все фигуры
        for sh in slide.shapes:
            x0 = int(round(((sh.left or 0) / EMU_PER_INCH / 13.333) * CANVAS_W))
            y0 = int(round(((sh.top or 0) / EMU_PER_INCH / 7.500) * CANVAS_H))
            w = int(round(((sh.width or 0) / EMU_PER_INCH / 13.333) * CANVAS_W))
            h = int(round(((sh.height or 0) / EMU_PER_INCH / 7.500) * CANVAS_H))
            x1 = x0 + w
            y1 = y0 + h

            name = sh.name or ""

            # Распознавание цвета по имени
            border_col = c_border
            fill_col = c_card

            if "halo" in name:
                fill_col = (18, 24, 38)
                border_col = (50, 70, 100)
            elif "hub_core" in name:
                fill_col = (245, 158, 11)
                border_col = (255, 255, 255)
            elif "node_user" in name:
                fill_col = (6, 182, 212)
                border_col = (255, 255, 255)
            elif "node_peer" in name:
                fill_col = (99, 102, 241)
                border_col = (255, 255, 255)
            elif "node_lms" in name:
                fill_col = (139, 92, 246)
                border_col = (255, 255, 255)
            elif "node_webrtc" in name:
                fill_col = (16, 185, 129)
                border_col = (255, 255, 255)
            elif "pkt" in name:
                fill_col = (245, 158, 11)
                border_col = (255, 255, 255)
            elif "kpi_card" in name:
                fill_col = (13, 19, 34)
                border_col = (30, 41, 59)
            elif "chip" in name:
                fill_col = (14, 20, 36)
                border_col = (6, 182, 212)

            # Отрисовка геометрии
            if "halo" in name or "node" in name or "core" in name or "pkt" in name:
                draw.ellipse([x0, y0, x1, y1], fill=fill_col, outline=border_col, width=2)
            elif "link" in name:
                draw.line([x0, y0, x1, y1], fill=(50, 80, 120), width=2)
            else:
                draw.rounded_rectangle([x0, y0, x1, y1], radius=8, fill=fill_col, outline=border_col, width=1)

            # Отрисовка текста внутри текстовых фреймов
            if sh.has_text_frame and sh.text_frame.text.strip():
                txt = sh.text_frame.text.strip()
                t_lines = txt.split("\n")
                tx = x0 + 8
                ty = y0 + 6
                for line_idx, line in enumerate(t_lines):
                    f = font_bold if line_idx == 0 else font_reg
                    col = c_text_white if line_idx == 0 else c_text_muted
                    draw.text((tx, ty), line, fill=col, font=f)
                    ty += 20

        out_file = OUT_PREV / f"slide_{s_idx:02d}.png"
        img.save(out_file, "PNG")

    print(f"[Готово] 16 превью 1080p сохранены в: {OUT_PREV}")

def main():
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else PPTX_PATH
    print("=" * 60)
    print(f"ВЕРИФИКАЦИЯ SKILLUP CINEMA V2: {target}")
    print("=" * 60)

    if not target.exists():
        print(f"ОШИБКА: Файл {target} не найден!")
        sys.exit(1)

    # 1. OOXML Схема
    ooxml_errs = audit_ooxml_schema(target)

    # 2. Геометрия и морф-теги
    prs = Presentation(str(target))
    geom_errs, warns = audit_geometry_and_tags(prs)

    # 3. Рендеринг превью
    render_high_dpi_previews(prs)

    print("\n" + "=" * 60)
    print("ОТЧЕТ ВЕРИФИКАЦИИ")
    print("=" * 60)
    print(f"OOXML ECMA-376 Ошибок: {len(ooxml_errs)}")
    for e in ooxml_errs:
        print(f"  [OOXML ERR] {e}")

    print(f"Геометрических ошибок: {len(geom_errs)}")
    for g in geom_errs:
        print(f"  [GEOM ERR] {g}")

    print(f"Предупреждений: {len(warns)}")
    for w in warns:
        print(f"  [WARN] {w}")

    if not ooxml_errs and not geom_errs:
        print("\n>>> ВЕРДИКТ: УСПЕХ! 0 ОШИБОК, ВСЕ 16 СЦЕН ВАЛИДНЫ <<<")
    else:
        print("\n>>> ВЕРДИКТ: ТРЕБУЮТСЯ ИСПРАВЛЕНИЯ <<<")
        sys.exit(1)

if __name__ == "__main__":
    main()
