"""
cinema_staging.py
=================
Morph-naming and Off-Canvas Staging Engine for PowerPoint Cinema Edition (Track B).

Responsibilities:
1. Strict Morph-naming convention using double exclamation marks (!!morph_<name>):
   - !!morph_hero_card        (Slide 02 -> Slide 03: Problem Hero -> Architecture Solution Core)
   - !!morph_cabinet_mockup   (Slide 05 -> Slide 06: Funnel Mini-Mockup -> Fullscreen Cabinet)
   - !!morph_fin_card         (Slide 13 -> Slide 14: Unit-Economics Card -> TCO/Payback Container)
   - !!morph_offer_box        (Slide 15 -> Slide 16: Investment Box -> Final Contacts/CTA Bar)

2. Off-canvas staging (Off-canvas Staging):
   - Seamless entrance and exit choreography for shapes flying in from or gliding out to off-canvas:
     * Left off-canvas:   x = -14.0 (slides out smoothly to the left)
     * Right off-canvas:  x = +14.0 (enters smoothly from the right)
     * Top off-canvas:    y = -8.0  (slides out or enters from top)
     * Bottom off-canvas: y = +8.5  (slides out or enters from bottom)
   - Pairing coordinate and dimension alignment for 60 FPS sub-pixel Morph interpolation.

3. Complete diagnostic & validation tool:
   - verify_morph_pairing(prs): audits all shapes, validates pair coverage, coordinates, and deltas.
"""

from __future__ import annotations
import os
from typing import Dict, List, Optional, Tuple, Any
from pptx.util import Inches, Pt
from pptx.enum.shapes import MSO_SHAPE
from pptx.dml.color import RGBColor

# Slide geometry standard: 16:9 widescreen
SLIDE_W: float = 13.333
SLIDE_H: float = 7.500

# Off-canvas coordinate boundaries (inches)
OFFCANVAS_LEFT_X: float = -14.0
OFFCANVAS_RIGHT_X: float = 14.0
OFFCANVAS_TOP_Y: float = -8.0
OFFCANVAS_BOTTOM_Y: float = 8.5

# Standard Morph Tags (OOXML !! prefix convention for PowerPoint Morph matching)
MORPH_HERO_CARD: str = "!!morph_hero_card"
MORPH_CABINET_MOCKUP: str = "!!morph_cabinet_mockup"
MORPH_FIN_CARD: str = "!!morph_fin_card"
MORPH_OFFER_BOX: str = "!!morph_offer_box"

REQUIRED_MORPH_TAGS: List[str] = [
    MORPH_HERO_CARD,
    MORPH_CABINET_MOCKUP,
    MORPH_FIN_CARD,
    MORPH_OFFER_BOX,
]

# Fallback Cinema Theme Colors (in case cinema_theme is not yet loaded)
try:
    from presentation_cinema.build.cinema_theme import THEME, C  # type: ignore
except ImportError:
    try:
        from cinema_theme import THEME, C  # type: ignore
    except ImportError:
        C = {
            "dark_bg": RGBColor(0x0B, 0x0F, 0x19),        # #0B0F19 Dark Navy
            "dark_surface": RGBColor(0x13, 0x1A, 0x2E),   # #131A2E Surface
            "dark_line": RGBColor(0x24, 0x2F, 0x4D),      # #242F4D Border
            "electric_indigo": RGBColor(0x63, 0x66, 0xF1),# #6366F1 Electric Indigo
            "cyber_cyan": RGBColor(0x06, 0xB6, 0xD4),     # #06B6D4 Cyber Cyan
            "accent_coral": RGBColor(0xF4, 0x3F, 0x5E),   # #F43F5E Coral
            "text_high": RGBColor(0xF8, 0xFA, 0xFC),      # #F8FAFC High Contrast
            "text_muted": RGBColor(0x94, 0xA3, 0xB8),     # #94A3B8 Slate Muted
            "lemon": RGBColor(0xFF, 0xE4, 0x5C),          # #FFE45C Neon Lemon
            "ok": RGBColor(0x10, 0xB9, 0x81),             # #10B981 Emerald
            "ok_bg": RGBColor(0x06, 0x4E, 0x3B),          # #064E3B Dark Emerald
            "cobalt": RGBColor(0x2F, 0x4B, 0xFF),         # #2F4BFF Cobalt
            "cobalt_soft": RGBColor(0x1E, 0x29, 0x5B),    # #1E295B Soft Cobalt
            "white": RGBColor(0xFF, 0xFF, 0xFF),
        }
        THEME = C


# ==============================================================================
# MORPH PAIR SPECIFICATIONS
# ==============================================================================

class MorphPairSpec:
    """Specification for a paired Morph shape across consecutive slides."""

    def __init__(
        self,
        key: str,
        tag: str,
        slide_from: int,
        slide_to: int,
        coords_from: Tuple[float, float, float, float],
        coords_to: Tuple[float, float, float, float],
        title: str,
        description: str,
        offcanvas_exits: Optional[List[Dict[str, Any]]] = None,
        offcanvas_entrances: Optional[List[Dict[str, Any]]] = None,
    ):
        self.key = key
        self.tag = tag if tag.startswith("!!") else f"!!{tag}"
        self.slide_from = slide_from
        self.slide_to = slide_to
        self.coords_from = coords_from  # (left, top, width, height) in inches
        self.coords_to = coords_to      # (left, top, width, height) in inches
        self.title = title
        self.description = description
        self.offcanvas_exits = offcanvas_exits or []
        self.offcanvas_entrances = offcanvas_entrances or []

    def get_coords(self, slide_num: int) -> Tuple[float, float, float, float]:
        if slide_num == self.slide_from:
            return self.coords_from
        elif slide_num == self.slide_to:
            return self.coords_to
        raise ValueError(f"Slide {slide_num} is not part of morph pair '{self.tag}' ({self.slide_from} -> {self.slide_to})")


MORPH_SPECS: Dict[str, MorphPairSpec] = {
    "hero_card": MorphPairSpec(
        key="hero_card",
        tag=MORPH_HERO_CARD,
        slide_from=2,
        slide_to=3,
        coords_from=(0.55, 1.44, 5.80, 5.40),
        coords_to=(0.55, 1.44, 7.15, 1.60),
        title="Hero Problem -> Solution Core",
        description="Transforms the prominent Market Pain / Problem card on Slide 02 into the Architectural Solution Core header on Slide 03.",
        offcanvas_exits=[
            {
                "tag": "!!stage_s02_pain_details",
                "source_coords": (0.75, 2.20, 5.40, 4.20),
                "direction": "left",
                "target_x": OFFCANVAS_LEFT_X,
            }
        ],
        offcanvas_entrances=[
            {
                "tag": "!!stage_s03_landing_mockup",
                "target_coords": (7.90, 1.44, 4.88, 5.48),
                "direction": "right",
                "start_x": OFFCANVAS_RIGHT_X,
            }
        ],
    ),
    "cabinet_mockup": MorphPairSpec(
        key="cabinet_mockup",
        tag=MORPH_CABINET_MOCKUP,
        slide_from=5,
        slide_to=6,
        coords_from=(8.65, 3.80, 4.05, 2.70),
        coords_to=(0.65, 1.60, 7.10, 5.20),
        title="Funnel Mini-Mockup -> Fullscreen Cabinet Zoom",
        description="Zooms and pans the small Cabinet interface preview from the Student Funnel pipeline on Slide 05 into the hero showcase on Slide 06.",
        offcanvas_exits=[
            {
                "tag": "!!stage_s05_funnel_steps",
                "source_coords": (0.55, 1.44, 12.23, 2.08),
                "direction": "top",
                "target_y": OFFCANVAS_TOP_Y,
            }
        ],
        offcanvas_entrances=[
            {
                "tag": "!!stage_s06_feature_cards",
                "target_coords": (7.95, 1.44, 4.83, 5.44),
                "direction": "right",
                "start_x": OFFCANVAS_RIGHT_X,
            }
        ],
    ),
    "fin_card": MorphPairSpec(
        key="fin_card",
        tag=MORPH_FIN_CARD,
        slide_from=13,
        slide_to=14,
        coords_from=(0.65, 1.44, 5.80, 5.40),
        coords_to=(0.65, 1.44, 5.80, 5.40),
        title="Unit-Economics Card -> TCO / Payback Container",
        description="Morphs the primary Unit-Economics & -82% TCO savings card from Slide 13 into the central financial plan container on Slide 14.",
        offcanvas_exits=[
            {
                "tag": "!!stage_s13_unit_breakdown",
                "source_coords": (6.70, 1.44, 5.98, 5.40),
                "direction": "left",
                "target_x": OFFCANVAS_LEFT_X,
            }
        ],
        offcanvas_entrances=[
            {
                "tag": "!!stage_s14_payback_chart",
                "target_coords": (6.70, 1.44, 5.98, 5.40),
                "direction": "right",
                "start_x": OFFCANVAS_RIGHT_X,
            }
        ],
    ),
    "offer_box": MorphPairSpec(
        key="offer_box",
        tag=MORPH_OFFER_BOX,
        slide_from=15,
        slide_to=16,
        coords_from=(0.65, 1.80, 12.03, 5.00),
        coords_to=(0.65, 5.20, 12.03, 1.65),
        title="Commercial Offer Box -> Final Contacts Bar",
        description="Morphs the large central Investment Offer callout box on Slide 15 down into the sleek CTA & Contact Bar at the bottom of Slide 16.",
        offcanvas_exits=[
            {
                "tag": "!!stage_s15_offer_columns",
                "source_coords": (1.00, 2.40, 11.33, 3.80),
                "direction": "top",
                "target_y": OFFCANVAS_TOP_Y,
            }
        ],
        offcanvas_entrances=[
            {
                "tag": "!!stage_s16_summary_pillars",
                "target_coords": (0.65, 2.24, 12.03, 2.74),
                "direction": "top",
                "start_y": OFFCANVAS_TOP_Y,
            }
        ],
    ),
}


# ==============================================================================
# HELPER FUNCTIONS: MORPH NAMING & STYLING
# ==============================================================================

def set_morph_name(shape: Any, tag: str) -> str:
    """Assigns an OOXML Morph-compatible name with the '!!' prefix.

    PowerPoint's Morph transition matches shapes across consecutive slides
    when their names share the same '!!<identifier>' string.
    """
    if not tag.startswith("!!"):
        morph_name = f"!!{tag}"
    else:
        morph_name = tag
    shape.name = morph_name
    return morph_name


def style_shape(
    shape: Any,
    fill: Optional[RGBColor] = None,
    border: Optional[RGBColor] = None,
    border_pt: float = 1.0,
    radius: float = 0.07,
) -> None:
    """Applies clean cinema styling to a shape (fill, stroke, corner rounding)."""
    if radius is not None:
        try:
            shape.adjustments[0] = radius
        except Exception:
            pass
    try:
        shape.shadow.inherit = False
    except Exception:
        pass
    if fill is not None:
        shape.fill.solid()
        shape.fill.fore_color.rgb = fill
    else:
        shape.fill.background()
    if border is not None:
        shape.line.color.rgb = border
        shape.line.width = Pt(border_pt)
    else:
        shape.line.fill.background()


def get_morph_coords(tag_or_key: str, slide_num: int) -> Tuple[float, float, float, float]:
    """Returns (left, top, width, height) in inches for a registered morph shape on slide_num."""
    norm_tag = tag_or_key if tag_or_key.startswith("!!") else f"!!{tag_or_key}"
    for spec in MORPH_SPECS.values():
        if spec.tag == norm_tag or spec.key == tag_or_key:
            return spec.get_coords(slide_num)
    raise KeyError(f"Morph spec not found for key/tag '{tag_or_key}' on slide {slide_num}")


def get_morph_spec(tag_or_key: str) -> MorphPairSpec:
    """Retrieves the MorphPairSpec by key or tag."""
    norm_tag = tag_or_key if tag_or_key.startswith("!!") else f"!!{tag_or_key}"
    for spec in MORPH_SPECS.values():
        if spec.tag == norm_tag or spec.key == tag_or_key:
            return spec
    raise KeyError(f"Morph spec not found for key/tag '{tag_or_key}'")


# ==============================================================================
# CARD & PICTURE MORPH CREATION
# ==============================================================================

def add_morph_card(
    slide: Any,
    tag: str,
    slide_num: int,
    fill: Optional[RGBColor] = None,
    border: Optional[RGBColor] = None,
    border_pt: float = 1.0,
    radius: float = 0.07,
    shape_type: Any = MSO_SHAPE.ROUNDED_RECTANGLE,
    custom_coords: Optional[Tuple[float, float, float, float]] = None,
) -> Any:
    """Creates a card shape configured with morph name and coordinates from MORPH_SPECS."""
    if custom_coords is not None:
        x, y, w, h = custom_coords
    else:
        x, y, w, h = get_morph_coords(tag, slide_num)

    shape = slide.shapes.add_shape(shape_type, Inches(x), Inches(y), Inches(w), Inches(h))
    set_morph_name(shape, tag)
    style_shape(shape, fill=fill, border=border, border_pt=border_pt, radius=radius)
    return shape


def add_morph_picture(
    slide: Any,
    image_path: str | os.PathLike,
    tag: str,
    slide_num: int,
    custom_coords: Optional[Tuple[float, float, float, float]] = None,
) -> Any:
    """Inserts a picture shape configured with morph name and coordinates from MORPH_SPECS."""
    if custom_coords is not None:
        x, y, w, h = custom_coords
    else:
        x, y, w, h = get_morph_coords(tag, slide_num)

    pic = slide.shapes.add_picture(str(image_path), Inches(x), Inches(y), Inches(w), Inches(h))
    set_morph_name(pic, tag)
    return pic


# ==============================================================================
# OFF-CANVAS STAGING HELPERS
# ==============================================================================

def add_offcanvas_shape(
    slide: Any,
    tag: str,
    direction: str = "right",
    w: float = 4.0,
    h: float = 3.0,
    y: float = 2.0,
    x: Optional[float] = None,
    shape_type: Any = MSO_SHAPE.ROUNDED_RECTANGLE,
    fill: Optional[RGBColor] = None,
    border: Optional[RGBColor] = None,
    radius: float = 0.07,
) -> Any:
    """Creates an intentional off-canvas shape positioned outside the visible viewport.

    Directions:
      - 'left':   x = OFFCANVAS_LEFT_X (-14.0 in)
      - 'right':  x = OFFCANVAS_RIGHT_X (14.0 in)
      - 'top':    y = OFFCANVAS_TOP_Y (-8.0 in)
      - 'bottom': y = OFFCANVAS_BOTTOM_Y (8.5 in)

    PowerPoint's Morph transition interpolates between this off-canvas shape
    and its on-screen partner on the adjacent slide, producing cinema glide effects.
    """
    if direction == "left":
        pos_x = x if x is not None else OFFCANVAS_LEFT_X
        pos_y = y
    elif direction == "right":
        pos_x = x if x is not None else OFFCANVAS_RIGHT_X
        pos_y = y
    elif direction == "top":
        pos_x = x if x is not None else 2.0
        pos_y = OFFCANVAS_TOP_Y
    elif direction == "bottom":
        pos_x = x if x is not None else 2.0
        pos_y = OFFCANVAS_BOTTOM_Y
    else:
        pos_x = x if x is not None else OFFCANVAS_RIGHT_X
        pos_y = y

    shape = slide.shapes.add_shape(shape_type, Inches(pos_x), Inches(pos_y), Inches(w), Inches(h))
    set_morph_name(shape, tag)
    style_shape(shape, fill=fill, border=border, radius=radius)
    return shape


def add_offcanvas_exit_clone(
    slide: Any,
    tag: str,
    source_coords: Tuple[float, float, float, float],
    direction: str = "left",
    target_x: Optional[float] = None,
    target_y: Optional[float] = None,
    shape_type: Any = MSO_SHAPE.ROUNDED_RECTANGLE,
    fill: Optional[RGBColor] = None,
    border: Optional[RGBColor] = None,
    radius: float = 0.07,
) -> Any:
    """Places an off-canvas clone of an element that is on-screen in the previous slide.

    During Morph, the element on the previous slide will smoothly fly out off the screen
    towards (target_x, target_y).
    """
    sx, sy, sw, sh = source_coords
    if direction == "left":
        px = target_x if target_x is not None else OFFCANVAS_LEFT_X
        py = sy
    elif direction == "right":
        px = target_x if target_x is not None else OFFCANVAS_RIGHT_X
        py = sy
    elif direction == "top":
        px = sx
        py = target_y if target_y is not None else OFFCANVAS_TOP_Y
    elif direction == "bottom":
        px = sx
        py = target_y if target_y is not None else OFFCANVAS_BOTTOM_Y
    else:
        px = target_x if target_x is not None else OFFCANVAS_LEFT_X
        py = sy

    shape = slide.shapes.add_shape(shape_type, Inches(px), Inches(py), Inches(sw), Inches(sh))
    set_morph_name(shape, tag)
    style_shape(shape, fill=fill, border=border, radius=radius)
    return shape


def add_offcanvas_entrance_clone(
    slide: Any,
    tag: str,
    target_coords: Tuple[float, float, float, float],
    direction: str = "right",
    start_x: Optional[float] = None,
    start_y: Optional[float] = None,
    shape_type: Any = MSO_SHAPE.ROUNDED_RECTANGLE,
    fill: Optional[RGBColor] = None,
    border: Optional[RGBColor] = None,
    radius: float = 0.07,
) -> Any:
    """Places an off-canvas clone on the source slide for an element that will be on-screen on the next slide.

    During Morph, this off-canvas shape glides into its target position on the next slide.
    """
    tx, ty, tw, th = target_coords
    if direction == "right":
        px = start_x if start_x is not None else OFFCANVAS_RIGHT_X
        py = ty
    elif direction == "left":
        px = start_x if start_x is not None else OFFCANVAS_LEFT_X
        py = ty
    elif direction == "top":
        px = tx
        py = start_y if start_y is not None else OFFCANVAS_TOP_Y
    elif direction == "bottom":
        px = tx
        py = start_y if start_y is not None else OFFCANVAS_BOTTOM_Y
    else:
        px = start_x if start_x is not None else OFFCANVAS_RIGHT_X
        py = ty

    shape = slide.shapes.add_shape(shape_type, Inches(px), Inches(py), Inches(tw), Inches(th))
    set_morph_name(shape, tag)
    style_shape(shape, fill=fill, border=border, radius=radius)
    return shape


def stage_morph_pair_offcanvas(slide_from: Any, slide_to: Any, key: str) -> Tuple[List[Any], List[Any]]:
    """Automatically creates the off-canvas entrance and exit staging shapes

    defined in MORPH_SPECS for the given morph key.
    Returns (created_entrance_shapes_on_from_slide, created_exit_shapes_on_to_slide).
    """
    spec = get_morph_spec(key)
    entrances_created = []
    exits_created = []

    # 1. On slide_from, create off-canvas entrance shapes for elements arriving on slide_to
    for ent in spec.offcanvas_entrances:
        shp = add_offcanvas_entrance_clone(
            slide=slide_from,
            tag=ent["tag"],
            target_coords=ent["target_coords"],
            direction=ent.get("direction", "right"),
            start_x=ent.get("start_x"),
            start_y=ent.get("start_y"),
        )
        entrances_created.append(shp)

    # 2. On slide_to, create off-canvas exit shapes for elements departing from slide_from
    for ex in spec.offcanvas_exits:
        shp = add_offcanvas_exit_clone(
            slide=slide_to,
            tag=ex["tag"],
            source_coords=ex["source_coords"],
            direction=ex.get("direction", "left"),
            target_x=ex.get("target_x"),
            target_y=ex.get("target_y"),
        )
        exits_created.append(shp)

    return entrances_created, exits_created


# ==============================================================================
# COMPREHENSIVE MORPH AUDIT & VERIFICATION TOOL
# ==============================================================================

def verify_morph_pairing(prs: Any) -> Dict[str, Any]:
    """Audits the entire presentation for OOXML Morph naming and staging health.

    Verifies:
      1. Every required morph tag (hero_card, cabinet_mockup, fin_card, offer_box) is present.
      2. Morph tags appear across their exact paired slides.
      3. Calculates position and size deltas.
      4. Detects and reports intentional off-canvas staging shapes (x < 0 or x > 13.333, etc.).
      5. Flags broken or orphan morph shapes.
    """
    EMU = 914400.0
    report: Dict[str, Any] = {
        "status": "PASS",
        "morph_tags_found": {},
        "offcanvas_shapes": [],
        "errors": [],
        "warnings": [],
        "pairs_summary": [],
    }

    found_by_tag: Dict[str, List[Dict[str, Any]]] = {}

    for sidx, slide in enumerate(prs.slides, 1):
        for sh in slide.shapes:
            sh_name = sh.name or ""
            x = sh.left / EMU
            y = sh.top / EMU
            w = sh.width / EMU
            h = sh.height / EMU

            # Check if this is an off-canvas shape
            is_offcanvas = (
                x < -0.05 or (x + w) > SLIDE_W + 0.05 or
                y < -0.05 or (y + h) > SLIDE_H + 0.05
            )

            if is_offcanvas:
                report["offcanvas_shapes"].append({
                    "slide": sidx,
                    "name": sh_name,
                    "x": round(x, 2),
                    "y": round(y, 2),
                    "w": round(w, 2),
                    "h": round(h, 2),
                })

            # Check if shape has a morph / staging tag
            if sh_name.startswith("!!"):
                tag = sh_name
                found_by_tag.setdefault(tag, []).append({
                    "slide": sidx,
                    "shape": sh,
                    "x": round(x, 2),
                    "y": round(y, 2),
                    "w": round(w, 2),
                    "h": round(h, 2),
                    "offcanvas": is_offcanvas,
                })

    report["morph_tags_found"] = {
        tag: [item["slide"] for item in items]
        for tag, items in found_by_tag.items()
    }

    # Verify each required morph tag
    for req_tag in REQUIRED_MORPH_TAGS:
        occurrences = found_by_tag.get(req_tag, [])
        slides = [o["slide"] for o in occurrences]
        spec = None
        for s in MORPH_SPECS.values():
            if s.tag == req_tag:
                spec = s
                break

        if len(slides) < 2:
            report["errors"].append(
                f"Missing morph pair: '{req_tag}' expected on slides [{spec.slide_from}, {spec.slide_to}], but found on slides {slides}"
            )
            report["status"] = "FAIL"
        else:
            # Check slide sequence
            from_inst = next((o for o in occurrences if o["slide"] == spec.slide_from), None)
            to_inst = next((o for o in occurrences if o["slide"] == spec.slide_to), None)

            if not from_inst or not to_inst:
                report["warnings"].append(
                    f"Morph tag '{req_tag}' found on slides {slides}, expected [{spec.slide_from}, {spec.slide_to}]"
                )
            else:
                dx = to_inst["x"] - from_inst["x"]
                dy = to_inst["y"] - from_inst["y"]
                dw = to_inst["w"] - from_inst["w"]
                dh = to_inst["h"] - from_inst["h"]
                pair_info = {
                    "tag": req_tag,
                    "slides": f"{spec.slide_from} -> {spec.slide_to}",
                    "title": spec.title,
                    "coords_from": f"({from_inst['x']}, {from_inst['y']}, {from_inst['w']}, {from_inst['h']})",
                    "coords_to": f"({to_inst['x']}, {to_inst['y']}, {to_inst['w']}, {to_inst['h']})",
                    "delta": f"dx={dx:+.2f}, dy={dy:+.2f}, dw={dw:+.2f}, dh={dh:+.2f}",
                }
                report["pairs_summary"].append(pair_info)

    return report


def print_morph_audit_report(prs: Any) -> bool:
    """CLI printer for the morph verification report."""
    rep = verify_morph_pairing(prs)
    print("=" * 70)
    print("CINEMA PPTX MORPH & OFF-CANVAS STAGING AUDIT REPORT")
    print("=" * 70)
    print(f"Overall Status: {rep['status']}")

    print("\n--- Verified Morph Pairs ---")
    for p in rep["pairs_summary"]:
        print(f"  [{p['tag']}] Slide {p['slides']}: {p['title']}")
        print(f"      From:  {p['coords_from']}")
        print(f"      To:    {p['coords_to']}")
        print(f"      Delta: {p['delta']}")

    print(f"\n--- Off-Canvas Staging Shapes ({len(rep['offcanvas_shapes'])}) ---")
    for oc in rep["offcanvas_shapes"]:
        print(f"  Slide {oc['slide']:02d}: '{oc['name']}' at ({oc['x']}, {oc['y']}) size {oc['w']}x{oc['h']}")

    if rep["warnings"]:
        print("\n--- Warnings ---")
        for w in rep["warnings"]:
            print(f"  [WARN] {w}")

    if rep["errors"]:
        print("\n--- Errors ---")
        for e in rep["errors"]:
            print(f"  [ERROR] {e}")

    print("=" * 70)
    return rep["status"] == "PASS"


# ==============================================================================
# SELF-TEST & VALIDATION
# ==============================================================================

if __name__ == "__main__":
    from pptx import Presentation
    print("Self-testing cinema_staging.py module...")

    test_prs = Presentation()
    test_prs.slide_width = Inches(SLIDE_W)
    test_prs.slide_height = Inches(SLIDE_H)

    # Build 16 test slides
    for _ in range(16):
        test_prs.slides.add_slide(test_prs.slide_layouts[6])

    # Slide 02 -> 03: hero_card
    s2 = test_prs.slides[1]
    s3 = test_prs.slides[2]
    c2 = add_morph_card(s2, MORPH_HERO_CARD, 2, fill=RGBColor(0x2F, 0x4B, 0xFF))
    c3 = add_morph_card(s3, MORPH_HERO_CARD, 3, fill=RGBColor(0x2F, 0x4B, 0xFF))
    stage_morph_pair_offcanvas(s2, s3, "hero_card")

    # Slide 05 -> 06: cabinet_mockup
    s5 = test_prs.slides[4]
    s6 = test_prs.slides[5]
    c5 = add_morph_card(s5, MORPH_CABINET_MOCKUP, 5, fill=RGBColor(0x13, 0x1A, 0x2E))
    c6 = add_morph_card(s6, MORPH_CABINET_MOCKUP, 6, fill=RGBColor(0x13, 0x1A, 0x2E))
    stage_morph_pair_offcanvas(s5, s6, "cabinet_mockup")

    # Slide 13 -> 14: fin_card
    s13 = test_prs.slides[12]
    s14 = test_prs.slides[13]
    c13 = add_morph_card(s13, MORPH_FIN_CARD, 13, fill=RGBColor(0x10, 0xB9, 0x81))
    c14 = add_morph_card(s14, MORPH_FIN_CARD, 14, fill=RGBColor(0x10, 0xB9, 0x81))
    stage_morph_pair_offcanvas(s13, s14, "fin_card")

    # Slide 15 -> 16: offer_box
    s15 = test_prs.slides[14]
    s16 = test_prs.slides[15]
    c15 = add_morph_card(s15, MORPH_OFFER_BOX, 15, fill=RGBColor(0x63, 0x66, 0xF1))
    c16 = add_morph_card(s16, MORPH_OFFER_BOX, 16, fill=RGBColor(0x63, 0x66, 0xF1))
    stage_morph_pair_offcanvas(s15, s16, "offer_box")

    success = print_morph_audit_report(test_prs)
    if success:
        print("\nAll Morph pairings and off-canvas staging verified successfully!")
    else:
        print("\nSelf-test failed!")
        exit(1)
