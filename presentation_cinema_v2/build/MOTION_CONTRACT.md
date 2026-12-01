# MOTION_CONTRACT.md — Единый архитектурный контракт переходов, Morph и OOXML-анимаций

**Проект:** `SkillUp Cinema v2` (`presentation_cinema_v2`)  
**Целевые плееры:** Microsoft PowerPoint 365 / 2021 / 2024 **И** WPS Presentation (Windows/Linux) + SafeCompat (ECMA-376 Part 1)  
**Статус документа:** **READ-ONLY КОНТРАКТ** для разработчиков (`dev-transitions`, `dev-motion`, `dev-scenes-p1`, `dev-scenes-p2`) и верификаторов (`verifier-qa`, `critic-motion`).  
**Неприкосновенные файлы:** `presentation_cinema/` (v1), `.agents/skills/swarm-orchestration/SKILL.md`, `cinema_v2_shapes.py`, `cinema_v2_theme.py` (правки в них не требуются — все инварианты закрываются в 4 файловых зонах ниже).

---

## 1. Диагноз текущего билда (Фаза 1: Аудит)

По итогам сквозного аудита кода и XML обоих релизов (`SkillUp_Cinema_v2.pptx`, `SkillUp_Cinema_v2_SafeCompat.pptx`) выявлены **6 системных корневых дефектов** (текущая оценка: PowerPoint **3.5/10**, WPS **2.5/10**):

1. **[P0] Осиротевшие статические элементы до Клика 1 (15 из 16 слайдов — все кроме S11):**
   `cs.add_surface_card()` создаёт `*_accent_l`/`*_accent_t`, `cs.add_kpi_strip()` создаёт `kpi_bar_*`, `cs.add_mockup_frame()` создаёт `*_title`/`*_pill`/`*_cap`, но функции возвращают только основную карточку/картинку. В итоге эти подфигуры не попадают в `<p:timing>` и торчат «голыми палками» и одинокими заголовками на пустом фоне до Клика 1 (а на S03 и S16 пустой синий бокс `!!cta_banner` висит без текста).
2. **[P0] Инвертированный вектор полёта 12 пакетов на Слайде 08 (`cinema_v2_motion.py:183`):**
   На S08 пакеты размещены в целевых точках `(tx, ty)` на кривых с `dx = (tx - sx) / SLIDE_W`, но `packet_flight` генерирует `path="M 0 0 L {dx} {dy}"` с `fill="hold"`. В результате пакеты стартуют с кривых и **улетают вперёд сквозь Workerman Hub и поверх текста карточек студентов**, где и замирают.
3. **[P0] Разрыв Карточки 3 пополам на Слайде 02 (`cinema_v2_scenes_p1.py:215-216`):**
   Каждая карточка S02 состоит из 7 фигур (3 верхние = 21 фигура), но срез сделан по `cards[:18]` / `cards[18:]`. Фон, пиллы и пустой квадрат иконки Карточки 3 появляются в Auto, а её заголовок, описание и глиф иконки — скрыты за Кликом 1.
4. **[P0] Распад карточек на летящие «осколки» и падение FPS в WPS:**
   Подложка, пилл, квадрат иконки, PNG-иконка, заголовок и текст внутри одной карточки анимируются с разными задержками (`+14..25 ms`) и даже разными эффектами (`zoom_pop` у рамки vs `fade` у скриншота; `float_up` у карточки vs `fade` у заголовка). На S02/S13/S15 генерируется 36–40 отдельных `animMotion`, что роняет FPS в WPS Presentation.
5. **[P1] Дефекты OOXML-анимаций для WPS и PowerPoint:**
   - Во всех `336/336` `<p:animMotion>` отсутствует терминатор `E` в `path` и пуст атрибут `ptsTypes=""` (должно быть `path="M ... L 0 0 E" ptsTypes="AA"`).
   - Во всех `21/21` `<p:animScale>` отсутствует `zoomContents="1"`, из-за чего текстовые пиллы (`!!logo_up`, `s03_mission_pill`, `s15_res_pill`, `s16_cta_btn`) дёргаются при масштабировании.
   - Каждый `withEffect` обёрнут в собственный level-2 `<p:par>` вместо единого `withGroup` (ухудшает парсинг тайминга в WPS).
   - На S08 `s08_hub_pulse_ring` не имеет entrance-анимации и виден на пустом экране до появления диаграммы `s08_webrtc_stage_hd`, а затем пульсирует всего 1 раз во время появления картинки.
6. **[P1] Встречный перелёт Morph на 15→16, мёртвые `!!`-теги и жёсткие швы `push dir="l"` в WPS:**
   - На стыке `15 → 16` `!!logo_skill`/`!!logo_up` летят справа налево, а `!!act_badge` летит слева направо, **сталкиваясь в воздухе**.
   - `!!kpi_card_1..4` (только S01) и `!!cta_banner` (только S03 и S16) не имеют смежных пар и никогда не морфятся.
   - В `Fallback` (WPS) и `SafeCompat` на всех 15 стыках зашит `push dir="l"` (`spd="med"`), что создаёт резкие контрастные швы на 6 сменах темы `Dark ↔ Light` и сдвигает за экран единый хедер/футер. На Morph `spd="med"` тянется вяло (~1.5–2.0 с).

*(Примечание: `SkillUp_Cinema_v2_polish.pptx` в каталоге — устаревший черновик без медиа и анимаций; релизные файлы — строго `SkillUp_Cinema_v2.pptx` и `SkillUp_Cinema_v2_SafeCompat.pptx`.)*

---

## 2. Матрица переходов для всех 16 слайдов (PowerPoint Morph + WPS Fallback + SafeCompat)

### 2.1. Базовые правила переходов
- **Запрет `p14:dur`:** атрибут `p14:dur` и пространство имён `xmlns:p14` **СТРОГО ЗАПРЕЩЕНЫ** во всех `<p:transition>`, `<mc:Choice>` и `<mc:Fallback>`.
- **Атрибут `advClick="1"`:** обязателен на каждом `<p:transition>`.
- **Единый Fallback = SafeCompat:** в `SkillUp_Cinema_v2.pptx` тег `<mc:Fallback>` использует `<p:fade/>` — это **единственный** стандартный ECMA-376 переход, который в WPS Presentation и SafeCompat сохраняет единый неподвижный хедер/логотип/футер и исключает жёсткие контрастные швы `Dark ↔ Light`. `SkillUp_Cinema_v2_SafeCompat.pptx` обязан иметь 100% совпадение типа и `spd` с `<mc:Fallback>` каждого слайда.
- **Скорость (`spd`):**
  - `spd="med"` — церемониальный вход (Слайд 01) и торжественный финал (Слайд 16).
  - `spd="fast"` — рабочие сцены (Слайды 02–15): делает PowerPoint Morph живым и собранным (~0.75–1.0 с вместо вялых 2 с), а WPS `fade` — чётким (~0.5 с).
- **Root MCE (`<p:sld>`):**
  - **Morph Edition (`S02–S16`):** на корне `<p:sld>` обязательны `xmlns:mc`, `xmlns:p159` и `mc:Ignorable="p159"`. На `S01` — чистый `<p:transition>`, без `AlternateContent` и без `mc:Ignorable`.
  - **SafeCompat Edition (`S01–S16`):** `0` тегов `<mc:AlternateContent>`, `0` тегов `<p159:morph>`, `0` атрибутов `mc:Ignorable="p159"`.
- **Порядок дочерних тегов `<p:sld>` (ECMA-376 `CT_Slide`):** строго `cSld -> clrMapOvr -> transition | AlternateContent -> timing -> extLst`.

### 2.2. Послайдовая таблица переходов

| Слайд | Тема | Стык / Событие | Morph Edition (`Choice Requires="p159"`) | Morph Edition (`Fallback` — WPS) | SafeCompat Edition (Pure ECMA-376) |
|---|---|---|---|---|---|
| **01** | Dark | Открытие презентации | *(нет MCE)* `<p:transition spd="med" advClick="1"><p:fade/></p:transition>` | — | `<p:transition spd="med" advClick="1"><p:fade/></p:transition>` |
| **02** | Light | Dark → Light (Hero → Акт 01) | `spd="fast"` `<p159:morph option="byObject"/>` | `spd="fast"` `<p:fade/>` | `spd="fast"` `<p:fade/>` |
| **03** | Light | Акт 01 (продолжение) | `spd="fast"` `<p159:morph option="byObject"/>` | `spd="fast"` `<p:fade/>` | `spd="fast"` `<p:fade/>` |
| **04** | Light | Акт 01 (продолжение) | `spd="fast"` `<p159:morph option="byObject"/>` | `spd="fast"` `<p:fade/>` | `spd="fast"` `<p:fade/>` |
| **05** | Light | Смена акта 01 → 02 (`!!act_badge` цвет) | `spd="fast"` `<p159:morph option="byObject"/>` | `spd="fast"` `<p:fade/>` | `spd="fast"` `<p:fade/>` |
| **06** | Light | Акт 02 (продолжение) | `spd="fast"` `<p159:morph option="byObject"/>` | `spd="fast"` `<p:fade/>` | `spd="fast"` `<p:fade/>` |
| **07** | Light | Акт 02 (продолжение) | `spd="fast"` `<p159:morph option="byObject"/>` | `spd="fast"` `<p:fade/>` | `spd="fast"` `<p:fade/>` |
| **08** | Dark | **Light → Dark** (Акт 02 → 03, WebRTC) | `spd="fast"` `<p159:morph option="byObject"/>` | `spd="fast"` `<p:fade/>` | `spd="fast"` `<p:fade/>` |
| **09** | Light | **Dark → Light** (Акт 03 продолжение) | `spd="fast"` `<p159:morph option="byObject"/>` | `spd="fast"` `<p:fade/>` | `spd="fast"` `<p:fade/>` |
| **10** | Light | Акт 03 (продолжение) | `spd="fast"` `<p159:morph option="byObject"/>` | `spd="fast"` `<p:fade/>` | `spd="fast"` `<p:fade/>` |
| **11** | Dark | **Light → Dark** (Акт 03 → 04, Security) | `spd="fast"` `<p159:morph option="byObject"/>` | `spd="fast"` `<p:fade/>` | `spd="fast"` `<p:fade/>` |
| **12** | Light | **Dark → Light** (Акт 04 продолжение) | `spd="fast"` `<p159:morph option="byObject"/>` | `spd="fast"` `<p:fade/>` | `spd="fast"` `<p:fade/>` |
| **13** | Light | Акт 04 (продолжение) | `spd="fast"` `<p159:morph option="byObject"/>` | `spd="fast"` `<p:fade/>` | `spd="fast"` `<p:fade/>` |
| **14** | Light | Смена акта 04 → 05 (`!!act_badge` цвет) | `spd="fast"` `<p159:morph option="byObject"/>` | `spd="fast"` `<p:fade/>` | `spd="fast"` `<p:fade/>` |
| **15** | Light | Акт 05 (продолжение) | `spd="fast"` `<p159:morph option="byObject"/>` | `spd="fast"` `<p:fade/>` | `spd="fast"` `<p:fade/>` |
| **16** | Dark | **Light → Dark** (Финал, возврат логотипа) | `spd="med"` `<p159:morph option="byObject"/>` | `spd="med"` `<p:fade/>` | `spd="med"` `<p:fade/>` |

---

## 3. Топология сквозных `!!`-сущностей Morph (Слайды 01–16)

### 3.1. Канонический белый список (`CANONICAL_MORPH_TAGS`)
В презентации разрешены **ТОЛЬКО 3** по-настоящему непрерывные сквозные сущности бренда:

| Тег | Тип / Геометрия (`prstGeom`) | Слайды присутствия | Траектория и поведение |
|---|---|---|---|
| `!!logo_skill` | `p:sp` / `rect` (TextBox) | **S01 – S16** (16/16) | S01 `(0.55, 0.40)` → плавный переезд в правый верхний угол `(11.74, 0.26)` на S02–S15 (закреплён неподвижно) → плавный возврат домой `(0.55, 0.40)` на S16. |
| `!!logo_up` | `p:sp` / `roundRect` | **S01 – S16** (16/16) | Движется строго синхронно с `!!logo_skill`: S01 `(1.29, 0.41)` → S02–S15 `(12.34, 0.27)` → S16 `(1.27, 0.41)`. |
| `!!act_badge` | `p:sp` / `roundRect` | **S01 – S15** (15/15) | S01 `(0.55, 0.96)` → вертикальный подъём в `(0.55, 0.28)` на S02 (без пересечения с лого!) → закреплён слева `(0.55, 0.28)` на S02–S15 с плавным морфом ширины и цвета акта. **На S16 `!!` СНЯТ (`s16_act_badge`), чтобы исключить встречное столкновение с логотипом на стыке 15→16!** |

### 3.2. Удаляемые «мёртвые» `!!`-теги
- **S01:** `!!kpi_card_1..4` → переименовать в `s01_kpi_card_1..4` (`morph_tags=False` в `add_kpi_strip`).
- **S03:** `!!cta_banner` → переименовать в `s03_mission_banner`.
- **S16:** `!!cta_banner` → переименовать в `s16_cta_banner`, `!!act_badge` → переименовать в `s16_act_badge`.

### 3.3. Строгие инварианты Morph (проверяются кодом и верификатором)
1. **Запрет анимаций на `!!`-фигурах (S01–S16):** ни одна фигура с именем `!!*` НЕ ДОЛЖНА иметь entrance/motion/scale анимаций в `<p:timing>` (`presetClass="entr"`, `animEffect`, `set style.visibility`, `animMotion`, `animScale`). На S01 логотип и бейдж акта появляются сразу с fade-шторкой слайда (устраняет дёрганье текста в `!!logo_up`).
2. **Уникальность:** 0 дубликатов `!!`-имён на одном слайде.
3. **Смежная непрерывность:** любой `!!`-тег на слайде `N` обязан присутствовать на слайде `N-1` или `N+1` (изолированные теги санитизируются путём снятия префикса `!!`).
4. **Совместимость геометрии:** между смежными слайдами `N` и `N+1` у одноимённого `!!`-тега обязаны совпадать XML-тип (`p:sp` / `p:pic`) и `a:prstGeom@prst` (`rect` vs `roundRect`).
5. **Запрет встречных X-коллизий:** на стыке `N → N+1` не допускается пара `!!`-тегов в одной горизонтальной полосе (`|yA - yB| < 1.0"`), движущихся навстречу друг другу (один слева направо `dx > +2.0"`, другой справа налево `dx < -2.0"`).

---

## 4. Спецификация OOXML-анимаций `<p:timing>` (PowerPoint + WPS)

### 4.1. Каноническая иерархия `<p:timing>` (Нативный `withGroup`)
Вместо создания отдельного level-2 `<p:par>` на каждый `withEffect`, каждый шаг `mainSeq` обязан использовать **ровно один** level-2 `withGroup` `<p:par>`, внутри которого лежат все level-3 эффекты шага со своими задержками `delay="{delay_ms}"`:

```xml
<p:par> <!-- Level 1: шаг mainSeq (delay="0" для Auto, delay="indefinite" для Click 1) -->
  <p:cTn id="{step_id}" fill="hold">
    <p:stCondLst><p:cond delay="{0|indefinite}"/></p:stCondLst>
    <p:childTnLst>
      <p:par> <!-- Level 2: единый withGroup шага -->
        <p:cTn id="{grp_id}" fill="hold">
          <p:stCondLst><p:cond delay="0"/></p:stCondLst>
          <p:childTnLst>
            <!-- Level 3: первый эффект nodeType="afterEffect" (в Auto) или "clickEffect" (в Click),
                 все последующие эффекты шага — nodeType="withEffect" -->
            <p:par>
              <p:cTn id="{eff_id}" presetID="..." presetClass="entr|emph" presetSubtype="..."
                     fill="hold" grpId="0" nodeType="{afterEffect|clickEffect|withEffect}">
                <p:stCondLst><p:cond delay="{delay_ms}"/></p:stCondLst>
                <p:childTnLst>
                  ...
                </p:childTnLst>
              </p:cTn>
            </p:par>
          </p:childTnLst>
        </p:cTn>
      </p:par>
    </p:childTnLst>
  </p:cTn>
</p:par>
```

### 4.2. Палитра гарантированно плавных эффектов (PowerPoint + WPS)

| Эффект | Preset | OOXML-реализация (точные атрибуты) | Область применения |
|---|---|---|---|
| **`fade`** | `presetID="10"` `presetClass="entr"` `presetSubtype="0"` | `<p:set>` (`style.visibility="visible"`, `dur="1"`) + `<p:animEffect transition="in" filter="fade">` (`dur=300..340`) | **Базовый рабочий эффект (60 FPS в WPS):** плотные слайды S02/S05(верх)/S13/S15, витрины с мокапами (`card+title+pill+cap+img`), подписи, сноски. |
| **`float_up`** | `presetID="42"` `presetClass="entr"` `presetSubtype="4"` | `<p:set>` + `<p:animEffect filter="fade">` + `<p:animMotion origin="layout" path="M 0 0.0180 L 0 0 E" ptsTypes="AA" rAng="0" pathEditMode="relative">` (`dur=320..360`, `decel="75000"`, `fill="hold"`) | **Цельные карточки** (≤ 25 фигур на слайд), KPI-полосы, роли, столпы, нижние баннеры. Все фигуры карточки движутся строго с одинаковым `dy=0.0180`, `delay_ms`, `dur_ms`. |
| **`fly_right`** | `presetID="2"` `presetClass="entr"` `presetSubtype="2"` | `<p:set>` + `<p:animEffect filter="fade">` + `<p:animMotion origin="layout" path="M -0.0200 0 L 0 0 E" ptsTypes="AA" rAng="0" pathEditMode="relative">` (`dur=280..320`, `decel="75000"`, `fill="hold"`) | Заголовок слайда (`hdr_title`, `dx=0.0180`, `delay=0`, `dur=280`). |
| **`fly_left`** | `presetID="2"` `presetClass="entr"` `presetSubtype="8"` | `<p:set>` + `<p:animEffect filter="fade">` + `<p:animMotion origin="layout" path="M 0.0220 0 L 0 0 E" ptsTypes="AA" rAng="0" pathEditMode="relative">` (`dur=320`, `decel="75000"`, `fill="hold"`) | Правые колонки карточек на S06, S07, S09 (только цельными карточными группами!). |
| **`zoom_pop`** | `presetID="53"` `presetClass="entr"` `presetSubtype="16"` | `<p:set>` + `<p:animEffect filter="fade">` + `<p:animScale zoomContents="1">` (`from 96000 -> to 100000`, `dur=340`, `decel="75000"`, `fill="hold"`) | **ТОЛЬКО** для одиночных растровых 3x HD-диаграмм без вложенных текстов (`s08_webrtc_stage_hd`, `s09_chat_hd`, `s12_pipeline_hd`). **ЗАПРЕЩЁН** на текстовых кнопках, пиллах и многофигурных карточках-рамках! |
| **`packet_flight`** | `presetID="2"` `presetClass="entr"` `presetSubtype="0"` | `<p:set>` + `<p:animEffect filter="fade" dur="{min(dur_ms, 220)}">` + `<p:animMotion origin="layout" path="M {-dx:.4f} {-dy:.4f} L 0 0 E" ptsTypes="AA" rAng="0" pathEditMode="relative">` (`dur=480`, `accel="25000"`, `decel="55000"`, `fill="hold"`) | **Строго `M {-dx} {-dy} L 0 0 E`!** Точка-пакет на S08 размещена в целевой точке `(tx, ty)` на кривой, `dx=(tx-sx)/SLIDE_W`, `dy=(ty-sy)/SLIDE_H`. Пакет стартует в `(sx, sy)` и прилетает точно в `(tx, ty)` на линии. |
| **`node_pulse`** | `presetID="13"` `presetClass="emph"` `presetSubtype="0"` | `<p:animScale zoomContents="1">` (`from 100000 -> to 108000`, `dur=650`, `autoRev="1"`, `repeatCount="3000"`, `fill="hold"`) | Пульсация `s08_hub_pulse_ring` на S08 (3 плавных цикла). Обязательно предваряется `fade`-входом этого же `spid` после появления диаграммы! |

### 4.3. Правило атомарности карточек и автопривязки компаньонов (ZERO Orphans!)
1. **Групповой API в `cinema_v2_motion.py`:**
   `apply_cinema_animations(slide, auto_items, click_steps)` обязан принимать группы фигур вида:
   `([card, pill, ico_bg, ico_pic, title, desc], effect, delay_ms, dur_ms)`
   (а также `CinemaV2MotionItem(shape=[...], ...)`). Все фигуры в группе получают **идентичные** `(effect, delay_ms, dur_ms)`.
2. **Автопривязка скрытых компаньонов (`_expand_companion_shapes`):**
   Для каждой переданной в анимацию фигуры `sh` (с именем `base = sh.name`) движок `cinema_v2_motion.py` автоматически находит в `slide.shapes` и добавляет в ту же группу с тем же `(effect, delay_ms, dur_ms)`:
   - суффикс-компаньоны: `f"{base}_accent_l"`, `f"{base}_accent_t"`, `f"{base}_pill"`, `f"{base}_title"`, `f"{base}_cap"`, `f"{base}_img"`;
   - геометрические компаньоны KPI: если `"kpi"` есть в `base.lower()`, любая фигура `kpi_bar_*`, чей центр `(cx, cy)` лежит внутри прямоугольника `sh`.
3. **Защита от дублей и Morph-защита:**
   - На Слайдах `02–16` (и для `!!`-фигур на S01) любые фигуры с `name.startswith("!!")` **автоматически отфильтровываются** из entrance-анимаций.
   - Один `spid` может получить не более **1** `presetClass="entr"` анимации (дубли отбрасываются). Допускается дополнительная `presetClass="emph"` (`node_pulse`) на тот же `spid`.
   - `<p:bldLst>` содержит ровно по одному `<p:bldP spid="{sid}" grpId="0" animBg="1"/>` на каждый уникальный анимируемый `spid` (100% покрытие, 0 дублей).
4. **Бюджет кликов:** строго **1 интерактивный клик (`clickEffect` = 1)** на каждом из 16 слайдов (соответствует `[КЛИК 1]` в заметках спикера). Все не-HUD и не-Morph фигуры слайда обязаны входить либо в Auto, либо в Click 1 — **0 осиротевших неанимированных контент-фигур на слайде!**

---

## 5. Послайдовая карта хореографии (Слайды 01–16)

- **S01 (Dark):** `!!logo_skill`, `!!logo_up`, `!!act_badge` без анимаций (видны сразу). **Auto:** `s01_hero_title` (`fly_right` 0ms), `s01_hero_sub` (`fade` 80ms), `s01_steps_1..4` (`float_up` 120 + i*45ms), `s01_stack_pill` (`fade` 160ms), `[mock_card, mock_pic]` (`float_up` 100ms). **Click 1:** 4 KPI-карточки `s01_kpi_card_1..4` (`morph_tags=False`, каждая с автопривязанной `kpi_bar_i`, `float_up` 0/70/140/210ms).
- **S02 (Light):** **Auto:** `hdr_title` (`fly_right` 0ms) + 3 верхние карточки как 3 атомарные группы `block_groups[0..2]` (`fade`, 60/150/240ms, `dur=300`, каждая включает `card, _accent_l, p_num, p_rng, ico_bg, ico_pic, tb_t, tb_d`). **Click 1:** 2 нижние карточки `block_groups[3..4]` (`fade`, 0/100ms, `dur=300`).
- **S03 (Light):** `banner.name = "s03_mission_banner"` (без `!!`). **Auto:** `hdr_title` (`fly_right` 0ms), `[banner, m_pill, m_txt]` (`float_up` 60ms), `[c_prob, p_prob, b_prob]` (`float_up` 140ms), `[c_sol, p_sol, b_sol]` (`float_up` 220ms), `[right_card, right_pic, info_box, info_bul]` (`fade` 160ms — `_title` подтянется автоматически). **Click 1:** 3 ролевые карточки `[rcard, rk, rt, rd]` (`float_up` 0/80/160ms — `_accent_t` подтянется автоматически).
- **S04 (Light):** **Auto:** `hdr_title` (`fly_right` 0ms) + Слои 1 и 2 как 2 атомарные группы `[card, pl, ib, ip, bl]` (`float_up`, 60/150ms — `_accent_t` подтянется автоматически). **Click 1:** Слои 3 и 4 (`float_up`, 0/90ms) + `[sum_card, sum_txt]` (`float_up`, 180ms — `_accent_l` подтянется автоматически).
- **S05 (Light):** **Auto:** `hdr_title` (`fly_right` 0ms) + 6 этапов как 6 атомарных групп `[sc, sp, st, sd]` (`fade`, 40 + i*65ms, `dur=280` — `_accent_t` подтянутся автоматически). **Click 1:** 3 витрины `[mc, mp]` (`float_up`, 0/90/180ms, `dur=340` — `_title` и `_cap` подтянутся автоматически!).
- **S06 (Light):** **Auto:** `hdr_title` (`fly_right` 0ms) + `[cab_card, cab_pic]` (`fade`, 60ms, `dur=340` — `_title` и `_pill` подтянутся автоматически). **Click 1:** 3 правые карточки как 3 атомарные группы `[fc, fp, ib, ip, ft, fb]` (`fly_left`, 0/90/180ms, `dur=320` — `_accent_l` подтянутся автоматически).
- **S07 (Light):** **Auto:** `hdr_title` (`fly_right` 0ms) + `[cert_card, cert_pic]` (`fade`, 60ms, `dur=340` — `_cap` подтянется автоматически). **Click 1:** 4 правые карточки как 4 атомарные группы `[sc, ib, ip, st, sd]` (`fly_left`, 0/80/160/240ms, `dur=320` — `_accent_l` подтянутся автоматически).
- **S08 (Dark — WebRTC):** **Auto:** `hdr_title` (`fly_right` 0ms), `stage_pic` (`zoom_pop`, 40ms, `dur=340`), `pulse_ring` (`fade` 340ms `dur=220` + `node_pulse` 480ms `dur=650` `param={"scale": 1.08, "repeat_count": 3000}`), 12 пакетов (`packet_flight` с `M {-dx} {-dy} L 0 0 E`: `host_to_hub` на `420 + p_idx*110ms`, исходящие `hub_to_a/b/c/e/d` на `780 + stream_idx*70 + p_idx*110ms`, `dur=480`). **Click 1:** 3 KPI-карточки `s08_kpi_1..3` (`float_up`, 0/80/160ms — `kpi_bar_1..3` подтянутся автоматически). *(Бонус: укоротить `s08_kpi_1` desc на 1 слово, чтобы «SFU» не висело одиноким переносом.)*
- **S09 (Light):** **Auto:** `hdr_title` (`fly_right` 0ms), `chat_pic` (`zoom_pop`, 50ms, `dur=340`). **Click 1:** 3 правые карточки `[c, ib, ip, t, d]` (`fly_left`, 0/90/180ms, `dur=320` — `_accent_l` подтянутся автоматически).
- **S10 (Light):** **Auto:** `hdr_title` (`fly_right` 0ms), `[lesson_card, lesson_pic]` (`fade`, 60ms, `dur=340` — `_title` и `_pill` подтянутся автоматически). **Click 1:** 4 карточки QuizEngine `[qc, qp, qt, qd]` (`float_up`, 0/70/140/210ms) + `[anti_cheat, ac_t, ac_d]` (`float_up`, 290ms — `_accent_l` подтянется автоматически).
- **S11 (Dark):** **Auto:** `hdr_title` (`fly_right` 0ms) + 2 верхние карточки `[sc, sp, ib, ip, st, sd]` (`float_up`, 60/150ms). **Click 1:** 2 нижние карточки (`float_up`, 0/90ms).
- **S12 (Light):** **Auto:** `hdr_title` (`fly_right` 0ms), `pipe_pic` (`zoom_pop`, 50ms, `dur=340`), `[c_left, p_left, t_left, b_left]` (`float_up`, 160ms — `_accent_l` подтянется автоматически). **Click 1:** `[c_right, p_right, t_right, b_right]` (`float_up`, 0ms — `_accent_l` подтянется автоматически).
- **S13 (Light):** **Auto:** `hdr_title` (`fly_right` 0ms) + Колонки 1 и 2 как 2 атомарные группы по 12 фигур (`fade`, 60/160ms, `dur=300` — `_accent_t` подтянутся автоматически). **Click 1:** Колонка 3 как 1 атомарная группа (`fade`, 0ms, `dur=300` — `_accent_t` подтянется автоматически).
- **S14 (Light):** **Auto:** `hdr_title` (`fly_right` 0ms), `[tco_card, tco_pic]` (`fade`, 60ms, `dur=340`), `[pay_card, pay_pic]` (`fade`, 150ms, `dur=340`). **Click 1:** 3 KPI-карточки `s14_kpi_1..3` (`float_up`, 0/80/160ms — `kpi_bar_1..3` подтянутся автоматически) + `note` (`fade`, 220ms).
- **S15 (Light):** **Auto:** `hdr_title` (`fly_right` 0ms) + Q1 и Q2 как 2 атомарные группы по 9 фигур (`fade`, 60/160ms, `dur=300` — `_accent_t` подтянутся автоматически). **Click 1:** Q3 и Q4 как 2 атомарные группы (`fade`, 0/100ms, `dur=300`) + `[res_card, res_pill, res_txt]` (`float_up`, 200ms).
- **S16 (Dark — Финал):** `s16_act_badge` (БЕЗ `!!`), `s16_cta_banner` (БЕЗ `!!`). `!!logo_skill` и `!!logo_up` НЕ анимируются (плавно морфятся домой). **Auto:** `tb_title` (`fly_right` 20ms), `s16_act_badge` (`fade` 40ms), 5 столпов `[pc, pt_b, pd_b, pf_b]` (`float_up`, 80 + i*65ms — `_accent_t` подтянутся автоматически). **Click 1:** `[cta_banner, cta_t, cta_s, cta_btn]` (`float_up`, 0ms, `dur=360`).

---

## 6. Распределение файловых зон для 4 разработчиков (Фаза 2)

> **ЖЁСТКОЕ ПРАВИЛО:** каждый разработчик редактирует ТОЛЬКО файлы своей зоны. Никаких пересечений!

### Зона 1 — `dev-transitions`
**Файлы:** `cinema_v2_morph_engine.py`, `cinema_v2_morph_topology.py`, `cinema_v2_ooxml_postproc.py`
1. `cinema_v2_morph_engine.py`:
   - Поменять дефолты `apply_morph_transition` и `apply_continuous_morph` на `spd="fast"`, `fallback="fade"`, `fallback_dir=None` (при передаче `spd="med"` на S16 уважать параметр).
   - Убедиться, что `fallback_dir` НЕ перетирает `fallback="fade"` (сейчас в `apply_continuous_morph` для одиночного слайда передавался `fallback_dir="l"`, что принудительно превращало любой fallback в `<p:push dir="l"/>` — **КРИТИЧЕСКИЙ БАГ на строках 336 и 390!** Сделать `fallback_dir: Optional[str] = None` по умолчанию!).
   - Убедиться, что S01 не получает `mc:Ignorable="p159"`, а S02–S16 получают чистое `<mc:AlternateContent>` без `p14:dur`.
2. `cinema_v2_morph_topology.py`:
   - Сузить `CANONICAL_MORPH_TAGS` / `ALLOWED_MORPH_TAGS` до `["!!logo_skill", "!!logo_up", "!!act_badge"]`.
   - В `sanitize_presentation_morph_tags(prs)` добавить проверку смежной непрерывности: снимать `!!` с любых тегов, у которых нет пары на слайде `i-1` или `i+1`.
   - В `verify_continuous_morph_topology(prs)` добавить проверку совпадения геометрии (`prstGeom`) между смежными слайдами и проверку отсутствия встречных X-коллизий в одной Y-полосе.
3. `cinema_v2_ooxml_postproc.py`:
   - Привести `SAFE_TRANSITIONS` к единому `<p:fade/>` для всех 16 слайдов (со скоростью `med` для S01/S16 и `fast` для S02–S15).
   - В `fix_slide_xml_morph`: НЕ добавлять `mc:Ignorable="p159"` и `xmlns:p159` на слайды без `mc:AlternateContent` (S01).
   - В `fix_slide_xml_safe_ecma376`: корректно переносить `spd`, `advClick` и внутренний `<p:fade/>` из `<mc:Fallback>` в чистый `<p:transition>`, полностью очищая `mc`/`p159`/`p14`.

### Зона 2 — `dev-motion`
**Файлы:** `cinema_v2_motion.py`, `cinema_v2_packet_choreo.py`
1. `cinema_v2_motion.py`:
   - **P0 FIX `packet_flight`:** изменить путь на `path="M {-dx:.4f} {-dy:.4f} L 0 0 E" ptsTypes="AA"`, `accel="25000" decel="55000"`, `fade dur=min(dur_ms, 220)`.
   - **P1 FIX всех `animMotion`:** добавить терминатор `E` и `ptsTypes="AA"` на `float_up` (`dy=0.0180`), `fly_right` (`dx=0.0200`), `fly_left` (`dx=0.0220`), `fly_up` (`dy=0.0240`), `fly_down` (`dy=0.0240`).
   - **P1 FIX всех `animScale`:** добавить `zoomContents="1"` на `zoom_pop` (`96000 -> 100000`) и `node_pulse` (`100000 -> 108000`, `autoRev="1"`, поддержка `repeatCount` из `param` dict `{"scale": 1.08, "repeat_count": 3000}` или по умолчанию `repeatCount="3000"`).
   - **P1 FIX `withGroup` иерархии:** генерировать ровно один level-2 `<p:par>` (`withGroup`) на каждый шаг `mainSeq` (Auto и Click 1), с индивидуальным `delay="{delay_ms}"` на каждом level-3 `<p:cTn>`.
   - **P0 FIX группировки и автокомпаньонов:** реализовать `_expand_companion_shapes(slide, sh)` (автоподхват `_accent_l`, `_accent_t`, `_pill`, `_title`, `_cap`, `_img` и вложенных `kpi_bar_*`), поддержку списка фигур как одного атомарного элемента `(group_list, effect, delay_ms, dur_ms)`, фильтрацию всех `!!*` из entrance-анимаций и защиту от дублей `entr` на одном `spid` (с разрешением `emph` поверх `entr` для `s08_hub_pulse_ring`).
2. `cinema_v2_packet_choreo.py`:
   - Синхронизировать XML-генератор с контрактом (`path="... E"`, `ptsTypes="AA"`, `zoomContents="1"`, `accel="25000" decel="55000"`, `repeatCount="3000"`, канонический `withGroup`), чтобы оба motion-модуля генерировали идентичный валидный OOXML.

### Зона 3 — `dev-scenes-p1`
**Файл:** `cinema_v2_scenes_p1.py` (Слайды 01–08)
- Перевести Слайды 01–08 на точные вызовы переходов из Раздела 2.2 (`apply_continuous_morph(slide, spd="fast", fallback="fade")` на S02–S08; `apply_standard_transition(slide, kind="fade", spd="med")` на S01).
- Выполнить послайдовую перестройку хореографии S01–S08 строго по Разделу 5:
  - S01: `morph_tags=False` на `add_kpi_strip`, убрать `logo_s`/`logo_u`/`act_pill` из `auto_items`, объединить `[mock_card, mock_pic]` в единый `float_up`.
  - S02: собирать карточки в `block_groups: List[List[Any]]` (5 групп по 1 на блок!) — **0 разрыва Карточки 3**, `block_groups[:3]` в Auto (`fade`), `block_groups[3:]` в Click 1 (`fade`).
  - S03: `banner.name = "s03_mission_banner"`, группировать каждую карточку целиком.
  - S04, S05, S06, S07: группировать каждый слой / шаг / витрину / фичу / спецификацию целиком (никаких плоских списков с пофигурным stagger!).
  - S08: `pulse_ring` получает `fade` (340ms, 220ms) + `node_pulse` (480ms, 650ms, `{"scale": 1.08, "repeat_count": 3000}`); пакеты `host_to_hub` на `420 + p_idx*110ms`, исходящие `hub_to_*` на `780 + stream_idx*70 + p_idx*110ms`, `dur=480`; вектор `(dx_n, dy_n)` по-прежнему `((tx - sx)/SLIDE_W, (ty - sy)/SLIDE_H)` — теперь `motion.py` использует `M {-dx} {-dy} L 0 0 E`!

### Зона 4 — `dev-scenes-p2`
**Файл:** `cinema_v2_scenes_p2.py` (Слайды 09–16)
- Перевести Слайды 09–15 на `apply_continuous_morph(slide, spd="fast", fallback="fade")`, Слайд 16 на `apply_continuous_morph(slide, spd="med", fallback="fade")`.
- Выполнить послайдовую перестройку хореографии S09–S16 строго по Разделу 5:
  - S09, S10, S11, S12, S13, S14, S15: собирать каждую карточку / колонку / витрину в отдельный список-группу (никаких плоских списков и пофигурных задержек!); на S13 и S15 использовать `fade` по целым колонкам.
  - S16: переименовать пилл в `s16_act_badge` (БЕЗ `!!`) и сохранить его ссылку для `auto_items` (`fade` 40ms); переименовать `cta_banner.name = "s16_cta_banner"` (БЕЗ `!!`) и включить `cta_banner` в единую группу Click 1 `[cta_banner, cta_t, cta_s, cta_btn]` (`float_up`, 0ms, `dur=360`).

---

## 7. Обязательные QA-гейты для `verifier-qa` (для внедрения в `verify_pptx_v2.py` и `verify_compat_matrix.py`)

После реализации Фазы 2 оба верификатора обязаны проверять и блокировать сборку (FAIL) при любом из следующих нарушений:
1. **Orphan Static Shapes Gate:** `0` неанимированных контент-фигур (`*_accent_l`, `*_accent_t`, `kpi_bar_*`, `*_title`, `*_cap`, `*_pill`, `*_banner`, карточки, тексты, картинки), не являющихся `hud_*` или `!!*`, на любом слайде S01–S16.
2. **Card Atomicity Gate:** все подфигуры одной карточки (общий префикс вида `s02_block_N`, `s04_layer_N`, `s05_mock_N`, `s06_feat_N`, `s13_col_N`, `s15_q_N`, `s16_pil_N`, а также пара `card + kpi_bar_N` и `mockup_frame + _img/_title/_cap/_pill`) обязаны находиться в **одном** `clickStep` и иметь **одинаковый `delay`**.
3. **animMotion Syntax & Packet Bounds Gate:**
   - `100%` `<p:animMotion>` имеют непустой `ptsTypes="AA"`, `origin="layout"`, `pathEditMode="relative"` и путь, оканчивающийся на `L 0 0 E`!
   - На S08 ни один пакет не смещается за границы диаграммы `s08_webrtc_stage_hd`, и стартовая точка `(tx - dx*W, ty - dy*H)` совпадает с `start` потока из `webrtc_coords.json` (допуск `<= 0.05"`).
4. **animScale Safety Gate:**
   - `100%` `<p:animScale>` имеют `zoomContents="1"`.
   - `0` текстовых фигур (`p:sp` с непустым текстом) с `<p:animScale>` (исключает дёрганье текста в WPS).
   - Для `presetClass="emph"` (`node_pulse`) обязательно `autoRev="1"`.
5. **Morph Continuity & Zero-Collision Gate:**
   - Только `{"!!logo_skill", "!!logo_up", "!!act_badge"}` в презентации; `0` дублей на слайде; `0` изолированных `!!` без смежного соседа; совпадение `prstGeom@prst` на стыках `N → N+1`.
   - `0` встречных X-коллизий `!!`-фигур на стыках `N → N+1` (проверка 15→16).
   - `0` любых анимаций (`entr`/`animMotion`/`animScale`/`set`) на `!!`-фигурах на S01–S16.
6. **Transition Parity & Click Budget Gate:**
   - `100%` совпадение `Fallback` в `SkillUp_Cinema_v2.pptx` и `<p:transition>` в `SkillUp_Cinema_v2_SafeCompat.pptx` (`fade`, `spd="med"` на S01/S16, `spd="fast"` на S02–S15, `0` `p14:dur`).
   - Ровно `1` `clickEffect` на каждом из 16 слайдов (бюджет `<= 1`), единый level-2 `withGroup` на шаг `mainSeq`, `100%` покрытие `bldLst` с `animBg="1"`, `0` дублей `entr` на одном `spid`.
