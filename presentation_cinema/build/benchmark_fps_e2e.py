import json
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

HTML_PATH = Path(r"c:\Users\rytov\Downloads\Skillup antigrav\presentation_cinema\SkillUp_Cinema_Presentation.html")

def test_fps_and_event_loop():
    print("=" * 60)
    print("BENCHMARK: 60 FPS SMOOTHNESS & MAIN THREAD EVENT LOOP AUDIT")
    print("=" * 60)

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
        page = browser.new_page(viewport={"width": 1920, "height": 1080})

        # Inject PerformanceObserver for Long Tasks and high-precision RAF sampler
        page.add_init_script("""
            window.__longTasks = [];
            if (window.PerformanceObserver) {
                try {
                    const observer = new PerformanceObserver((list) => {
                        for (const entry of list.getEntries()) {
                            window.__longTasks.push({
                                name: entry.name,
                                duration: Math.round(entry.duration * 10) / 10,
                                startTime: Math.round(entry.startTime * 10) / 10
                            });
                        }
                    });
                    observer.observe({ entryTypes: ['longtask'] });
                } catch(e) {}
            }

            window.__fpsSampler = {
                frames: [],
                recording: false,
                start() {
                    this.frames = [];
                    this.recording = true;
                    let lastTime = performance.now();
                    const loop = (now) => {
                        if (!this.recording) return;
                        const delta = now - lastTime;
                        lastTime = now;
                        this.frames.push(delta);
                        requestAnimationFrame(loop);
                    };
                    requestAnimationFrame(loop);
                },
                stop() {
                    this.recording = false;
                    if (this.frames.length < 2) return { avgFps: 60, p95Delta: 16.6, droppedFrames: 0 };
                    // Exclude initial calibration frame
                    const deltas = this.frames.slice(1);
                    deltas.sort((a, b) => a - b);
                    const avgDelta = deltas.reduce((a, b) => a + b, 0) / deltas.length;
                    const p95Idx = Math.min(deltas.length - 1, Math.floor(deltas.length * 0.95));
                    const p95Delta = Math.round(deltas[p95Idx] * 10) / 10;
                    const maxDelta = Math.round(deltas[deltas.length - 1] * 10) / 10;
                    const avgFps = Math.min(60, Math.round(1000 / avgDelta));
                    const droppedFrames = deltas.filter(d => d > 33.3).length; // frames dropping below 30 fps
                    return { avgFps, avgDelta: Math.round(avgDelta * 10) / 10, p95Delta, maxDelta, droppedFrames, totalFrames: deltas.length };
                }
            };
        """)

        file_url = HTML_PATH.resolve().as_uri()
        page.goto(file_url, wait_until="networkidle")
        page.wait_for_timeout(800)

        # Transition benchmarks across 16 slides
        transitions = []
        for idx in range(16):
            target = idx
            page.evaluate("window.__fpsSampler.start()")
            page.evaluate(f"() => window.Cinema.go({target}, false)")
            page.wait_for_timeout(500)
            res = page.evaluate("window.__fpsSampler.stop()")
            transitions.append({"from": (target - 1) % 16, "to": target, "metrics": res})
            print(f"Transition -> Slide {target+1:02d}: Avg FPS: {res['avgFps']} (P95: {res['p95Delta']}ms, Max: {res['maxDelta']}ms, Dropped: {res['droppedFrames']})")

        # Check Long Tasks
        long_tasks = page.evaluate("() => window.__longTasks")
        print(f"\nW3C Long Tasks (>50ms) detected during run: {len(long_tasks)}")
        for lt in long_tasks:
            print(f"  - Duration: {lt['duration']}ms at {lt['startTime']}ms")

        # Test hotkeys responsiveness
        page.evaluate("() => window.Cinema.go(0, true)")
        page.wait_for_timeout(200)

        t0 = time.time()
        page.keyboard.press("ArrowRight")
        page.wait_for_function("() => window.Cinema.current === 1")
        nav_latency_ms = (time.time() - t0) * 1000
        print(f"Keyboard ArrowRight navigation response latency: {nav_latency_ms:.1f}ms")

        # Test TCO Modal hotkey
        t0 = time.time()
        page.keyboard.press("c")
        page.wait_for_selector("#tcoModal.open, .tco-modal.open", timeout=2000)
        modal_open_ms = (time.time() - t0) * 1000
        print(f"TCO Modal 'C' hotkey open latency: {modal_open_ms:.1f}ms")

        # Test TCO inputs manipulation
        page.evaluate("""() => {
            const s = document.getElementById('tco-slider-students');
            if (s) {
                s.value = '500';
                s.dispatchEvent(new Event('input'));
            }
        }""")
        new_val = page.evaluate("() => document.getElementById('tco-res-savings') ? document.getElementById('tco-res-savings').textContent : ''")
        print(f"TCO modal live recalculation for 500 students: {new_val}")

        # Close TCO Modal
        page.keyboard.press("Escape")
        page.wait_for_timeout(150)
        is_closed = page.evaluate("() => !document.getElementById('tcoModal')?.classList.contains('open')")
        print(f"TCO Modal closed via Escape: {is_closed}")

        # Test Space Autoplay toggle
        t0 = time.time()
        page.keyboard.press("Space")
        page.wait_for_timeout(100)
        is_playing = page.evaluate("() => window.Cinema.isAutoplay")
        print(f"Showreel Autoplay toggled via Space: {is_playing}")

        page.keyboard.press("Space")
        page.wait_for_timeout(100)
        is_paused = page.evaluate("() => !window.Cinema.isAutoplay")
        print(f"Showreel Autoplay paused via Space: {is_paused}")

        browser.close()

    print("\nBenchmark completed successfully!")

if __name__ == "__main__":
    test_fps_and_event_loop()
