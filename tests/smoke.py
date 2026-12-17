"""Page checks for the portfolio, in Chromium and WebKit, phone and desktop.

Needs a Python with `playwright` and its browsers. Serve the site, then run:

    python3 -m http.server 8099 &
    python tests/smoke.py [base_url]

CHROMIUM_EXE / WEBKIT_EXE point at browser binaries if Playwright's own are
not installed. SHOTS=<dir> saves a screenshot of each page it checks.
"""
import os
import re
import sys
import time

from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8099/"
SHOTS = os.environ.get("SHOTS")
failures = []


def check(ok, what):
    print(("  ok   " if ok else "  FAIL ") + what)
    if not ok:
        failures.append(what)


def watch_errors(page):
    errs = []
    page.on("pageerror", lambda e: errs.append(f"pageerror: {e}"))
    page.on("console", lambda m: m.type == "error" and BASE in (m.location or {}).get("url", BASE)
            and errs.append(f"console: {m.text}"))
    return errs


def no_errors(errs):
    check(not errs, "no errors" + ("" if not errs else f": {errs[:3]}"))


def clock(page):
    return page.text_content("#scene-time")


def now_text(page):
    """The visitor's time, the way the scene writes it."""
    return page.evaluate("""() => { const d = new Date(), h = d.getHours();
        return `${(h + 11) % 12 + 1}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; }""")


def scene_box(page):
    return page.evaluate("""() => { const r = document.querySelector('#scene').getBoundingClientRect();
        return { left: r.left, top: r.top, w: r.width, h: r.height, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }""")


def running(page):
    return page.evaluate("""() => document.querySelector('#scene').getAnimations({ subtree: true })
        .filter((a) => a.playState === 'running').length""")


def touch_swipe(page, x, y, dx=0, dy=-300):
    """A real finger swipe (Chromium only, through the DevTools protocol)."""
    cdp = page.context.new_cdp_session(page)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
    steps = 12
    for i in range(1, steps + 1):
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove",
                 "touchPoints": [{"x": x + dx * i / steps, "y": y + dy * i / steps}]})
        time.sleep(0.016)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    page.wait_for_timeout(600)


def run_page(browser, name, ctx_args, engine):
    print(f"[{engine} {name}]")
    ctx = browser.new_context(**ctx_args)
    page = ctx.new_page()
    errs = watch_errors(page)
    page.goto(BASE, wait_until="networkidle")
    page.wait_for_timeout(1200)
    if SHOTS:
        page.screenshot(path=f"{SHOTS}/{engine}-{name}-top.png")
        page.screenshot(path=f"{SHOTS}/{engine}-{name}-full.png", full_page=True)

    overflow = page.evaluate("document.scrollingElement.scrollWidth - innerWidth")
    check(overflow <= 0, f"no sideways scroll (overflow {overflow}px)")
    sky = page.evaluate("document.querySelector('#scene').style.getPropertyValue('--sky-top')")
    check(sky.startswith("rgb("), f"the scene takes its colours from the clock (--sky-top {sky!r})")
    check(clock(page) == "12:00 am", f"the scene opens at midnight ({clock(page)})")
    check(page.evaluate("document.documentElement.dataset.theme") == "dark", "in dark mode")
    check(page.evaluate("document.querySelector('#scene').style.getPropertyValue('--stars')") == "1", "and at night: the stars are out")
    check(page.is_visible("#scene-now"), "a Switch to your time button is offered")
    local = page.text_content("#local-time")
    check(bool(re.fullmatch(r", where it’s \d{1,2}:\d{2} [ap]m", local)), f"my local time sits beside where I am ({local!r})")

    b = scene_box(page)
    before = clock(page)
    page.mouse.move(b["left"] + 60, b["y"])
    page.mouse.down()
    page.mouse.move(b["left"] + 60 + b["w"] / 4, b["y"], steps=10)
    page.mouse.up()
    page.wait_for_timeout(200)
    after = clock(page)
    check(after != before, f"dragging across the scene changes the time ({before} → {after})")
    page.click("#scene-now")
    page.wait_for_timeout(100)
    check(clock(page) == now_text(page) and page.is_hidden("#scene-now"), "Switch to your time shows the visitor's own time")
    if page.viewport_size["width"] > 420:   # narrow screens use the short form
        check(page.is_visible(".scene__where"), "and says so: “where you are”")
    page.mouse.move(b["left"] + 60, b["y"])
    page.mouse.down()
    page.mouse.move(b["left"] + 60 + b["w"] / 5, b["y"], steps=6)
    page.mouse.up()
    check(page.is_visible("#scene-now"), "a drag away from your time offers the button again")
    page.click("#scene-now")

    b = scene_box(page)
    before = clock(page)
    page.mouse.click(b["x"] - 60, b["top"] + b["h"] * 0.86)   # the water
    page.wait_for_timeout(120)
    check(page.locator("#ripples ellipse").count() >= 1, "a tap on the water leaves a ripple")
    check(clock(page) == before, "a tap is not a drag: the time stays put")
    page.mouse.click(b["x"] - 60, b["top"] + 20)               # the sky
    page.wait_for_timeout(1900)
    check(page.locator("#ripples ellipse").count() == 0, "ripples fade away, and the sky makes none")

    if engine == "chromium" and ctx_args.get("has_touch"):
        page.evaluate("scrollTo(0, 0)")
        page.wait_for_timeout(200)
        b = scene_box(page)
        touch_swipe(page, b["x"], b["y"] + 40, dy=-300)
        check(page.evaluate("scrollY") > 50, "a vertical swipe on the scene scrolls the page")
        page.evaluate("scrollTo(0, 0)")
        page.wait_for_timeout(300)
        b = scene_box(page)
        before = clock(page)
        touch_swipe(page, b["left"] + 30, b["y"], dx=b["w"] * 0.5, dy=0)
        check(clock(page) != before, f"a sideways swipe on the scene changes the time ({before} → {clock(page)})")

    page.evaluate("scrollTo(0, 0)")
    page.focus("#scene")
    v0 = int(page.get_attribute("#scene", "aria-valuenow"))
    page.keyboard.press("ArrowRight")
    v1 = int(page.get_attribute("#scene", "aria-valuenow"))
    check((v1 - v0) % 1440 == 30, f"the right arrow moves half an hour on ({v0} → {v1})")
    page.keyboard.press("End")
    check(clock(page) == "11:59 pm", f"End goes to the end of the day ({clock(page)})")
    page.keyboard.press("Home")
    check(clock(page) == "12:00 am", f"Home goes back to midnight ({clock(page)})")

    check(running(page) > 3, f"the boat, the palm and the net move ({running(page)} animations)")
    page.evaluate("scrollTo(0, document.scrollingElement.scrollHeight)")
    page.wait_for_timeout(500)
    check(running(page) == 0, f"they stop once the scene is scrolled away ({running(page)} still running)")
    page.evaluate("scrollTo(0, 0)")
    no_errors(errs)
    ctx.close()


def run_projects(browser, engine, name, ctx_args):
    print(f"[{engine} projects and jobs, {name}]")
    ctx = browser.new_context(**ctx_args)
    page = ctx.new_page()
    errs = watch_errors(page)
    page.goto(BASE, wait_until="networkidle")

    page.locator("#work-scaffold .proj__open").click()
    page.wait_for_timeout(400)
    is_open = page.evaluate("document.querySelector('#sheet').open")
    title = page.text_content("#sheet-title")
    check(is_open and title == "Bone scaffold lab", f"a card opens its sheet (open={is_open}, title={title!r})")
    check(page.locator("#sheet .metrics li").count() == 4, "the sheet shows the project's numbers")
    check(page.locator("#sheet .shot img").is_visible(), "the sheet shows the screenshot")
    check(page.evaluate("location.hash") == "#work-scaffold", "the address points at the open project")
    box = page.evaluate("(() => { const r = document.querySelector('#sheet').getBoundingClientRect(); return [r.top, r.bottom, innerHeight]; })()")
    check(box[0] >= 0 and box[1] <= box[2] + 1, f"the sheet fits on screen {box}")
    page.keyboard.press("Escape")
    page.wait_for_timeout(300)
    check(not page.evaluate("document.querySelector('#sheet').open"), "Esc closes the sheet")
    focus = page.evaluate("document.activeElement.textContent")
    check(focus == "Bone scaffold lab", f"focus returns to the card ({focus!r})")
    check(page.evaluate("location.hash") == "", "closing clears the address")

    page.locator("#work-glasslock .proj__open").click()
    page.wait_for_timeout(300)
    page.mouse.click(8, 8)   # the backdrop
    page.wait_for_timeout(300)
    check(not page.evaluate("document.querySelector('#sheet').open"), "a click on the backdrop closes the sheet")

    page.locator("#work-medlab .proj__open").click()
    page.wait_for_timeout(300)
    page.locator(".sheet__close").click()
    page.wait_for_timeout(300)
    check(not page.evaluate("document.querySelector('#sheet').open"), "the close button closes the sheet")

    links = page.evaluate("[...document.querySelectorAll('#work-medlab .proj__links a')].map((a) => a.href)")
    check(len(links) == 2, f"a card's icon links stay links, not part of the card's button {links}")

    page.locator("#job-nielit summary").click()
    page.wait_for_timeout(200)
    check(page.locator("#job-nielit .item__body").is_visible(), "a job opens on a tap")
    page.locator("#job-medlab summary").click()
    page.wait_for_timeout(200)
    states = page.evaluate("[...document.querySelectorAll('details.item')].map((d) => d.open)")
    check(states == [True, False], f"opening one job closes the other {states}")

    page.goto(BASE + "#work-wildid", wait_until="networkidle")
    page.wait_for_timeout(400)
    check(page.evaluate("document.querySelector('#sheet').open") and page.text_content("#sheet-title") == "WildID",
          "a link to #work-wildid opens WildID's sheet")

    bad_imgs = page.evaluate("""async () => {
        const srcs = [...new Set([...document.images].map((i) => i.currentSrc || i.src).concat(['assets/og.jpg', 'assets/favicon.svg']))];
        const res = await Promise.all(srcs.map((s) => fetch(s).then((r) => r.ok ? null : s).catch(() => s)));
        return res.filter(Boolean); }""")
    check(not bad_imgs, f"every image exists {bad_imgs}")
    no_errors(errs)
    ctx.close()


# Where the skill panel sits: right after the last pill on its skill's line
# (in that skill's category), below that pill, holding that skill's links.
PANEL = """() => {
    const panel = document.querySelector('.skills__panel');
    const btn = document.querySelector('.skill__name[aria-pressed="true"]');
    if (!panel || panel.hidden || !btn) return { open: false };
    const li = btn.closest('.skill'), r = li.getBoundingClientRect(), p = panel.getBoundingClientRect();
    const words = [...li.parentElement.querySelectorAll(':scope > .skill')];
    const after = words.slice(words.indexOf(li) + 1);
    const sameLine = after.filter((w) => w.compareDocumentPosition(panel) & Node.DOCUMENT_POSITION_FOLLOWING);
    const nextLine = after.filter((w) => panel.compareDocumentPosition(w) & Node.DOCUMENT_POSITION_FOLLOWING);
    return { open: true, inRow: panel.parentElement === li.parentElement, below: p.top >= r.bottom - 1,
             sameLineAbove: sameLine.every((w) => w.getBoundingClientRect().bottom <= p.top + 1),
             nextLineBelow: nextLine.every((w) => w.getBoundingClientRect().top >= p.bottom - 1),
             links: panel.querySelectorAll('a').length, clear: Boolean(panel.querySelector('.skills__clear')) };
}"""

# Which pills are lit, near (used with the lit one) and dimmed, and the colours.
TRACE = """() => {
    const of = (id) => document.querySelector(`.skill[data-skill="${id}"]`);
    const icon = (id) => getComputedStyle(of(id).querySelector('.skill__icon')).color;
    return { tracing: document.querySelector('#skills').classList.contains('is-tracing'),
             lit: [...document.querySelectorAll('.skill.is-lit')].map((c) => c.dataset.skill),
             near: [...document.querySelectorAll('.skill.is-near')].map((c) => c.dataset.skill).sort(),
             swift: +getComputedStyle(of('swift')).opacity, pytorch: +getComputedStyle(of('pytorch')).opacity,
             iconPython: icon('python'), iconSwift: icon('swift'),
             muted: getComputedStyle(document.documentElement).getPropertyValue('--muted').trim() };
}"""
PY_STACK = sorted(["dart", "flutter", "pandas", "sklearn", "typescript", "django", "fastapi", "flask", "numpy", "pytorch", "react", "scipy"])


def rgb(hexc):
    return "rgb({}, {}, {})".format(*(int(hexc[i:i + 2], 16) for i in (1, 3, 5)))


def run_skills(browser, engine, name, viewport):
    print(f"[{engine} skill index, {name}]")
    ctx = browser.new_context(viewport=viewport)
    page = ctx.new_page()
    errs = watch_errors(page)
    page.goto(BASE, wait_until="networkidle")
    py = page.locator('.skill[data-skill="python"] .skill__name')
    py.scroll_into_view_if_needed()

    t = page.evaluate(TRACE)
    check(not t["tracing"] and t["iconPython"] == rgb(t["muted"]), f"at rest nothing is lit, and the icons are muted grey {t}")
    if name == "desktop":
        py.hover()
        page.wait_for_timeout(260)
        t = page.evaluate(TRACE)
        check(t["tracing"] and t["lit"] == ["python"] and t["near"] == PY_STACK,
              f"hovering Python lights it and the skills used with it {t['lit']} {t['near']}")
        check(abs(t["swift"] - 0.28) < 0.02 and t["pytorch"] == 1, f"the rest dim (dark mode: .28) {t['swift']}, {t['pytorch']}")
        check(t["iconPython"] != rgb(t["muted"]), f"Python's icon takes its colour ({t['iconPython']})")
        page.mouse.move(2, 2)
        page.wait_for_timeout(420)   # a 90 ms grace for crossing a gap, then the 180 ms fade
        t = page.evaluate(TRACE)
        check(not t["tracing"] and t["swift"] == 1, f"moving away lets them all go {t}")
        page.locator('.skill[data-skill="java"] .skill__name').hover()
        page.wait_for_timeout(260)
        t = page.evaluate(TRACE)
        check(not t["tracing"], "a skill with no projects behind it lights only itself")
        page.mouse.move(2, 2)

    py.click()
    page.wait_for_timeout(150)
    st = page.evaluate(PANEL)
    check(st.get("open") and st["links"] == 4 and st["clear"], f"tapping Python opens its 4 projects, with Clear {st}")
    check(st.get("inRow") and st.get("below") and st.get("sameLineAbove") and st.get("nextLineBelow"),
          f"the panel opens in Languages, on the line under Python {st}")
    page.mouse.move(2, 2)
    page.wait_for_timeout(260)
    t = page.evaluate(TRACE)
    check(t["tracing"] and t["lit"] == ["python"] and py.get_attribute("aria-pressed") == "true",
          f"once chosen it stays lit, pressed, with the pointer gone {t['lit']}")
    py.click()
    page.wait_for_timeout(150)
    check(not page.evaluate(PANEL)["open"] and py.get_attribute("aria-pressed") == "false", "tapping it again lets it go")

    py.click()
    page.wait_for_timeout(150)
    page.click(".skills__clear")
    page.wait_for_timeout(150)
    focus = page.evaluate("document.activeElement.textContent.startsWith('Python')")
    check(not page.evaluate(PANEL)["open"] and focus, f"Clear closes it and focus goes back to Python ({focus})")

    py.click()
    page.wait_for_timeout(150)
    page.keyboard.press("Escape")
    page.wait_for_timeout(100)
    closed = not page.evaluate(PANEL)["open"]
    focus = page.evaluate("document.activeElement.textContent.startsWith('Python')")
    check(closed and focus, f"Esc closes it and focus stays on Python (closed={closed}, focus={focus})")

    # The keyboard: Tab onto a skill previews its stack; Enter chooses it.
    # (Safari's Tab skips buttons unless set to include them; Option-Tab doesn't.)
    page.evaluate("""() => { const h = document.querySelector('#h-stack'); h.tabIndex = -1; h.focus(); }""")
    page.keyboard.press("Alt+Tab" if engine == "webkit" else "Tab")
    page.wait_for_timeout(260)
    t = page.evaluate(TRACE)
    where = page.evaluate("[document.activeElement.tagName, document.activeElement.className, document.activeElement.closest('.skill')?.dataset.skill]")
    check(where[2] == "python" and t["lit"] == ["python"], f"Tab reaches Python and previews its stack {t['lit']} {where}")
    page.keyboard.press("Enter")
    page.wait_for_timeout(150)
    check(py.get_attribute("aria-pressed") == "true" and page.evaluate(PANEL)["open"], "Enter chooses it")
    page.keyboard.press("Enter")
    page.wait_for_timeout(150)
    check(py.get_attribute("aria-pressed") == "false", "and Enter again lets it go")

    py.click()
    page.wait_for_timeout(150)
    page.locator(".skills__panel a", has_text="WildID").click()
    page.wait_for_timeout(400)
    check(page.evaluate("document.querySelector('#sheet').open") and page.text_content("#sheet-title") == "WildID",
          "a project in the panel opens its sheet")
    page.keyboard.press("Escape")
    page.wait_for_timeout(300)
    check(page.evaluate("document.activeElement.textContent.startsWith('WildID')"),
          "closing it returns focus to the link in the panel")

    page.locator(".skills__panel a", has_text="NIELIT").click()
    page.wait_for_function("""() => new Promise((done) => {   // the page scrolls smoothly
        let y = scrollY; const id = setInterval(() => { if (scrollY === y) { clearInterval(id); done(true); } y = scrollY; }, 120); })""")
    top = page.evaluate("document.getElementById('job-nielit').getBoundingClientRect().top")
    check(page.evaluate("document.getElementById('job-nielit').open") and 0 <= top < viewport["height"],
          f"a job in the panel opens its row and brings it into view (top={top:.0f})")
    no_errors(errs)
    ctx.close()


def run_skills_touch_light(browser, engine):
    """A phone in light mode: a tap chooses, a second tap lets go, and nothing stays lit."""
    print(f"[{engine} skill index, phone, light, touch]")
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=engine == "chromium")
    ctx.add_init_script("localStorage.setItem('theme', 'light')")
    page = ctx.new_page()
    errs = watch_errors(page)
    page.goto(BASE, wait_until="networkidle")
    py = page.locator('.skill[data-skill="python"] .skill__name')
    py.scroll_into_view_if_needed()
    py.tap()
    page.wait_for_timeout(260)
    t = page.evaluate(TRACE)
    check(t["tracing"] and t["lit"] == ["python"] and page.evaluate(PANEL)["open"], f"a tap chooses Python {t['lit']}")
    check(abs(t["swift"] - 0.35) < 0.02, f"the rest dim (light mode: .35) {t['swift']}")
    py.tap()
    page.wait_for_timeout(260)
    t = page.evaluate(TRACE)
    check(not t["tracing"] and t["swift"] == 1 and not page.evaluate(PANEL)["open"], f"a second tap lets go, with nothing left lit {t}")
    bg = page.evaluate("getComputedStyle(document.querySelector('.skill[data-skill=\"python\"] .skill__name')).backgroundColor")
    check(bg in ("rgb(255, 255, 255)", "rgba(0, 0, 0, 0)"), f"and no hover tint sticks to the pill ({bg})")
    overflow = page.evaluate("document.querySelector('#stack').scrollWidth > document.querySelector('#stack').clientWidth")
    check(not overflow, "the stack fits the phone's width")
    no_errors(errs)
    ctx.close()


def run_theme_and_copy(browser, engine):
    print(f"[{engine} theme, email, calendar]")
    ctx = browser.new_context(viewport={"width": 1280, "height": 800}, color_scheme="light")
    if engine == "chromium":
        ctx.grant_permissions(["clipboard-read", "clipboard-write"])
    page = ctx.new_page()
    errs = watch_errors(page)
    page.goto(BASE, wait_until="networkidle")

    bg = lambda: page.evaluate("getComputedStyle(document.querySelector('.page')).backgroundColor")
    theme = lambda: page.evaluate("document.documentElement.dataset.theme")
    dark = bg()
    check(theme() == "dark" and clock(page) == "12:00 am", f"it opens dark, at midnight ({theme()}, {clock(page)})")
    page.click("#theme")
    page.wait_for_timeout(500)
    mid = clock(page)
    check(mid not in ("12:00 am", "12:00 pm"), f"switching runs the day on, not a jump ({mid} half a second in)")
    page.wait_for_timeout(1800)
    check(theme() == "light" and bg() != dark and clock(page) == "12:00 pm",
          f"light mode is noon ({theme()}, {clock(page)}, {dark} → {bg()})")
    check(page.get_attribute("#theme", "aria-label") == "Switch to dark theme, and midnight", "the toggle says what it will do next")
    page.reload(wait_until="networkidle")
    first = page.evaluate("getComputedStyle(document.querySelector('#scene')).getPropertyValue('--sky-top').trim()")
    check(theme() == "light" and clock(page) == "12:00 pm", "the choice survives a reload, scene and all")
    check(first in ("#3c8ee7", "rgb(60 142 231)"), f"and opens straight onto noon, with no night first ({first})")
    page.click("#theme")
    page.wait_for_timeout(2600)
    check(theme() == "dark" and clock(page) == "12:00 am", f"dark mode is midnight again ({theme()}, {clock(page)})")
    b = scene_box(page)
    page.mouse.move(b["left"] + 60, b["y"]); page.mouse.down()
    page.mouse.move(b["left"] + 60 + b["w"] / 6, b["y"], steps=5); page.mouse.up()
    page.click("#theme")
    page.wait_for_timeout(2600)
    check(clock(page) == "12:00 pm", f"after a drag, switching still lands on noon ({clock(page)})")
    page.click("#theme")
    page.wait_for_timeout(2600)

    if engine == "chromium":
        page.click("#copy-email")
        page.wait_for_timeout(150)
        label = page.text_content("#copy-email .btn__label")
        got = page.evaluate("navigator.clipboard.readText()")
        check(label == "Copied" and got == "hmk94302@gmail.com", f"Copy email copies it ({label!r}, {got!r})")
    else:
        check(page.get_attribute("#copy-email", "href") == "mailto:hmk94302@gmail.com", "the email button falls back to mailto")

    cells = page.locator(".cal__cells .c:not(.c-pad)").count()
    check(364 <= cells <= 372, f"the calendar has a cell for every day of the year ({cells})")
    no_errors(errs)
    ctx.close()

    ctx = browser.new_context(viewport={"width": 390, "height": 844}, color_scheme="light")
    page = ctx.new_page()
    page.goto(BASE, wait_until="networkidle")
    check(page.evaluate("document.documentElement.dataset.theme") == "dark" and clock(page) == "12:00 am",
          "it opens dark at midnight even on a light system")
    at_end = page.evaluate("(() => { const s = document.querySelector('.cal__scroll'); return s.scrollWidth - s.clientWidth - s.scrollLeft; })()")
    check(at_end <= 1, f"on a phone the calendar opens scrolled to today ({at_end}px short)")
    ctx.close()


def run_small(browser, engine):
    print(f"[{engine} 320px phone]")
    ctx = browser.new_context(viewport={"width": 320, "height": 640}, device_scale_factor=2, has_touch=True,
                              is_mobile=engine == "chromium")
    page = ctx.new_page()
    errs = watch_errors(page)
    page.goto(BASE, wait_until="networkidle")
    page.wait_for_timeout(600)
    if SHOTS:
        page.screenshot(path=f"{SHOTS}/{engine}-small-top.png")
    overflow = page.evaluate("document.scrollingElement.scrollWidth - innerWidth")
    check(overflow <= 0, f"no sideways scroll at 320px (overflow {overflow}px)")
    wide = page.evaluate("""() => ['.name', '.lede', '.sec__title', '.proj', '.item__head', '.dock', '.bar']
        .flatMap((s) => [...document.querySelectorAll(s)])
        .filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
        .map((el) => el.className)""")
    check(not wide, f"names, cards and the bar fit at 320px {wide}")
    clash = page.evaluate("""() => { const a = document.querySelector('.scene__hint').getBoundingClientRect(),
        b = document.querySelector('.scene__clock').getBoundingClientRect();
        return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; }""")
    check(not clash, "the scene's hint and clock don't overlap")
    right = page.evaluate("document.querySelector('.scene__hint').getBoundingClientRect().right")
    check(right <= 320, f"the hint fits ({right:.0f}px)")
    og = page.evaluate("""() => new Promise((ok) => { const i = new Image();
        i.onload = () => ok([i.naturalWidth, i.naturalHeight]); i.onerror = () => ok(null); i.src = 'assets/og.jpg'; })""")
    check(og == [1200, 630], f"the link preview image is 1200x630 {og}")
    no_errors(errs)
    ctx.close()


def run_reduced(browser, engine):
    print(f"[{engine} reduced motion]")
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
    page = ctx.new_page()
    page.goto(BASE, wait_until="networkidle")
    page.wait_for_timeout(600)
    check(running(page) == 0, f"with reduced motion nothing in the scene moves on its own ({running(page)} running)")
    boat = page.evaluate("getComputedStyle(document.querySelector('.boat-track')).transform")
    check(boat not in ("none", ""), f"the boat still sits on the water ({boat})")
    offset = page.evaluate("getComputedStyle(document.querySelector('.pen path')).strokeDashoffset")
    check(offset in ("0", "0px"), f"the pen marks are drawn already, not drawn in ({offset})")
    b = scene_box(page)
    before = clock(page)
    page.mouse.move(b["left"] + 40, b["y"])
    page.mouse.down()
    page.mouse.move(b["left"] + 40 + b["w"] / 3, b["y"], steps=8)
    page.mouse.up()
    check(clock(page) != before, "dragging still changes the time: that motion is yours")
    page.click("#theme")
    page.wait_for_timeout(50)
    check(clock(page) == "12:00 pm", f"switching theme goes straight to noon, without running the day ({clock(page)})")
    ctx.close()


def run_no_js(browser, engine):
    print(f"[{engine} no JavaScript]")
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, java_script_enabled=False)
    page = ctx.new_page()
    page.goto(BASE, wait_until="load")
    for sid in ("experience", "work", "github", "stack", "education"):
        check(page.locator(f"#{sid} h2").first.is_visible(), f"#{sid} heading is visible without JavaScript")
    check(page.locator("#work-wildid .proj__more").is_visible(), "without JavaScript each project shows its write-up")
    check(page.locator("#skill-python a").first.is_visible(), "without JavaScript each skill lists its projects")
    sky = page.evaluate("getComputedStyle(document.querySelector('#scene')).getPropertyValue('--sky-top').trim()")
    check(sky == "#0b1430", f"without JavaScript the scene is the same night ({sky!r})")
    check(page.locator("#scene .scene__art").is_visible() and page.is_hidden(".scene__clock"),
          "the drawing shows, and the clock (which needs the script) does not")
    ctx.close()


with sync_playwright() as p:
    engines = [
        ("chromium", p.chromium, os.environ.get("CHROMIUM_EXE"),
         {"viewport": {"width": 390, "height": 844}, "device_scale_factor": 3, "is_mobile": True, "has_touch": True}),
        ("webkit", p.webkit, os.environ.get("WEBKIT_EXE"), p.devices["iPhone 13"]),
    ]
    for engine, kind, exe, phone in engines:
        browser = kind.launch(executable_path=exe) if exe else kind.launch()
        desktop = {"viewport": {"width": 1440, "height": 900}}
        run_page(browser, "phone", phone, engine)
        run_page(browser, "desktop", desktop, engine)
        run_projects(browser, engine, "desktop", desktop)
        run_projects(browser, engine, "phone", phone)
        run_skills(browser, engine, "desktop", {"width": 1440, "height": 900})
        run_skills(browser, engine, "phone", {"width": 390, "height": 844})
        run_skills_touch_light(browser, engine)
        run_theme_and_copy(browser, engine)
        run_small(browser, engine)
        run_reduced(browser, engine)
        run_no_js(browser, engine)
        browser.close()

print(f"\n{len(failures)} failed" if failures else "\nall passed")
sys.exit(1 if failures else 0)
