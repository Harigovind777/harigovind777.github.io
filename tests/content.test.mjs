import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("the fusion result credits high-fidelity runs, not measurements", () => {
  assert.doesNotMatch(html, /trusted measurements/);
  assert.match(html, /four high-fidelity/);
});

const ROW_IDS = ["work-wildid", "work-scaffold", "work-pictalog", "work-glasslock", "work-agentapi",
  "work-medlab", "work-voter", "work-resume", "work-zsi"];

test("Bhaktiganam is not on the page", () => {
  assert.doesNotMatch(html, /bhaktiganam/i);
});

test("work rows are numbered 01 to 09 in order", () => {
  const nums = [...html.matchAll(/<span class="row__num">(\d+)<\/span>/g)].map((m) => m[1]);
  assert.deepEqual(nums, ["01", "02", "03", "04", "05", "06", "07", "08", "09"]);
});

test("every work row has an id to link to", () => {
  const ids = [...html.matchAll(/<details class="row"[^>]*\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, ROW_IDS);
  assert.match(html, /<li class="job" id="job-nielit">/);
});
