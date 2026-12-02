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
