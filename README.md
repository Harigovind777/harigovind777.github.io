# harigovind777.github.io

My portfolio — [harigovind777.github.io](https://harigovind777.github.io)

Hand-written HTML, CSS and JavaScript. No framework, no build step, no
dependencies; the only requests beyond the site itself are the webfonts
(Geist, Geist Mono, Kalam).

One quiet column on dotted paper, in cool greys with a blue pen. It opens
dark; the toggle switches to light and remembers. The colour lives in the
banner.

## The banner

The first thing on the page is the Kerala backwaters, drawn in SVG
(`js/scene.js`), and **its time goes with the theme: dark mode is midnight,
light mode is noon**. The Western Ghats are behind, palms
along the far bank, a Kochi fishing net that dips into the water and comes back
up, a houseboat drifting past with its boatman, and a coconut palm swaying in
front. By day there are birds and the sun's glint on the water; at night,
stars, a crescent moon, fireflies and the boat's lit windows.

Switching the theme runs the day on to the other time, so light mode arrives
as a sunrise and dark mode as a dusk, in about a second and a half. With
`prefers-reduced-motion` it goes straight there.

- **The day is eight keyframes** (night, before dawn, sunrise, morning, noon,
  afternoon, dusk, blue hour). Every colour in the drawing is a CSS custom
  property, set from the two keyframes either side of the time shown and
  blended between them. The stylesheet holds midnight and noon exactly, so
  the page opens on the right scene before the script runs, with nothing to
  jump. The sun and moon ride an arc that starts and ends just
  under the hills, so dawn and dusk show them low on the horizon.
- **Drag across it to run the day** forward or back: a full width of drag is a
  full day. *Switch to your time* shows the visitor's own clock and follows
  it. It is a real slider to assistive tech (`role="slider"`): arrows move
  half an hour, Page Up/Down three hours, Home and End go to the start and end
  of the day.
- **Tap the water** and a ripple spreads and fades.
- **It only claims sideways movement** (`touch-action: pan-y`), so a vertical
  swipe on a phone still scrolls the page.
- The motion is CSS animation, and it pauses while the banner is off screen.
  With `prefers-reduced-motion` nothing moves on its own; dragging still works.
- Without JavaScript it is midnight, from the stylesheet's defaults.

My own time, in Trivandrum, sits beside my location in the intro.

## The rest of the page

- Projects are a two-column grid of cards. A card opens its full write-up
  (numbers, screenshot, links) in a sheet, a native `<dialog>`, and the address
  follows it (`#work-wildid`), so a project can be linked to directly. Without
  JavaScript every card shows its write-up inline.
- The GitHub contribution calendar is a static snapshot (see below), in a blue
  ramp.
- The stack: every skill by category (languages, frameworks, data and ML,
  databases, tools, methods), each a pill with its icon. See below.
- The blue pen underlines and circles two words in the headline; with
  `prefers-reduced-motion` they are already drawn.

## The stack

One categorized list, generated from the same data as everything else about
skills, so nothing in it is said twice.

- **Ink to signal.** At rest every icon is the same muted grey. A pill that is
  hovered or chosen takes its brand colour, on a faint tint of it. Each brand
  has a colour for light paper and one for dark (`--al` and `--ad`, set on the
  pill). A few are chosen by hand: near-black marks turn white on dark paper,
  and Django and pandas get a lighter shade of their own hue. The rest are
  the brand's own hue, moved to the nearest lightness with at least 3:1
  contrast on the pill in that theme.
- **The stacks I actually used.** A skill with projects behind it shows how
  many, and names them on the page (`data-work`). From those, each skill knows
  which others share a project with it. Pointing at Python lights PyTorch,
  FastAPI, pandas, scikit-learn and the rest of what went with it, across
  every category, and dims the others. A tap chooses a skill, so it stays lit,
  and the projects open in a panel on the line beneath it. Tap again, *Clear*
  or Esc lets it go.
- Only a real mouse previews (`pointerType`, and `(hover: hover)` in CSS), so
  a tap on a phone never leaves a pill lit. The keyboard gets the same preview
  on focus, and the pills with projects are toggle buttons (`aria-pressed`).
- **Methods get their own glyphs**, 16 × 16 and stroke-only, so they follow the
  theme: a finite element mesh, a Gaussian process fit whose band pinches at
  each observation, two signals of different fidelity fused into one, a
  train/test split with a gap between, and request and response. Object
  detection, VS Code and Playwright are drawn the same way, since Simple Icons
  no longer carries the last two.
- Without JavaScript each skill with projects lists them under its name.

## Layout

```
index.html                 the page, the backwaters drawing included
styles.css                 white paper, cool greys, a blue pen (#2F55D4); the scene's motion
js/main.js                 theme, local time, copy email, project sheet, links into the page
js/scene.js                the day's keyframes, the sun and moon, dragging, ripples
js/skills.js               the stack: which skills go together, lighting, the panel
assets/                    favicon, link preview, project screenshots, skill-icons.json, resume PDF
```

Two parts of `index.html` are generated, each between its own markers:

```bash
cd assets
python3 build_constellation.py   # the stack (skills:start/end), and skills.svg
python3 build_contributions.py   # the GitHub calendar (contributions:start/end); needs `gh auth login`
```

`build_constellation.py` holds which project uses which skill, the categories,
the hairline glyphs and the brand colours, and also draws `skills.svg`, a
self-animating skill graph for my GitHub profile README, which strips
JavaScript. The brand icons come from `assets/skill-icons.json`: only the ones
used, copied from Simple Icons, with their paths unchanged.

## Tests

```bash
node --test tests/*.test.mjs        # the day's colours, sun and moon, which skills go together, page content
python3 -m http.server 8099 &
python tests/smoke.py               # the page, in Chromium and WebKit, phone and desktop
```

`tests/smoke.py` needs Python with `playwright` and its browsers. It checks that
the scene shows the visitor's time and changes under a drag, a finger and the
arrow keys, and goes back to now; that a tap on the water ripples; that a
vertical swipe on it still scrolls; that it stops moving off screen and holds
still under reduced motion; that project sheets open, close (Esc, backdrop,
button) and hand focus back; that pointing at a skill lights its stack and
dims the rest (.35 light, .28 dark), and moving away lets go; that a tap,
Enter, Clear and Esc choose and let go, with no hover left behind on a phone;
that links from the stack open the right sheet or row; the theme toggle, copy email and the calendar; and that the page
works without JavaScript and fits a 320 px screen.

## Credits

Brand icons are from [Simple Icons](https://simpleicons.org) (CC0). The marks
belong to their owners and are used only to name the tools. Three carry
licences of their own: the Git logo by Jason Long, under
[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/); the JavaScript
logo by Christopher Williams, under the MIT licence; and Duke, OpenJDK's
mascot, under the BSD 3-Clause licence.
