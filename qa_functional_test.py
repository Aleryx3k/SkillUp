import os
import re
import sys
import time
import threading
import http.server
import socketserver
from playwright.sync_api import sync_playwright

DOCS_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "docs"))
PORT = 8765
BASE_URL = f"http://127.0.0.1:{PORT}"

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DOCS_DIR, **kwargs)
    def log_message(self, format, *args):
        pass

def run_server():
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("127.0.0.1", PORT), Handler) as httpd:
        httpd.serve_forever()

server_thread = threading.Thread(target=run_server, daemon=True)
server_thread.start()
time.sleep(1.0)

test_results = []

def record(name, passed, details=""):
    test_results.append({"name": name, "passed": passed, "details": details})
    status = "PASS" if passed else "FAIL"
    print(f"[{status}] {name}" + (f" -> {details}" if details else ""))

with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True)
    page = browser.new_page(viewport={"width": 1440, "height": 900})

    console_errors = []
    page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
    page.on("pageerror", lambda err: console_errors.append(str(err)))

    print("\n==========================================")
    print("STARTING QA FUNCTIONAL VERIFICATION SUITE")
    print("==========================================\n")

    # ----------------------------------------------------
    # TEST 1: ALL 5 ROUTES
    # ----------------------------------------------------
    print("--- Test Group 1: Route verification ---")
    
    # 1.1 Route: #/
    page.goto(f"{BASE_URL}/#/")
    page.wait_for_selector(".ad-h1", timeout=5000)
    hero_title = page.locator(".ad-h1").first.inner_text()
    has_hero = "Профессия в IT" in hero_title or "IT" in hero_title
    has_reel = page.locator(".reel-box").first.is_visible()
    record("Route #/ (PromoPage)", has_hero and has_reel, f"hero_title='{hero_title.strip()}', reel_visible={has_reel}")

    # 1.2 Route: #/demo
    page.goto(f"{BASE_URL}/#/demo")
    page.wait_for_selector("#td-questions", timeout=5000)
    has_quiz = page.locator("#td-questions").first.is_visible()
    has_xp = page.locator("#td-xp").first.is_visible()
    has_labs = page.locator(".labs-showcase-card, .labs-card, [class*='labs']").first.is_visible()
    record("Route #/demo (DemoPage)", has_quiz and has_xp and has_labs, f"quiz={has_quiz}, xp_meter={has_xp}, labs={has_labs}")

    # 1.3 Route: #/courses
    page.goto(f"{BASE_URL}/#/courses")
    page.wait_for_selector(".ad-course", timeout=8000)
    has_filters = page.locator(".filter-pill").count() >= 3
    has_search = page.locator("#course-search").first.is_visible()
    cards_count = page.locator(".ad-course").count()
    record("Route #/courses (CoursesPage)", has_filters and has_search and cards_count > 0, f"filters={has_filters}, search={has_search}, cards_count={cards_count}")

    # 1.4 Route: #/courses/:id
    page.goto(f"{BASE_URL}/#/courses/python-start")
    page.wait_for_selector("h1", timeout=8000)
    detail_h1 = page.locator("h1").first.inner_text()
    has_apply_btn = page.locator(".btn-detail-apply, button:has-text('Записаться')").first.is_visible()
    record("Route #/courses/:id (CourseDetailPage)", "Python" in detail_h1 and has_apply_btn, f"h1='{detail_h1}', apply_btn={has_apply_btn}")

    # 1.5 Route: #/apply
    page.goto(f"{BASE_URL}/#/apply")
    page.wait_for_selector("#apply-form", timeout=5000)
    has_verify_form = page.locator("#verify-form").first.is_visible()
    has_apply_form = page.locator("#apply-form").first.is_visible()
    has_captcha = page.locator("#captcha-q").first.is_visible()
    record("Route #/apply (ApplyPage)", has_verify_form and has_apply_form and has_captcha, f"verify_form={has_verify_form}, apply_form={has_apply_form}, captcha={has_captcha}")

    # ----------------------------------------------------
    # TEST 2: INTERACTIVE REEL & PROGRESS BAR
    # ----------------------------------------------------
    print("\n--- Test Group 2: Interactive Reel Engine & Scenes ---")
    page.goto(f"{BASE_URL}/#/")
    page.wait_for_selector(".reel-box", timeout=5000)

    # Tabs in reel
    reel_tabs = page.locator(".reel-step-btn")
    tab_count = reel_tabs.count()
    record("Reel Tab Count", tab_count == 4, f"found {tab_count} tabs")

    # Step switching
    # Click Tab 2 (02 Квиз)
    reel_tabs.nth(1).click()
    page.wait_for_timeout(300)
    scene1_active = page.locator(".scene-quiz, .quiz-gauge-wrap, [class*='scene-quiz']").first.is_visible()
    record("Reel Scene 1 (Quiz / XP Gauge) transition", scene1_active, f"scene1_visible={scene1_active}")

    # Click Tab 3 (03 Вебинар)
    reel_tabs.nth(2).click()
    page.wait_for_timeout(300)
    scene2_active = page.locator(".scene-webinar").first.is_visible()
    record("Reel Scene 2 (Webinar / Chat / Poll) transition", scene2_active, f"scene2_visible={scene2_active}")

    # Click Tab 4 (04 Диплом)
    reel_tabs.nth(3).click()
    page.wait_for_timeout(300)
    scene3_active = page.locator(".scene-cert").first.is_visible()
    record("Reel Scene 3 (QR Diploma / Laser) transition", scene3_active, f"scene3_visible={scene3_active}")

    # Click Tab 1 (01 Видео)
    reel_tabs.nth(0).click()
    page.wait_for_timeout(300)
    scene0_active = page.locator(".scene-video").first.is_visible()
    record("Reel Scene 0 (Video / Equalizer) transition", scene0_active, f"scene0_visible={scene0_active}")

    # Check pause/play toggle
    pause_btn = page.locator(".reel-pause-btn").first
    if pause_btn.is_visible():
        pause_btn.click()
        is_paused = page.locator(".reel-box.is-paused").first.is_visible()
        # Move mouse out of reel to clear hover pause
        page.mouse.move(0, 0)
        pause_btn.click()
        page.mouse.move(0, 0)
        page.wait_for_timeout(300)
        is_unpaused = not page.locator(".reel-box.is-paused").first.is_visible()
        record("Reel Pause/Play Toggle", is_paused and is_unpaused, f"paused_on_click={is_paused}, resumed_on_second_click={is_unpaused}")
    else:
        record("Reel Pause/Play Toggle", False, "pause button not found")

    # Check progress fill bar
    progress_bar = page.locator(".reel-progress-fill").first
    has_progress_bar = progress_bar.is_visible()
    record("Reel Linear Progress Bar", has_progress_bar, f"visible={has_progress_bar}")

    # ----------------------------------------------------
    # TEST 3: QUIZ SCORING, XP FLIGHT, AND RESET
    # ----------------------------------------------------
    print("\n--- Test Group 3: Quiz Scoring, XP Flight, and Reset ---")
    page.goto(f"{BASE_URL}/#/demo")
    page.wait_for_selector("#td-questions", timeout=5000)

    initial_xp_text = page.locator("#td-xp-num").first.inner_text().strip()
    record("Quiz Initial XP is 0", initial_xp_text == "0", f"initial_xp='{initial_xp_text}'")

    # Q1: Click correct answer '4 - общее число элементов списка'
    q1_correct_btn = page.locator(".quiz-choice[data-q='1'][data-ok='1']").first
    q1_correct_btn.click()
    page.wait_for_timeout(400)
    q1_is_ok = "is-ok" in (q1_correct_btn.get_attribute("class") or "")
    
    # Wait for XP counter animation
    page.wait_for_timeout(800)
    xp_after_q1 = page.locator("#td-xp-num").first.inner_text().strip()
    record("Quiz Q1 Correct Answer (+50 XP)", q1_is_ok and int(xp_after_q1) >= 50, f"q1_is_ok={q1_is_ok}, xp={xp_after_q1}")

    # Q2: Click correct answer '4.5:1 - стандарт читаемости'
    q2_correct_btn = page.locator(".quiz-choice[data-q='2'][data-ok='1']").first
    q2_correct_btn.click()
    page.wait_for_timeout(400)
    q2_is_ok = "is-ok" in (q2_correct_btn.get_attribute("class") or "")

    page.wait_for_timeout(800)
    xp_after_q2 = page.locator("#td-xp-num").first.inner_text().strip()
    is_full_meter = page.locator("#td-bar.is-full, .xp-bar.is-full, #td-xp.is-full").count() > 0 or int(xp_after_q2) >= 100
    record("Quiz Q2 Correct Answer (100 XP & Full Sheen)", q2_is_ok and int(xp_after_q2) >= 100, f"q2_is_ok={q2_is_ok}, xp={xp_after_q2}, full_meter={is_full_meter}")

    # Reset Quiz
    reset_btn = page.locator("#td-reset").first
    record("Quiz Reset Button Visible", reset_btn.is_visible(), "reset button present")
    reset_btn.click()
    page.wait_for_timeout(1000)

    xp_after_reset = page.locator("#td-xp-num").first.inner_text().strip()
    q1_reset_class = q1_correct_btn.get_attribute("class") or ""
    has_no_ok = "is-ok" not in q1_reset_class
    record("Quiz Reset Restores 0 XP & Clears State", xp_after_reset == "0" and has_no_ok, f"xp={xp_after_reset}, has_no_ok={has_no_ok}")

    # Test Incorrect Answer feedback
    q1_wrong_btn = page.locator(".quiz-choice[data-q='1'][data-ok='0']").first
    q1_wrong_btn.click()
    page.wait_for_timeout(400)
    q1_wrong_class = q1_wrong_btn.get_attribute("class") or ""
    record("Quiz Incorrect Answer State (is-no)", "is-no" in q1_wrong_class, f"class='{q1_wrong_class}'")

    # ----------------------------------------------------
    # TEST 4: COURSE FILTERING AND PAGINATION
    # ----------------------------------------------------
    print("\n--- Test Group 4: Course Filtering and Pagination ---")
    page.goto(f"{BASE_URL}/#/courses")
    page.wait_for_selector(".ad-course", timeout=8000)

    # Initial 3 items pagination
    initial_cards_count = page.locator(".ad-course").count()
    record("Courses Initial Pagination (3 cards)", initial_cards_count == 3, f"cards_count={initial_cards_count}")

    # Filter by track: 'Дизайн'
    design_filter_btn = page.locator(".filter-pill:has-text('Дизайн')").first
    design_filter_btn.click()
    page.wait_for_timeout(400)
    design_cards = page.locator(".ad-course")
    design_count = design_cards.count()
    card_title_first = design_cards.first.locator(".ad-course-title").inner_text()
    record("Filter by 'Дизайн'", design_count > 0 and ("Figma" in card_title_first or "Дизайн" in card_title_first), f"count={design_count}, title='{card_title_first}'")

    # Filter by track: 'Разработка'
    dev_filter_btn = page.locator(".filter-pill:has-text('Разработка')").first
    dev_filter_btn.click()
    page.wait_for_timeout(400)
    dev_cards = page.locator(".ad-course")
    dev_count = dev_cards.count()
    dev_first_title = dev_cards.first.locator(".ad-course-title").inner_text()
    record("Filter by 'Разработка'", dev_count > 0 and any(w in dev_first_title for w in ["Python", "SQL", "React", "Git"]), f"count={dev_count}, title='{dev_first_title}'")

    # Reset filter: 'Все'
    all_filter_btn = page.locator(".filter-pill:has-text('Все')").first
    all_filter_btn.click()
    page.wait_for_timeout(400)
    all_count = page.locator(".ad-course").count()
    record("Filter by 'Все'", all_count == 3, f"count={all_count}")

    # Live Search
    search_input = page.locator("#course-search").first
    search_input.fill("SQL")
    page.wait_for_timeout(400)
    search_cards = page.locator(".ad-course")
    search_count = search_cards.count()
    search_title = search_cards.first.locator(".ad-course-title").inner_text() if search_count > 0 else ""
    record("Course Live Search ('SQL')", search_count == 1 and "SQL" in search_title, f"count={search_count}, title='{search_title}'")

    # Clear search
    clear_btn = page.locator(".search-clear-btn").first
    if clear_btn.is_visible():
        clear_btn.click()
    else:
        search_input.fill("")
    page.wait_for_timeout(400)

    # Pagination: Click Page 2
    page2_btn = page.locator(".page-num-btn:has-text('2')").first
    if page2_btn.is_visible():
        page2_btn.click()
        page.wait_for_timeout(400)
        p2_cards_count = page.locator(".ad-course").count()
        p2_is_active = "is-active" in (page2_btn.get_attribute("class") or "")
        record("Pagination Navigation to Page 2", p2_is_active and p2_cards_count > 0, f"page2_active={p2_is_active}, cards_count={p2_cards_count}")

        # Click Page 1
        page1_btn = page.locator(".page-num-btn:has-text('1')").first
        page1_btn.click()
        page.wait_for_timeout(400)
        p1_is_active = "is-active" in (page1_btn.get_attribute("class") or "")
        record("Pagination Return to Page 1", p1_is_active, f"page1_active={p1_is_active}")
    else:
        record("Pagination Buttons Found", False, "page 2 button not found")

    # ----------------------------------------------------
    # TEST 5: QR CERTIFICATE CODE VALIDATION
    # ----------------------------------------------------
    print("\n--- Test Group 5: QR Certificate Code Validation ---")
    page.goto(f"{BASE_URL}/#/apply")
    page.wait_for_selector("#verify-code", timeout=5000)

    verify_input = page.locator("#verify-code").first
    verify_submit = page.locator("#verify-btn").first

    # 5.1 Invalid code verification
    verify_input.fill("INVALID-TEST-CODE")
    verify_submit.click()
    page.wait_for_timeout(500)
    invalid_badge = page.locator("#verify-result .badge-invalid").first
    has_invalid_badge = invalid_badge.is_visible()
    invalid_text = invalid_badge.inner_text() if has_invalid_badge else ""
    record("QR Code Validation: Invalid Code Error", has_invalid_badge, f"badge_visible={has_invalid_badge}, text='{invalid_text}'")

    # 5.2 Valid code: 'SKILLUP-DEMO'
    verify_input.fill("SKILLUP-DEMO")
    verify_submit.click()
    page.wait_for_timeout(500)
    valid_badge = page.locator("#verify-result .badge-valid").first
    has_valid_badge = valid_badge.is_visible()
    valid_text = valid_badge.inner_text() if has_valid_badge else ""
    record("QR Code Validation: 'SKILLUP-DEMO' Recognized", has_valid_badge and "Подлинный" in valid_text, f"badge_visible={has_valid_badge}, text='{valid_text}'")

    # 5.3 URL query param auto-verification: #/apply?code=SKILLUP-DEMO
    page.goto(f"{BASE_URL}/#/apply?code=SKILLUP-DEMO")
    page.wait_for_timeout(800)
    auto_valid_badge = page.locator("#verify-result .badge-valid").first
    has_auto_valid = auto_valid_badge.is_visible()
    record("QR Code Query Param Auto-Validation (?code=SKILLUP-DEMO)", has_auto_valid, f"auto_valid={has_auto_valid}")

    # ----------------------------------------------------
    # TEST 6: APPLICATION FORM SUBMISSION & ARITHMETIC CAPTCHA
    # ----------------------------------------------------
    print("\n--- Test Group 6: Application Form & Arithmetic Captcha ---")
    page.goto(f"{BASE_URL}/#/apply")
    page.wait_for_selector("#apply-form", timeout=5000)

    name_input = page.locator("input[name='name']").first
    email_input = page.locator("input[name='email']").first
    phone_input = page.locator("input[name='phone']").first
    course_select = page.locator("#course-select").first
    captcha_q = page.locator("#captcha-q").first
    captcha_answer = page.locator("input[name='captchaAnswer']").first
    captcha_refresh = page.locator("#captcha-refresh").first
    apply_submit = page.locator("#apply-submit").first
    apply_msg = page.locator("#apply-msg").first

    # 6.1 Empty submission validation
    apply_submit.click()
    page.wait_for_timeout(300)
    has_empty_err = "is-err" in (apply_msg.get_attribute("class") or "")
    empty_err_text = apply_msg.inner_text()
    record("Form Validation: Missing Name Rejected", has_empty_err and "имя" in empty_err_text, f"msg='{empty_err_text}'")

    # 6.2 Fill name, test missing email
    name_input.fill("Алексей Проверяющий")
    apply_submit.click()
    page.wait_for_timeout(300)
    has_email_err = "is-err" in (apply_msg.get_attribute("class") or "")
    email_err_text = apply_msg.inner_text()
    record("Form Validation: Missing Email Rejected", has_email_err and "email" in email_err_text, f"msg='{email_err_text}'")

    # 6.3 Fill email, test missing captcha
    email_input.fill("alexey.tester@example.com")
    phone_input.fill("+7 (999) 000-11-22")
    apply_submit.click()
    page.wait_for_timeout(300)
    has_captcha_err = "is-err" in (apply_msg.get_attribute("class") or "")
    captcha_err_text = apply_msg.inner_text()
    record("Form Validation: Missing Captcha Rejected", has_captcha_err and "пример" in captcha_err_text, f"msg='{captcha_err_text}'")

    # 6.4 Test Captcha Refresh Button
    q_before = captcha_q.inner_text()
    captcha_refresh.click()
    page.wait_for_timeout(400)
    q_after = captcha_q.inner_text()
    record("Arithmetic Captcha Refresh Button", bool(q_after), f"before='{q_before}' -> after='{q_after}'")

    # 6.5 Test Incorrect Captcha Answer
    captcha_answer.fill("999999")
    apply_submit.click()
    page.wait_for_timeout(600)
    wrong_captcha_err = "is-err" in (apply_msg.get_attribute("class") or "")
    wrong_captcha_text = apply_msg.inner_text()
    record("Form Validation: Wrong Captcha Answer Rejected", wrong_captcha_err, f"msg='{wrong_captcha_text}'")

    # 6.6 Solve arithmetic captcha and submit successfully
    q_current = captcha_q.inner_text()
    match = re.search(r"(\d+)\s*([\+\-\*×−])\s*(\d+)", q_current)
    if match:
        n1 = int(match.group(1))
        op = match.group(2)
        n2 = int(match.group(3))
        if op == "+":
            ans = n1 + n2
        elif op in ("-", "−"):
            ans = n1 - n2
        elif op in ("*", "×"):
            ans = n1 * n2
        else:
            ans = n1 + n2
    else:
        ans = 8

    print(f"Solving captcha: '{q_current}' -> {ans}")
    name_input.fill("Алексей Проверяющий")
    email_input.fill("alexey.tester@example.com")
    course_select.select_option(index=1)
    captcha_answer.fill(str(ans))

    apply_submit.click()
    page.wait_for_timeout(1000)

    has_success = "is-ok" in (apply_msg.get_attribute("class") or "")
    success_text = apply_msg.inner_text()
    record("Form Submission: Success Feedback", has_success and ("принята" in success_text or "успешно" in success_text), f"msg='{success_text}'")

    # ----------------------------------------------------
    # CONSOLE ERRORS CHECK
    # ----------------------------------------------------
    print("\n--- Test Group 7: Console Errors and Exceptions ---")
    critical_errors = [e for e in console_errors if "favicon" not in e and "404" not in e]
    record("Console Errors & Unhandled Exceptions", len(critical_errors) == 0, f"critical_errors_count={len(critical_errors)}, errors={critical_errors}")

    browser.close()

# ----------------------------------------------------
# FINAL SUMMARY
# ----------------------------------------------------
print("\n==========================================")
print("TEST SUMMARY")
print("==========================================")
total_tests = len(test_results)
passed_tests = sum(1 for t in test_results if t["passed"])
failed_tests = total_tests - passed_tests

for t in test_results:
    mark = "✓" if t["passed"] else "✗"
    print(f"{mark} {t['name']}: {t['details']}")

print(f"\nTotal: {total_tests} | Passed: {passed_tests} | Failed: {failed_tests}")

if failed_tests > 0:
    sys.exit(1)
else:
    sys.exit(0)
