/* The gyroid: sin x·cos y + sin y·cos z + sin z·cos x = 0, the scaffold surface
   from my thesis. Drawing the |f| < t band gives the strut cross-section.

   Naively that is six trig calls per pixel per frame. But x depends only on the
   column and y only on the row, so their sines and cosines go into lookup
   tables, and z is constant across a frame: two multiplies and two adds per
   pixel. That is what makes it cheap enough to animate. The drop shadow is the
   same slice sampled a few pixels up and to the left, so it costs one more
   lookup per pixel, not another set of trig calls. */

// Outside z ≈ 0.60–0.95 one of sin z / cos z nearly vanishes and the slice
// collapses into parallel stripes, so the depth stays inside that band.
export const Z_MID = 0.78;
export const Z_AMP = 0.17;

// The banner: bone-white struts, shaded from a bright core to a warmer edge,
// throwing a deep red shadow onto the lanyard-red ground (painted in CSS).
export const BANNER = {
  core: [252, 250, 246],
  edge: [214, 200, 184],
  shadow: [120, 10, 4],
  shadowAlpha: 0.42,
  thickness: 0.34,
  cell: 150,        // CSS pixels per period of the surface
  offset: 7,        // CSS pixels of drop shadow, down and to the right
};

export function gyroidField(x, y, z) {
  return Math.sin(x) * Math.cos(y) + Math.sin(y) * Math.cos(z) + Math.sin(z) * Math.cos(x);
}

const tables = new Map();
function tablesFor(axis, n) {
  const key = axis + n;
  if (!tables.has(key)) tables.set(key, { s: new Float32Array(n), c: new Float32Array(n) });
  return tables.get(key);
}
function fill({ s, c }, n, k, phase) {
  for (let i = 0; i < n; i++) {
    const a = i * k + phase;
    s[i] = Math.sin(a);
    c[i] = Math.cos(a);
  }
}

/* Renders a w × h slice into an RGBA buffer, transparent where there is no
   strut or shadow. `k` is radians per pixel; `off` is the shadow offset in
   pixels. */
export function renderGyroid(buf, w, h, z, phase, palette, k, off = 0) {
  const { core, edge, shadow, shadowAlpha, thickness: t } = palette;
  const X = tablesFor("x", w + off), Y = tablesFor("y", h + off);
  fill(X, w + off, k, phase);
  fill(Y, h + off, k, phase * 0.7);
  const sinz = Math.sin(z), cosz = Math.cos(z);
  // Anti-aliasing band, in field units: about one pixel's worth of the gradient.
  const aa = 1.25 * k;
  const inv = 1 / aa;

  let p = 0;
  for (let j = 0; j < h; j++) {
    // Struts sample at (i + off, j + off); their shadow at (i, j), so the
    // shadow lands off pixels down and to the right of its strut.
    const cy = Y.c[j + off], ay = Y.s[j + off] * cosz;
    const cy2 = Y.c[j], ay2 = Y.s[j] * cosz;
    for (let i = 0; i < w; i++) {
      const f = X.s[i + off] * cy + ay + sinz * X.c[i + off];
      const d = f < 0 ? -f : f;
      let ca = (t - d) * inv + 0.5;
      ca = ca < 0 ? 0 : ca > 1 ? 1 : ca;

      let sa = 0;
      if (ca < 1 && off) {
        const f2 = X.s[i] * cy2 + ay2 + sinz * X.c[i];
        const d2 = f2 < 0 ? -f2 : f2;
        sa = (t - d2) * inv + 0.5;
        sa = (sa < 0 ? 0 : sa > 1 ? 1 : sa) * shadowAlpha;
      }

      const a = ca + sa * (1 - ca);
      if (a <= 0) { buf[p + 3] = 0; p += 4; continue; }
      // Shade the strut like a rounded rod: bright along its middle, warmer
      // toward the cut edge.
      let m = d / t; m = m > 1 ? 1 : m * m;
      const r = core[0] + (edge[0] - core[0]) * m;
      const g = core[1] + (edge[1] - core[1]) * m;
      const b = core[2] + (edge[2] - core[2]) * m;
      const sw = sa * (1 - ca);
      buf[p] = (r * ca + shadow[0] * sw) / a;
      buf[p + 1] = (g * ca + shadow[1] * sw) / a;
      buf[p + 2] = (b * ca + shadow[2] * sw) / a;
      buf[p + 3] = a * 255;
      p += 4;
    }
  }
}
