"""Page checks for the portfolio, in Chromium and WebKit, phone and desktop.

Needs a Python with `playwright` and its browsers. Serve the site, then run:

    python3 -m http.server 8099 &
    python tests/smoke.py [base_url]

CHROMIUM_EXE / WEBKIT_EXE point at browser binaries if Playwright's own are
not installed. SHOTS=<dir> saves a screenshot of each page it checks.
"""
import os
import sys
import time

from playwright.sync_api import sync_playwright

try:  # optional: decode the badge's barcode off the screen
    import zxingcpp
    from PIL import Image
except ImportError:
    zxingcpp = None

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


def badge_box(page):
    return page.evaluate("""() => { const r = document.querySelector('.badge__window').getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2, left: r.left, top: r.top, w: r.width, h: r.height }; }""")


def flipped(page):
    return page.get_attribute(".badge__flip", "aria-pressed") == "true"


def faces(page):
    return tuple(page.evaluate("""() => ['.badge__front', '.badge__back'].map(
        (s) => getComputedStyle(document.querySelector(s)).visibility)"""))


def transform(page):
    return page.evaluate("getComputedStyle(document.querySelector('.badge')).transform")


def settle(page, ms=1800):
    page.wait_for_timeout(ms)


def touch_swipe(page, x, y, dy=-300):
    """A real finger swipe (Chromium only, through the DevTools protocol)."""
    cdp = page.context.new_cdp_session(page)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
    steps = 12
    for i in range(1, steps + 1):
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x, "y": y + dy * i / steps}]})
        time.sleep(0.016)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    page.wait_for_timeout(600)


def finite_geometry(page):
    return page.evaluate("""() => {
        const t = document.querySelector('.badge').style.transform + ' ' +
                  (document.querySelector('#strap-band') || { getAttribute: () => '' }).getAttribute('d');
        return !/NaN|Infinity/.test(t); }""")


def run_page(browser, name, ctx_args, engine):
    print(f"[{engine} {name}]")
    ctx = browser.new_context(**ctx_args)
    page = ctx.new_page()
    errs = watch_errors(page)
    page.goto(BASE, wait_until="networkidle")
    settle(page)
    if SHOTS:
        page.screenshot(path=f"{SHOTS}/{engine}-{name}-hero.png")
        page.screenshot(path=f"{SHOTS}/{engine}-{name}-full.png", full_page=True)

    overflow = page.evaluate("document.scrollingElement.scrollWidth - innerWidth")
    check(overflow <= 0, f"no sideways scroll (overflow {overflow}px)")

    b = badge_box(page)
    rest = transform(page)
    page.mouse.move(b["x"], b["y"])
    page.mouse.down()
    page.mouse.move(b["x"] + 160, b["y"] + 20, steps=10)
    held = transform(page)
    page.mouse.up()
    check(held != rest, "dragging the badge moves it")
    settle(page, 2500)

    check(faces(page) == ("visible", "hidden"), f"only the front shows before a tap {faces(page)}")
    b = badge_box(page)
    page.mouse.click(b["x"], b["y"])
    page.wait_for_timeout(900)
    check(flipped(page), "a tap turns the badge over")
    check(faces(page) == ("hidden", "visible"), f"only the back shows after a tap {faces(page)}")
    h = page.evaluate("""() => { const r = document.querySelector('.badge__hello').getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }""")
    page.mouse.click(h["x"], h["y"])   # a plain part of the back, not one of its links
    page.wait_for_timeout(700)
    check(not flipped(page), "a second tap turns it back")

    settle(page, 1500)
    b = badge_box(page)
    page.mouse.move(b["x"], b["y"])
    page.mouse.down()
    page.mouse.move(b["x"] + 120, b["y"], steps=6)
    page.mouse.move(b["x"], b["y"], steps=6)
    page.mouse.up()
    page.wait_for_timeout(500)
    check(not flipped(page), "a drag that ends where it began does not turn it over")

    if engine == "chromium" and ctx_args.get("has_touch"):
        settle(page, 1500)
        b = badge_box(page)
        page.evaluate("scrollTo(0, 0)")
        x_side = max(8, b["left"] - 40)
        touch_swipe(page, x_side, b["y"])
        check(page.evaluate("scrollY") > 50, "a swipe beside the badge scrolls the page")
        page.evaluate("scrollTo(0, 0)")
        page.wait_for_timeout(300)
        b = badge_box(page)
        touch_swipe(page, b["x"], b["y"])
        check(page.evaluate("scrollY") < 5, "a swipe on the badge does not scroll the page")

    page.evaluate("scrollTo(0, 0)")
    b = badge_box(page)
    page.mouse.move(b["x"], b["y"])
    page.mouse.down()
    page.mouse.move(b["x"] - 150, b["y"], steps=5)
    page.mouse.up()
    vp = page.viewport_size
    page.set_viewport_size({"width": 800, "height": vp["height"]})
    page.wait_for_timeout(120)
    page.set_viewport_size(vp)
    page.wait_for_timeout(400)
    check(finite_geometry(page), "resizing mid-swing leaves the badge and strap well formed")

    check(not errs, "no errors" + ("" if not errs else f": {errs[:3]}"))
    ctx.close()


def run_content(browser, engine):
    print(f"[{engine} rows, menu, graph, links]")
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    errs = watch_errors(page)
    page.goto(BASE, wait_until="networkidle")

    heads = page.locator(".row__head")
    heads.nth(0).click()
    page.wait_for_timeout(200)
    first_open = page.evaluate("document.querySelectorAll('.row')[0].open")
    body_shown = page.locator(".row").nth(0).locator(".row__body").is_visible()
    check(first_open and body_shown, "tapping a project opens it")
    heads.nth(2).click()
    page.wait_for_timeout(200)
    states = page.evaluate("[...document.querySelectorAll('.row')].map((r) => r.open)")
    check(states[2] and not states[0] and sum(states) == 1, f"opening another project closes the first {states}")

    page.click(".menu-btn")
    page.wait_for_timeout(150)
    check(page.is_visible("#menu"), "the menu opens")
    check(page.evaluate("document.activeElement.closest('#menu') !== null"), "focus moves into the menu")
    page.keyboard.press("Escape")
    page.wait_for_timeout(150)
    check(page.is_hidden("#menu"), "Esc closes the menu")
    check(page.evaluate("document.activeElement.classList.contains('menu-btn')"), "focus returns to the Menu button")

    ratio = page.evaluate("""() => {
        const lum = (c) => { const [r, g, b] = c.match(/\\d+/g).slice(0, 3).map((v) => { v /= 255;
            return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        const closed = [...document.querySelectorAll('.row:not([open]) .row__title')].at(-1);
        return (lum(getComputedStyle(closed).color) + 0.05) / 0.05; }""")
    check(ratio >= 3, f"closed project names have at least 3:1 contrast ({ratio:.2f}:1)")

    draws = page.evaluate("""() => new Promise((done) => {
        let n = 0; const orig = CanvasRenderingContext2D.prototype.putImageData;
        CanvasRenderingContext2D.prototype.putImageData = function (...a) { n++; return orig.apply(this, a); };
        scrollTo(0, document.scrollingElement.scrollHeight);
        setTimeout(() => { const before = n; setTimeout(() => done(n - before), 1200); }, 600); })""")
    check(draws == 0, f"the gyroid stops drawing once the first screen is scrolled away ({draws} draws)")
    page.evaluate("scrollTo(0, 0)")

    counts = page.evaluate("[document.querySelectorAll('.node--project').length, document.querySelectorAll('.node--skill').length]")
    check(counts == [12, 18], f"the graph has 12 projects and 18 skills {counts}")

    bad_imgs = page.evaluate("""async () => {
        const srcs = [...new Set([...document.images].map((i) => i.currentSrc || i.src))];
        const res = await Promise.all(srcs.map((s) => fetch(s).then((r) => r.ok ? null : s).catch(() => s)));
        return res.filter(Boolean); }""")
    check(not bad_imgs, f"every image exists {bad_imgs}")
    dead = page.evaluate("""() => [...document.querySelectorAll('a[href^="#"]')]
        .map((a) => a.getAttribute('href')).filter((h) => h.length > 1 && !document.getElementById(h.slice(1)))""")
    check(not dead, f"every in-page link has a target {dead}")
    check(not errs, "no errors" + ("" if not errs else f": {errs[:3]}"))
    ctx.close()


def run_small(browser, engine):
    print(f"[{engine} 320px phone]")
    ctx = browser.new_context(viewport={"width": 320, "height": 640}, device_scale_factor=2, has_touch=True,
                              is_mobile=engine == "chromium")
    page = ctx.new_page()
    errs = watch_errors(page)
    page.goto(BASE, wait_until="networkidle")
    settle(page)
    if SHOTS:
        page.screenshot(path=f"{SHOTS}/{engine}-small-hero.png")
    overflow = page.evaluate("document.scrollingElement.scrollWidth - innerWidth")
    check(overflow <= 0, f"no sideways scroll at 320px (overflow {overflow}px)")
    wide = page.evaluate("""() => ['.hero__name', '.foot__name', '.badge', '.sec__title']
        .flatMap((s) => [...document.querySelectorAll(s)])
        .filter((el) => el.scrollWidth > el.clientWidth + 1 || el.getBoundingClientRect().right > innerWidth + 1)
        .map((el) => el.className)""")
    check(not wide, f"name, badge and titles fit at 320px {wide}")
    og = page.evaluate("""() => new Promise((ok) => { const i = new Image();
        i.onload = () => ok([i.naturalWidth, i.naturalHeight]); i.onerror = () => ok(null); i.src = 'assets/og.jpg'; })""")
    check(og == [1200, 630], f"the link preview image is 1200x630 {og}")
    check(not errs, "no errors" + ("" if not errs else f": {errs[:3]}"))
    ctx.close()


def run_reduced(browser, engine):
    print(f"[{engine} reduced motion]")
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=2, reduced_motion="reduce")
    page = ctx.new_page()
    page.goto(BASE, wait_until="networkidle")
    page.wait_for_timeout(600)
    a = transform(page)
    page.wait_for_timeout(500)
    check(a == transform(page), "with reduced motion the badge hangs still")
    if zxingcpp and SHOTS:   # the badge hangs still here, so its barcode can be photographed
        shot = f"{SHOTS}/{engine}-barcode.png"
        page.locator(".badge__barcode").screenshot(path=shot)
        got = [r.text for r in zxingcpp.read_barcodes(Image.open(shot))]
        check("Harigovind777" in got, f"a barcode reader reads the badge {got}")
    ctx.close()


def run_no_js(browser, engine):
    print(f"[{engine} no JavaScript]")
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, java_script_enabled=False)
    page = ctx.new_page()
    page.goto(BASE, wait_until="load")
    for sid in ("work", "experience", "about", "stack", "education"):
        check(page.locator(f"#{sid} h2").first.is_visible(), f"#{sid} heading is visible without JavaScript")
    ctx.close()


with sync_playwright() as p:
    engines = [
        ("chromium", p.chromium, os.environ.get("CHROMIUM_EXE"),
         {"viewport": {"width": 390, "height": 844}, "device_scale_factor": 3, "is_mobile": True, "has_touch": True}),
        ("webkit", p.webkit, os.environ.get("WEBKIT_EXE"), p.devices["iPhone 13"]),
    ]
    for engine, kind, exe, phone in engines:
        browser = kind.launch(executable_path=exe) if exe else kind.launch()
        run_page(browser, "phone", phone, engine)
        run_page(browser, "desktop", {"viewport": {"width": 1440, "height": 900}}, engine)
        run_content(browser, engine)
        run_small(browser, engine)
        run_reduced(browser, engine)
        run_no_js(browser, engine)
        browser.close()

print(f"\n{len(failures)} failed" if failures else "\nall passed")
sys.exit(1 if failures else 0)
