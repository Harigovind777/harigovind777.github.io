/* The gyroid: sin x·cos y + sin y·cos z + sin z·cos x = 0, the scaffold surface
   from my thesis. Drawing the |f| < t band gives the strut cross-section.

   Naively that is six trig calls per pixel per frame. But x depends only on the
   column and y only on the row, so their sines and cosines go into lookup
   tables, and z is constant across a frame: two multiplies and two adds per
   pixel. That is what makes it cheap enough to animate. */

// Outside z ≈ 0.60–0.95 one of sin z / cos z nearly vanishes and the slice
// collapses into parallel stripes, so the depth stays inside that band.
export const Z_MID = 0.78;
export const Z_AMP = 0.17;

// The badge's window: bone-white struts with a red rim, on black.
export const BADGE = { strut: [241, 238, 232, 255], rim: [255, 42, 31], rimAlpha: 230, edge: 0.2, thickness: 0.34, span: 4.4 * Math.PI };
// The dim field behind the name: deep red struts, faint rim.
export const FIELD = { strut: [110, 10, 6, 120], rim: [255, 42, 31], rimAlpha: 90, edge: 0.24, thickness: 0.3, span: 7.5 * Math.PI };

export function gyroidField(x, y, z) {
  return Math.sin(x) * Math.cos(y) + Math.sin(y) * Math.cos(z) + Math.sin(z) * Math.cos(x);
}

const tables = new Map();
function tablesFor(n) {
  if (!tables.has(n)) tables.set(n, { s: new Float32Array(n), c: new Float32Array(n), t: new Float32Array(n) });
  return tables.get(n);
}

export function renderGyroid(buf, n, z, phase, palette) {
  const { strut, rim, rimAlpha, edge, thickness, span } = palette;
  const { s, c, t } = tablesFor(n);
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1)) * span + phase;
    s[i] = Math.sin(a);
    c[i] = Math.cos(a);
  }
  const sinz = Math.sin(z), cosz = Math.cos(z);
  for (let i = 0; i < n; i++) t[i] = sinz * c[i];

  let p = 0;
  for (let j = 0; j < n; j++) {
    const cy = c[j], ay = s[j] * cosz;
    for (let i = 0; i < n; i++) {
      const f = s[i] * cy + ay + t[i];
      const d = f < 0 ? -f : f;
      if (d < thickness) {
        buf[p] = strut[0]; buf[p + 1] = strut[1]; buf[p + 2] = strut[2]; buf[p + 3] = strut[3];
      } else if (d < thickness + edge) {
        const k = 1 - (d - thickness) / edge;
        buf[p] = rim[0]; buf[p + 1] = rim[1]; buf[p + 2] = rim[2];
        buf[p + 3] = (k * k * rimAlpha) | 0;
      } else {
        buf[p + 3] = 0;
      }
      p += 4;
    }
  }
}

export function createGyroidView(canvas, palette) {
  const ctx = canvas.getContext("2d");
  const n = canvas.width;
  const img = ctx.createImageData(n, n);
  return {
    draw(z, phase) {
      renderGyroid(img.data, n, z, phase, palette);
      ctx.putImageData(img, 0, 0);
    },
  };
}
