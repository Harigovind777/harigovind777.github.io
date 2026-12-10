import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("the fusion result credits high-fidelity runs, not measurements", () => {
  assert.doesNotMatch(html, /trusted measurements/);
  assert.match(html, /four high-fidelity/);
});

const ROW_IDS = ["work-wildid", "work-scaffold", "work-pictalog", "work-glasslock", "work-agentapi",
  "work-medlab", "work-voter", "work-resume", "work-zsi"];

test("Bhaktiganam is not on the page", () => {
  assert.doesNotMatch(html, /bhaktiganam|temple’s music player/i);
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

const index = (html.match(/<!-- skills:start[^>]*-->([\s\S]*?)<!-- skills:end -->/) || [])[1] || "";
const skillItem = (name) => (index.match(new RegExp(
  `<li class="skill[^"]*"[^>]*>\\s*<button[^>]*>${name}<sup>[\\s\\S]*?</li>`)) || [""])[0];

test("the skill index lists 18 skills", () => {
  assert.equal((index.match(/<li class="skill skill--[lms]"/g) || []).length, 18);
});

test("Python is backed by WildID, Bone scaffold lab, NIELIT and Pictalog", () => {
  const hrefs = [...skillItem("Python").matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(hrefs, ["#work-wildid", "#work-scaffold", "#job-nielit", "#work-pictalog"]);
});

test("every skill-index link points at something on the page", () => {
  const targets = [...index.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
  assert.ok(targets.length > 20, `only ${targets.length} links`);
  for (const t of targets) assert.match(html, new RegExp(`id="${t}"`), `nothing has id ${t}`);
});

test("the old graph is gone", () => {
  assert.doesNotMatch(html, /graph-data|class="constel|id="constel/);
  assert.equal(existsSync(new URL("../js/constellation.js", import.meta.url)), false);
});
