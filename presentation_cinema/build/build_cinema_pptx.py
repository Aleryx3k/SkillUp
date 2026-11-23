"""
build_cinema_pptx.py
====================
Master Orchestrator and Builder for SkillUp PowerPoint Cinema Edition (Track B).

Responsibilities:
1. Orchestrates the creation of all 16 cinematic presentation slides:
   - Scenes 01–08 via cinema_scenes_p1.create_scene
   - Scenes 09–16 via cinema_scenes_p2.create_scene
2. Ensures OOXML Morph transitions (<mc:AlternateContent> + <p159:morph> + WPS fallback)
   and kinetic entrance animations (<p:animMotion>, <p:animScale>, animBg="1").
3. Integrates double-exclamation Morph shape tags (!!morph_hero_card, !!morph_cabinet_mockup,
   !!morph_fin_card, !!morph_offer_box) and off-canvas staging clones.
4. Generates presentation_cinema/SkillUp_Cinema_Presentation.pptx (16:9 widescreen, 13.333 x 7.500 in).
5. Executes automated OOXML ECMA-376 schema audit, TrueType geometry audit, and High-DPI 1080p preview rendering.
"""

from __future__ import annotations
import os
import shutil
import sys
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from pptx import Presentation
from pptx.util import Inches

# Ensure presentation_cinema/build is in sys.path
SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

ROOT = Path(r"c:\Users\rytov\Downloads\Skillup antigrav")
ASSETS_DIR = ROOT / "presentation_cinema" / "build" / "assets"
OUT_PPTX = Path(
    os.environ.get(
        "SKILLUP_CINEMA_PPTX_PATH",
        str(ROOT / "presentation_cinema" / "SkillUp_Cinema_Presentation.pptx"),
    )
)
OUT_PREVIEWS = ROOT / "presentation_cinema" / "build" / "previews_pptx"
OUT_PREVIEWS.mkdir(parents=True, exist_ok=True)

# Import Track B modules
import cinema_theme as ct
import cinema_ooxml_morph as morph
import cinema_ooxml_motion as motion
import cinema_staging as staging
import cinema_scenes_p1 as scenes_p1
import cinema_scenes_p2 as scenes_p2
import verify_pptx_cinema as verifier


def build_cinema_presentation(out_path: Path = OUT_PPTX) -> Presentation:
    """
    Main builder function: constructs the complete 16-slide Cinema Edition PPTX,
    enforcing widescreen 16:9, OOXML Morph transitions, and kinetic motion.
    """
    start_time = time.time()
    print("=" * 72)
    print("SKILLUP POWERPOINT CINEMA EDITION — MASTER BUILD PIPELINE (TRACK B)")
    print(f"Output Target: {out_path}")
    print(f"Assets Directory: {ASSETS_DIR}")
    print("=" * 72)

    prs = Presentation()
    prs.slide_width = Inches(ct.SLIDE_W)
    prs.slide_height = Inches(ct.SLIDE_H)

    # --------------------------------------------------------------------------
    # 1. SCENES 01–08 (Track B - Scenes Part 1)
    # --------------------------------------------------------------------------
    print("\n[Phase 1/4] Building Scenes 01–08 (Core Architecture & Pipeline)...")
    for s_idx in range(1, 9):
        print(f"  -> Generating Slide {s_idx:02d}...")
        slide = scenes_p1.create_scene(s_idx, prs, assets=ASSETS_DIR)
        morph.ensure_slide_element_order(slide)

    # --------------------------------------------------------------------------
    # 2. SCENES 09–16 (Track B - Scenes Part 2)
    # --------------------------------------------------------------------------
    print("\n[Phase 2/4] Building Scenes 09–16 (Security, Stack, Financials, Offer)...")
    for s_idx in range(9, 17):
        print(f"  -> Generating Slide {s_idx:02d}...")
        slide = scenes_p2.create_scene(s_idx, prs, assets=ASSETS_DIR)
        morph.ensure_slide_element_order(slide)

    slide_count = len(prs.slides)
    print(f"\n[Phase 2/4 Done] Successfully generated {slide_count} slides.")
    if slide_count != 16:
        raise RuntimeError(f"Expected exactly 16 slides, but generated {slide_count}!")

    # --------------------------------------------------------------------------
    # 3. VERIFY MORPH PAIRING & STAGING
    # --------------------------------------------------------------------------
    print("\n[Phase 3/4] Verifying Morph Staging & Double-Exclamation Tags...")
    morph_audit = staging.verify_morph_pairing(prs)
    matched_pairs = morph_audit.get("pairs_summary", [])
    unmatched = morph_audit.get("errors", [])
    offcanvas_count = len(morph_audit.get("offcanvas_shapes", []))

    print(f"  Verified Morph Pairs ({len(matched_pairs)}):")
    for p in matched_pairs:
        print(f"    - [{p.get('tag')}] Slides {p.get('slides')}: {p.get('title')} ({p.get('delta')})")

    print(f"  Off-canvas Staging Elements: {offcanvas_count}")
    if unmatched:
        print(f"  WARNING: Unmatched morph tags found: {unmatched}")

    # Ensure parent directory exists and save presentation
    out_path.parent.mkdir(parents=True, exist_ok=True)
    prs.save(str(out_path))
    file_size_kb = out_path.stat().st_size / 1024.0
    print(f"\n[Phase 3/4 Done] Saved Cinema Presentation to: {out_path} ({file_size_kb:.1f} KB)")

    # --------------------------------------------------------------------------
    # 4. OOXML ECMA-376 SCHEMA & GEOMETRY VERIFICATION
    # --------------------------------------------------------------------------
    print("\n[Phase 4/4] Executing Comprehensive OOXML & High-DPI Previews Audit...")
    ooxml_errs = verifier.audit_ooxml_schema(out_path)
    if ooxml_errs:
        print(f"  [CRITICAL] OOXML Schema Validation Errors ({len(ooxml_errs)}):")
        for err in ooxml_errs:
            print(f"    * {err}")
        raise RuntimeError("OOXML Schema Validation Failed!")
    else:
        print("  [OK] OOXML Schema Validation: 0 errors! ECMA-376 & p159:morph fully conformant.")

    prs_reloaded = Presentation(str(out_path))
    geom_errs, geom_warns = verifier.audit_geometry_and_fonts(prs_reloaded)
    if geom_errs:
        print(f"  [CRITICAL] Geometry Errors ({len(geom_errs)}):")
        for err in geom_errs:
            print(f"    * {err}")
        raise RuntimeError("Geometry Audit Failed!")
    else:
        print("  [OK] Geometry Audit: 0 hard errors, 0 text frame overflows.")

    if geom_warns:
        print(f"  [INFO] Stylistic/Padding Warnings: {len(geom_warns)} items noted.")

    # Render 1080p Previews
    print("  Rendering High-DPI 1080p slide previews...")
    verifier.render_cinema_pptx_previews(prs_reloaded)

    # Ensure duplicate naming: both slide_XX.png and pptx_slide_XX.png exist
    for idx in range(1, 17):
        src_prev = OUT_PREVIEWS / f"slide_{idx:02d}.png"
        dst_prev = OUT_PREVIEWS / f"pptx_slide_{idx:02d}.png"
        if src_prev.exists() and not dst_prev.exists():
            shutil.copy2(src_prev, dst_prev)

    elapsed = time.time() - start_time
    print("\n" + "=" * 72)
    print(f"CINEMA BUILD PIPELINE COMPLETE IN {elapsed:.2f}s!")
    print(f"Result PPTX: {out_path} ({file_size_kb:.1f} KB)")
    print(f"16 Slide Previews in: {OUT_PREVIEWS}")
    print("=" * 72)
    return prs_reloaded


if __name__ == "__main__":
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else OUT_PPTX
    build_cinema_presentation(target)
