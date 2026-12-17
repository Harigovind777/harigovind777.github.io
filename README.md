# harigovind777.github.io

My portfolio — [harigovind777.github.io](https://harigovind777.github.io)

Hand-written HTML, CSS and JavaScript. No framework, no build step, no
dependencies; the only requests beyond the site itself are the webfonts
(Geist, Geist Mono, Kalam).

One quiet column on dotted paper, in a light and a dark theme, with one loud
thing at the top.

## The banner

The first thing on the page is a live slice through a **gyroid**: the level set
of `sin x·cos y + sin y·cos z + sin z·cos x = 0`, the scaffold geometry from my
thesis, drawn as bone-white struts on lanyard red (`js/gyroid.js`,
`js/banner.js`).

- **Slide to slice.** Moving a pointer or a finger across the banner sets the
  slice depth `z`, so you cut through the 3D structure the way a CT scan would.
  It is a real slider to assistive tech (`role="slider"`), and the arrow keys
  move it too.
- **It only claims sideways movement** (`touch-action: pan-y`), so a vertical
  swipe on a phone still scrolls the page.
- **Cheap enough to animate.** `x` depends only on the column and `y` only on
  the row, and `z` is constant across a frame, so the sines and cosines collapse
  into lookup tables: two multiplies and two adds per pixel instead of six trig
  calls. The drop shadow is the same slice sampled a few pixels away, one more
  lookup per pixel. A full-width frame takes about 1.5 ms. Drawing stops when
  the banner scrolls out of view or the tab is hidden.
- Outside `z ≈ 0.60–0.95` the slice degenerates into stripes, so the depth
  stays inside that band.

`assets/banner.jpg` is a still of the same slice. It shows before the script
runs and when JavaScript is off; the live canvas replaces it.

## The rest of the page

- The red pen underlines and circles two words in the headline, drawn in once
  on load.
- Projects are a two-column grid of cards. A card opens its full write-up
  (numbers, screenshot, links) in a sheet, a native `<dialog>`, and the address
  follows it (`#work-wildid`), so a project can be linked to directly. Without
  JavaScript every card shows its write-up inline.
- The GitHub contribution calendar is a static snapshot (see below), in a red
  ramp to match the banner.
- The skill index: tap a skill and the work that uses it opens under its line.
  Its links open the project's sheet, or a job's row.
- The theme follows the system until the toggle is used, then remembers.
- With `prefers-reduced-motion`, nothing moves on its own: the banner holds one
  frame (sliding still slices, since that motion is yours) and the pen marks
  are already drawn.

## Layout

```
index.html                 the page
styles.css                 white paper, ink, lanyard red (#FF2A1F); dark tokens too
js/main.js                 theme, copy email, project sheet, links into the page
js/banner.js               the banner: sizing, input, the frame loop
js/gyroid.js               the gyroid rasteriser and its palette
js/skills.js               the skill index
assets/                    favicon, link preview, banner still, project screenshots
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
node --test tests/*.test.mjs        # gyroid renderer, page content
python3 -m http.server 8099 &
python tests/smoke.py               # the page, in Chromium and WebKit, phone and desktop
```

`tests/smoke.py` needs Python with `playwright` and its browsers. It checks that
the banner draws and slices under a pointer, a finger and the arrow keys; that a
vertical swipe on it still scrolls; that it stops drawing off screen and holds
still under reduced motion; that project sheets open, close (Esc, backdrop,
button) and hand focus back; that links from the skill index open the right
sheet or row; the theme toggle, copy email and the calendar; and that the page
works without JavaScript and fits a 320 px screen.
