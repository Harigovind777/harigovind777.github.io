import { test } from "node:test";
import assert from "node:assert/strict";
import { gyroidField, renderGyroid, BANNER, Z_MID, Z_AMP } from "../js/gyroid.js";

test("field is zero at the origin", () => assert.equal(gyroidField(0, 0, 0), 0));
test("field is one at (pi/2, 0, 0)", () =>
  assert.ok(Math.abs(gyroidField(Math.PI / 2, 0, 0) - 1) < 1e-9));
test("slice band stays inside 0.60-0.95", () => {
  assert.ok(Z_MID - Z_AMP >= 0.6 && Z_MID + Z_AMP <= 0.96);
});

const K = (2 * Math.PI) / 40;   // a period every 40 pixels, so a small buffer holds a few
const slice = (w, h, z = Z_MID, off = 0, phase = 0) => {
  const buf = new Uint8ClampedArray(w * h * 4);
  renderGyroid(buf, w, h, z, phase, BANNER, K, off);
  return buf;
};
const share = (buf, pick) => { let n = 0; for (let i = 3; i < buf.length; i += 4) if (pick(buf[i])) n++; return n / (buf.length / 4); };

test("the banner draws a lattice, not empty or solid", () => {
  const solid = share(slice(160, 80), (a) => a === 255);
  assert.ok(solid > 0.15 && solid < 0.85, `strut coverage ${solid}`);
});

test("a wide, short buffer is filled all the way across and down", () => {
  // Regression: the lookup tables were once sized from a string key and came
  // out empty, so nothing drew at all.
  const w = 203, h = 61, buf = slice(w, h, Z_MID, 5);
  const col = (x) => { let n = 0; for (let y = 0; y < h; y++) if (buf[(y * w + x) * 4 + 3] > 0) n++; return n; };
  const row = (y) => { let n = 0; for (let x = 0; x < w; x++) if (buf[(y * w + x) * 4 + 3] > 0) n++; return n; };
  assert.ok(col(w - 1) > 0, "the last column is empty");
  assert.ok(row(h - 1) > 0, "the last row is empty");
});

test("the drop shadow adds translucent pixels, and only when there is an offset", () => {
  const translucent = (a) => a > 0 && a < 250;
  const flat = share(slice(160, 80, Z_MID, 0), translucent);
  const shaded = share(slice(160, 80, Z_MID, 6), translucent);
  assert.ok(shaded > flat + 0.05, `with shadow ${shaded}, without ${flat}`);
});

test("the shadow never covers a strut", () => {
  const a = slice(160, 80, Z_MID, 0), b = slice(160, 80, Z_MID, 6);
  // Struts in the plain slice sit at (i + off, j + off) in the shadowed one, so
  // compare the solid share rather than pixels.
  assert.ok(Math.abs(share(a, (x) => x === 255) - share(b, (x) => x === 255)) < 0.03);
});

test("the slice changes with depth", () => {
  const a = slice(96, 96, Z_MID - Z_AMP), b = slice(96, 96, Z_MID + Z_AMP);
  let diff = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff++;
  assert.ok(diff > a.length * 0.05, `changed ${diff}`);
});

test("struts are shaded: brighter along the middle than at the edge", () => {
  const buf = slice(160, 80);
  let lo = 255, hi = 0;
  for (let i = 0; i < buf.length; i += 4) if (buf[i + 3] === 255) { lo = Math.min(lo, buf[i + 2]); hi = Math.max(hi, buf[i + 2]); }
  assert.ok(hi - lo > 20, `blue channel spans ${lo}-${hi}`);
});
