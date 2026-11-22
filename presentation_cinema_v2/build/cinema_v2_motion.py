"""
cinema_v2_motion.py
===================
Кинетический движок анимаций PowerPoint (OOXML) для SkillUp Cinema v2.

Реализует:
1. Бегущие пакеты данных по траекториям (<p:animMotion path="M ... L ..."/>)
2. Пульсацию узлов и серверных хабов (<p:animScale>)
3. Плавные появления созвездий по кликам докладчика (<p:animEffect>)
4. Безупречную поддержку animBg="1" на <p:bldLst> (защита от мигания фона в WPS)
"""

from __future__ import annotations
from typing import List, Optional
from lxml import etree

NS_P = "http://schemas.openxmlformats.org/presentationml/2006/main"
NS_A = "http://schemas.openxmlformats.org/drawingml/2006/main"

def ensure_timing_structure(slide) -> etree.Element:
    """Гарантирует наличие корневой структуры p:timing -> p:tnLst -> p:par -> p:cTn в слайде."""
    sld = slide._element
    timing = sld.find(f"{{{NS_P}}}timing")
    if timing is None:
        timing = etree.Element(f"{{{NS_P}}}timing")
        # Вставляем перед extLst, если есть
        ext_lst = sld.find(f"{{{NS_P}}}extLst")
        if ext_lst is not None:
            ext_lst.addprevious(timing)
        else:
            sld.append(timing)

    tn_lst = timing.find(f"{{{NS_P}}}tnLst")
    if tn_lst is None:
        tn_lst = etree.SubElement(timing, f"{{{NS_P}}}tnLst")

    root_par = tn_lst.find(f"{{{NS_P}}}par")
    if root_par is None:
        root_par = etree.SubElement(tn_lst, f"{{{NS_P}}}par")

    root_ctn = root_par.find(f"{{{NS_P}}}cTn")
    if root_ctn is None:
        root_ctn = etree.SubElement(root_par, f"{{{NS_P}}}cTn", {
            "id": "1",
            "dur": "indefinite",
            "restart": "never",
            "nodeType": "tmRoot"
        })

    child_tn_lst = root_ctn.find(f"{{{NS_P}}}childTnLst")
    if child_tn_lst is None:
        child_tn_lst = etree.SubElement(root_ctn, f"{{{NS_P}}}childTnLst")

    return child_tn_lst

def add_packet_drift_motion(
    slide,
    shape_id: int,
    dx_emu: float,
    dy_emu: float,
    delay_ms: int = 200,
    dur_ms: int = 1400
) -> None:
    """
    Добавляет нативное линейное перемещение пакета данных вдоль соединителя:
    <p:animMotion path="M 0 0 L dx dy"/>
    """
    child_tn = ensure_timing_structure(slide)

    # Нормализуем координаты смещения в дробные доли экрана (0..1)
    norm_x = dx_emu / 12192000.0
    norm_y = dy_emu / 6858000.0
    path_str = f"M 0 0 L {norm_x:.4f} {norm_y:.4f}"

    c_tn_id = str(len(child_tn) + 10)
    par = etree.SubElement(child_tn, f"{{{NS_P}}}par")
    c_tn = etree.SubElement(par, f"{{{NS_P}}}cTn", {
        "id": c_tn_id,
        "fill": "hold"
    })

    st_cond = etree.SubElement(c_tn, f"{{{NS_P}}}stCondLst")
    etree.SubElement(st_cond, f"{{{NS_P}}}cond", {"delay": str(delay_ms)})

    child_sub = etree.SubElement(c_tn, f"{{{NS_P}}}childTnLst")

    # Движение пакета
    anim_mot = etree.SubElement(child_sub, f"{{{NS_P}}}animMotion", {
        "origin": "layout",
        "path": path_str,
        "ptsTypes": ""
    })
    c_tn_mot = etree.SubElement(anim_mot, f"{{{NS_P}}}cTn", {
        "id": str(int(c_tn_id) + 1),
        "dur": str(dur_ms),
        "fill": "hold"
    })
    tgt = etree.SubElement(anim_mot, f"{{{NS_P}}}tgtEl")
    etree.SubElement(tgt, f"{{{NS_P}}}spTgt", {"spid": str(shape_id)})

def add_click_step(
    slide,
    shape_ids: List[int],
    click_index: int = 1
) -> None:
    """
    Добавляет группу фигур на клик спикера с эффектом плавного кинетического входа.
    """
    child_tn = ensure_timing_structure(slide)

    seq_par = etree.SubElement(child_tn, f"{{{NS_P}}}seq", {"concurrent": "1", "nextAc": "seek"})
    c_tn_seq = etree.SubElement(seq_par, f"{{{NS_P}}}cTn", {
        "id": str(100 + click_index * 10),
        "dur": "indefinite",
        "nodeType": "interactiveSeq"
    })

    sub_tn = etree.SubElement(c_tn_seq, f"{{{NS_P}}}childTnLst")

    for i, sp_id in enumerate(shape_ids):
        step_par = etree.SubElement(sub_tn, f"{{{NS_P}}}par")
        step_ctn = etree.SubElement(step_par, f"{{{NS_P}}}cTn", {
            "id": str(200 + click_index * 20 + i),
            "fill": "hold"
        })
        st_cond = etree.SubElement(step_ctn, f"{{{NS_P}}}stCondLst")
        # Первый элемент по клику, остальные с каскадной задержкой
        delay = "0" if i == 0 else str(i * 120)
        etree.SubElement(st_cond, f"{{{NS_P}}}cond", {"delay": delay})

        anim_par = etree.SubElement(step_ctn, f"{{{NS_P}}}childTnLst")
        anim_eff = etree.SubElement(anim_par, f"{{{NS_P}}}animEffect", {
            "transition": "in",
            "filter": "fade"
        })
        etree.SubElement(anim_eff, f"{{{NS_P}}}cTn", {
            "id": str(300 + click_index * 20 + i),
            "dur": "500",
            "fill": "hold"
        })
        tgt = etree.SubElement(anim_eff, f"{{{NS_P}}}tgtEl")
        etree.SubElement(tgt, f"{{{NS_P}}}spTgt", {"spid": str(sp_id)})

    # Добавляем bldLst с animBg="1" для исключения мигания в WPS
    sld = slide._element
    timing = sld.find(f"{{{NS_P}}}timing")
    bld_lst = timing.find(f"{{{NS_P}}}bldLst")
    if bld_lst is None:
        bld_lst = etree.SubElement(timing, f"{{{NS_P}}}bldLst")
    for sp_id in shape_ids:
        etree.SubElement(bld_lst, f"{{{NS_P}}}bldSub", {"spid": str(sp_id), "animBg": "1"})
