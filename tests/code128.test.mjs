import { test } from "node:test";
import assert from "node:assert/strict";
import { encode128B, checksum128B, barcodeSVG } from "../js/code128.js";

test("checksum of the GitHub text", () => assert.equal(checksum128B("github.com/Harigovind777"), 9));
test("checksum of Hi", () => assert.equal(checksum128B("Hi"), 84));
test("module count", () =>
  assert.equal(encode128B("github.com/Harigovind777").reduce((a, b) => a + b, 0), 299));
test("starts with start-B 211214 and ends with stop 2331112", () => {
  const w = encode128B("Hi");
  assert.deepEqual(w.slice(0, 6), [2, 1, 1, 2, 1, 4]);
  assert.deepEqual(w.slice(-7), [2, 3, 3, 1, 1, 1, 2]);
});
test("rejects characters outside Code 128 B", () => assert.throws(() => encode128B("ക")));
test("svg has one rect per bar", () => {
  const bars = Math.ceil(encode128B("Hi").length / 2);
  assert.equal((barcodeSVG("Hi").match(/<rect /g) || []).length, bars);
});

test("quiet zone widens the viewBox by that many modules on each side", () => {
  const modules = encode128B("Hi").reduce((a, b) => a + b, 0);
  const vb = barcodeSVG("Hi", 40, 10).match(/viewBox="0 0 (\d+) 40"/);
  assert.equal(Number(vb[1]), modules + 20);
  assert.match(barcodeSVG("Hi", 40, 10), /<rect x="10" /);
});

test("escapes XML characters in aria-label", () => {
  const svg = barcodeSVG('A"B<C>&D');
  assert.match(svg, /aria-label="Barcode: A&quot;B&lt;C&gt;&amp;D"/);
});
