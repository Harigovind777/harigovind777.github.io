import { test } from "node:test";
import assert from "node:assert/strict";
import { gyroidField, renderGyroid, BADGE, FIELD, Z_MID, Z_AMP } from "../js/gyroid.js";

test("field is zero at the origin", () => assert.equal(gyroidField(0, 0, 0), 0));
test("field is one at (pi/2, 0, 0)", () =>
  assert.ok(Math.abs(gyroidField(Math.PI / 2, 0, 0) - 1) < 1e-9));
test("slice band stays inside 0.60-0.95", () => {
  assert.ok(Z_MID - Z_AMP >= 0.6 && Z_MID + Z_AMP <= 0.96);
});

const covered = (buf) => { let n = 0; for (let i = 3; i < buf.length; i += 4) if (buf[i] > 0) n++; return n / (buf.length / 4); };

for (const [name, palette] of [["badge", BADGE], ["field", FIELD]]) {
  test(`${name} palette draws a lattice, not empty or solid`, () => {
    const n = 64, buf = new Uint8ClampedArray(n * n * 4);
    renderGyroid(buf, n, Z_MID, 0, palette);
    const c = covered(buf);
    assert.ok(c > 0.15 && c < 0.85, `coverage ${c}`);
  });
}

test("the slice changes with depth", () => {
  const n = 64, a = new Uint8ClampedArray(n * n * 4), b = new Uint8ClampedArray(n * n * 4);
  renderGyroid(a, n, 0.62, 0, BADGE);
  renderGyroid(b, n, 0.94, 0, BADGE);
  let diff = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff++;
  assert.ok(diff > a.length * 0.05, `changed ${diff}`);
});

test("field palette stays dim", () => assert.ok(FIELD.strut[3] <= 140));
