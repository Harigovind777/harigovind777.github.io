import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("the fusion result credits high-fidelity runs, not measurements", () => {
  assert.doesNotMatch(html, /trusted measurements/);
  assert.match(html, /four high-fidelity/);
});
