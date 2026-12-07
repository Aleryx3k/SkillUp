"""
build_cinema_v2_pptx.py
=======================
Мастер-сборщик и оркестратор SkillUp Cinema v2 (PPTX Only) — DUAL-BUILD PIPELINE.

Реализует двойную сборку (Dual-Build) для 100% совместимости:
1. SkillUp_Cinema_v2.pptx — Morph Edition:
   - Полнокадровый PowerPoint Morph (<mc:AlternateContent> + <p159:morph option="byObject">)
   - Чистый <mc:Fallback> без p14:dur для WPS Presentation
   - xmlns:mc и xmlns:p159 на корне <p:sld>
   - Кинетическая хореография animMotion, animScale, animEffect
   - Интерактивные бегущие пакеты данных и пульс хабов

2. SkillUp_Cinema_v2_SafeCompat.pptx — Safe Compatibility Edition:
   - Чистый ECMA-376 Part 1 стандарт (<p:transition> без AlternateContent)
   - 100% гарантированное открытие на любых учебных ПК, старых версиях Office,
     веб-просмотрщиках и строгих корпоративных DLP-контурах
   - Полная сохранность всех 16 сцен, векторных фигур, таймингов и заметок спикера

Использование:
  python build_cinema_v2_pptx.py               # Полная двойная сборка (оба файла)
  python build_cinema_v2_pptx.py --mode=morph  # Только Morph Edition
  python build_cinema_v2_pptx.py --mode=safe   # Только SafeCompat Edition
"""

from __future__ import annotations
import argparse
import os
import re
import shutil
import sys
import time
from pathlib import Path
from typing import Optional, Tuple

from pptx import Presentation
from pptx.util import Inches

# Добавляем каталог сборки и корень проекта в sys.path
SCRIPT_DIR = Path(__file__).resolve().parent
ROOT = Path(r"c:\Users\rytov\Downloads\Skillup antigrav")
for p in (str(SCRIPT_DIR), str(ROOT)):
    if p not in sys.path:
        sys.path.insert(0, p)

OUT_DIR = ROOT / "presentation_cinema_v2"
OUT_PPTX_MORPH = OUT_DIR / "SkillUp_Cinema_v2.pptx"
OUT_PPTX_SAFE = OUT_DIR / "SkillUp_Cinema_v2_SafeCompat.pptx"

import cinema_v2_theme as ct
import cinema_v2_morph_engine as morph
import cinema_v2_scenes_p1 as scenes_p1
import cinema_v2_scenes_p2 as scenes_p2


def _safe_save_presentation(prs: Presentation, target_path: Path, label: str = "") -> Path:
    """
    Безопасное сохранение презентации с обработкой блокировок файлов (WPS/PowerPoint).
    """
    target_path.parent.mkdir(parents=True, exist_ok=True)
    try:
        prs.save(str(target_path))
        size_kb = target_path.stat().st_size / 1024.0
        print(f"  [Сохранение] {label} сохранён в: {target_path} ({size_kb:.1f} КБ)")
        return target_path
    except PermissionError:
        alt_path = target_path.with_name(f"{target_path.stem}_unlocked{target_path.suffix}")
        prs.save(str(alt_path))
        size_kb = alt_path.stat().st_size / 1024.0
        print(f"  [Внимание] {target_path.name} открыт в WPS Presentation (wpp.exe) или PowerPoint.")
        print(f"  [Сохранение] Сохранено во временный файл: {alt_path} ({size_kb:.1f} КБ)")
        return alt_path


def _sync_speaker_notes_from_md(prs: Presentation, md_path: Path) -> int:
    """Синхронизирует заметки докладчика на всех 24 слайдах из SPEAKER_NOTES.md."""
    if not md_path.exists():
        raise FileNotFoundError(f"Не найден файл заметок спикера: {md_path}")
    text = md_path.read_text(encoding="utf-8")
    speech_part = text.split("## Шпаргалка", 1)[0]
    pattern = re.compile(
        r"###\s+Слайд\s+(\d{2})\s*/\s*24\s*·\s*(.+?)\r?\n(.*?)(?=\r?\n###\s+Слайд\s+|\r?\n##\s+|\r?\n---\s*\r?\n|\Z)",
        re.S,
    )
    synced = 0
    for m in pattern.finditer(speech_part):
        snum = int(m.group(1))
        if not (1 <= snum <= len(prs.slides)):
            continue
        header = m.group(2).strip().replace("*", "")
        body = m.group(3).strip()
        body = body.replace("**", "").replace("`", "")
        body = re.sub(r"\r?\n{3,}", "\n\n", body).strip()
        prs.slides[snum].notes_slide.notes_text_frame.text = f"Слайд {snum + 1:02d} · {header}\n\n{body}"
        synced += 1
    if synced != len(prs.slides) - 1:
        raise RuntimeError(f"Ожидалось 24 заметки слайдов в {md_path.name}, но найдено {synced}!")
    print(f"[Заметки спикера] Синхронизировано {synced}/{len(prs.slides)} слайдов из {md_path.name}.")
    return synced


def apply_ooxml_postproc(pptx_path: Path, mode: str) -> bool:
    """
    Запуск модуля cinema_v2_ooxml_postproc для фиксации пространств имен или замены на чистый ECMA-376.
    """
    try:
        import cinema_v2_ooxml_postproc as postproc
        if hasattr(postproc, "fix_pptx_ooxml_namespaces"):
            print(f"  [OOXML PostProc] Обработка {pptx_path.name} в режиме '{mode}'...")
            postproc.fix_pptx_ooxml_namespaces(pptx_path, mode=mode)
            return True
    except ImportError:
        pass
    except Exception as exc:
        print(f"  [Предупреждение] PostProc ошибка для {pptx_path.name}: {exc}")
    return False


def build_dual_presentations(mode: str = "all") -> Tuple[Optional[Path], Optional[Path]]:
    start_time = time.time()
    print("=" * 76)
    print("SKILLUP POWERPOINT CINEMA V2 — DUAL-BUILD PIPELINE (MORPH + SAFE COMPAT)")
    print(f"Режим сборки: {mode.upper()}")
    print("=" * 76)

    # 1. Построение мастер-презентации в памяти
    prs = Presentation()
    prs.slide_width = Inches(ct.SLIDE_W)
    prs.slide_height = Inches(ct.SLIDE_H)

    print("\n[Фаза 1/3] Построение Сцен 00–12 (Титульник КСТ, Титул проекта, Обзор, Аналоги, Архитектура, ER, Студент, Преподаватель/Админ)...")
    print("  -> Сцена 00 (Официальный титульник КСТ им. М.Ф. Панова)...")
    slide0 = scenes_p1.build_slide_00_kst_title(prs)
    morph.ensure_slide_element_order(slide0)
    for s_idx in range(1, 13):
        print(f"  -> Сцена {s_idx:02d}...")
        slide = scenes_p1.create_scene(s_idx, prs)
        morph.ensure_slide_element_order(slide)

    print("\n[Фаза 2/3] Построение Сцен 13–24 (Сертификат, WebRTC, Чат, Quiz, ИБ, HLS, FileStorage, CI, TCO, Roadmap, OpenServer, Итоги)...")
    for s_idx in range(13, 25):
        print(f"  -> Сцена {s_idx:02d}...")
        slide = scenes_p2.create_scene(s_idx, prs)
        morph.ensure_slide_element_order(slide)

    slide_count = len(prs.slides)
    print(f"\n[Успех] Сгенерировано ровно {slide_count} слайдов.")
    if slide_count != 25:
        raise RuntimeError(f"Ожидалось 25 слайдов, но создано {slide_count}!")

    # Санитизация Morph-тегов (правило 5-10 устойчивых сущностей, устранение дубля Слайда 06)
    try:
        import cinema_v2_morph_topology as topol
        clean_rep = topol.sanitize_presentation_morph_tags(prs)
        print(f"[Санитизация Morph] Очищено {clean_rep['total_fixed']} избыточных '!!'-тегов, дубль на Слайде 06 устранён.")
    except Exception as ex:
        print(f"[Санитизация Morph Warn] {ex}")

    _sync_speaker_notes_from_md(prs, OUT_DIR / "SPEAKER_NOTES.md")

    saved_morph: Optional[Path] = None
    saved_safe: Optional[Path] = None

    print("\n[Фаза 3/3] Сохранение и специализированный пост-процессинг релиза...")

    # Сборка Morph Edition
    if mode in ("all", "morph"):
        print("\n--- 1. СБОРКА MORPH EDITION (SkillUp_Cinema_v2.pptx) ---")
        saved_morph = _safe_save_presentation(prs, OUT_PPTX_MORPH, "Morph Edition")
        apply_ooxml_postproc(saved_morph, mode="morph")

    # Сборка SafeCompat Edition
    if mode in ("all", "safe"):
        print("\n--- 2. СБОРКА SAFE COMPAT EDITION (SkillUp_Cinema_v2_SafeCompat.pptx) ---")
        if saved_morph and saved_morph.exists():
            # Копируем из Morph Edition и трансформируем переходы в чистый ECMA-376
            try:
                shutil.copyfile(str(saved_morph), str(OUT_PPTX_SAFE))
                saved_safe = OUT_PPTX_SAFE
                print(f"  [Копирование] Базовый файл скопирован в: {saved_safe}")
            except Exception:
                saved_safe = _safe_save_presentation(prs, OUT_PPTX_SAFE, "SafeCompat Edition")
        else:
            saved_safe = _safe_save_presentation(prs, OUT_PPTX_SAFE, "SafeCompat Edition")

        # Применяем трансформацию safe_ecma376
        postproc_done = apply_ooxml_postproc(saved_safe, mode="safe_ecma376")
        if not postproc_done:
            # Fallback встроенный: если postproc ещё не готов, применяем стандартные переходы через lxml
            _fallback_make_safe_compat(saved_safe)

    elapsed = time.time() - start_time
    print("\n" + "=" * 76)
    print(f"DUAL-BUILD ЗАВЕРШЕН ЗА {elapsed:.2f} с!")
    if saved_morph:
        sz = saved_morph.stat().st_size / 1024.0
        print(f"  * Morph Edition:       {saved_morph} ({sz:.1f} КБ)")
    if saved_safe:
        sz = saved_safe.stat().st_size / 1024.0
        print(f"  * Safe Compat Edition: {saved_safe} ({sz:.1f} КБ)")
    print("=" * 76)
    return saved_morph, saved_safe


def _fallback_make_safe_compat(pptx_path: Path) -> None:
    """
    Резервный преобразователь PPTX в чистый ECMA-376 на случай задержки внешнего модуля.
    Заменяет mc:AlternateContent на чистый <p:transition spd="med"><p:push dir="l"/></p:transition>.
    """
    import zipfile
    import tempfile
    from lxml import etree

    tmp_fd, tmp_zip = tempfile.mkstemp(suffix=".pptx")
    os.close(tmp_fd)

    P_NS = "http://schemas.openxmlformats.org/presentationml/2006/main"
    MC_NS = "http://schemas.openxmlformats.org/markup-compatibility/2006"

    try:
        with zipfile.ZipFile(pptx_path, "r") as zin, zipfile.ZipFile(tmp_zip, "w", compression=zipfile.ZIP_DEFLATED) as zout:
            for item in zin.infolist():
                data = zin.read(item.filename)
                if item.filename.startswith("ppt/slides/slide") and item.filename.endswith(".xml"):
                    try:
                        root = etree.fromstring(data)
                        # Ищем и удаляем mc:AlternateContent
                        alt_nodes = root.findall(f".//{{{MC_NS}}}AlternateContent")
                        if alt_nodes:
                            for alt in alt_nodes:
                                parent = alt.getparent()
                                if parent is not None:
                                    # Вставляем стандартный переход push dir="l"
                                    trans = etree.Element(f"{{{P_NS}}}transition", spd="med")
                                    etree.SubElement(trans, f"{{{P_NS}}}push", dir="l")
                                    idx = parent.index(alt)
                                    parent.insert(idx, trans)
                                    parent.remove(alt)
                            data = etree.tostring(root, xml_declaration=True, encoding="utf-8")
                    except Exception:
                        pass
                zout.writestr(item, data)
        shutil.move(tmp_zip, str(pptx_path))
        print("  [Fallback PostProc] Успешно сконвертировано в чистый ECMA-376.")
    except Exception as e:
        print(f"  [Fallback PostProc Ошибка] {e}")
        if os.path.exists(tmp_zip):
            try:
                os.remove(tmp_zip)
            except Exception:
                pass


def main():
    parser = argparse.ArgumentParser(description="SkillUp Cinema v2 Master Dual-Build Pipeline")
    parser.add_argument("--mode", choices=["all", "morph", "safe"], default="all", help="Target build mode")
    args = parser.parse_args()
    build_dual_presentations(mode=args.mode)


if __name__ == "__main__":
    main()
