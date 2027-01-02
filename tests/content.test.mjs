import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

const html = read("index.html");
const projectsHtml = read("projects.html");
const llms = read("llms.txt");
const css = read("style.css");
const contrib = JSON.parse(read("contributions.json"));

test("identity is Hari Govind R in Trivandrum, Kerala with zero leftover template copy", () => {
  for (const text of [html, projectsHtml, llms]) {
    assert.match(text, /Hari Govind R/);
    assert.doesNotMatch(text, /Mayank|Lucknow|SpacexAI|Manipal|agentleak|AirCast|mayankn051/i);
  }
  assert.match(html, /Trivandrum, Kerala, India/);
  assert.match(html, /Made in Kerala/);
});

test("Bhaktiganam and Pictalog are excluded from the portfolio", () => {
  for (const text of [html, projectsHtml, llms]) {
    assert.doesNotMatch(text, /bhaktiganam|pictalog/i);
  }
});

test("all local script, stylesheet, image, and PDF references exist on disk", () => {
  const refs = [
    ...[...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]),
    ...[...projectsHtml.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]),
  ].filter((u) => !u.startsWith("http") && !u.startsWith("mailto:") && !u.startsWith("#") && u !== "./");

  for (const ref of new Set(refs)) {
    assert.ok(existsSync(new URL(ref, root)), `Missing referenced asset: ${ref}`);
  }
});

test("homepage has Human/Agent toggle, banner game, cassette player, work cards, graph, and 3 featured projects", () => {
  assert.match(html, /data-view="human"/);
  assert.match(html, /data-view="agent"/);
  assert.match(html, /id="play"/);
  assert.match(html, /id="tape"/);
  assert.match(html, /id="lantern"/);
  assert.match(html, /id="days"/);
  assert.match(html, /Bone Scaffold Lab/);
  assert.match(html, /Sutram-4B/);
  assert.match(html, /WildID/);
  assert.match(html, /href="projects\.html"/);
});

test("projects page has all 9 painted trunks with dialogs", () => {
  const trunks = [...projectsHtml.matchAll(/<button type="button" class="trunk" aria-haspopup="dialog">/g)];
  const dialogs = [...projectsHtml.matchAll(/<dialog aria-label="[^"]+">/g)];
  assert.equal(trunks.length, 9);
  assert.equal(dialogs.length, 9);
});

test("contributions.json snapshot is valid and populated", () => {
  assert.ok(Array.isArray(contrib.contributions));
  assert.ok(contrib.contributions.length >= 365);
});

test("stylesheet defines both dark and light theme variables", () => {
  assert.match(css, /:root\s*\{[\s\S]*--bg:\s*#0a0a0a/);
  assert.match(css, /\[data-theme="light"\]\s*\{[\s\S]*--bg:\s*#fff/);
});

test("all custom JS files parse cleanly with node --check", () => {
  for (const f of ["js/common.js", "js/home.js", "js/journey.js", "js/banners.js", "js/projects.js"]) {
    execFileSync(process.execPath, ["--check", new URL(f, root).pathname]);
  }
});

test("SEO, PWA manifest, JSON-LD, and custom 404 page are present and valid", () => {
  assert.match(read("robots.txt"), /Sitemap:\s+https:\/\/harigovind777\.github\.io\/sitemap\.xml/);
  assert.match(read("sitemap.xml"), /https:\/\/harigovind777\.github\.io\/projects\.html/);
  const manifest = JSON.parse(read("manifest.webmanifest"));
  assert.equal(manifest.short_name, "Hari Govind R");
  assert.ok(existsSync(new URL(manifest.icons[0].src, root)));
  const page404 = read("404.html");
  assert.match(page404, /404\./);
  assert.match(page404, /href="\.\/"/);
  const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(ldMatch, "JSON-LD block missing");
  const ld = JSON.parse(ldMatch[1]);
  assert.equal(ld["@type"], "Person");
  assert.equal(ld.name, "Hari Govind R");
});

test("interactive enhancements: live IST clock, banner badge, shortcuts dialog, and project deep-links", () => {
  assert.match(html, /id="ist-time"/);
  assert.match(html, /id="sky-label"/);
  assert.match(html, /id="keys-dialog"/);
  assert.match(read("js/projects.js"), /copy-link/);
  assert.match(read("js/projects.js"), /location\.hash/);
});
