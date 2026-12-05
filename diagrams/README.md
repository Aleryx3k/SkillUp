# Схемы, диаграммы и ТЗ по проекту SkillUp

## Документация

- [`ТЗ_SkillUp_ГОСТ_по_проекту.docx`](ТЗ_SkillUp_ГОСТ_по_проекту.docx) — техническое задание по ГОСТ.

## Архитектурные и аналитические схемы (`architecture/`)

| Схема | Описание |
|---|---|
| [`er_diagram_hd.png`](architecture/er_diagram_hd.png) | Логическая ER-модель базы данных (41 таблица из 39 миграций в 6 доменах, UUIDv7) |
| [`webrtc_stage_hd.png`](architecture/webrtc_stage_hd.png) | Схема встроенных вебинаров: WebRTC P2P (720p/30fps) + Workerman WS `:5002` |
| [`media_pipeline_hd.png`](architecture/media_pipeline_hd.png) | Медиаконвейер: `ffprobe` → HLS AES-128-CBC → водяной знак → Whisper |
| [`ci_quality_hd.png`](architecture/ci_quality_hd.png) | Контур качества: GitHub Actions CI, PHPStan Level 5, 52 теста PHPUnit |
| [`chart_tco_light.png`](architecture/chart_tco_light.png) | Сравнение годового OPEX (SaaS 760 тыс. ₽ vs Базовый 135 тыс. ₽ vs SLA 250 тыс. ₽) |
| [`chart_payback_light.png`](architecture/chart_payback_light.png) | Кривая окупаемости (TCO 24 мес., точка безубыточности 6,7 и 8,2 мес.) |
| [`roadmap_gantt_hd.png`](architecture/roadmap_gantt_hd.png) | Дорожная карта развития Q1–Q4 (горизонт 18 месяцев) |

### Превью ключевых схем

![ER-модель БД](architecture/er_diagram_hd.png)
![WebRTC P2P + Workerman WS](architecture/webrtc_stage_hd.png)

## UML-диаграммы (`uml/`)

- Исходники Draw.io: [`SkillUp_UML_Diagrams.drawio`](uml/SkillUp_UML_Diagrams.drawio), [`SkillUp_UML_Diagrams_ExamplesStyle.drawio`](uml/SkillUp_UML_Diagrams_ExamplesStyle.drawio)
- PDF-сборки: [`SkillUp_UML_Diagrams.pdf`](uml/SkillUp_UML_Diagrams.pdf), [`SkillUp_UML_Diagrams_ExamplesStyle.pdf`](uml/SkillUp_UML_Diagrams_ExamplesStyle.pdf)
- Диаграммы PNG: `1_use_case.png`, `2_class.png`, `3_activity.png`, `4_er.png` и набор в стиле методички (`пример_5_use_case.png` – `пример_9_data_schema.png`).

| Use Case | Class | Activity |
|---|---|---|
| ![Use Case](uml/1_use_case.png) | ![Class](uml/2_class.png) | ![Activity](uml/3_activity.png) |
