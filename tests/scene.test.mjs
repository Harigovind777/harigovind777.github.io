import { test } from "node:test";
import assert from "node:assert/strict";
import { KEYS, paletteAt, sunAt, moonAt, formatTime, wrap, varsAt, NIGHT, NOON } from "../js/scene.js";

const rgb = (s) => s.match(/\d+/g).map(Number);
const lum = (s) => { const [r, g, b] = rgb(s); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

test("the day's keyframes run in order from midnight to midnight", () => {
  assert.equal(KEYS[0].h, 0);
  assert.equal(KEYS.at(-1).h, 24);
  for (let i = 1; i < KEYS.length; i++) assert.ok(KEYS[i].h > KEYS[i - 1].h, `key ${i} is out of order`);
  const fields = Object.keys(KEYS[0]).sort().join();
  for (const k of KEYS) assert.equal(Object.keys(k).sort().join(), fields, `key at ${k.h}h has different fields`);
});

test("the day wraps: midnight looks the same from either side", () => {
  assert.deepEqual(paletteAt(0), paletteAt(24));
  assert.deepEqual(paletteAt(-1), paletteAt(23));
});

test("colours change smoothly, with no jump anywhere in the day", () => {
  let worst = 0, at = 0;
  for (let h = 0; h < 24; h += 0.05) {
    const a = paletteAt(h), b = paletteAt(h + 0.05);
    for (const k of Object.keys(a)) {
      if (typeof a[k] !== "string") continue;
      const d = Math.max(...rgb(a[k]).map((v, i) => Math.abs(v - rgb(b[k])[i])));
      if (d > worst) { worst = d; at = h; }
    }
  }
  assert.ok(worst <= 14, `a ${worst}-step jump near ${at.toFixed(2)}h`);
});

test("noon is bright and midnight is dark", () => {
  assert.ok(lum(paletteAt(12).skyTop) > lum(paletteAt(0).skyTop) * 3);
  assert.ok(lum(paletteAt(12).water1) > lum(paletteAt(0).water1) * 3);
});

test("stars, fireflies and lit windows come out at night; birds by day", () => {
  const night = paletteAt(0), noon = paletteAt(12);
  assert.equal(night.stars, 1); assert.equal(noon.stars, 0);
  assert.equal(night.lamp, 1); assert.equal(noon.lamp, 0);
  assert.ok(night.flies > 0.9 && noon.flies === 0);
  assert.ok(noon.birds === 1 && night.birds === 0);
});

test("the sun is up by day and the moon by night", () => {
  assert.ok(sunAt(12).up > 0.95 && sunAt(12).y < 50, "the sun is high at noon");
  assert.equal(sunAt(0).up, 0);
  assert.ok(moonAt(0).up > 0.8, "the moon is up at midnight");
  assert.equal(moonAt(12).up, 0);
});

test("the sun is seen low over the water at dawn and dusk, not lost behind the hills", () => {
  for (const h of [6, 18.4]) {
    const s = sunAt(h);
    assert.ok(s.y < 196 && s.y > 150, `sun at ${h}h sits at y=${s.y.toFixed(0)}`);
  }
  assert.ok(sunAt(6).x < sunAt(12).x && sunAt(12).x < sunAt(18).x, "it crosses from left to right");
});

test("times read the way people say them", () => {
  assert.equal(formatTime(0), "12:00 am");
  assert.equal(formatTime(9 * 60 + 5), "9:05 am");
  assert.equal(formatTime(12 * 60 + 5), "12:05 pm");
  assert.equal(formatTime(23 * 60 + 59), "11:59 pm");
  assert.equal(formatTime(-30), "11:30 pm");
  assert.equal(formatTime(25 * 60), "1:00 am");
});

test("the clock never runs ahead: seconds don't round the minute up", () => {
  assert.equal(formatTime(14 * 60 + 53 + 40 / 60), "2:53 pm");
  assert.equal(formatTime(23 * 60 + 59.99), "11:59 pm");
});

test("dragging past either end of the day wraps around", () => {
  assert.equal(wrap(-30), 1410);
  assert.equal(wrap(1440), 0);
  assert.equal(wrap(1500), 60);
});

test("dark mode's midnight has the moon up; light mode's noon has the sun overhead", () => {
  assert.equal(NIGHT, 0);
  assert.equal(NOON, 720);
  const night = varsAt(NIGHT), noon = varsAt(NOON);
  assert.ok(night["moon-y"] < 40 && night["sun-y"] > 300, "midnight: moon high, sun gone");
  assert.ok(noon["sun-y"] < 40 && noon["moon-y"] > 300, "noon: sun high, moon gone");
  assert.equal(night["light-x"], night["moon-x"], "the glint follows the moon at night");
  assert.equal(noon["light-x"], noon["sun-x"], "and the sun by day");
  assert.equal(night.stars, 1);
  assert.equal(noon.stars, 0);
});

test("noon is a keyframe, so light mode's scene is exactly one the stylesheet can hold", () => {
  assert.ok(KEYS.some((k) => k.h === 12));
});
