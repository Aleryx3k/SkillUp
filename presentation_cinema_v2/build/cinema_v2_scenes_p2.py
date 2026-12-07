"""
cinema_v2_scenes_p2.py
======================
Сцены 13–24 для SkillUp Cinema v2 (ГЭК Edition · 24 слайда, номера 13 / 24 – 24 / 24).
Весь нативный текст строго >= 12.0 pt, координаты x в [0.55", 12.783"], контент y_bottom <= 6.86".
Чистый автокаскад: 0 click_hint наложений, 0 off-canvas !!morph_*_out фигур.
"""

from __future__ import annotations

import json
from typing import Any, Dict, List, Optional, Tuple

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt

import cinema_v2_theme as ct
import cinema_v2_shapes as cs
import cinema_v2_morph_engine as morph
import cinema_v2_motion as motion


def _hex_to_rgb(hx: str) -> RGBColor:
    h = hx.lstrip("#")
    return RGBColor(int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def _resolve_coord_pt(val: Any, coords: Dict[str, Any]) -> Optional[Tuple[float, float]]:
    """Нормированная точка (x, y) из числа/словаря или имени узла в webrtc_coords.json."""
    if isinstance(val, (list, tuple)) and len(val) >= 2:
        return float(val[0]), float(val[1])
    if isinstance(val, dict):
        if "center" in val:
            return _resolve_coord_pt(val["center"], coords)
        if "x" in val and "y" in val:
            return float(val["x"]), float(val["y"])
    if isinstance(val, str) and val in coords:
        return _resolve_coord_pt(coords[val], coords)
    return None


def _build_webrtc_kinetics(slide: Any, stage_pic: Any) -> Tuple[List[Any], Optional[Any], Optional[Any]]:
    """Строит кинетику пакетов и пульсов поверх webrtc_stage_hd.png по webrtc_coords.json."""
    packet_items: List[Any] = []
    pulse_ring = None
    live_pulse = None

    coords_path = ct.HD_DIR / "webrtc_coords.json"
    if stage_pic is None or not coords_path.exists():
        return packet_items, pulse_ring, live_pulse

    try:
        coords: Dict[str, Any] = json.loads(coords_path.read_text(encoding="utf-8"))
    except Exception:
        return packet_items, pulse_ring, live_pulse

    pic_x = stage_pic.left / 914400.0
    pic_y = stage_pic.top / 914400.0
    pic_w = stage_pic.width / 914400.0
    pic_h = stage_pic.height / 914400.0

    hub_pt = _resolve_coord_pt(coords.get("hub_center") or coords.get("hub"), coords)
    if hub_pt is not None:
        hcx = pic_x + hub_pt[0] * pic_w
        hcy = pic_y + hub_pt[1] * pic_h
        diam_arr = coords.get("hub_ring_diam_norm")
        ring_d = float(diam_arr[0]) * pic_w if isinstance(diam_arr, (list, tuple)) and diam_arr else 0.10 * pic_w
        pulse_ring = slide.shapes.add_shape(
            MSO_SHAPE.OVAL,
            Inches(hcx - ring_d / 2.0), Inches(hcy - ring_d / 2.0),
            Inches(ring_d), Inches(ring_d),
        )
        pulse_ring.name = "s14_hub_pulse_ring"
        ct.disable_shadow(pulse_ring)
        pulse_ring.fill.background()
        pulse_ring.line.color.rgb = ct.LEMON
        pulse_ring.line.width = Pt(1.4)

    lx = pic_x + 0.0316 * pic_w
    ly = pic_y + 0.0702 * pic_h
    live_pulse = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(lx - 0.07), Inches(ly - 0.07), Inches(0.14), Inches(0.14))
    live_pulse.name = "s14_live_pulse"
    ct.disable_shadow(live_pulse)
    live_pulse.fill.background()
    live_pulse.line.color.rgb = ct.EMERALD_DARK
    live_pulse.line.width = Pt(1.2)

    streams = coords.get("streams")
    if isinstance(streams, dict) and streams:
        stream_idx = 0
        for s_key, s_data in streams.items():
            st_pt = _resolve_coord_pt(s_data.get("start"), coords)
            en_pt = _resolve_coord_pt(s_data.get("end"), coords)
            if st_pt is None or en_pt is None:
                continue
            sx, sy = pic_x + st_pt[0] * pic_w, pic_y + st_pt[1] * pic_h
            ex, ey = pic_x + en_pt[0] * pic_w, pic_y + en_pt[1] * pic_h
            pcol = _hex_to_rgb(s_data.get("color", "#60A5FA"))
            is_host = "host" in s_key
            base_delay = 360 if is_host else (640 + stream_idx * 70)
            n_pass = 3 if is_host else 2
            if not is_host:
                stream_idx += 1

            dx_n = (ex - sx) / ct.SLIDE_W
            dy_n = (ey - sy) / ct.SLIDE_H
            for p_idx in range(n_pass):
                dot = cs.add_packet_dot(
                    slide, ex, ey, size=0.10,
                    fill_color=pcol, border_color=ct.WHITE,
                    name=f"s14_pass_{s_key}_{p_idx+1}",
                )
                packet_items.append((dot, "packet_pass", base_delay + p_idx * 150, 480, (dx_n, dy_n)))

            for p_idx, samp in enumerate(s_data.get("samples", [])[:2]):
                sp = _resolve_coord_pt(samp, coords)
                if sp is None:
                    continue
                tx, ty = pic_x + sp[0] * pic_w, pic_y + sp[1] * pic_h
                dot = cs.add_packet_dot(
                    slide, tx, ty, size=0.10,
                    fill_color=pcol, border_color=ct.WHITE,
                    name=f"s14_pkt_{s_key}_{p_idx+1}",
                )
                packet_items.append((dot, "packet_flight", 1120 + p_idx * 110, 460, ((tx - sx) / ct.SLIDE_W, (ty - sy) / ct.SLIDE_H)))
    else:
        routes = coords.get("routes")
        if isinstance(routes, list):
            for idx, rt in enumerate(routes[:6]):
                if not isinstance(rt, dict):
                    continue
                st_pt = _resolve_coord_pt(rt.get("start") or rt.get("from"), coords)
                en_pt = _resolve_coord_pt(rt.get("end") or rt.get("to"), coords)
                if st_pt is None or en_pt is None:
                    continue
                sx, sy = pic_x + st_pt[0] * pic_w, pic_y + st_pt[1] * pic_h
                ex, ey = pic_x + en_pt[0] * pic_w, pic_y + en_pt[1] * pic_h
                pcol = _hex_to_rgb(rt.get("color", "#FFE45C" if idx else "#60A5FA"))
                dx_n = (ex - sx) / ct.SLIDE_W
                dy_n = (ey - sy) / ct.SLIDE_H
                for p_idx in range(2):
                    dot = cs.add_packet_dot(
                        slide, ex, ey, size=0.10,
                        fill_color=pcol, border_color=ct.WHITE,
                        name=f"s14_route_{idx+1}_{p_idx+1}",
                    )
                    packet_items.append((dot, "packet_pass", 380 + idx * 110 + p_idx * 160, 480, (dx_n, dy_n)))

    return packet_items, pulse_ring, live_pulse


# ==============================================================================
# СЦЕНА 13 (LIGHT, 13 / 24): БЛОК 02 — СЕРВЕРНЫЕ PDF-СЕРТИФИКАТЫ И QR-ВЕРИФИКАЦИЯ
# ==============================================================================

def build_slide_13(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_continuous_morph(slide, spd="fast", fallback="fade")

    _, hdr_title, _ = ct.add_header(
        slide, "02 · ПУТЬ СТУДЕНТА",
        "Серверные PDF-сертификаты и публичная QR-верификация", 13,
        dark=False, badge_bg=ct.EMERALD_SOFT, badge_fg=ct.EMERALD,
    )

    cert_card, cert_pic = cs.add_mockup_frame(
        slide, 0.55, 1.28, 5.65, 5.56,
        ct.HD_DIR / "cert_preview_hd.png",
        dark=False,
        caption="Реальный шаблон CertificatePdf (А4 альбомный, DejaVu Sans)",
        border_color=ct.LIGHT_BORDER,
        name="s13_cert_card",
    )

    specs = [
        (
            "Условие выпуска",
            "Выпуск по запросу студента из личного кабинета при достижении 100% прогресса по курсу.",
            ct.COBALT, "award",
        ),
        (
            "Идемпотентность в БД",
            "Уникальный индекс «студент + курс» исключает дубликаты при повторном клике; рендер PDF вынесен вне транзакции.",
            ct.EMERALD, "database",
        ),
        (
            "Безопасный рендеринг PDF",
            "Dompdf 3.0 с кириллицей DejaVu Sans, экранированием HTML и изолированным рендером без сетевых запросов.",
            ct.PINK_BADGE, "shield",
        ),
        (
            "Публичная QR-верификация",
            "Endroid QR кодирует ссылку на страницу проверки подлинности с криптостойким 16-символьным кодом.",
            ct.INDIGO, "check",
        ),
    ]
    spec_groups: List[List[Any]] = []
    for idx, (title, desc, col, ico) in enumerate(specs):
        sy = 1.28 + idx * (1.28 + 0.14)
        sc = cs.add_surface_card(slide, 6.42, sy, 6.36, 1.28, dark=False, accent_left=col, radius=0.06, name=f"s13_spec_{idx+1}")
        ib, ip = cs.add_icon_badge(slide, 6.64, sy + 0.22, 0.38, ico, col, name=f"s13_ico_{idx+1}")
        st = cs.add_textbox(slide, 7.16, sy + 0.12, 5.44, 0.34, title, pt=13.0, bold=True, color=ct.LIGHT_INK, name=f"s13_st_{idx+1}")
        sd = cs.add_textbox(slide, 7.16, sy + 0.48, 5.44, 0.74, desc, pt=12.0, color=ct.LIGHT_MUTED, line_spacing=1.15, name=f"s13_sd_{idx+1}")
        grp: List[Any] = [sc, ib]
        if ip is not None:
            grp.append(ip)
        grp.extend([st, sd])
        spec_groups.append(grp)

    slide.notes_slide.notes_text_frame.text = (
        "Завершаем блок пути студента выпуском серверного PDF-сертификата. При достижении 100% прогресса по курсу "
        "студент запрашивает сертификат из личного кабинета, и сервер формирует альбомный PDF формата А4 через CertificatePdf. "
        "Уникальный индекс «студент + курс» в базе данных гарантирует идемпотентность при повторных кликах: дубликаты не создаются, "
        "а сам рендер вынесен за пределы транзакции БД. Dompdf 3.0 со шрифтом DejaVu Sans поддерживает кириллицу и экранирует ввод, "
        "сетевые запросы отключены, а Endroid QR кодирует ссылку на публичную страницу проверки подлинности."
    )

    cert_group: List[Any] = [cert_card] + ([cert_pic] if cert_pic is not None else [])
    auto_items: List[Any] = [
        (hdr_title, "fly_right", 0, 280),
        (cert_group, "fade", 220, 420),
    ] + [(grp, "fly_left", 850 + i * 520, 400) for i, grp in enumerate(spec_groups)]

    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[])
    return slide


# ==============================================================================
# СЦЕНА 14 (DARK, 14 / 24): БЛОК 03 — ВСТРОЕННЫЕ WEBRTC-ВЕБИНАРЫ
# ==============================================================================

def build_slide_14(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=True)
    morph.apply_continuous_morph(slide, spd="fast", fallback="fade")

    _, hdr_title, _ = ct.add_header(
        slide, "03 · ИНТЕРАКТИВНЫЕ ТЕХНОЛОГИИ",
        "Встроенные WebRTC-вебинары: честная P2P-архитектура", 14,
        dark=True, badge_bg=ct.PINK_DARK_SOFT, badge_fg=ct.PINK_DARK,
    )

    stage_pic = cs.add_picture_fit(
        slide, ct.HD_DIR / "webrtc_stage_hd.png",
        0.55, 1.24, ct.CONTENT_W, 3.92,
        name="s14_webrtc_stage_hd",
    )

    packet_items, pulse_ring, live_pulse = _build_webrtc_kinetics(slide, stage_pic)

    kpis = cs.add_kpi_strip(slide, [
        {
            "val": "P2P + WS :5002",
            "title": "Честный медиастек",
            "desc": "Прямые P2P-потоки (720p/30fps) + JSON-сигналинг",
            "color": ct.PINK_DARK, "tag": "s14_kpi_1",
        },
        {
            "val": "РФ STUN + TURN",
            "title": "Прохождение NAT и запись",
            "desc": "Sipnet / Zadarma, свой TURN, локальная запись .webm",
            "color": ct.LEMON, "tag": "s14_kpi_2",
        },
        {
            "val": "0 ₽ / мес",
            "title": "Затрат на лицензии Zoom",
            "desc": "Без абонплаты; SFU (LiveKit/mediasoup) -> Q2",
            "color": ct.EMERALD_DARK, "tag": "s14_kpi_3",
        },
    ], y=5.30, h=1.54, dark=True, gap=0.22, morph_tags=False)

    slide.notes_slide.notes_text_frame.text = (
        "Переходим к третьему блоку — интерактивным технологиям. Встроенные вебинары работают на базе "
        "webinar-rtc.js и Workerman WS на порту 5002. Важно честно разделить роли: медиапоток передаётся напрямую "
        "по WebRTC P2P (RTCPeerConnection, камера до 720p и экран до 30 кадров в секунду), а сервер Workerman "
        "отвечает только за JSON-сигналинг SDP и ICE, присутствие и чат. Используются российские STUN-серверы "
        "Sipnet и Zadarma, опциональный TURN coturn и локальная запись .webm. Это даёт 0 рублей в месяц затрат "
        "на лицензии Zoom, а выделенный медиасервер SFU LiveKit или mediasoup вынесен в Q2."
    )

    auto_items: List[Any] = [(hdr_title, "fly_right", 0, 280)]
    if stage_pic is not None:
        auto_items.append((stage_pic, "zoom_pop", 200, 420))
    if pulse_ring is not None:
        auto_items.append((pulse_ring, "fade", 650, 220))
        auto_items.append((pulse_ring, "node_pulse", 850, 650, {"scale": 1.08, "repeat_count": 5000}))
    if live_pulse is not None:
        auto_items.append((live_pulse, "fade", 650, 220))
        auto_items.append((live_pulse, "node_pulse", 850, 650, {"scale": 1.25, "repeat_count": 5000}))
    auto_items.extend(packet_items)
    auto_items.extend([(k, "float_up", 950 + i * 580, 400) for i, k in enumerate(kpis)])

    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[])
    return slide


# ==============================================================================
# СЦЕНА 15 (LIGHT, 15 / 24): БЛОК 03 — ЧАТ ВЕБИНАРА, МОДЕРАЦИЯ И НАГРУЗОЧНЫЙ ПРОФИЛЬ
# ==============================================================================

def build_slide_15(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_continuous_morph(slide, spd="fast", fallback="fade")

    _, hdr_title, _ = ct.add_header(
        slide, "03 · ИНТЕРАКТИВНЫЕ ТЕХНОЛОГИИ",
        "Чат вебинара, модерация и нагрузочный профиль", 15,
        dark=False, badge_bg=ct.PINK_SOFT, badge_fg=ct.PINK_BADGE,
    )

    chat_frame_card, chat_pic = cs.add_mockup_frame(
        slide, 0.55, 1.28, 7.10, 4.28,
        ct.HD_DIR / "chat_webinar_hd.png",
        dark=False,
        top_title="Реальный экран вебинар-комнаты и чата",
        top_pill=("WS :5002 · ОНЛАЙН", ct.PINK_SOFT, ct.PINK_BADGE),
        border_color=ct.LIGHT_BORDER,
        name="s15_chat_frame",
    )

    lb_card = cs.add_surface_card(
        slide, 0.55, 5.70, 7.10, 1.14, dark=False,
        accent_left=ct.COBALT, radius=0.06, name="s15_live_bar",
    )
    lb_t = cs.add_textbox(
        slide, 0.78, 5.80, 6.66, 0.32,
        "Реальный интерфейс вебинара в Open Server",
        pt=13.0, bold=True, color=ct.LIGHT_INK, name="s15_lb_t",
    )
    lb_p1 = cs.add_pill(
        slide, 0.78, 6.24, 2.05, 0.40,
        "WebRTC · Онлайн", ct.EMERALD_SOFT, ct.EMERALD,
        pt=12.0, auto_w=False, name="s15_lb_p1",
    )
    lb_p2 = cs.add_pill(
        slide, 2.95, 6.24, 1.95, 0.40,
        "Чат WS :5002", ct.PINK_SOFT, ct.PINK_BADGE,
        pt=12.0, auto_w=False, name="s15_lb_p2",
    )
    lb_p3 = cs.add_pill(
        slide, 5.02, 6.24, 2.42, 0.40,
        "Запись и отчёт", ct.COBALT_SOFT, ct.COBALT,
        pt=12.0, auto_w=False, name="s15_lb_p3",
    )

    cards_data = [
        (
            "Антифлуд: 6 сообщ. / 10 с",
            "В WebinarHub действует лимит в памяти (7-е сообщение за 10 с блокируется). "
            "На HTTP API — AtomicThrottle (429).",
            ct.PINK_BADGE, "shield",
        ),
        (
            "Модерация и опросы",
            "Права ведущего: мут, бан, удаление сообщений, выдача слова в эфире. "
            "Живые опросы (3 варианта) по REST API.",
            ct.COBALT, "users",
        ),
        (
            "Профиль нагрузки (ChatBench)",
            "ChatBench проверяет хаб на 500 виртуальных сессиях. "
            "На Windows ~255 сокетов; на Linux снимается событийным циклом.",
            ct.EMERALD, "activity",
        ),
    ]
    card_groups: List[List[Any]] = []
    for idx, (title, desc, col, ico) in enumerate(cards_data):
        cy = 1.28 + idx * (1.74 + 0.16)
        c = cs.add_surface_card(slide, 7.85, cy, 4.93, 1.74, dark=False, accent_left=col, radius=0.06, name=f"s15_card_{idx+1}")
        ib, ip = cs.add_icon_badge(slide, 8.06, cy + 0.20, 0.38, ico, col, name=f"s15_ico_{idx+1}")
        t = cs.add_textbox(slide, 8.56, cy + 0.12, 4.06, 0.34, title, pt=13.0, bold=True, color=ct.LIGHT_INK, name=f"s15_t_{idx+1}")
        d = cs.add_textbox(slide, 8.56, cy + 0.48, 4.06, 1.18, desc, pt=12.0, color=ct.LIGHT_MUTED, line_spacing=1.14, name=f"s15_d_{idx+1}")
        grp: List[Any] = [c, ib]
        if ip:
            grp.append(ip)
        grp.extend([t, d])
        card_groups.append(grp)

    slide.notes_slide.notes_text_frame.text = (
        "На слайде представлен реальный экран вебинарной комнаты и чата в Open Server: слева — встроенный "
        "WebRTC-плеер в статусе подключения и управления эфиром, справа — чат вебинара в реальном времени "
        "на порту 5002 (WebinarHub). От флуда защищает лимит в памяти (6 сообщений за 10 секунд, 7-е блокируется), "
        "а на HTTP-маршрутах работает AtomicThrottle с кодом 429. Доступны модерация (мут, бан, удаление сообщений, "
        "выдача слова в эфире) и живые опросы через REST API. Профиль нагрузки проверен утилитой ChatBench на 500 виртуальных сессиях."
    )

    chat_group: List[Any] = [chat_frame_card] + ([chat_pic] if chat_pic is not None else [])
    auto_items: List[Any] = [
        (hdr_title, "fly_right", 0, 280),
        (chat_group, "fade", 200, 420),
        ([lb_card, lb_t, lb_p1, lb_p2, lb_p3], "float_up", 800, 380),
    ] + [(grp, "fly_left", 1350 + idx * 550, 400) for idx, grp in enumerate(card_groups)]

    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[])
    return slide


# ==============================================================================
# СЦЕНА 16 (DARK, 16 / 24): БЛОК 03 — QUIZENGINE И ЗАЩИЩЁННЫЙ УРОК HLS
# ==============================================================================

def build_slide_16(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=True)
    morph.apply_continuous_morph(slide, spd="fast", fallback="fade")

    _, hdr_title, _ = ct.add_header(
        slide, "03 · ИНТЕРАКТИВНЫЕ ТЕХНОЛОГИИ",
        "QuizEngine и защищённый урок HLS с водяным знаком", 16,
        dark=True, badge_bg=ct.PINK_DARK_SOFT, badge_fg=ct.PINK_DARK,
    )

    lesson_card, lesson_pic = cs.add_mockup_frame(
        slide, 0.55, 1.26, 6.45, 4.04,
        ct.ASSETS_DIR / "mockup_lesson.png",
        dark=True,
        top_title="Урок · Полный плеер HLS",
        top_pill=("ВОДЯНОЙ ЗНАК", ct.PINK_DARK_SOFT, ct.PINK_DARK),
        caption="Плеер HLS с водяным знаком студента и сайдбаром",
        border_color=ct.COBALT_DARK,
        name="s16_lesson_showcase",
    )
    loupe_pic = slide.shapes.add_picture(
        str(ct.HD_DIR / "watermark_loupe_hd.png"),
        Inches(2.74), Inches(2.82), width=Inches(3.10), height=Inches(1.44),
    )
    loupe_pic.name = "s16_watermark_loupe"

    quiz_card, quiz_pic = cs.add_mockup_frame(
        slide, 7.22, 1.26, 5.56, 4.04,
        ct.HD_DIR / "quiz_engine_hd.png",
        dark=True,
        top_title="QuizEngine · 4 типа",
        top_pill=("НА СЕРВЕРЕ", ct.EMERALD_DARK_SOFT, ct.EMERALD_DARK),
        caption="4 режима: выбор, множественный, пары, текст",
        border_color=ct.DARK_BORDER,
        name="s16_quiz_showcase",
    )

    anti_cheat = cs.add_surface_card(
        slide, 0.55, 5.42, ct.CONTENT_W, 1.42, dark=True,
        border_color=ct.EMERALD_DARK, border_pt=1.2, accent_left=ct.EMERALD_DARK,
        radius=0.06, name="s16_anticheat_card",
    )
    ac_t = cs.add_textbox(
        slide, 0.84, 5.52, 11.70, 0.34,
        "4 реальных типа проверки в QuizEngine и защита от читерства",
        pt=13.5, bold=True, color=ct.DARK_INK, name="s16_ac_title",
    )
    ac_d = cs.add_textbox(
        slide, 0.84, 5.90, 11.70, 0.86,
        "Одиночный и множественный выбор (строгое совпадение), сопоставление пар с защищёнными HMAC-ключами "
        "и открытый текстовый ответ (с очисткой пробелов и учётом регистра). Проверка идёт на сервере; XP защищено транзакцией MySQL.",
        pt=12.0, color=ct.DARK_MUTED, line_spacing=1.15, name="s16_ac_desc",
    )

    slide.notes_slide.notes_text_frame.text = (
        "На странице урока объединены два ключевых модуля: защищённый HLS-плеер и движок тестирования QuizEngine.php. "
        "На скриншоте реального интерфейса виден полный плеер с левым сайдбаром и динамическим клиентским водяным знаком "
        "с ФИО и почтой студента поверх видео. Справа показана схема четырёх реализованных типов вопросов: SINGLE_CHOICE, "
        "MULTIPLE_CHOICE, MATCHING с непрозрачными HMAC-идентификаторами пар и OPEN_ANSWER с нормализацией trim и флагом "
        "caseSensitive. Эталонные ответы не отдаются клиенту, а баллы и опыт XP фиксируются в транзакции MySQL."
    )

    lesson_group = [lesson_card] + ([lesson_pic] if lesson_pic else [])
    quiz_group = [quiz_card] + ([quiz_pic] if quiz_pic else [])
    auto_items = [
        (hdr_title, "fly_right", 0, 280),
        (lesson_group, "fade", 220, 400),
        (loupe_pic, "zoom_pop", 920, 440),
        (quiz_group, "float_up", 1650, 420),
        ([anti_cheat, ac_t, ac_d], "float_up", 2350, 400),
    ]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[])
    return slide


# ==============================================================================
# СЦЕНА 17 (LIGHT, 17 / 24): БЛОК 04 — ЗАЩИТА ДОСТУПА, АККАУНТОВ И OWASP
# ==============================================================================

def build_slide_17(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_continuous_morph(slide, spd="fast", fallback="fade")

    _, hdr_title, _ = ct.add_header(
        slide, "04 · НАДЁЖНОСТЬ И БЕЗОПАСНОСТЬ",
        "Защита доступа, аккаунтов и прикладной контур OWASP", 17,
        dark=False, badge_bg=ct.INDIGO_SOFT, badge_fg=ct.INDIGO,
    )

    sec_cards = [
        (
            "JWT BEARER + 2FA", ct.COBALT_SOFT, ct.COBALT, "key",
            "Аутентификация и сессии",
            "Токен JWT (HS256, 7 дн.) передаётся в заголовке запроса (не в cookie). "
            "2FA TOTP хранит секрет зашифрованным с одноразовым шагом входа; от брутфорса — AtomicThrottle (429).",
        ),
        (
            "4 POLICIES · RBAC", ct.EMERALD_SOFT, ct.EMERALD, "lock",
            "Ролевая модель и 126 маршрутов",
            "Роли STUDENT, TEACHER и ADMIN сверяются по базе данных на каждом запросе. "
            "4 политики Laravel (курсы, уроки, вебинары, задания) контролируют 126 маршрутов API.",
        ),
        (
            "OWASP A01 / A03 / A07 / A10", ct.PINK_SOFT, ct.PINK_BADGE, "shield",
            "Прикладной контур и апгрейд A06",
            "Закрыты A01 (политики доступа), A03 (параметризованный PDO, экранирование PDF), A07 (JWT/2FA/429), A10 (фильтр протоколов ffprobe). "
            "PHP 7.4 выбран под Open Server 5.4.3; апгрейд A06 — в Q1.",
        ),
        (
            "152-ФЗ · РФ СЕРВЕР", ct.INDIGO_SOFT, ct.INDIGO, "database",
            "Локализация ПДн и согласие",
            "MySQL, файлы и WebRTC/STUN размещаются на собственном сервере в РФ; публичные API не раскрывают ПДн, "
            "действия фиксируются в аудите. Явный чекбокс согласия по 152-ФЗ при регистрации добавляется в Q1.",
        ),
    ]

    card_groups: List[List[Any]] = []
    ico_rings: List[Any] = []
    for idx, (badge, pbg, pfg, ico, title, desc) in enumerate(sec_cards):
        col_i = idx % 2
        row_i = idx // 2
        sx = 0.55 + col_i * (5.98 + 0.27)
        sy = 1.28 + row_i * (2.68 + 0.18)
        sc = cs.add_surface_card(slide, sx, sy, 5.98, 2.68, dark=False, accent_left=pfg, radius=0.07, name=f"s17_sec_{idx+1}")
        sp = cs.add_pill(slide, sx + 0.26, sy + 0.18, 2.10, 0.34, badge, pbg, pfg, pt=12.0, name=f"s17_sp_{idx+1}")
        ib, ip = cs.add_icon_badge(slide, sx + 5.26, sy + 0.16, 0.42, ico, pfg, name=f"s17_ico_{idx+1}")

        ring = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(sx + 5.21), Inches(sy + 0.11), Inches(0.52), Inches(0.52))
        ring.name = f"s17_ring_{idx+1}"
        ct.disable_shadow(ring)
        ring.fill.background()
        ring.line.color.rgb = pfg
        ring.line.width = Pt(1.2)
        ico_rings.append(ring)

        st = cs.add_textbox(slide, sx + 0.26, sy + 0.64, 5.44, 0.34, title, pt=14.0, bold=True, color=ct.LIGHT_INK, name=f"s17_st_{idx+1}")
        sd = cs.add_textbox(slide, sx + 0.26, sy + 1.04, 5.44, 1.50, desc, pt=12.0, color=ct.LIGHT_MUTED, line_spacing=1.18, name=f"s17_sd_{idx+1}")
        grp: List[Any] = [sc, sp, ib]
        if ip:
            grp.append(ip)
        grp.extend([st, sd])
        card_groups.append(grp)

    slide.notes_slide.notes_text_frame.text = (
        "Открываем четвёртый блок — надёжность и безопасность. Авторизация построена на JwtAuthenticate: токен HS256 "
        "со сроком жизни 7 дней передаётся в заголовке Authorization: Bearer и проверяется middleware jwt, а роль "
        "сверяется по БД на каждом запросе. 2FA TOTP шифрует секрет через APP_KEY с токеном pending2fa, от перебора "
        "защищает AtomicThrottle с кодом 429. Закрыты прикладные категории OWASP A01, A03, A07 и A10; выбор PHP 7.4 "
        "обоснован учебным стендом Open Server 5.4.3, а апгрейд A06 до PHP 8.2 и чекбокс согласия 152-ФЗ при регистрации запланированы на Q1."
    )

    auto_items: List[Any] = [(hdr_title, "fly_right", 0, 280)] + [
        (grp, "float_up", 220 + i * 580, 400) for i, grp in enumerate(card_groups)
    ]
    for i, r in enumerate(ico_rings):
        auto_items.append((r, "fade", 520 + i * 580, 220))
        auto_items.append((r, "node_pulse", 720 + i * 580, 680, {"scale": 1.14, "repeat_count": 3000}))

    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[])
    return slide


# ==============================================================================
# СЦЕНА 18 (DARK, 18 / 24): БЛОК 04 — МЕДИАКОНВЕЙЕР HLS AES-128, WATERMARK И WHISPER
# ==============================================================================

def build_slide_18(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=True)
    morph.apply_continuous_morph(slide, spd="fast", fallback="fade")

    _, hdr_title, _ = ct.add_header(
        slide, "04 · НАДЁЖНОСТЬ И БЕЗОПАСНОСТЬ",
        "Медиаконвейер HLS AES-128, водяной знак и Whisper AI", 18,
        dark=True, badge_bg=ct.INDIGO_DARK_SOFT, badge_fg=ct.INDIGO_DARK,
    )

    pipe_pic = cs.add_picture_fit(
        slide, ct.HD_DIR / "media_pipeline_hd.png",
        0.55, 1.24, ct.CONTENT_W, 1.86, name="s18_pipeline_hd",
    )

    pipe_kinetics: List[Any] = []
    if pipe_pic is not None:
        px = pipe_pic.left / 914400.0
        py = pipe_pic.top / 914400.0
        pw = pipe_pic.width / 914400.0
        ph = pipe_pic.height / 914400.0

        arrows = [
            (0.234, 0.2475, 0.50, ct.COBALT_LIGHT_TXT, "a1"),
            (0.486, 0.5000, 0.50, ct.INDIGO_DARK, "a2"),
            (0.739, 0.7525, 0.50, ct.PINK_DARK, "a3"),
        ]
        for idx, (x0_n, mx_n, y_n, col, tag) in enumerate(arrows):
            sx = px + x0_n * pw
            mx = px + mx_n * pw
            cy = py + y_n * ph
            dx_n = (mx - sx) / ct.SLIDE_W
            dot_c = cs.add_packet_dot(slide, mx, cy, size=0.10, fill_color=col, border_color=ct.WHITE, name=f"s18_pkt_{tag}")
            pipe_kinetics.append((dot_c, "packet_flight", 420 + idx * 180, 420, (dx_n, 0.0)))

    steps_det = [
        (
            "1. Инспекция ffprobe и откат",
            "VideoPipeline проверяет видеофайл через ffprobe с белым списком локальных протоколов против SSRF. "
            "Без FFmpeg срабатывает мягкий откат на исходное видео.",
            ct.COBALT_LIGHT_TXT, "terminal",
        ),
        (
            "2. Нарезка HLS AES-128-CBC",
            "Фоновая очередь нарезает ролик на .ts-сегменты и шифрует AES-128-CBC; "
            "ключ из базы выдаётся по HMAC-подписи на 300 секунд.",
            ct.INDIGO_DARK, "lock",
        ),
        (
            "3. Динамический водяной знак",
            "React-плеер выводит клиентский водяной знак (ФИО · email) поверх видео. "
            "Честная роль: защита от бытового копирования и прямых ссылок (не Widevine DRM).",
            ct.PINK_DARK, "shield",
        ),
        (
            "4. Локальный Whisper + фоллбэк .vtt",
            "Фоновая задача запускает локальную утилиту Whisper на сервере; "
            "при её отсутствии доступна ручная загрузка субтитров .vtt.",
            ct.EMERALD_DARK, "mic",
        ),
    ]

    det_groups: List[List[Any]] = []
    for i, (st, sd, col, ico) in enumerate(steps_det):
        ci = i % 2
        ri = i // 2
        bx = 0.55 + ci * (5.98 + 0.27)
        by = 3.24 + ri * (1.72 + 0.16)
        bc = cs.add_surface_card(slide, bx, by, 5.98, 1.72, dark=True, accent_left=col, radius=0.06, name=f"s18_sb_{i+1}")
        ib, ip = cs.add_icon_badge(slide, bx + 0.22, by + 0.16, 0.36, ico, col, ink_icon=(col == ct.LEMON), name=f"s18_ico_{i+1}")
        bt = cs.add_textbox(slide, bx + 0.70, by + 0.14, 5.06, 0.34, st, pt=13.0, bold=True, color=col, name=f"s18_st_{i+1}")
        bd = cs.add_textbox(slide, bx + 0.22, by + 0.54, 5.54, 1.08, sd, pt=12.0, color=ct.DARK_MUTED, line_spacing=1.15, name=f"s18_sd_{i+1}")
        grp: List[Any] = [bc, ib]
        if ip:
            grp.append(ip)
        grp.extend([bt, bd])
        det_groups.append(grp)

    slide.notes_slide.notes_text_frame.text = (
        "Защита видеоконтента в VideoPipeline.php выстроена в четыре шага без скрытых оговорок. Сначала ffprobe "
        "с белым списком протоколов -protocol_whitelist file инспектирует файл и защищает от SSRF, а без ffmpeg "
        "платформа мягко откатывается на mode=original. Далее ProcessVideo нарезает HLS и шифрует сегменты AES-128-CBC "
        "с ключом на 300 секунд. Поверх плеера выводится клиентский динамический водяной знак студента против бытового "
        "копирования, а GenerateSubtitles запускает внешний CLI whisper с фоллбэком на ручную загрузку субтитров .vtt."
    )

    auto_items: List[Any] = [(hdr_title, "fly_right", 0, 280)]
    if pipe_pic:
        auto_items.append((pipe_pic, "zoom_pop", 200, 420))
    auto_items.extend(pipe_kinetics)
    auto_items.extend([(grp, "float_up", 850 + i * 550, 400) for i, grp in enumerate(det_groups)])

    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[])
    return slide


# ==============================================================================
# СЦЕНА 19 (LIGHT, 19 / 24): БЛОК 04 — ZERO TRUST ФАЙЛОВОЕ ХРАНИЛИЩЕ
# ==============================================================================

def build_slide_19(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_continuous_morph(slide, spd="fast", fallback="fade")

    _, hdr_title, _ = ct.add_header(
        slide, "04 · НАДЁЖНОСТЬ И БЕЗОПАСНОСТЬ",
        "Zero Trust файловое хранилище (FileStorage)", 19,
        dark=False, badge_bg=ct.INDIGO_SOFT, badge_fg=ct.INDIGO,
    )

    rules = [
        (
            "РАСШИРЕНИЯ И КОНФИГИ", "Блокировка опасных форматов",
            "Запрещены исполняемые файлы (.php, .phtml, .phar, .exe, .sh), двойные расширения (shell.php.jpg) и конфиги (.htaccess, .user.ini, web.config).",
            ct.PINK_BADGE, ct.PINK_SOFT, "shield",
        ),
        (
            "MAGIC BYTES · 512 Б", "Инспекция первых 512 байт",
            "Сервер не доверяет клиентскому MIME-типу: анализирует сигнатуры PHP-тегов, ELF, PE (MZ), shebang (#!) и PHAR в заголовке файла.",
            ct.COBALT, ct.COBALT_SOFT, "file-check",
        ),
        (
            "ИЗОЛЯЦИЯ ХРАНИЛИЩА", "Вне публичной папки и переход на S3",
            "Файлы переименовываются на сервере и лежат вне публичного каталога на локальном диске (PHP 7.4). Подключение S3 — после апгрейда PHP 8.2 в Q1.",
            ct.INDIGO, ct.INDIGO_SOFT, "lock",
        ),
        (
            "HMAC-ССЫЛКИ · TTL 3 Ч", "Временная выдача материалов",
            "Скачивание учебных материалов и домашних заданий выполняется строго по подписанным HMAC-ссылкам со сроком действия 3 часа.",
            ct.EMERALD, ct.EMERALD_SOFT, "key",
        ),
    ]
    rule_groups: List[List[Any]] = []
    for idx, (badge, title, desc, col, pbg, ico) in enumerate(rules):
        ci = idx % 2
        ri = idx // 2
        rx = 0.55 + ci * (5.98 + 0.27)
        ry = 1.28 + ri * (2.14 + 0.18)
        rc = cs.add_surface_card(slide, rx, ry, 5.98, 2.14, dark=False, accent_left=col, radius=0.06, name=f"s19_rule_{idx+1}")
        rp = cs.add_pill(slide, rx + 0.24, ry + 0.16, 2.10, 0.34, badge, pbg, col, pt=12.0, name=f"s19_rp_{idx+1}")
        ib, ip = cs.add_icon_badge(slide, rx + 5.34, ry + 0.14, 0.38, ico, col, name=f"s19_ico_{idx+1}")
        rt = cs.add_textbox(slide, rx + 0.24, ry + 0.62, 5.46, 0.34, title, pt=14.0, bold=True, color=ct.LIGHT_INK, name=f"s19_rt_{idx+1}")
        rd = cs.add_textbox(slide, rx + 0.24, ry + 1.02, 5.46, 0.98, desc, pt=12.0, color=ct.LIGHT_MUTED, line_spacing=1.18, name=f"s19_rd_{idx+1}")
        grp: List[Any] = [rc, rp, ib]
        if ip:
            grp.append(ip)
        grp.extend([rt, rd])
        rule_groups.append(grp)

    zt_bg = cs.add_surface_card(slide, 0.55, 5.92, ct.CONTENT_W, 0.92, dark=False, fill_color=ct.LIGHT_CARD, border_color=ct.LIGHT_BORDER, radius=0.07, name="s19_zt_bg")
    n_cli = cs.add_pill(slide, 0.80, 6.20, 2.50, 0.36, "Файл от клиента", ct.LIGHT_SOFT, ct.LIGHT_INK, pt=12.0, auto_w=False, border_color=ct.LIGHT_BORDER, name="s19_n_cli")
    n_shd = cs.add_pill(slide, 4.72, 6.18, 3.80, 0.40, "ЩИТ · Фильтры + Magic Bytes 512 Б", ct.COBALT, ct.WHITE, pt=12.0, auto_w=False, name="s19_n_shd")
    n_sto = cs.add_pill(slide, 9.72, 6.20, 2.82, 0.36, "Закрытый диск (S3 -> Q1)", ct.EMERALD_SOFT, ct.EMERALD, pt=12.0, auto_w=False, border_color=ct.EMERALD, name="s19_n_sto")

    bad_dot = cs.add_packet_dot(slide, 4.68, 6.38, size=0.12, fill_color=ct.DANGER, border_color=ct.WHITE, name="s19_pkt_bad")
    dx_bad = (4.68 - 3.32) / ct.SLIDE_W
    ok_dot = cs.add_packet_dot(slide, 9.68, 6.38, size=0.12, fill_color=ct.EMERALD, border_color=ct.WHITE, name="s19_pkt_ok")
    dx_ok = (9.68 - 8.54) / ct.SLIDE_W

    slide.notes_slide.notes_text_frame.text = (
        "Загрузка пользовательских файлов реализована по принципу Zero Trust в классе FileStorage.php. Система блокирует "
        "опасные и двойные расширения, а также серверные конфиги вроде .htaccess, .user.ini и web.config. Затем инспектируются "
        "первые 512 байт Magic Bytes на сигнатуры PHP, ELF, PE MZ, shebang и PHAR. Безопасные файлы переименовываются, "
        "изолируются вне папки public/ на локальном диске skillup под PHP 7.4 и выдаются только по HMAC-ссылкам с TTL 3 часа; "
        "драйвер S3 включается после перехода на PHP 8.2 в первом квартале."
    )

    auto_items = [
        (hdr_title, "fly_right", 0, 280),
        ([zt_bg, n_cli, n_shd, n_sto], "fade", 2450, 380),
        (bad_dot, "packet_pass", 2750, 500, (dx_bad, 0.0)),
        (ok_dot, "packet_pass", 3200, 480, (dx_ok, 0.0)),
    ] + [(grp, "float_up", 220 + i * 550, 400) for i, grp in enumerate(rule_groups)]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[])
    return slide


# ==============================================================================
# СЦЕНА 20 (DARK, 20 / 24): БЛОК 04 — КОНТРОЛЬ КАЧЕСТВА: 52 ТЕСТА, PHPSTAN L5 И CI
# ==============================================================================

def build_slide_20(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=True)
    morph.apply_continuous_morph(slide, spd="fast", fallback="fade")

    _, hdr_title, _ = ct.add_header(
        slide, "04 · НАДЁЖНОСТЬ И БЕЗОПАСНОСТЬ",
        "Контроль качества: 52 автотеста PHPUnit, PHPStan L5 и CI", 20,
        dark=True, badge_bg=ct.INDIGO_DARK_SOFT, badge_fg=ct.INDIGO_DARK,
    )

    ci_pic = cs.add_picture_fit(
        slide, ct.HD_DIR / "ci_quality_hd.png",
        0.55, 1.24, ct.CONTENT_W, 3.50, name="s20_ci_hd",
    )

    cards = [
        (
            "52 теста PHPUnit (11 файлов)",
            "22 Feature (API, RBAC, сертификаты) и 30 Unit (QuizEngine, FileStorage, WebinarHub).",
            ct.INDIGO_DARK, "check",
        ),
        (
            "GitHub Actions CI",
            "Автозапуск на PHP 7.4 при каждом обновлении ветки: проверка синтаксиса, прогон 52 тестов PHPUnit и статический анализ PHPStan Level 5.",
            ct.COBALT_LIGHT_TXT, "terminal",
        ),
        (
            "Ручные утилиты вне CI",
            "Отдельная диагностика разработчика: утилита сверки схемы БД (миграции vs MySQL) и нагрузочный тест чата ChatBench.",
            ct.EMERALD_DARK, "database",
        ),
    ]

    card_groups: List[List[Any]] = []
    cw = (ct.CONTENT_W - 2 * 0.22) / 3.0
    for idx, (tit, desc, col, ico) in enumerate(cards):
        cx = 0.55 + idx * (cw + 0.22)
        c = cs.add_surface_card(slide, cx, 4.88, cw, 1.96, dark=True, accent_top=col, radius=0.06, name=f"s20_c_{idx+1}")
        ib, ip = cs.add_icon_badge(slide, cx + 0.18, 5.06, 0.36, ico, col, name=f"s20_ico_{idx+1}")
        ct_b = cs.add_textbox(slide, cx + 0.64, 5.06, cw - 0.80, 0.44, tit, pt=12.5, bold=True, color=col, name=f"s20_t_{idx+1}")
        cd_b = cs.add_textbox(slide, cx + 0.18, 5.56, cw - 0.36, 1.18, desc, pt=12.0, color=ct.DARK_MUTED, line_spacing=1.15, name=f"s20_d_{idx+1}")
        grp: List[Any] = [c, ib]
        if ip:
            grp.append(ip)
        grp.extend([ct_b, cd_b])
        card_groups.append(grp)

    slide.notes_slide.notes_text_frame.text = (
        "Инженерное качество проекта проверяется многоуровневым конвейером. В файле .github/workflows/ci.yml "
        "на целевой версии PHP 7.4 автоматически выполняются проверка синтаксиса php -l, 52 автотеста PHPUnit "
        "в 11 файлах (из них 22 Feature-теста и 30 Unit-тестов) и статический анализ PHPStan Level 5 без подавления "
        "ключевых проверок. При этом диагностические команды Artisan — skillup:schema-diff для контроля дрейфа "
        "таблиц и skillup:chat-bench для проверки логики веб-сокетов — честно выделены как ручные CLI-утилиты вне CI."
    )

    auto_items: List[Any] = [(hdr_title, "fly_right", 0, 280)]
    if ci_pic is not None:
        auto_items.append((ci_pic, "zoom_pop", 220, 420))
    auto_items.extend([(grp, "float_up", 900 + i * 580, 400) for i, grp in enumerate(card_groups)])

    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[])
    return slide


# ==============================================================================
# СЦЕНА 21 (LIGHT, 21 / 24): БЛОК 05 — ОЦЕНКА ЭКОНОМИЧЕСКОГО ЭФФЕКТА TCO / ROI
# ==============================================================================

def build_slide_21(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_continuous_morph(slide, spd="fast", fallback="fade")

    _, hdr_title, _ = ct.add_header(
        slide, "05 · ОКУПАЕМОСТЬ И РАЗВИТИЕ",
        "Оценка экономического эффекта внедрения (TCO / ROI)", 21,
        dark=False, badge_bg=ct.LEMON, badge_fg=ct.LEMON_INK,
    )

    tco_card, tco_pic = cs.add_mockup_frame(
        slide, 0.55, 1.24, 5.98, 3.18,
        ct.HD_DIR / "chart_tco_light.png",
        dark=False, border_color=ct.LIGHT_BORDER, name="s21_tco_card",
    )
    pay_card, pay_pic = cs.add_mockup_frame(
        slide, 6.80, 1.24, 5.98, 3.18,
        ct.HD_DIR / "chart_payback_light.png",
        dark=False, border_color=ct.LIGHT_BORDER, name="s21_pay_card",
    )

    kpis = cs.add_kpi_strip(slide, [
        {
            "val": "350 тыс. ₽",
            "title": "CAPEX внедрения (разово)",
            "desc": "Внедрение 120 + старт 130 + перенос 100",
            "color": ct.COBALT, "tag": "s21_kpi_1",
        },
        {
            "val": "135 / 250 тыс.",
            "title": "OPEX в год (Базовый / SLA)",
            "desc": "VPS, админ/SLA, TURN; SSL = 0 ₽",
            "color": ct.EMERALD, "tag": "s21_kpi_2",
        },
        {
            "val": "6,7–8,2 мес.",
            "title": "Окупаемость vs SaaS 760к",
            "desc": "Эффект M24: +900к (Баз.) / +670к (SLA)",
            "color": ct.LEMON_INK, "tag": "s21_kpi_3",
        },
    ], y=4.52, h=1.40, dark=False, gap=0.22, morph_tags=False)

    note_card = cs.add_surface_card(
        slide, 0.55, 6.00, ct.CONTENT_W, 0.84, dark=False,
        fill_color=ct.LIGHT_SOFT, border_color=ct.LIGHT_BORDER, radius=0.06, name="s21_note_card",
    )
    note_txt = cs.add_textbox(
        slide, 0.76, 6.08, 11.82, 0.72,
        "Допущения (150–300 студентов, РФ): SaaS = 760 тыс. ₽/год (GetCourse 360к + Zoom 240к + Видео 160к). "
        "Базовый = 135 тыс./год (VPS 72к + админ 48к + TURN/бэкапы 15к); SLA = 250 тыс./год (VPS 100к + аутсорс 120к + TURN 30к). Let's Encrypt SSL = 0 ₽.",
        pt=12.0, color=ct.LIGHT_INK, line_spacing=1.14, name="s21_footnote",
    )

    slide.notes_slide.notes_text_frame.text = (
        "Открываем заключительный блок оценкой экономической эффективности для учебного центра на 150–300 активных "
        "студентов. Годовой SaaS-стек обходится примерно в 760 тысяч рублей: платформа, Zoom и видеохостинг. Разовый "
        "CAPEX внедрения SkillUp составляет 350 тысяч: развёртывание 120, настройка и брендирование 130, миграция курсов 100 тысяч. "
        "Мы закладываем два честных сценария OPEX: базовый 135 тысяч в год со штатным админом и SLA 250 тысяч с внешним "
        "аутсорсом; SSL-сертификаты Let's Encrypt бесплатны (0 рублей). Окупаемость наступает через 6,7–8,2 месяца, "
        "давая +900 или +670 тысяч рублей чистого эффекта к концу второго года."
    )

    tco_group = [tco_card] + ([tco_pic] if tco_pic else [])
    pay_group = [pay_card] + ([pay_pic] if pay_pic else [])
    auto_items: List[Any] = [
        (hdr_title, "fly_right", 0, 280),
        (tco_group, "fade", 220, 420),
        (pay_group, "fade", 900, 420),
    ] + [(k, "float_up", 1550 + i * 480, 380) for i, k in enumerate(kpis)] + [
        ([note_card, note_txt], "fade", 2950, 360),
    ]

    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[])
    return slide


# ==============================================================================
# СЦЕНА 22 (DARK, 22 / 24): БЛОК 05 — ДОРОЖНАЯ КАРТА РАЗВИТИЯ Q1–Q4
# ==============================================================================

def build_slide_22(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=True)
    morph.apply_continuous_morph(slide, spd="fast", fallback="fade")

    _, hdr_title, _ = ct.add_header(
        slide, "05 · ОКУПАЕМОСТЬ И РАЗВИТИЕ",
        "Дорожная карта развития платформы (Q1–Q4 · 1–18 мес.)", 22,
        dark=True, badge_bg=ct.LEMON, badge_fg=ct.LEMON_INK,
    )

    gantt_pic = cs.add_picture_fit(
        slide, ct.HD_DIR / "roadmap_gantt_hd.png",
        0.55, 1.24, ct.CONTENT_W, 3.86, name="s22_gantt_hd",
    )

    quarters = [
        ("Q1 · 1–3 МЕС", ct.COBALT_LIGHT_TXT, "PHP 8.2 / Laravel 11 + S3, ЮKassa/СБП (54-ФЗ), чекбокс 152-ФЗ."),
        ("Q2 · 4–6 МЕС", ct.EMERALD_DARK, "Медиа-SFU LiveKit/mediasoup (500+), ABR, PostgreSQL 16 / Redis 7."),
        ("Q3 · 7–12 МЕС", ct.PINK_DARK, "Офлайн-PWA, мобильный UX, аналитика и редактор уроков."),
        ("Q4 · 13–18 МЕС", ct.LEMON, "Локальная LLM в GPU-контуре по транскриптам Whisper."),
    ]
    q_groups: List[List[Any]] = []
    qw = (ct.CONTENT_W - 3 * 0.16) / 4.0
    for idx, (qtag, qcol, qdesc) in enumerate(quarters):
        qx = 0.55 + idx * (qw + 0.16)
        qc = cs.add_surface_card(slide, qx, 5.22, qw, 1.62, dark=True, accent_top=qcol, radius=0.06, name=f"s22_q_{idx+1}")
        qt = cs.add_textbox(slide, qx + 0.16, 5.34, qw - 0.32, 0.34, qtag, pt=13.0, bold=True, color=qcol, name=f"s22_qt_{idx+1}")
        qd = cs.add_textbox(slide, qx + 0.16, 5.72, qw - 0.32, 1.04, qdesc, pt=12.0, color=ct.DARK_MUTED, line_spacing=1.14, name=f"s22_qd_{idx+1}")
        q_groups.append([qc, qt, qd])

    slide.notes_slide.notes_text_frame.text = (
        "На дорожной карте на 18 месяцев чётко разделены готовый релиз и последующие этапы развития. В первом "
        "квартале выполняется апгрейд рантайма до PHP 8.2 и Laravel 11 (закрытие OWASP A06), включается S3-хранилище, "
        "интеграция оплат ЮKassa/СБП по 54-ФЗ и явный чекбокс согласия 152-ФЗ при регистрации. Во втором квартале "
        "подключается выделенный медиа-SFU LiveKit или mediasoup с адаптивным битрейтом, а также PostgreSQL 16 и Redis 7. "
        "В третьем — офлайн-PWA и расширенная аналитика, а в четвёртом — локальная LLM в изолированном GPU-контуре по транскриптам Whisper."
    )

    auto_items: List[Any] = [(hdr_title, "fly_right", 0, 280)]
    if gantt_pic is not None:
        auto_items.append((gantt_pic, "zoom_pop", 220, 420))
    auto_items.extend([(grp, "float_up", 900 + i * 500, 400) for i, grp in enumerate(q_groups)])

    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[])
    return slide


# ==============================================================================
# СЦЕНА 23 (LIGHT, 23 / 24): БЛОК 05 — РАЗВЁРТЫВАНИЕ НА OPEN SERVER 5.4.3
# ==============================================================================

def build_slide_23(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=False)
    morph.apply_continuous_morph(slide, spd="fast", fallback="fade")

    _, hdr_title, _ = ct.add_header(
        slide, "05 · ОКУПАЕМОСТЬ И РАЗВИТИЕ",
        "Развёртывание на Open Server 5.4.3 и воспроизводимость", 23,
        dark=False, badge_bg=ct.LEMON, badge_fg=ct.LEMON_INK,
    )

    deploy_cards = [
        (
            "1. Первичная настройка", ct.COBALT_SOFT, ct.COBALT, "terminal",
            "Автоустановка под Open Server 5.4.3",
            "Скрипт setup.cmd проверяет PHP 7.4 и 12 расширений, генерирует секретные ключи, создаёт базу MySQL и опционально загружает демо-данные.",
        ),
        (
            "2. Схема и дамп MySQL", ct.EMERALD_SOFT, ct.EMERALD, "database",
            "Воспроизводимая схема MySQL 5.7+ / 8.0",
            "Готовый SQL-дамп (42 таблицы со служебной) и 39 миграций Laravel для 41 доменной таблицы; повторный запуск настройки безопасен.",
        ),
        (
            "3. Сервер чата и вебинаров", ct.PINK_SOFT, ct.PINK_BADGE, "activity",
            "Отдельный процесс Workerman WS :5002",
            "Скрипт start-chat.cmd поднимает отдельный процесс Workerman WS на порту 5002 для чата вебинаров, присутствия и WebRTC-сигналинга.",
        ),
        (
            "4. Фоновая очередь задач", ct.INDIGO_SOFT, ct.INDIGO, "cpu",
            "Фоновый обработчик очереди",
            "Скрипт start-worker.cmd запускает обработчик очереди для нарезки видео HLS AES-128, субтитров Whisper и рассылки уведомлений.",
        ),
    ]

    d_groups: List[List[Any]] = []
    for idx, (badge, pbg, pfg, ico, title, desc) in enumerate(deploy_cards):
        ci = idx % 2
        ri = idx // 2
        dx = 0.55 + ci * (5.98 + 0.27)
        dy = 1.26 + ri * (1.82 + 0.14)
        dc = cs.add_surface_card(slide, dx, dy, 5.98, 1.82, dark=False, accent_left=pfg, radius=0.06, name=f"s23_dc_{idx+1}")
        dp = cs.add_pill(slide, dx + 0.24, dy + 0.14, 2.10, 0.34, badge, pbg, pfg, pt=12.0, name=f"s23_dp_{idx+1}")
        ib, ip = cs.add_icon_badge(slide, dx + 5.34, dy + 0.12, 0.38, ico, pfg, name=f"s23_ico_{idx+1}")
        dt = cs.add_textbox(slide, dx + 0.24, dy + 0.52, 5.48, 0.34, title, pt=13.5, bold=True, color=ct.LIGHT_INK, name=f"s23_dt_{idx+1}")
        dd = cs.add_textbox(slide, dx + 0.24, dy + 0.86, 5.48, 0.90, desc, pt=12.0, color=ct.LIGHT_MUTED, line_spacing=1.14, name=f"s23_dd_{idx+1}")
        grp: List[Any] = [dc, dp, ib]
        if ip:
            grp.append(ip)
        grp.extend([dt, dd])
        d_groups.append(grp)

    arch_card = cs.add_surface_card(
        slide, 0.55, 5.18, ct.CONTENT_W, 1.66, dark=False,
        fill_color=ct.COBALT_SOFT, border_color=ct.COBALT, border_pt=1.1,
        accent_left=ct.COBALT, radius=0.07, name="s23_bundle_card",
    )
    arch_t = cs.add_textbox(
        slide, 0.84, 5.30, 11.70, 0.34,
        "Автономность стенда без Node.js и две сборки фронтенда",
        pt=13.5, bold=True, color=ct.LIGHT_INK, name="s23_bundle_title",
    )
    arch_b = cs.add_bullet_list(
        slide, 0.84, 5.68, 11.70, 1.08,
        [
            "Скомпилированный клиент React 18 SPA уже включён в поставку: на Open Server не требуется установка Node.js и Composer.",
            "Отдельная 5-страничная промо-витрина вынесена в независимую статическую сборку и не связана с рабочим кабинетом LMS.",
        ],
        dark=False, pt=12.0, bullet_color=ct.COBALT, space_after_pt=4.0, name="s23_bundle_bul",
    )

    slide.notes_slide.notes_text_frame.text = (
        "Проект полностью воспроизводим на учебном стенде Open Server Panel 5.4.3 с модулями PHP 7.4 и MySQL 5.7+ без "
        "установки Node.js или Composer. Скрипт setup.cmd проверяет двенадцать расширений PHP, создаёт .env со случайными "
        "ключами, разворачивает таблицы из миграций или готового дампа database/skillup.sql и при необходимости загружает "
        "демо-данные. Отдельные окна start-chat.cmd и start-worker.cmd запускают WebSocket-хаб на порту 5002 и обработчик "
        "фоновой очереди. Скомпилированный бандл LMS лежит в skillup2/public/assets/, а папка spa/ выделена под промо-витрину."
    )

    auto_items: List[Any] = [(hdr_title, "fly_right", 0, 280)] + [
        (grp, "float_up", 220 + i * 580, 400) for i, grp in enumerate(d_groups)
    ] + [
        ([arch_card, arch_t, arch_b], "float_up", 2000, 400),
    ]

    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[])
    return slide


# ==============================================================================
# СЦЕНА 24 (DARK, 24 / 24): ИТОГИ ЗАЩИТЫ ПРОЕКТА И ГОТОВНОСТЬ К ВОПРОСАМ ГЭК
# ==============================================================================

def build_slide_24(prs: Presentation) -> Any:
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    ct.apply_slide_background(slide, dark=True)
    morph.apply_continuous_morph(slide, spd="med", fallback="fade")

    # Возврат логотипа влево (без !!act_badge во избежание встречной X-коллизии при Morph 23 -> 24)
    ct.add_brand_logo(slide, x=0.55, y=0.34, dark=True, morph=True, scale=1.25, align_left=True)

    act_badge = cs.add_pill(
        slide, 9.72, 0.36, 3.06, 0.36,
        "ИТОГИ ЗАЩИТЫ ПРОЕКТА",
        ct.COBALT_DARK_SOFT, ct.COBALT_LIGHT_TXT, pt=12.0, auto_w=False, name="s24_act_badge",
    )

    tb_title = slide.shapes.add_textbox(Inches(0.55), Inches(0.80), Inches(12.23), Inches(0.98))
    tb_title.name = "s24_hero_title"
    tf = tb_title.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Inches(0)
    for idx, (txt_line, clr) in enumerate([
        ("SkillUp — готовая российская LMS", ct.DARK_INK),
        ("с защитой контента, вебинарами и быстрой окупаемостью", ct.LEMON),
    ]):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.line_spacing = 1.06
        r = p.add_run()
        r.text = txt_line
        r.font.name = ct.FONT_TITLE
        r.font.size = Pt(22.0)
        r.font.bold = True
        r.font.color.rgb = clr

    pillars = [
        ("01 · Платформа", "Свой сервер: Laravel 8 + React 18 + MySQL, 126 маршрутов API, 41 таблица.", "Laravel · React · MySQL", ct.COBALT_LIGHT_TXT),
        ("02 · Студент", "Путь от регистрации до XP-рейтинга и PDF-сертификата с проверкой по QR.", "JWT · XP · QR А4", ct.EMERALD_DARK),
        ("03 · Интерактив", "WebRTC P2P + Workerman WS :5002, антифлуд 6/10с, 4 типа QuizEngine.", "WS :5002 · QuizEngine", ct.PINK_DARK),
        ("04 · Надёжность", "Bearer JWT + 2FA, 4 Policies, HLS AES-128 + водяной знак, Magic Bytes 512 Б, 52 теста CI.", "AES-128 · FileStorage · 52 теста", ct.INDIGO_DARK),
        ("05 · Экономика", "OPEX 135–250 тыс./год против 760 тыс. SaaS, окупаемость 6,7–8,2 мес., план Q1–Q4.", "CAPEX 350к · 6,7–8,2 мес.", ct.LEMON),
    ]
    pillar_groups: List[List[Any]] = []
    for idx in range(3):
        ptit, pdesc, pfoot, pcol = pillars[idx]
        px = 0.55 + idx * (3.91 + 0.25)
        pc = cs.add_surface_card(slide, px, 1.88, 3.91, 1.44, dark=True, accent_top=pcol, radius=0.07, name=f"s24_pil_{idx+1}")
        pt_b = cs.add_textbox(slide, px + 0.18, 1.98, 3.55, 0.30, ptit, pt=13.0, bold=True, color=pcol, name=f"s24_pt_{idx+1}")
        pd_b = cs.add_textbox(slide, px + 0.18, 2.30, 3.55, 0.62, pdesc, pt=12.0, color=ct.DARK_INK, line_spacing=1.14, name=f"s24_pd_{idx+1}")
        pf_b = cs.add_textbox(slide, px + 0.18, 2.96, 3.55, 0.28, pfoot, pt=12.0, bold=True, color=ct.DARK_MUTED, font_name=ct.FONT_MONO, name=f"s24_pf_{idx+1}")
        pillar_groups.append([pc, pt_b, pd_b, pf_b])

    for j in range(2):
        idx = 3 + j
        ptit, pdesc, pfoot, pcol = pillars[idx]
        px = 0.55 + j * (5.98 + 0.27)
        pc = cs.add_surface_card(slide, px, 3.44, 5.98, 1.38, dark=True, accent_top=pcol, radius=0.07, name=f"s24_pil_{idx+1}")
        pt_b = cs.add_textbox(slide, px + 0.22, 3.54, 5.54, 0.32, ptit, pt=13.5, bold=True, color=pcol, name=f"s24_pt_{idx+1}")
        pd_b = cs.add_textbox(slide, px + 0.22, 3.88, 5.54, 0.56, pdesc, pt=12.0, color=ct.DARK_INK, line_spacing=1.14, name=f"s24_pd_{idx+1}")
        pf_b = cs.add_textbox(slide, px + 0.22, 4.48, 5.54, 0.28, pfoot, pt=12.0, bold=True, color=ct.DARK_MUTED, font_name=ct.FONT_MONO, name=f"s24_pf_{idx+1}")
        pillar_groups.append([pc, pt_b, pd_b, pf_b])

    cta_banner = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.55), Inches(4.94), Inches(12.23), Inches(1.90))
    cta_banner.name = "s24_cta_banner"
    cs.style_card_shape(cta_banner, fill_color=ct.COBALT, border_color=None, radius=0.08)

    cta_t = cs.add_textbox(
        slide, 0.82, 5.18, 6.62, 0.74,
        "Спасибо за внимание! Готовы к вашим вопросам",
        pt=14.5, bold=True, color=ct.WHITE, name="s24_cta_title",
    )
    cta_s = cs.add_textbox(
        slide, 0.82, 6.04, 6.62, 0.58,
        "Open Server 5.4.3 · PHP 7.4 / Laravel 8 · MySQL · React 18 · Workerman WS :5002",
        pt=12.0, color=ct.COBALT_SOFT, line_spacing=1.15, name="s24_cta_sub",
    )

    gh_card = cs.add_surface_card(
        slide, 7.64, 5.02, 5.02, 1.74, dark=True,
        fill_color=ct.DARK_CARD, border_color=ct.LEMON, border_pt=1.3, radius=0.08, name="s24_gh_card",
    )
    gh_pill = cs.add_pill(
        slide, 7.82, 5.18, 1.98, 0.32,
        "КОД НА GITHUB", ct.LEMON, ct.LEMON_INK, pt=12.0, bold=True, auto_w=False, name="s24_gh_pill",
    )
    gh_url = cs.add_textbox(
        slide, 7.82, 5.62, 2.98, 0.36,
        "github.com/Aleryx3k/SkillUp",
        pt=12.5, bold=True, color=ct.WHITE, name="s24_gh_url",
    )
    gh_sub = cs.add_textbox(
        slide, 7.82, 6.02, 2.98, 0.62,
        "Ветка main · исходный код\nи документация проекта",
        pt=12.0, color=ct.DARK_MUTED, line_spacing=1.15, name="s24_gh_sub",
    )
    qr_bg = cs.add_surface_card(
        slide, 10.92, 5.07, 1.64, 1.64, dark=False,
        fill_color=ct.WHITE, border_color=ct.LIGHT_BORDER, border_pt=1.0, radius=0.05, name="s24_qr_bg",
    )
    qr_pic = slide.shapes.add_picture(
        str(ct.ASSETS_DIR / "github_qr.png"),
        Inches(10.97), Inches(5.12), width=Inches(1.54), height=Inches(1.54),
    )
    qr_pic.name = "s24_gh_qr"

    ct.add_footer(slide, scene_num=24, dark=True)

    slide.notes_slide.notes_text_frame.text = (
        "Подведём итог защиты выпускной квалификационной работы. Разработана автономная российская LMS-платформа "
        "SkillUp на стеке Laravel 8, React 18 и MySQL: 126 маршрутов REST API, 41 таблица базы данных, сквозной путь "
        "студента от регистрации до серверного PDF-сертификата с проверкой по QR, встроенные вебинары WebRTC P2P "
        "с сигналингом Workerman WS :5002, тестирование QuizEngine, защита видео HLS AES-128 с водяным знаком, "
        "хранилище FileStorage и 52 автотеста с PHPStan L5 в CI. Экономика показывает окупаемость за 6,7–8,2 месяца. "
        "Исходный код проекта доступен в репозитории GitHub по QR-коду справа (github.com/Aleryx3k/SkillUp). "
        "Готовы к вашим вопросам."
    )

    auto_items = [
        (tb_title, "fly_right", 0, 280),
        (act_badge, "fade", 120, 280),
    ] + [(grp, "float_up", 260 + idx * 450, 380) for idx, grp in enumerate(pillar_groups)] + [
        ([cta_banner, cta_t, cta_s, gh_card, gh_pill, gh_url, gh_sub, qr_bg, qr_pic], "float_up", 2600, 440),
    ]
    motion.apply_cinema_animations(slide, auto_items=auto_items, click_steps=[])
    return slide


def create_scene(scene_idx: int, prs: Presentation) -> Any:
    builders = {
        13: build_slide_13,
        14: build_slide_14,
        15: build_slide_15,
        16: build_slide_16,
        17: build_slide_17,
        18: build_slide_18,
        19: build_slide_19,
        20: build_slide_20,
        21: build_slide_21,
        22: build_slide_22,
        23: build_slide_23,
        24: build_slide_24,
    }
    if scene_idx not in builders:
        raise ValueError(f"Scene {scene_idx} not in p2 (13..24)")
    return builders[scene_idx](prs)
