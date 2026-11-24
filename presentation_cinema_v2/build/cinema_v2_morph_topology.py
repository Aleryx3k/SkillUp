"""
cinema_v2_morph_topology.py
===========================
Каноническая топология сквозных Morph-сущностей для SkillUp Cinema v2 (SaaS Brand Edition).

Сквозные сущности (<= 8 стабильных тегов, 0 перегрузки движка Morph):
- !!logo_skill : Текстовая часть логотипа Skill
- !!logo_up    : Фирменная лимонная плашка Up
- !!act_badge  : Пилл акта/секции в шапке
- !!kpi_card_1 .. !!kpi_card_4 : Нижние/ключевые KPI-карточки
- !!cta_banner : Кобальтовый CTA-баннер (миссия Сл.03 -> финал Сл.16)
"""

from __future__ import annotations

from typing import Any, Dict, List, Set

CANONICAL_MORPH_TAGS: List[str] = [
    "!!logo_skill",
    "!!logo_up",
    "!!act_badge",
    "!!kpi_card_1",
    "!!kpi_card_2",
    "!!kpi_card_3",
    "!!kpi_card_4",
    "!!cta_banner",
]

ALLOWED_MORPH_TAGS: Set[str] = set(CANONICAL_MORPH_TAGS)

MANDATORY_CONTINUOUS_TAGS: List[str] = [
    "!!logo_skill",
    "!!logo_up",
    "!!act_badge",
]


def sanitize_presentation_morph_tags(prs: Any) -> Dict[str, Any]:
    """
    Санитизирует '!!'-теги по всей презентации:
    - Удаляет префикс '!!' с любых лишних/неканонических фигур.
    - Устраняет дубликаты одного и того же '!!'-тега на одном слайде.
    """
    total_fixed = 0
    duplicates_removed = 0

    for slide in prs.slides:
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

    return {
        "total_fixed": total_fixed,
        "duplicates_removed": duplicates_removed,
    }


def verify_continuous_morph_topology(prs: Any) -> Dict[str, Any]:
    """Проверяет уникальность и сквозное покрытие канонических Morph-тегов."""
    issues: List[str] = []
    warnings: List[str] = []
    slides_ok = 0

    for idx, slide in enumerate(prs.slides, 1):
        tags: List[str] = [
            sh.name for sh in slide.shapes if (getattr(sh, "name", "") or "").startswith("!!")
        ]
        dups = {t for t in tags if tags.count(t) > 1}
        if dups:
            issues.append(f"Slide {idx:02d}: duplicate Morph tags {sorted(dups)}")
        missing = [t for t in MANDATORY_CONTINUOUS_TAGS if t not in tags]
        if missing and idx > 1:
            warnings.append(f"Slide {idx:02d}: missing mandatory tags {missing}")
        if not dups:
            slides_ok += 1

    return {
        "valid": len(issues) == 0,
        "slides_checked": len(prs.slides),
        "slides_ok": slides_ok,
        "issues": issues,
        "warnings": warnings,
    }
