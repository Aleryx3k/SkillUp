"""
cinema_v2_morph_topology.py
===========================
Каноническая топология сквозных Morph-сущностей для SkillUp Cinema v2 (SaaS Brand Edition).

Разрешены ТОЛЬКО 3 сквозные сущности бренда (MOTION_CONTRACT.md, раздел 3):
- !!logo_skill : Текстовая часть логотипа Skill (S01–S16)
- !!logo_up    : Фирменная лимонная плашка Up (S01–S16)
- !!act_badge  : Пилл акта/секции в шапке (S01–S15; на S16 без '!!' во избежание встречной коллизии)
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional, Set, Tuple
from lxml import etree

NS_A: str = "http://schemas.openxmlformats.org/drawingml/2006/main"
EMU_PER_INCH: float = 914400.0

CANONICAL_MORPH_TAGS: List[str] = [
    "!!logo_skill",
    "!!logo_up",
    "!!act_badge",
]

ALLOWED_MORPH_TAGS: Set[str] = set(CANONICAL_MORPH_TAGS)

MANDATORY_CONTINUOUS_TAGS: List[str] = [
    "!!logo_skill",
    "!!logo_up",
]


def _emu_to_inches(val: Any) -> Optional[float]:
    """Convert python-pptx Emu/int length to float inches."""
    if val is None:
        return None
    if hasattr(val, "inches"):
        return float(val.inches)
    try:
        return float(val) / EMU_PER_INCH
    except (TypeError, ValueError):
        return None


def _get_shape_geometry_sig(sh: Any) -> Tuple[Optional[str], Optional[str]]:
    """Return (xml_local_tag, a:prstGeom@prst) for Morph compatibility check."""
    el = getattr(sh, "_element", None)
    if el is None:
        return (None, None)
    xml_type = etree.QName(el).localname
    prst_el = el.find(f".//{{{NS_A}}}prstGeom")
    prst = prst_el.get("prst") if prst_el is not None else None
    return (xml_type, prst)


def sanitize_presentation_morph_tags(prs: Any) -> Dict[str, Any]:
    """
    Санитизирует '!!'-теги по всей презентации:
    - Удаляет префикс '!!' с любых тегов вне CANONICAL_MORPH_TAGS.
    - Устраняет дубликаты одного и того же '!!'-тега на одном слайде.
    - Снимает префикс '!!' с любых изолированных тегов, у которых нет пары на слайде i-1 или i+1.
    """
    total_fixed = 0
    duplicates_removed = 0
    isolated_removed = 0

    slides = list(prs.slides)

    # Pass 1: Allowlist + deduplication per slide
    slide_tag_sets: List[Set[str]] = []
    for slide in slides:
        seen: Set[str] = set()
        for sh in slide.shapes:
            nm = getattr(sh, "name", "") or ""
            if not nm.startswith("!!"):
                continue
            if nm not in ALLOWED_MORPH_TAGS:
                sh.name = nm.lstrip("!")
                total_fixed += 1
            elif nm in seen:
                sh.name = f"{nm.lstrip('!')}_dup"
                duplicates_removed += 1
                total_fixed += 1
            else:
                seen.add(nm)
        slide_tag_sets.append(seen)

    # Pass 2: Adjacent continuity check (strip '!!' from isolated tags without neighbor at i-1 or i+1)
    if len(slides) > 1:
        for idx, slide in enumerate(slides):
            prev_tags = slide_tag_sets[idx - 1] if idx > 0 else set()
            next_tags = slide_tag_sets[idx + 1] if idx + 1 < len(slides) else set()
            neighbor_tags = prev_tags | next_tags
            for sh in slide.shapes:
                nm = getattr(sh, "name", "") or ""
                if nm.startswith("!!") and nm not in neighbor_tags:
                    sh.name = nm.lstrip("!")
                    isolated_removed += 1
                    total_fixed += 1

    return {
        "total_fixed": total_fixed,
        "duplicates_removed": duplicates_removed,
        "isolated_removed": isolated_removed,
    }


def verify_continuous_morph_topology(prs: Any) -> Dict[str, Any]:
    """
    Проверяет топологию Morph-тегов по MOTION_CONTRACT.md:
    - Только канонические теги из ALLOWED_MORPH_TAGS.
    - Отсутствие дубликатов на слайде.
    - Отсутствие изолированных '!!'-тегов (без пары на слайде N-1 или N+1).
    - Совпадение XML-типа и a:prstGeom@prst между смежными слайдами.
    - Отсутствие встречных X-коллизий в одной Y-полосе (|yA - yB| < 1.0", dxA > 2.0" и dxB < -2.0").
    """
    issues: List[str] = []
    warnings: List[str] = []
    slides_ok = 0

    slides = list(prs.slides)
    per_slide_shapes: List[Dict[str, Any]] = []

    for idx, slide in enumerate(slides, 1):
        slide_has_issue = False
        morph_shapes = [
            sh for sh in slide.shapes if (getattr(sh, "name", "") or "").startswith("!!")
        ]
        tags = [sh.name for sh in morph_shapes]

        non_canonical = sorted({t for t in tags if t not in ALLOWED_MORPH_TAGS})
        if non_canonical:
            issues.append(f"Slide {idx:02d}: non-canonical Morph tags {non_canonical}")
            slide_has_issue = True

        dups = {t for t in tags if tags.count(t) > 1}
        if dups:
            issues.append(f"Slide {idx:02d}: duplicate Morph tags {sorted(dups)}")
            slide_has_issue = True

        missing = [t for t in MANDATORY_CONTINUOUS_TAGS if t not in tags]
        if missing and idx > 1:
            warnings.append(f"Slide {idx:02d}: missing mandatory tags {missing}")

        if idx < len(slides) and "!!act_badge" not in tags:
            warnings.append(f"Slide {idx:02d}: missing !!act_badge")

        shape_map: Dict[str, Any] = {}
        for sh in morph_shapes:
            if sh.name not in shape_map:
                shape_map[sh.name] = sh
        per_slide_shapes.append(shape_map)

        if not slide_has_issue:
            slides_ok += 1

    # Isolated tag check across adjacent slides
    if len(slides) > 1:
        for idx, shape_map in enumerate(per_slide_shapes):
            prev_keys = set(per_slide_shapes[idx - 1].keys()) if idx > 0 else set()
            next_keys = set(per_slide_shapes[idx + 1].keys()) if idx + 1 < len(slides) else set()
            neighbors = prev_keys | next_keys
            for tag in sorted(shape_map.keys()):
                if tag not in neighbors:
                    issues.append(f"Slide {idx + 1:02d}: isolated Morph tag {tag} has no adjacent pair")

    # Adjacent geometry parity & opposite X-collision checks
    for idx in range(len(slides) - 1):
        cur_map = per_slide_shapes[idx]
        nxt_map = per_slide_shapes[idx + 1]
        shared_tags = sorted(set(cur_map.keys()) & set(nxt_map.keys()))

        deltas: Dict[str, Tuple[float, float, float]] = {}
        for tag in shared_tags:
            sh1 = cur_map[tag]
            sh2 = nxt_map[tag]

            sig1 = _get_shape_geometry_sig(sh1)
            sig2 = _get_shape_geometry_sig(sh2)
            if sig1 != sig2:
                issues.append(
                    f"Slides {idx + 1:02d}->{idx + 2:02d}: geometry mismatch for {tag} "
                    f"({sig1[0]}/{sig1[1]} != {sig2[0]}/{sig2[1]})"
                )

            x1 = _emu_to_inches(getattr(sh1, "left", None))
            x2 = _emu_to_inches(getattr(sh2, "left", None))
            y1 = _emu_to_inches(getattr(sh1, "top", None))
            y2 = _emu_to_inches(getattr(sh2, "top", None))
            if None not in (x1, x2, y1, y2):
                deltas[tag] = (x2 - x1, y1, y2)

        # Check pairs of tags moving in opposite X directions in the same Y-band
        tag_list = sorted(deltas.keys())
        for i_a in range(len(tag_list)):
            for i_b in range(i_a + 1, len(tag_list)):
                tag_a = tag_list[i_a]
                tag_b = tag_list[i_b]
                dx_a, y1_a, y2_a = deltas[tag_a]
                dx_b, y1_b, y2_b = deltas[tag_b]

                same_y_band = abs(y1_a - y1_b) < 1.0 or abs(y2_a - y2_b) < 1.0
                opposite_x = (dx_a > 2.0 and dx_b < -2.0) or (dx_b > 2.0 and dx_a < -2.0)
                if same_y_band and opposite_x:
                    issues.append(
                        f"Slides {idx + 1:02d}->{idx + 2:02d}: opposite X-collision between "
                        f"{tag_a} (dx={dx_a:+.2f}\") and {tag_b} (dx={dx_b:+.2f}\") in same Y-band"
                    )

    return {
        "valid": len(issues) == 0,
        "slides_checked": len(slides),
        "slides_ok": slides_ok,
        "issues": issues,
        "warnings": warnings,
    }
