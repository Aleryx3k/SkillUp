import io
import os
import re
from pathlib import Path
from PIL import Image
from pptx import Presentation
from playwright.sync_api import sync_playwright

ROOT = Path(r"c:\Users\rytov\Downloads\Skillup antigrav")
PPTX_PATH = Path(os.environ.get("SKILLUP_PPTX_PATH", str(ROOT / "presentation" / "SkillUp_Presentation.pptx")))
HTML_PATH = ROOT / "presentation" / "SkillUp_Presentation.html"
PDF_PATH = ROOT / "presentation" / "SkillUp_Presentation.pdf"
PREV_DIR = ROOT / "presentation" / "build" / "previews"
PREV_DIR.mkdir(parents=True, exist_ok=True)

EMU_PER_IN = 914400.0
SLIDE_W = 13.333
SLIDE_H = 7.5


def verify_pptx():
    print("=== VERIFY PPTX ===")
    prs = Presentation(str(PPTX_PATH))
    n_slides = len(prs.slides)
    print(f"Slides count: {n_slides}")
    assert n_slides == 16, f"Expected 16 slides, got {n_slides}"

    issues = []
    img_count = 0

    for idx, slide in enumerate(prs.slides, 1):
        # 1. Check speaker notes
        notes = slide.notes_slide.notes_text_frame.text.strip()
        if len(notes) < 40:
            issues.append(f"Slide {idx}: speaker notes too short ({len(notes)} chars)")

        text_boxes = []
        for sh in slide.shapes:
            x = sh.left / EMU_PER_IN
            y = sh.top / EMU_PER_IN
            w = sh.width / EMU_PER_IN
            h = sh.height / EMU_PER_IN

            # Bounds check
            if x < -0.05 or y < -0.05 or (x + w) > SLIDE_W + 0.05 or (y + h) > SLIDE_H + 0.05:
                issues.append(f"Slide {idx}: shape '{sh.name}' out of bounds ({x:.2f}, {y:.2f}, {w:.2f}x{h:.2f})")

            # Image check
            if sh.shape_type == 13:  # PICTURE
                img_count += 1
                with Image.open(io.BytesIO(sh.image.blob)) as im:
                    im.verify()

            # Collect shapes that actually contain text
            if sh.has_text_frame and sh.text_frame.text.strip():
                text_boxes.append((sh.name, sh.text_frame.text.strip()[:30], x, y, x + w, y + h))

        # Check pair-wise overlaps among text-bearing shapes
        for i in range(len(text_boxes)):
            n1, t1, x1a, y1a, x1b, y1b = text_boxes[i]
            for j in range(i + 1, len(text_boxes)):
                n2, t2, x2a, y2a, x2b, y2b = text_boxes[j]
                ix = max(0.0, min(x1b, x2b) - max(x1a, x2a))
                iy = max(0.0, min(y1b, y2b) - max(y1a, y2a))
                area = ix * iy
                if area > 0.03:
                    issues.append(
                        f"Slide {idx}: text overlap ({area:.2f} in^2) between [{t1!r}] and [{t2!r}]"
                    )

    print(f"Verified images in PPTX: {img_count}")
    if issues:
        print("PPTX WARNINGS:")
        for iss in issues:
            print("  -", iss)
    else:
        print("PPTX OK: 0 bounds/overlap/notes issues!")
    return issues


def verify_html_and_export_pdf():
    print("\n=== VERIFY HTML & EXPORT PDF ===")
    overflows = []
    console_errors = []

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1280, "height": 720}, device_scale_factor=1.5)
        page.on("pageerror", lambda err: console_errors.append(f"pageerror: {err}"))

        file_url = HTML_PATH.resolve().as_uri()
        page.goto(file_url, wait_until="domcontentloaded")
        # Wait briefly for web fonts without hanging if offline
        page.evaluate(
            """() => Promise.race([
                document.fonts ? document.fonts.ready : Promise.resolve(),
                new Promise(r => setTimeout(r, 1500))
            ])"""
        )
        page.wait_for_timeout(400)

        # Hide HUD & top bar for clean slide screenshots
        page.evaluate("() => { document.getElementById('hud').style.display='none'; document.getElementById('progressBar').style.display='none'; }")

        for idx in range(16):
            page.evaluate(f"() => window.__goSlide({idx}, true)")
            page.wait_for_timeout(80)

            metrics = page.evaluate("""() => {
                const s = document.querySelector('.slide.active');
                const sr = s.getBoundingClientRect();
                let maxChildBottom = 0;
                let maxChildRight = 0;
                for (const el of s.querySelectorAll('*')) {
                    if (el.classList && el.classList.contains('bg-orb')) continue;
                    const r = el.getBoundingClientRect();
                    if (r.width === 0 && r.height === 0) continue;
                    maxChildBottom = Math.max(maxChildBottom, r.bottom - sr.top);
                    maxChildRight = Math.max(maxChildRight, r.right - sr.left);
                }
                return {
                    sw: s.scrollWidth,
                    sh: s.scrollHeight,
                    cw: s.clientWidth,
                    ch: s.clientHeight,
                    maxBottom: Math.round(maxChildBottom * 10) / 10,
                    maxRight: Math.round(maxChildRight * 10) / 10,
                };
            }""")
            if metrics["sh"] > 722 or metrics["sw"] > 1282 or metrics["maxBottom"] > 723 or metrics["maxRight"] > 1283:
                overflows.append((idx + 1, metrics))
                print(f"  Slide {idx+1:02d} OVERFLOW: {metrics}")
            else:
                print(f"  Slide {idx+1:02d} OK (scroll={metrics['sw']}x{metrics['sh']}, maxChild={metrics['maxRight']}x{metrics['maxBottom']})")

            shot_path = PREV_DIR / f"slide_{idx+1:02d}.png"
            page.screenshot(path=str(shot_path))

        # Interactive motion & TCO calculator smoke test
        page.evaluate("() => { document.getElementById('hud').style.display=''; document.getElementById('progressBar').style.display=''; window.__goSlide(0, false); }")
        page.wait_for_timeout(550)
        pre_op = page.evaluate("() => getComputedStyle(document.querySelector('[data-slide=\"1\"] .kpi-card-dark')).opacity")
        assert pre_op == "0", f"Expected step-1 KPI hidden before click, got opacity={pre_op}"

        page.keyboard.press("ArrowRight")
        page.wait_for_timeout(900)
        post_state = page.evaluate("""() => ({
            activeSlide: document.querySelector('.slide.active')?.dataset.slide,
            opacity: getComputedStyle(document.querySelector('[data-slide="1"] .kpi-card-dark')).opacity,
            kpi112: document.querySelector('[data-count="112"]')?.textContent?.trim(),
        })""")
        assert post_state["activeSlide"] == "1", f"Expected slide 1 after step click, got {post_state}"
        assert post_state["opacity"] == "1", f"Expected step-1 KPI visible after click, got {post_state}"
        assert post_state["kpi112"] == "112", f"Expected KPI counter 112, got {post_state}"

        page.keyboard.press("c")
        page.wait_for_timeout(150)
        assert page.evaluate("() => document.getElementById('tcoModal').classList.contains('open')"), "TCO modal did not open on 'c'"
        page.evaluate("""() => {
            const rng = document.getElementById('rngStudents');
            rng.value = '500';
            rng.dispatchEvent(new Event('input'));
        }""")
        new_saas = page.evaluate("() => document.getElementById('outSaas').textContent")
        assert new_saas != "760 тыс. ₽", f"Expected updated SaaS value for 500 students, got {new_saas}"
        page.keyboard.press("Escape")
        page.wait_for_timeout(100)
        assert not page.evaluate("() => document.getElementById('tcoModal').classList.contains('open')"), "TCO modal did not close on Escape"
        print(f"Motion smoke test: OK (step0->1 revealed opacity={post_state['opacity']}, counter={post_state['kpi112']}, TCO500={new_saas})")

        # Reset slide 0 in instant mode before PDF export
        page.evaluate("() => window.__goSlide(0, true)")
        page.pdf(
            path=str(PDF_PATH),
            width="13.333in",
            height="7.5in",
            print_background=True,
            margin={"top": "0", "right": "0", "bottom": "0", "left": "0"},
        )
        browser.close()

    pdf_bytes = PDF_PATH.read_bytes()
    # Count individual PDF page objects (/Type /Page not /Type /Pages)
    page_objs = len(re.findall(rb"/Type\s*/Page(?![a-zA-Z])", pdf_bytes))
    print(f"Saved PDF: {PDF_PATH} ({len(pdf_bytes) // 1024} KB, ~{page_objs} pages)")
    if console_errors:
        print("Console errors:", console_errors)
    return overflows, page_objs


def main():
    pptx_issues = verify_pptx()
    overflows, page_objs = verify_html_and_export_pdf()
    print("\n=== SUMMARY ===")
    print(f"PPTX issues: {len(pptx_issues)}")
    print(f"HTML overflows: {len(overflows)}")
    print(f"PDF pages: {page_objs}")


if __name__ == "__main__":
    main()
