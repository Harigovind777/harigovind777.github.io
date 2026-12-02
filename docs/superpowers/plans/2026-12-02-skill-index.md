# Skill Index Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Take Bhaktiganam off the portfolio and replace the Stack section's skill graph with a tappable skill index.

**Architecture:** `assets/build_constellation.py` stays the one home of the skill↔project mapping; it writes the index as static HTML between markers in `index.html` (and still writes `skills.svg` for the GitHub profile). A small `js/skills.js` turns the static index into big tappable words with one panel that opens on the line under the tapped word.

**Tech Stack:** Hand-written HTML/CSS/ES modules, Python 3 generator, node:test, Playwright (Chromium + WebKit).

**Spec:** `docs/superpowers/specs/2026-12-02-skill-index-design.md`

## Global Constraints
- No dependencies, no build step; the page must read top to bottom without JavaScript.
- Palette and type stay: black, bone #F1EEE8, red #FF2A1F; Big Shoulders Display / Geist / Geist Mono.
- No co-author or Claude lines in commits. Don't push `main` without asking (it is the live site).
- Don't copy text/images from the Framer template.

## Review Focus
1. Tapping a skill on the last line of the wrap: the panel must still open under it, not above or off the end.
2. Resizing (or rotating a phone) with a panel open: the panel must move to sit under its word's new line.
3. A project link inside the panel: the target row must open, not just scroll into view closed.
4. Keyboard: Tab to a skill, Enter opens, Esc closes and focus stays on the skill.
5. 320 px screens: the largest skill names must not overflow sideways.

Items 1, 3 and 5 get Playwright checks in Task 3; 2 and 4 are covered by the same checks (re-placement on resize, Esc).

---

### Task 1: Take Bhaktiganam off the portfolio; give rows ids

**Files:**
- Modify: `index.html` (work rows), `assets/build_constellation.py` (PROJECTS, EDGES)
- Delete: `assets/shots/bhaktiganam.jpg`
- Test: `tests/content.test.mjs`

**Interfaces:** Produces row ids `work-wildid`, `work-scaffold`, `work-pictalog`, `work-glasslock`, `work-agentapi`, `work-medlab`, `work-voter`, `work-resume`, `work-zsi`, and `job-nielit` on the NIELIT experience `<li>`.

- [ ] **Step 1: Failing tests** in `tests/content.test.mjs`:
  - `"Bhaktiganam is not on the page"`: `assert.doesNotMatch(html, /bhaktiganam/i)`.
  - `"work rows are numbered 01 to 09 in order"`: the `row__num` spans read `["01",…,"09"]`.
  - `"every work row has an id to link to"`: the ids of `<details class="row"` are exactly the nine above, in page order.
- [ ] **Step 2:** `node --test tests/content.test.mjs` → Expected: the three new tests FAIL.
- [ ] **Step 3:** Delete the Bhaktiganam row and its screenshot; renumber; add the ids; add `id="job-nielit"`; drop `bhaktiganam` from PROJECTS and EDGES; run `cd assets && python3 build_constellation.py`.
- [ ] **Step 4:** `node --test tests/*.test.mjs` → Expected: all PASS.
- [ ] **Step 5:** Commit "Take Bhaktiganam off the portfolio".

### Task 2: Generate the skill index; remove the graph

**Files:**
- Modify: `assets/build_constellation.py`, `index.html` (Stack section), `styles.css`, `js/main.js`, `README.md`
- Delete: `js/constellation.js`
- Test: `tests/content.test.mjs`

**Interfaces:**
- Produces markup, between `<!-- skills:start -->` and `<!-- skills:end -->`:
  `<ul class="skills" id="skills">` › `<li class="skill skill--l|m|s" data-n="N">` › `<button class="skill__name" type="button" aria-expanded="false">Name<sup>N</sup></button>` + `<p class="skill__work" id="skill-<id>">` › `<a href="#work-…">Project<span>kind</span></a>`…
- Tiers: `l` for N ≥ 4, `m` for 2–3, `s` for 1. Order: N descending, then name A–Z.
- Kinds: team → "team project", thesis → "thesis", internship → "internship", project → "project".
- "This site" links to `https://github.com/Harigovind777/harigovind777.github.io`.

- [ ] **Step 1: Failing tests:**
  - `"the skill index lists 18 skills"`: 18 `class="skill skill--` items between the markers.
  - `"Python is backed by WildID, Bone scaffold lab, NIELIT and Pictalog"`: the Python item's links are `#work-wildid`, `#work-scaffold`, `#job-nielit`, `#work-pictalog`.
  - `"every skill-index link points at something on the page"`: each `href="#…"` in the index has a matching `id="…"`.
  - `"the old graph is gone"`: no `graph-data`, no `constel`, and `js/constellation.js` does not exist.
- [ ] **Step 2:** Run → Expected: four FAIL.
- [ ] **Step 3:** Generator: add each project's page label and href; replace the JSON writer with an HTML writer that substitutes between the markers (fail loudly if the markers are missing); keep `skills.svg`. In `index.html` replace the graph block (hint, svg, fallback, graph-data script) with the markers; update the subtitle to "Tap a skill to see the work that uses it." Delete `js/constellation.js`, its import and call, and the `.constel*`, `.edge`, `.node*` CSS. Add `.skills` CSS: the static (no-JS) look is a readable index; README layout list and generator paragraph updated. Regenerate.
- [ ] **Step 4:** `node --test tests/*.test.mjs` → Expected: all PASS.
- [ ] **Step 5:** Commit "Replace the skill graph with a skill index".

### Task 3: Tap a skill, open its panel under its line

**Files:**
- Create: `js/skills.js`
- Modify: `js/main.js`, `styles.css`, `tests/smoke.py`

**Interfaces:**
- `initSkills(root: HTMLElement): void`: one `<li class="skills__panel" role="region">` reused for every skill; placed after the last `.skill` whose `offsetTop` equals the tapped one's; filled with a clone of that skill's `.skill__work` links; button gets `aria-expanded="true"` and `aria-controls` pointing at the panel; tapping again or Esc closes (focus stays on the button); a ResizeObserver on `root` re-places an open panel.
- `main.js`: a click on any `a[href^="#work-"]` sets that row's `open = true` before the browser scrolls to it.

- [ ] **Step 1: Failing smoke checks** (replace the graph count check in `run_content`):
  - tapping "Python" shows the panel; its top is below Python's bottom and above the next line's top; it lists 4 links.
  - tapping the last skill in the wrap opens the panel below it.
  - clicking "WildID" in the panel opens the WildID row.
  - Esc closes the panel and focus stays on the skill button.
  - no-JS run: the Python item's projects are visible.
- [ ] **Step 2:** Run `smoke.sh` → Expected: the new checks FAIL.
- [ ] **Step 3:** Implement `js/skills.js`, wire it in `main.js`, add the open/closed CSS (tapped word red; panel full width, project names large with kind in mono). Check 320 px.
- [ ] **Step 4:** `node --test tests/*.test.mjs` and `smoke.sh` → Expected: all pass; screenshots of desktop and phone reviewed.
- [ ] **Step 5:** Commit "Open a skill's projects under it".
