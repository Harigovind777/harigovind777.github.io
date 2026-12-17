import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");

test("the fusion result credits high-fidelity runs, not measurements", () => {
  assert.doesNotMatch(html, /trusted measurements/);
  assert.match(html, /four high-fidelity/);
});

test("Bhaktiganam is not on the page", () => {
  assert.doesNotMatch(html, /bhaktiganam|temple’s music player/i);
});

const PROJECT_IDS = ["work-wildid", "work-scaffold", "work-pictalog", "work-glasslock", "work-agentapi",
  "work-medlab", "work-voter", "work-resume", "work-zsi"];
const cards = [...html.matchAll(/<article class="proj" id="([^"]+)">([\s\S]*?)<\/article>/g)];

test("every project is a card, in order, with an id to link to", () => {
  assert.deepEqual(cards.map((m) => m[1]), PROJECT_IDS);
});

test("every card has a title button, a one-line description and a full write-up", () => {
  for (const [, id, body] of cards) {
    assert.match(body, /<button class="proj__open" type="button" aria-haspopup="dialog">[^<]+<\/button>/, id);
    assert.match(body, /<p class="proj__desc">[^<]{20,140}<\/p>/, `${id}: description missing or too long for two lines`);
    assert.match(body, /<div class="proj__more">[\s\S]*<p class="proj__meta">/, id);
  }
});

test("WildID and the bone scaffold lab come first", () => {
  assert.deepEqual(cards.slice(0, 2).map((m) => m[1]), ["work-wildid", "work-scaffold"]);
});

test("both jobs open, and NIELIT keeps the id the skill index links to", () => {
  assert.match(html, /<details class="item" name="jobs" id="job-medlab">/);
  assert.match(html, /<details class="item" name="jobs" id="job-nielit">/);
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

test("every in-page link points at something on the page", () => {
  const targets = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]).filter((t) => !/^[ip]-/.test(t));
  assert.ok(targets.length > 20, `only ${targets.length} links`);
  for (const t of targets) assert.match(html, new RegExp(`id="${t}"`), `nothing has id ${t}`);
});

test("every icon in use is defined in the sprite", () => {
  const defined = new Set([...html.matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1]));
  const used = new Set([...html.matchAll(/<use href="#([^"]+)"/g)].map((m) => m[1]));
  for (const u of used) assert.ok(defined.has(u), `#${u} is used but not defined`);
});

test("links that open a new tab say rel=noopener", () => {
  for (const [a] of html.matchAll(/<a [^>]*target="_blank"[^>]*>/g)) assert.match(a, /rel="noopener"/, a);
});

const cal = (html.match(/<!-- contributions:start[^>]*-->([\s\S]*?)<!-- contributions:end -->/) || [])[1] || "";

test("the contribution calendar is filled in, one cell per day", () => {
  const weeks = Number((cal.match(/--weeks:(\d+)/) || [])[1]);
  assert.ok(weeks >= 52 && weeks <= 54, `weeks ${weeks}`);
  const days = (cal.match(/<i class="c c[0-4]" title="/g) || []).length;
  const pads = (cal.match(/<i class="c c-pad">/g) || []).length;
  assert.ok(days >= 364 && days <= 372, `days ${days}`);
  assert.ok((days + pads) <= weeks * 7 && (days + pads) > (weeks - 1) * 7, `cells ${days + pads} for ${weeks} weeks`);
  assert.match(cal, /<p class="cal__total"><b>\d[\d,]*<\/b> contributions in the last year<\/p>/);
});

test("the badge and its fonts are gone", () => {
  assert.doesNotMatch(html, /class="badge|id="strap|id="barcode|Big\+Shoulders/);
  for (const f of ["lanyard", "rope", "code128"]) {
    assert.equal(existsSync(new URL(`../js/${f}.js`, import.meta.url)), false, `js/${f}.js is still there`);
  }
});

test("the still banner exists for the moment before the script runs", () => {
  assert.ok(existsSync(new URL("../assets/banner.jpg", import.meta.url)));
  assert.match(css, /\.banner\.is-live \{ background-image: none; \}/);
});

test("dark theme tokens are the same whether chosen or inherited from the system", () => {
  const blocks = [...css.matchAll(/(?::root:not\(\[data-theme="light"\]\)|:root\[data-theme="dark"\]) \{([^}]+)\}/g)]
    .map((m) => m[1].replace(/\s+/g, " ").trim()).filter((b) => b.includes("--paper"));
  assert.equal(blocks.length, 2);
  assert.equal(blocks[0], blocks[1]);
});
