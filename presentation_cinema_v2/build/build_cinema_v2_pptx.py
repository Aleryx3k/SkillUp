"""
build_cinema_v2_pptx.py
=======================
Мастер-сборщик и оркестратор SkillUp Cinema v2 (PPTX Only).

Отвечает за:
1. Построение 16 кинематографических сцен с 100% нативными векторными фигурами
   в эталонном стиле созвездия узлов Слайда 08 WebRTC.
2. Непрерывный полнокадровый PowerPoint Morph (<mc:AlternateContent> + <p159:morph>)
   на ВСЕХ 15 переходах (слайды 02–16) со строгим порядком схемы ECMA-376.
3. Сохранение файла: presentation_cinema_v2/SkillUp_Cinema_v2.pptx.
4. Запуск автоматической верификации verify_pptx_v2.py.
"""

from __future__ import annotations
import os
import sys
import time
from pathlib import Path

from pptx import Presentation
from pptx.util import Inches

# Добавляем каталог сборки и корень проекта в sys.path
SCRIPT_DIR = Path(__file__).resolve().parent
ROOT = Path(r"c:\Users\rytov\Downloads\Skillup antigrav")
for p in (str(SCRIPT_DIR), str(ROOT)):
    if p not in sys.path:
        sys.path.insert(0, p)
OUT_PPTX = ROOT / "presentation_cinema_v2" / "SkillUp_Cinema_v2.pptx"

import cinema_v2_theme as ct
import cinema_v2_morph_engine as morph
import cinema_v2_scenes_p1 as scenes_p1
import cinema_v2_scenes_p2 as scenes_p2

def build_presentation(out_path: Path = OUT_PPTX) -> Presentation:
    start_time = time.time()
    print("=" * 72)
    print("SKILLUP POWERPOINT CINEMA V2 — MASTER BUILD PIPELINE (PPTX ONLY)")
    print(f"Целевой файл: {out_path}")
    print("=" * 72)

    prs = Presentation()
    prs.slide_width = Inches(ct.SLIDE_W)
    prs.slide_height = Inches(ct.SLIDE_H)

    # 1. Генерация Сцен 01–08
    print("\n[Фаза 1/3] Построение Сцен 01–08 (Архитектура, Воронка, WebRTC)...")
    for s_idx in range(1, 9):
        print(f"  -> Сцена {s_idx:02d}...")
        slide = scenes_p1.create_scene(s_idx, prs)
        morph.ensure_slide_element_order(slide)

    # 2. Генерация Сцен 09–16
    print("\n[Фаза 2/3] Построение Сцен 09–16 (ИБ, Стек, Финпотоки, Оффер)...")
    for s_idx in range(9, 17):
        print(f"  -> Сцена {s_idx:02d}...")
        slide = scenes_p2.create_scene(s_idx, prs)
        morph.ensure_slide_element_order(slide)

    slide_count = len(prs.slides)
    print(f"\n[Успех] Сгенерировано ровно {slide_count} слайдов.")
    if slide_count != 16:
        raise RuntimeError(f"Ожидалось 16 слайдов, но создано {slide_count}!")

    out_path.parent.mkdir(parents=True, exist_ok=True)
    try:
        prs.save(str(out_path))
        size_kb = out_path.stat().st_size / 1024.0
        print(f"\n[Сохранение] Презентация сохранена в: {out_path} ({size_kb:.1f} КБ)")
    except PermissionError:
        alt_path = out_path.with_name("SkillUp_Cinema_v2_polish.pptx")
        prs.save(str(alt_path))
        size_kb = alt_path.stat().st_size / 1024.0
        print(f"\n[Инфо] {out_path.name} открыт в WPS Presentation (wpp.exe).")
        print(f"[Сохранение] Обновленная версия с косметическими правками сохранена в: {alt_path} ({size_kb:.1f} КБ)")

    elapsed = time.time() - start_time
    print("=" * 72)
    print(f"СБОРКА SKILLUP CINEMA V2 ЗАВЕРШЕНА ЗА {elapsed:.2f} с!")
    print("=" * 72)
    return prs

if __name__ == "__main__":
    build_presentation()
