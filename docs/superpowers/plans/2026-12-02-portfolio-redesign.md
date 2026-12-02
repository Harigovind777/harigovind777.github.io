# Portfolio redesign (lanyard badge) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild harigovind777.github.io as a black-and-red portfolio whose first screen is a draggable ID badge on a red lanyard, with the live gyroid in place of a photo.

**Architecture:** Static site, hand-written. Pure logic (Code 128 encoding, rope physics, gyroid rasteriser) lives in small ES modules that run in Node for tests; `js/main.js` wires them to the DOM. Markup and styles are rewritten from scratch; content is carried over from the current `index.html` and brought up to date.

**Tech Stack:** HTML, CSS, ES modules (no build step, no dependencies). Tests: `node --test` for modules, a Playwright script (`tests/smoke.py`, run with any Python that has `playwright`) for the page.

**Spec:** `docs/superpowers/specs/2026-12-02-portfolio-redesign-design.md`

## Global Constraints

- No libraries, no framework, no build step; the only third-party requests are Google Fonts (Big Shoulders Display 800/900, Geist 400/500, Geist Mono 400/500).
- Tokens: `--black #000000`, `--panel #141414`, `--line #2A2A2A`, `--bone #F1EEE8`, `--muted #8C8A85`, `--red #FF2A1F`.
- Nothing copied from the Framer template: no text, images, logos.
- Barcode text is exactly `github.com/Harigovind777`.
- `prefers-reduced-motion: reduce`: badge hangs still with a fixed tilt, one gyroid frame, no scroll reveals.
- Only the badge captures pointer drags; the page must scroll on touch everywhere else.
- Page must read top to bottom with JavaScript off.
- Never add Co-Authored-By or any Claude footer to commits.

## Review Focus

1. A thumb swipe that starts on the badge on a phone: the badge swings and the page does not jump; a swipe that starts beside it scrolls the page. (Task 4 smoke test)
2. A quick tap on the badge flips it; a drag that ends where it began does not. (Task 4)
3. Window resize or phone rotation while the badge is swinging: the lanyard re-anchors to the new top centre, no NaN transforms. (Task 4)
4. Hero scrolled off screen or tab hidden: gyroid and physics stop drawing. (Task 3)
5. Narrow phone (320 px wide): giant name, badge and footer name fit without sideways scrolling. (Task 6)

---

### Task 1: Code 128 barcode module

**Files:**
- Create: `js/code128.js`
- Test: `tests/code128.test.mjs`

**Interfaces:**
- Produces: `encode128B(text: string) -> number[]` (alternating bar/space widths in modules, starting with a bar, start B through stop, no quiet zone); `checksum128B(text: string) -> number`; `barcodeSVG(text: string, height = 40) -> string` (an `<svg>` string, `viewBox="0 0 W H"`, one `<rect>` per bar, `shape-rendering="crispEdges"`).

- [ ] **Step 1: Write the failing tests**

```js
import { test } from "node:test"; import assert from "node:assert/strict";
import { encode128B, checksum128B, barcodeSVG } from "../js/code128.js";
test("checksum of the GitHub text", () => assert.equal(checksum128B("github.com/Harigovind777"), 9));
test("checksum of Hi", () => assert.equal(checksum128B("Hi"), 84));
test("module count", () => assert.equal(encode128B("github.com/Harigovind777").reduce((a, b) => a + b, 0), 299));
test("starts with start-B 211214 and ends with stop 2331112", () => {
  const w = encode128B("Hi");
  assert.deepEqual(w.slice(0, 6), [2, 1, 1, 2, 1, 4]);
  assert.deepEqual(w.slice(-7), [2, 3, 3, 1, 1, 1, 2]);
});
test("rejects characters outside Code 128 B", () => assert.throws(() => encode128B("ക")));
test("svg has one rect per bar", () => {
  const bars = Math.ceil(encode128B("Hi").length / 2);
  assert.equal((barcodeSVG("Hi").match(/<rect /g) || []).length, bars);
});
```

- [ ] **Step 2: Run and see them fail** — `node --test tests/` → FAIL, module not found.
- [ ] **Step 3: Implement `js/code128.js`** with the standard 107-entry Code 128 width table; value = charCode − 32; checksum = (104 + Σ valueᵢ·i) mod 103.
- [ ] **Step 4: Run** — `node --test tests/` → all pass.
- [ ] **Step 5: Commit** — `git add js/code128.js tests/code128.test.mjs && git commit -m "Add a Code 128 barcode encoder for the badge"`

### Task 2: Rope physics module

**Files:**
- Create: `js/rope.js`
- Test: `tests/rope.test.mjs`

**Interfaces:**
- Produces: `createRope({ anchor: {x, y}, segments: number, length: number }) -> Rope` where `Rope = { points: {x, y, px, py}[], step(dt: number, gravity = 2200): void, setAnchor(x, y): void, pin(i, x, y): void, unpin(): void, angle(): number /* radians of the last segment from vertical */, speed(): number /* px/s of the last point */ }`. Verlet integration, 8 constraint iterations, damping 0.985, `dt` clamped to 1/30 s.

- [ ] **Step 1: Write the failing tests**

```js
test("hangs straight down at rest", () => { const r = createRope({ anchor: { x: 100, y: 0 }, segments: 10, length: 200 });
  for (let i = 0; i < 600; i++) r.step(1 / 60);
  const end = r.points.at(-1); assert.ok(Math.abs(end.x - 100) < 1); assert.ok(Math.abs(end.y - 200) < 4); });
test("keeps its length within 2 percent after a hard pull", () => { /* pin(last, 400, 50) for 30 steps, unpin, 300 steps; sum of segment lengths within 200 ± 4 */ });
test("never produces NaN with a huge dt", () => { /* step(5) ten times; every coordinate is finite */ });
test("setAnchor moves the first point", () => { /* setAnchor(300, 10); step; points[0] equals {300, 10} */ });
test("angle and speed are zero at rest and non-zero mid-swing", () => { /* … */ });
```

- [ ] **Step 2: Run** — `node --test tests/` → rope tests FAIL.
- [ ] **Step 3: Implement `js/rope.js`.**
- [ ] **Step 4: Run** — all pass.
- [ ] **Step 5: Commit** — `git commit -m "Add rope physics for the lanyard"`

### Task 3: Gyroid rasteriser module

**Files:**
- Create: `js/gyroid.js` (logic moved out of today's `main.js`, same lookup-table trick)
- Test: `tests/gyroid.test.mjs`

**Interfaces:**
- Produces: `gyroidField(x, y, z) -> number` (= sin x·cos y + sin y·cos z + sin z·cos x); `renderGyroid(buf: Uint8ClampedArray, n: number, z: number, phase: number, palette: { strut: [r,g,b,a], rim: [r,g,b], edge: number, thickness: number, span: number }) -> void`; `createGyroidView(canvas, palette) -> { draw(z, phase): void }`; constants `Z_MID = 0.78`, `Z_AMP = 0.18` (the slice stays inside 0.60–0.95).
- Palettes (exported): `BADGE` = bone struts on red-black rim, `FIELD` = deep red struts (alpha ≤ 0.55) for the dim background.

- [ ] **Step 1: Write the failing tests** — `gyroidField(0,0,0) === 0`; `gyroidField(π/2, 0, 0) === 1` (±1e-9); `renderGyroid` into n = 64 at z = Z_MID fills between 15 % and 85 % of pixels with alpha > 0 (a real lattice, not empty, not solid); output differs between z = 0.62 and z = 0.94.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement**; `createGyroidView` owns an `ImageData` the size of the canvas and calls `renderGyroid` into it.
- [ ] **Step 4: Run** — all pass.
- [ ] **Step 5: Commit** — `git commit -m "Move the gyroid renderer into a testable module"`

### Task 4: The new page and the badge

**Files:**
- Rewrite: `index.html`, `styles.css`
- Create: `js/lanyard.js`, `js/main.js` (replaces root `main.js`, which is deleted)
- Create: `tests/smoke.py`

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces: `createLanyard({ stage: HTMLElement, strap: SVGPathElement, badge: HTMLElement, onMotion: (speed: number, angle: number) => void, reduced: boolean }) -> { destroy(): void }`. The badge is a `<button class="badge" aria-pressed="false">` containing `.badge__front` and `.badge__back`; flipping sets `aria-pressed="true"` and class `is-flipped`. A press counts as a tap when it moves under 6 px and lasts under 300 ms. Enter/Space flip; ArrowLeft/ArrowRight add a 600 px/s sideways kick. `touch-action: none` on the badge only.
- Swing to slice: `main.js` maps `onMotion` to slice depth: `z = Z_MID + clamp(angle / 0.9, −1, 1) · Z_AMP`, eased, shared by the badge window canvas (`#gyroid-badge`, 240×240) and the background field (`#gyroid-field`, 360×360 scaled up with CSS, opacity ≈ 0.35).
- Markup order: header (HR mark, Menu button), hero (`.hero` with field canvas, chip "Trivandrum, Kerala", tagline, lanyard stage, giant `<h1>` "HARIGOVIND R" with the R in `.red`), `#work`, `#experience`, `#about`, `#stack`, `#education`, footer (red block: three columns Pages / Contact / Elsewhere, then "HARIGOVIND R" in giant black type, then a thin line with © 2026). Section labels `(01)`–`(05)`. Section copy is carried over from the current `index.html` (Task 5 adds the new projects and numbers).
- Badge front: "Portfolio" / "2026", window canvas, chip "Open to internships", "Harigovind", "Web dev · ML", `github.com/Harigovind777` + barcode from `barcodeSVG`. Back: email `hmk94302@gmail.com`, LinkedIn, GitHub links, "Tap to turn back".

- [ ] **Step 1: Write `tests/smoke.py`** (Playwright; base URL argument, default `http://localhost:8099/`), checks at 390×844 (touch) and 1440×900, Chromium and WebKit:
  - no page errors or console errors from this origin;
  - `scrollWidth - innerWidth <= 0`;
  - dragging the badge 160 px sideways changes its computed `transform`;
  - a click without movement sets `aria-pressed="true"`; a 120 px drag that returns to its start leaves it `"false"`;
  - a touch swipe starting 40 px left of the badge scrolls the page (`scrollY` increases); one starting on the badge does not;
  - resizing 1440 → 800 → 1440 mid-swing leaves every point finite (`window.__lanyardOK()` returns true);
  - with `reduced_motion="reduce"` the badge transform is identical across two reads 500 ms apart;
  - with JavaScript disabled, all five section headings are visible.
- [ ] **Step 2: Run** — `python tests/smoke.py` against `python3 -m http.server 8099` → FAIL.
- [ ] **Step 3: Build** `index.html`, `styles.css`, `js/lanyard.js`, `js/main.js` to the spec's layout and tokens; strap drawn as an SVG path through the rope points with "HARIGOVIND" repeated along it (`<textPath>`); badge transform = translate to the last rope point, `rotate(angle)`, `rotateY(sideways velocity · 0.04 deg, clamped ±35°)`; pause the loop when the hero is not intersecting or the tab is hidden (Review Focus 4).
- [ ] **Step 4: Run** — `node --test tests/` and `python tests/smoke.py` → all pass; look at screenshots at both sizes.
- [ ] **Step 5: Commit** — `git commit -m "Rebuild the page around a draggable lanyard badge"`

### Task 5: Work rows, menu, stack graph and up-to-date content

**Files:**
- Modify: `index.html`, `styles.css`, `js/main.js`
- Create: `js/constellation.js` (today's graph code, moved; restyled through CSS only)
- Modify: `assets/build_constellation.py` (new palette; projects `bhaktiganam`, `glasslock`, `pictalog`; skills `swift`, `fastapi`, `react`), then re-run it
- Create: `assets/shots/bhaktiganam.jpg`, `assets/shots/scaffold.jpg`, `assets/shots/medlab.jpg` (Playwright captures, 1200 px wide, JPEG q≈80)
- Test: extend `tests/smoke.py`

**Interfaces:**
- Work rows: each project is `<article class="row">` with `<button class="row__head" aria-expanded="false" aria-controls="p-<id>">` and a `<div class="row__body" id="p-<id>" hidden>`; one open at a time; WildID and the bone scaffold first, then Bhaktiganam, Pictalog (label "in progress"), GlassLock, Agent-Ready Task API, Medlab, Voter Lookup, Resume Analyzer, ZSI Field App.
- New copy facts: Bhaktiganam — devotional songs for every god worshipped in Kerala in Malayalam, Tamil and Hindi, plays inside the page for pooja, lists refreshed nightly, built for a temple near home, live at harigovind777.github.io/bhaktiganam. Pictalog — any product list (spreadsheet, CSV, Word, PDF, photo of a price list) into a catalog with a realistic AI photo per product; FastAPI server, React app, local image model on a Mac helper; repo github.com/Harigovind777/pictalog. GlassLock — lock a Mac from an iPhone; frosted lock screen that keeps work running; Swift; repo github.com/Harigovind777/glasslock.
- Bone scaffold numbers (from that repo's `results/metrics.json` and `ACCURACY.md`): 1,864 simulated specimens, 18 architectures, 63 measured rows from 12 papers; leakage: random-split R² 0.977 vs grouped 0.548 on simulations, printability accuracy 0.747 random vs 0.593 grouped by publication against a 0.555 majority baseline; fusion R² 0.83 with four trusted points.
- Menu: `<button class="menu-btn" aria-expanded aria-controls="menu">` opens `<nav id="menu" class="menu" hidden>`; Esc and any link close it; focus moves to the first link and back to the button.

- [ ] **Step 1: Extend `tests/smoke.py`**: clicking a row head sets `aria-expanded="true"` and shows its body, and opening another closes the first; menu opens, Esc closes it and focus returns to the Menu button; the graph has 12 project nodes and 18 skill nodes; every `<img>` loaded; every in-page `href="#…"` has a target.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement**, re-run `cd assets && python3 build_constellation.py`, capture the screenshots.
- [ ] **Step 4: Run** — all pass.
- [ ] **Step 5: Commit** — `git commit -m "Add the work rows, menu, stack graph and current projects"`

### Task 6: Finish: icons, preview image, README, final pass

**Files:**
- Rewrite: `assets/favicon.svg` (red square, bone "HR" in a condensed weight), `assets/og.jpg` (1200×630 capture of the new hero), `README.md` (describe the badge, swing-to-slice, the barcode; remove stamp and petal notes)
- Delete: `assets/skills.svg` only if `build_constellation.py` no longer writes it (it does today; keep it).
- Test: `tests/smoke.py` adds a 320×640 run.

- [ ] **Step 1: Add the 320×640 case** (Review Focus 5) and an `og.jpg` size check (1200×630).
- [ ] **Step 2: Run** → FAIL until assets exist and the layout fits.
- [ ] **Step 3: Make the assets, fix anything the 320 px run finds, update README.**
- [ ] **Step 4: Run everything** — `node --test tests/` and `python tests/smoke.py` (Chromium + WebKit) → pass; review screenshots at 320, 390 and 1440.
- [ ] **Step 5: Commit** — `git commit -m "Add the new icon, preview image and README"`. Do not push: ask first.
