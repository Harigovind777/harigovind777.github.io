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
- The skill index: tap a skill and the work that uses it opens under its line.
  Its links open the project's sheet, or a job's row.
- The blue pen underlines and circles two words in the headline; with
  `prefers-reduced-motion` they are already drawn.

## Layout

```
index.html                 the page, the backwaters drawing included
styles.css                 white paper, cool greys, a blue pen (#2F55D4); the scene's motion
js/main.js                 theme, local time, copy email, project sheet, links into the page
js/scene.js                the day's keyframes, the sun and moon, dragging, ripples
js/skills.js               the skill index
assets/                    favicon, link preview, project screenshots
```

Two parts of `index.html` are generated, each between its own markers:

```bash
cd assets
python3 build_constellation.py   # the skill index (skills:start/end), and skills.svg
python3 build_contributions.py   # the GitHub calendar (contributions:start/end); needs `gh auth login`
```

`build_constellation.py` holds which project uses which skill, and also draws
`skills.svg`, a self-animating skill graph for my GitHub profile README, which
strips JavaScript.

## Tests

```bash
node --test tests/*.test.mjs        # the day's colours, sun and moon, page content
python3 -m http.server 8099 &
python tests/smoke.py               # the page, in Chromium and WebKit, phone and desktop
```

`tests/smoke.py` needs Python with `playwright` and its browsers. It checks that
the scene shows the visitor's time and changes under a drag, a finger and the
arrow keys, and goes back to now; that a tap on the water ripples; that a
vertical swipe on it still scrolls; that it stops moving off screen and holds
still under reduced motion; that project sheets open, close (Esc, backdrop,
button) and hand focus back; that links from the skill index open the right
sheet or row; the theme toggle, copy email and the calendar; and that the page
works without JavaScript and fits a 320 px screen.
