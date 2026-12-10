import { test } from "node:test";
import assert from "node:assert/strict";
import { createRope } from "../js/rope.js";

const make = () => createRope({ anchor: { x: 100, y: 0 }, segments: 10, length: 200 });
const settle = (r, n = 600) => { for (let i = 0; i < n; i++) r.step(1 / 60); };
const totalLength = (r) => r.points.slice(1).reduce((s, p, i) =>
  s + Math.hypot(p.x - r.points[i].x, p.y - r.points[i].y), 0);

test("hangs straight down at rest", () => {
  const r = make();
  settle(r);
  const end = r.points.at(-1);
  assert.ok(Math.abs(end.x - 100) < 1, `end.x ${end.x}`);
  assert.ok(Math.abs(end.y - 200) < 4, `end.y ${end.y}`);
});

test("keeps its length within 2 percent after a hard pull", () => {
  const r = make();
  settle(r, 60);
  for (let i = 0; i < 30; i++) { r.pin(r.points.length - 1, 400, 50); r.step(1 / 60); }
  r.unpin();
  settle(r, 300);
  assert.ok(Math.abs(totalLength(r) - 200) <= 4, `length ${totalLength(r)}`);
});

test("never produces NaN with a huge dt", () => {
  const r = make();
  for (let i = 0; i < 10; i++) r.step(5);
  assert.ok(r.points.every((p) => [p.x, p.y, p.px, p.py].every(Number.isFinite)));
});

test("setAnchor moves the first point", () => {
  const r = make();
  r.setAnchor(300, 10);
  r.step(1 / 60);
  assert.deepEqual([r.points[0].x, r.points[0].y], [300, 10]);
});

test("setAnchor carries a pinned end along with the anchor", () => {
  const r = make();
  r.pin(END, 220, 120);
  r.step(1 / 60);
  r.setAnchor(300, 10);
  r.step(1 / 60);
  assert.ok(Math.abs(r.points[END].x - 420) < 1, `end.x ${r.points[END].x}`);
  assert.ok(Math.abs(r.points[END].y - 130) < 1, `end.y ${r.points[END].y}`);
});

test("angle and speed are zero at rest and non-zero mid-swing", () => {
  const r = make();
  settle(r);
  assert.ok(Math.abs(r.angle()) < 0.01, `rest angle ${r.angle()}`);
  assert.ok(r.speed() < 1, `rest speed ${r.speed()}`);
  for (let i = 0; i < 20; i++) { r.pin(r.points.length - 1, 260, 120); r.step(1 / 60); }
  r.unpin();
  for (let i = 0; i < 3; i++) r.step(1 / 60);
  assert.ok(Math.abs(r.angle()) > 0.1, `swing angle ${r.angle()}`);
  assert.ok(r.speed() > 20, `swing speed ${r.speed()}`);
});

/* Smoothness. Frame times on a real 60 Hz screen wander between ~16 and ~17 ms.
   The badge must still move in proportion to the time that passed, and letting
   go must neither jerk it backwards nor throw away the speed of the drag. */

const END = 10;
const heldOut = () => {
  const r = make();
  for (let i = 0; i < 30; i++) { r.pin(END, 260, 120); r.advance(1 / 60); }
  r.unpin();
  return r;
};

test("on-screen motion stays proportional to frame time when frames wander", () => {
  const r = heldOut();
  const dts = Array.from({ length: 90 }, (_, i) => (i % 2 ? 0.0172 : 0.0161));
  const xs = [r.view()[END].x];
  for (const dt of dts) { r.advance(dt); xs.push(r.view()[END].x); }
  const v = dts.map((dt, i) => (xs[i + 1] - xs[i]) / dt);
  let worst = 0;
  for (let i = 1; i < v.length - 1; i++) {
    const mid = (v[i - 1] + v[i + 1]) / 2;
    if (Math.abs(mid) > 80) worst = Math.max(worst, Math.abs(v[i] - mid) / Math.abs(mid));
  }
  assert.ok(worst < 0.1, `per-frame speed ripple ${(worst * 100).toFixed(1)}%`);
});

test("a hold can't stretch the strap past its length", () => {
  const r = make();
  for (let i = 0; i < 30; i++) { r.pin(END, 500, 50); r.step(1 / 60); }
  const end = r.points[END];
  const reach = Math.hypot(end.x - 100, end.y - 0);
  assert.ok(reach <= 201, `end held ${reach.toFixed(1)} px from the anchor, strap is 200`);
});

test("letting go at full reach doesn't snap back", () => {
  const r = make();
  const far = 240 / Math.SQRT2;                 // 1.2x the strap's length, down-right
  for (let i = 0; i < 30; i++) { r.pin(END, 100 + far, far); r.advance(1 / 60); }
  r.unpin();
  const x0 = r.view()[END].x;
  for (let i = 0; i < 3; i++) r.advance(1 / 60);
  const vx = (r.view()[END].x - x0) / (3 / 60);
  assert.ok(vx > -150, `end recoils at ${vx.toFixed(0)} px/s`);
});

test("letting go keeps the speed of the drag", () => {
  const r = make();
  for (let i = 0; i < 60; i++) r.advance(1 / 60);
  for (let i = 1; i <= 12; i++) { r.pin(END, 40 + 10 * i, 190); r.advance(1 / 60); }   // 600 px/s rightwards
  r.unpin();
  const x0 = r.view()[END].x;
  for (let i = 0; i < 2; i++) r.advance(1 / 60);
  const vx = (r.view()[END].x - x0) / (2 / 60);
  assert.ok(vx > 400, `end moves at ${vx.toFixed(0)} px/s after a 600 px/s drag`);
});

test("even a hard flick swings the badge up, not round over the top", () => {
  const r = make();
  for (let i = 0; i < 60; i++) r.advance(1 / 60);
  for (let i = 1; i <= 6; i++) { r.pin(END, 100 + 50 * i, 199 - i); r.advance(1 / 60); }   // ~3000 px/s
  r.unpin();
  let top = Infinity, wide = 0;
  for (let i = 0; i < 180; i++) {
    r.advance(1 / 60);
    const e = r.view()[END];
    top = Math.min(top, e.y); wide = Math.max(wide, Math.abs(e.x - 100));
  }
  assert.ok(top > -40, `the end rose to ${top.toFixed(0)} px, ${(-top).toFixed(0)} px above the anchor`);
  assert.ok(wide > 120, `a hard flick only swung it ${wide.toFixed(0)} px out`);
});
