# harigovind777.github.io

My portfolio — [harigovind777.github.io](https://harigovind777.github.io)

Hand-written HTML, CSS and JavaScript. No framework, no build step, no
dependencies; the only requests beyond the site itself are the webfonts
(Big Shoulders Display, Geist, Geist Mono).

## The badge

The first screen is an ID badge hanging on a red lanyard. Drag it and it
swings; tap it and it turns over to a contact card.

- **The lanyard** is a rope of 14 links moved by Verlet integration
  (`js/rope.js`), drawn as an SVG path with my name printed along it. Only the
  badge takes drags (`touch-action: none` on the badge alone), so on a phone a
  swipe anywhere else still scrolls the page.
- **The badge** is plain HTML, so its text is crisp and its links work. It is
  turned in CSS 3D from the rope's motion: the last link sets its angle, its
  sideways speed sets how far it turns (`js/lanyard.js`). The faces swap
  `visibility` halfway through a flip instead of relying on
  `backface-visibility`, which Safari doesn't always honour.
- **Swing to slice.** There is no photo. The badge's window, and the dim red
  field behind my name, show a **gyroid**: the level set of
  `sin x·cos y + sin y·cos z + sin z·cos x = 0`, the scaffold geometry from my
  thesis, computed live (`js/gyroid.js`). The badge's swing angle sets the slice
  depth `z`, so swinging it scrubs through the 3D structure.
- **The barcode is real.** It is Code 128 (`js/code128.js`), dark bars on a
  white label with the standard quiet zones, encoding my GitHub username
  `Harigovind777`. The full URL needs 319 bars, which is too dense to scan off a
  badge this size; the username's 198 bars read fine on a phone or a retina
  screen.

Two things keep the gyroid cheap enough to animate: `x` depends only on the
column and `y` only on the row, and `z` is constant across a frame, so the sines
and cosines collapse into lookup tables (two multiplies and two adds per pixel
instead of six trig calls); and drawing stops when the first screen scrolls out
of view or the tab is hidden. Outside `z ≈ 0.60–0.95` the slice degenerates into
stripes, so the depth stays inside that band.

With `prefers-reduced-motion`, the badge hangs still, the gyroid shows a single
frame, and nothing animates. Without JavaScript the page still reads top to
bottom, with the badge hanging from a plain strap.

## Layout

```
index.html          the page
styles.css          black, bone (#F1EEE8) and lanyard red (#FF2A1F)
js/main.js          wires everything together; menu; one-open-at-a-time project rows
js/skills.js        the skill index: tap a skill, its projects open under its line
js/lanyard.js       dragging, flipping, drawing the strap and badge
js/rope.js          the rope physics
js/gyroid.js        the gyroid rasteriser and its two palettes
js/code128.js       the barcode encoder
assets/             favicon, link preview, project screenshots, skill data
```

The skill index is generated, not hand-written: `assets/build_constellation.py`
holds which project uses which skill, writes the index into `index.html`
between the `skills:start` and `skills:end` markers, and draws `skills.svg`, a
self-animating skill graph for my GitHub profile README, which strips
JavaScript.

```bash
cd assets && python3 build_constellation.py
```

## Tests

```bash
node --test tests/*.test.mjs        # barcode, rope physics, gyroid
python3 -m http.server 8099 &
python tests/smoke.py               # the page, in Chromium and WebKit, phone and desktop
```

`tests/smoke.py` needs Python with `playwright` and its browsers. It checks that
the badge drags, flips on a tap but not after a drag, leaves page scrolling alone
beside it, survives a resize mid-swing, holds still under reduced motion, and
that the page works without JavaScript and fits a 320 px screen. If `zxing-cpp`
and `Pillow` are installed and `SHOTS=<dir>` is set, it also reads the badge's
barcode off a screenshot.
