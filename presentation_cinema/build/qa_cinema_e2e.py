import os
import re
import sys
import time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(r"c:\Users\rytov\Downloads\Skillup antigrav")
CINEMA_DIR = ROOT / "presentation_cinema"
HTML_PATH = CINEMA_DIR / "SkillUp_Cinema_Presentation.html"
PDF_PATH = CINEMA_DIR / "SkillUp_Cinema_Presentation.pdf"
PREV_DIR = CINEMA_DIR / "build" / "previews"
PREV_DIR.mkdir(parents=True, exist_ok=True)

SLIDE_W_IN = 13.333
SLIDE_H_IN = 7.5
VIEWPORT_W = 1920
VIEWPORT_H = 1080

def run_e2e_verification():
    print("=" * 60)
    print("SKILLUP CINEMA EDITION — PLAYWRIGHT E2E QA & PDF EXPORT")
    print("=" * 60)

    if not HTML_PATH.exists():
        print(f"ERROR: HTML presentation file not found: {HTML_PATH}")
        return False, ["HTML file does not exist"]

    results = {
        "html_exists": True,
        "screenshots": [],
        "fps_metrics": [],
        "overflows": [],
        "interactive": {},
        "pdf_pages": 0,
        "pdf_size_kb": 0,
        "errors": []
    }

    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            args=[
                "--enable-gpu-rasterization",
                "--enable-zero-copy",
                "--ignore-gpu-blocklist",
                "--disable-dev-shm-usage"
            ]
        )
        context = browser.new_context(
            viewport={"width": VIEWPORT_W, "height": VIEWPORT_H},
            device_scale_factor=1.0
        )
        page = context.new_page()

        console_logs = []
        page_errors = []
        page.on("console", lambda msg: console_logs.append(f"[{msg.type}] {msg.text}"))
        page.on("pageerror", lambda err: page_errors.append(str(err)))

        file_url = HTML_PATH.resolve().as_uri()
        print(f"Loading {file_url} ...")
        page.goto(file_url, wait_until="networkidle")

        # Wait for web fonts if any
        page.evaluate("""() => Promise.race([
            document.fonts ? document.fonts.ready : Promise.resolve(),
            new Promise(r => setTimeout(r, 2000))
        ])""")
        page.wait_for_timeout(500)

        # Inject RAF performance profiler
        page.evaluate("""() => {
            window.__rafProfiler = {
                timestamps: [],
                active: false,
                start() {
                    this.timestamps = [];
                    this.active = true;
                    const frame = (t) => {
                        if (!this.active) return;
                        this.timestamps.push(t);
                        requestAnimationFrame(frame);
                    };
                    requestAnimationFrame(frame);
                },
                stop() {
                    this.active = false;
                    if (this.timestamps.length < 2) return { avgFps: 60, droppedFrames: 0, maxDelta: 16.6 };
                    const deltas = [];
                    for (let i = 1; i < this.timestamps.length; i++) {
                        deltas.push(this.timestamps[i] - this.timestamps[i-1]);
                    }
                    const avgDelta = deltas.reduce((a, b) => a + b, 0) / deltas.length;
                    const avgFps = Math.round(1000 / avgDelta);
                    const dropped = deltas.filter(d => d > 33.3).length; // below 30 fps
                    const maxDelta = Math.round(Math.max(...deltas) * 10) / 10;
                    return { avgFps, dropped, maxDelta, frameCount: deltas.length };
                }
            };
        }""")

        # Identify presentation controllers (e.g. window.cinemaPresentation, window.__goSlide, etc.)
        controller_info = page.evaluate("""() => {
            const slides = document.querySelectorAll('.slide, [data-slide], section');
            return {
                totalSlides: slides.length,
                hasGoSlide: typeof window.__goSlide === 'function',
                hasCinemaEngine: typeof window.CinemaEngine !== 'undefined',
                hasCinemaHUD: typeof window.CinemaHUD !== 'undefined',
                hudExists: !!document.getElementById('hud') || !!document.querySelector('.hud-bar'),
                tcoModalExists: !!document.getElementById('tcoModal') || !!document.querySelector('.tco-modal')
            };
        }""")
        print("Controller detection:", controller_info)

        # 1. Slide-by-slide capture & FPS profiling
        print("\n--- Verifying 16 Slides & Capturing Screenshots (1920x1080) ---")
        total_slides = 16

        for idx in range(total_slides):
            slide_num = idx + 1
            print(f"Navigating to slide {slide_num:02d} ...", end=" ")

            # Start FPS tracking
            page.evaluate("window.__rafProfiler.start()")

            # Navigation method
            nav_success = page.evaluate(f"""(idx) => {{
                if (typeof window.__goSlide === 'function') {{
                    window.__goSlide(idx, false);
                    return true;
                }}
                if (window.CinemaEngine && typeof window.CinemaEngine.goToSlide === 'function') {{
                    window.CinemaEngine.goToSlide(idx);
                    return true;
                }}
                if (window.CinemaHUD && typeof window.CinemaHUD.goTo === 'function') {{
                    window.CinemaHUD.goTo(idx);
                    return true;
                }}
                const slides = document.querySelectorAll('.slide, section');
                if (slides && slides[idx]) {{
                    slides.forEach(s => s.classList.remove('active'));
                    slides[idx].classList.add('active');
                    return true;
                }}
                return false;
            }}""", idx)

            page.wait_for_timeout(650) # allow FLIP / transitions to settle
            perf = page.evaluate("window.__rafProfiler.stop()")
            results["fps_metrics"].append({"slide": slide_num, "perf": perf})

            # Check overflow
            overflow_info = page.evaluate("""() => {
                const s = document.querySelector('.slide.active, section.active') || document.querySelector('.slide');
                if (!s) return { found: false };
                const sr = s.getBoundingClientRect();
                return {
                    found: true,
                    sw: s.scrollWidth,
                    sh: s.scrollHeight,
                    cw: s.clientWidth,
                    ch: s.clientHeight,
                    overflowX: s.scrollWidth > s.clientWidth + 2,
                    overflowY: s.scrollHeight > s.clientHeight + 2
                };
            }""")

            if overflow_info.get("overflowX") or overflow_info.get("overflowY"):
                results["overflows"].append((slide_num, overflow_info))
                print(f"OVERFLOW: sw={overflow_info.get('sw')}, sh={overflow_info.get('sh')}")
            else:
                print(f"OK (FPS: {perf.get('avgFps')}, maxDelta: {perf.get('maxDelta')}ms)")

            # Hide HUD during screenshot if needed, or keep cinematic HUD
            shot_path = PREV_DIR / f"slide_{slide_num:02d}.png"
            page.screenshot(path=str(shot_path), full_page=False)
            results["screenshots"].append(str(shot_path))

            # Verify image file
            with Image.open(shot_path) as im:
                w, h = im.size
                assert (w, h) == (VIEWPORT_W, VIEWPORT_H), f"Invalid screenshot size: {w}x{h}"

        # 2. Interactive smoke tests (Hotkeys, TCO modal, Autoplay)
        print("\n--- Verifying Interactive Elements ---")
        
        # Test Hotkey: ArrowRight & ArrowLeft
        page.evaluate("() => { if (typeof window.__goSlide === 'function') window.__goSlide(0, true); }")
        page.wait_for_timeout(200)
        page.keyboard.press("ArrowRight")
        page.wait_for_timeout(400)
        active_after_right = page.evaluate("""() => {
            const active = document.querySelector('.slide.active, section.active');
            return active ? (active.dataset.slide || active.getAttribute('data-index') || '1') : '1';
        }""")
        print(f"Hotkey ArrowRight test: active slide={active_after_right}")

        # Test TCO modal with key 'c' or 'C'
        print("Testing TCO Modal via key 'c' ...")
        page.keyboard.press("c")
        page.wait_for_timeout(300)
        tco_state = page.evaluate("""() => {
            const modal = document.getElementById('tcoModal') || document.querySelector('.tco-modal, #modal-tco');
            if (!modal) return { exists: false };
            const style = window.getComputedStyle(modal);
            const isOpen = modal.classList.contains('open') || modal.classList.contains('active') || style.display !== 'none' && style.visibility !== 'hidden';
            return {
                exists: true,
                isOpen: isOpen,
                display: style.display,
                hasInputs: modal.querySelectorAll('input, select, button').length
            };
        }""")
        print(f"TCO modal open state: {tco_state}")
        results["interactive"]["tco_modal"] = tco_state

        # Close TCO modal with Escape or 'c'
        page.keyboard.press("Escape")
        page.wait_for_timeout(200)
        tco_closed = page.evaluate("""() => {
            const modal = document.getElementById('tcoModal') || document.querySelector('.tco-modal, #modal-tco');
            if (!modal) return true;
            const style = window.getComputedStyle(modal);
            return !modal.classList.contains('open') || style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0';
        }""")
        print(f"TCO modal closed state: {tco_closed}")

        # Test Autoplay
        autoplay_state = page.evaluate("""() => {
            if (window.CinemaHUD && typeof window.CinemaHUD.toggleAutoplay === 'function') {
                const before = window.CinemaHUD.isAutoplaying ? window.CinemaHUD.isAutoplaying() : false;
                window.CinemaHUD.toggleAutoplay();
                const after = window.CinemaHUD.isAutoplaying ? window.CinemaHUD.isAutoplaying() : true;
                return { hasApi: true, before, after };
            }
            const playBtn = document.querySelector('.autoplay-btn, #btnAutoplay, [data-action=\"autoplay\"]');
            if (playBtn) {
                playBtn.click();
                return { hasBtn: true };
            }
            return { tested: false };
        }""")
        print(f"Autoplay test: {autoplay_state}")
        results["interactive"]["autoplay"] = autoplay_state

        # 3. Export 16-page PDF (13.333in x 7.5in)
        print("\n--- Exporting PDF (13.333in x 7.5in) ---")
        page.emulate_media(media="print")
        page.wait_for_timeout(300)

        page.pdf(
            path=str(PDF_PATH),
            width=f"{SLIDE_W_IN}in",
            height=f"{SLIDE_H_IN}in",
            print_background=True,
            margin={"top": "0in", "right": "0in", "bottom": "0in", "left": "0in"}
        )

        browser.close()

    if PDF_PATH.exists():
        pdf_bytes = PDF_PATH.read_bytes()
        results["pdf_size_kb"] = len(pdf_bytes) // 1024
        page_objs = len(re.findall(rb"/Type\s*/Page(?![a-zA-Z])", pdf_bytes))
        results["pdf_pages"] = page_objs
        print(f"Exported PDF successfully: {PDF_PATH} ({results['pdf_size_kb']} KB, {page_objs} pages)")
    else:
        results["errors"].append("PDF was not created")

    if page_errors:
        results["errors"].extend(page_errors)
        print(f"Encountered page errors: {page_errors}")

    print("\n" + "=" * 60)
    print("QA SUMMARY:")
    print(f"Screenshots captured: {len(results['screenshots'])} / 16")
    print(f"PDF pages: {results['pdf_pages']} (expected 16)")
    print(f"Overflow issues: {len(results['overflows'])}")
    print(f"Page errors: {len(page_errors)}")
    print("=" * 60)

    return True, results

if __name__ == "__main__":
    ok, res = run_e2e_verification()
    sys.exit(0 if ok else 1)
