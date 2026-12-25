import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");

test("the fusion result credits high-fidelity runs, not measurements", () => {
  assert.doesNotMatch(html, /trusted measurements/);
  assert.match(html, /four high-fidelity/);
});

test("Bhaktiganam and Pictalog are not on the page", () => {
  assert.doesNotMatch(html, /bhaktiganam|temple’s music player|pictalog/i);
});

const PROJECT_IDS = ["work-wildid", "work-scaffold", "work-sutram", "work-glasslock", "work-agentapi",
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
const skillItem = (id) => (index.match(new RegExp(`<li class="skill[^"]*" data-skill="${id}"[\\s\\S]*?</li>`)) || [""])[0];
const rows = [...index.matchAll(/<dt id="stack-[^"]+">([^<]+)<\/dt>([\s\S]*?)<\/ul><\/dd>/g)]
  .map((m) => [m[1], [...m[2].matchAll(/<span class="skill__label">([^<]+)<\/span>/g)].map((x) => x[1])]);

test("the stack is one categorized list, with nothing said twice", () => {
  assert.deepEqual(rows.map((r) => r[0]), ["Languages", "Frameworks", "Data and ML", "Databases", "Tools", "Methods"]);
  const names = rows.flatMap((r) => r[1]);
  assert.equal(names.length, 35);
  assert.equal(new Set(names).size, names.length, "a skill appears twice");
  for (const n of ["Java", "Tailwind CSS", "object detection", "MySQL", "SQLite", "Firebase", "Git", "GitHub", "VS Code",
    "Xcode", "Android Studio", "Playwright", "Finite element methods", "Gaussian processes", "multi-fidelity fusion",
    "leakage-aware validation", "REST API design", "Node.js"]) assert.ok(names.includes(n), `${n} is missing`);
  assert.doesNotMatch(html, /class="belt"/, "the old list is gone");
});

test("16 skills have projects behind them: a toggle button, a count, and the projects named", () => {
  const withWork = [...index.matchAll(/<li class="skill" data-skill="([^"]+)" data-work="([^"]+)"[^>]*><button class="skill__name" type="button" aria-pressed="false">[\s\S]*?<span class="skill__n">(\d+)<span class="sr-only"> projects?<\/span><\/span><\/button>/g)];
  assert.equal(withWork.length, 16);
  for (const [, id, work, n] of withWork) {
    assert.equal(work.split(" ").length, Number(n), `${id}: the count is the number of projects`);
    assert.equal([...skillItem(id).matchAll(/<a href=/g)].length, Number(n), `${id}: a link for each project`);
  }
  const plain = [...index.matchAll(/<li class="skill skill--plain"[^>]*><span class="skill__name">[\s\S]*?<\/span><\/li>/g)];
  assert.equal(plain.length, 19);
  for (const [li] of plain) assert.doesNotMatch(li, /class="skill__n"|<button/, "a skill with no projects has no count and no button");
});

test("Python is backed by WildID, Bone scaffold lab, NIELIT and Sutram", () => {
  const hrefs = [...skillItem("python").matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(hrefs, ["#work-wildid", "#work-scaffold", "#job-nielit", "#work-sutram"]);
});

test("every skill has an icon; the ones without a logo get a stroke-only glyph", () => {
  const items = [...index.matchAll(/<li class="skill[\s\S]*?<\/li>/g)].map((m) => m[0]);
  assert.equal(items.length, 35);
  for (const li of items) {
    const svg = (li.match(/<svg class="skill__icon[^"]*"[^>]*>[\s\S]*?<\/svg>/) || [""])[0];
    assert.ok(svg, `no icon: ${li.slice(0, 80)}`);
    assert.match(svg, /aria-hidden="true"/);
    if (svg.includes("skill__icon--line")) {
      assert.match(svg, /viewBox="0 0 16 16"[^>]*fill="none" stroke="currentColor" stroke-width="1.5"/);
    } else {
      assert.match(svg, /viewBox="0 0 24 24"[^>]*><path d="M[^"]{40,}"\/><\/svg>/);
    }
  }
  const methods = index.split('id="stack-methods"')[1];
  assert.equal((methods.match(/skill__icon--line/g) || []).length, 5, "each method has a glyph");
});

const lum = (h) => {
  const ch = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mix = (a, b, t) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * t + parseInt(b.slice(i, i + 2), 16) * (1 - t)).toString(16).padStart(2, "0")).join("");
const paperOf = (theme) => (css.match(theme === "dark" ? /:root\[data-theme="dark"\] \{[^}]*--paper: (#[0-9a-f]{6})/ : /:root \{[^}]*--paper: (#[0-9a-f]{6})/) || [])[1];

test("every brand colour stands out on its lit pill, in both themes", () => {
  const light = paperOf("light"), dark = paperOf("dark");
  assert.equal(light, "#ffffff");
  assert.equal(dark, "#111318");
  const accents = [...index.matchAll(/data-skill="([^"]+)"[^>]*style="--al:(#[0-9a-f]{6});--ad:(#[0-9a-f]{6})"/g)];
  assert.ok(accents.length >= 28, `only ${accents.length} brand colours`);
  for (const [, id, al, ad] of accents) {
    assert.ok(ratio(al, mix(al, light, 0.08)) >= 3, `${id} on light: ${ratio(al, mix(al, light, 0.08)).toFixed(2)}`);
    assert.ok(ratio(ad, mix(ad, dark, 0.12)) >= 3, `${id} on dark: ${ratio(ad, mix(ad, dark, 0.12)).toFixed(2)}`);
  }
  const pick = (id) => accents.find((a) => a[1] === id).slice(2);
  assert.deepEqual(pick("express"), ["#111111", "#ffffff"]);
  assert.deepEqual(pick("flask"), ["#111111", "#ffffff"]);
  assert.deepEqual(pick("github"), ["#111111", "#ffffff"]);
  assert.deepEqual(pick("django"), ["#092e20", "#44b78b"]);
  assert.deepEqual(pick("pandas"), ["#150458", "#818cf8"]);
});

test("the stack's styles: muted at rest, the brand colour when lit, and a dim that differs by theme", () => {
  assert.match(css, /\.skill \{ --accent: var\(--al, var\(--pen\)\); --tint: 8%; --dim: 0\.35;/);
  assert.match(css, /:root\[data-theme="dark"\] \.skill \{ --accent: var\(--ad, var\(--pen\)\); --tint: 12%; --dim: 0\.28; \}/);
  assert.match(css, /\.skill__icon \{[^}]*color: var\(--muted\)/);
  assert.match(css, /@media \(hover: hover\) and \(pointer: fine\) \{\s*\.skill__name:hover/, "hover only where there is a real pointer");
});

test("the icons' sources are credited", () => {
  const icons = JSON.parse(readFileSync(new URL("../assets/skill-icons.json", import.meta.url), "utf8"));
  assert.match(icons._source, /Simple Icons .* CC0/);
  assert.match(readme, /Git logo by Jason Long[\s\S]*CC BY 3\.0/);
});

test("every in-page link points at something on the page", () => {
  const targets = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]).filter((t) => !/^[ip]-/.test(t));
  assert.ok(targets.length > 20, `only ${targets.length} links`);
  for (const t of targets) assert.match(html, new RegExp(`id="${t}"`), `nothing has id ${t}`);
});

test("every icon and shape in use is defined", () => {
  const defined = new Set([...html.matchAll(/<(?:symbol|g) id="([^"]+)"/g)].map((m) => m[1]));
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

test("the badge, the gyroid and their fonts are gone", () => {
  assert.doesNotMatch(html, /class="badge|id="strap|id="barcode|id="banner|Big\+Shoulders/);
  for (const f of ["lanyard", "rope", "code128", "gyroid", "banner"]) {
    assert.equal(existsSync(new URL(`../js/${f}.js`, import.meta.url)), false, `js/${f}.js is still there`);
  }
  assert.doesNotMatch(css, /#ff2a1f/i, "the old red is still in the stylesheet");
});

const scene = (html.match(/<div class="scene"[\s\S]*?<\/svg>/) || [""])[0];

test("the scene only uses colours the script sets and the stylesheet gives defaults for", async () => {
  const { VARS } = await import("../js/scene.js");
  const used = new Set([...scene.matchAll(/var\(--([a-z0-9-]+)\)/g)].map((m) => m[1]));
  assert.ok(used.size >= 15, `only ${used.size} variables in the scene`);
  const defaults = (css.match(/\.scene \{([\s\S]*?)\n\}/) || [])[1] || "";
  for (const v of used) {
    assert.ok(VARS.includes(v), `--${v} is used in the drawing but the script never sets it`);
    assert.match(defaults, new RegExp(`--${v}:`), `--${v} has no default for when the script hasn't run`);
  }
});

test("the scene is a slider people can operate, starting at midnight", () => {
  assert.match(html, /<div class="scene" id="scene" role="slider" tabindex="0"/);
  assert.match(html, /aria-valuemin="0" aria-valuemax="1439" aria-valuenow="0" aria-valuetext="12:00 am"/);
  assert.match(html, /<span id="scene-time">12:00 am<\/span>/);
  assert.match(html, /<button class="scene__now" id="scene-now" type="button"><span class="long">Switch to your time<\/span>/);
});

const hexOf = (v) => (typeof v === "string" ? "#" + v.match(/\d+/g).slice(0, 3).map((n) => (+n).toString(16).padStart(2, "0")).join("") : String(v));
const block = (sel) => (css.match(new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + " \\{([\\s\\S]*?)\\n\\}")) || [])[1] || "";

test("the stylesheet holds midnight and noon exactly, so neither theme jumps when the script runs", async () => {
  const { varsAt, NIGHT, NOON } = await import("../js/scene.js");
  for (const [sel, at, name] of [[".scene", NIGHT, "midnight"], [':root[data-theme="light"] .scene', NOON, "noon"]]) {
    const css = block(sel);
    assert.ok(css, `no ${sel} block`);
    for (const [k, v] of Object.entries(varsAt(at))) {
      const got = (css.match(new RegExp(`--${k}: ([^;]+);`)) || [])[1];
      assert.equal(String(got).toLowerCase(), hexOf(v), `${name}: --${k}`);
    }
  }
});

test("the page opens dark, at midnight, unless the visitor chose light before", () => {
  assert.match(html, /d\.dataset\.theme = t === "light" \? "light" : "dark";/);
  assert.doesNotMatch(css, /prefers-color-scheme/);
  assert.match(css, /:root\[data-theme="dark"\] \{[^}]*--paper:/);
  assert.match(html, /<meta name="color-scheme" content="dark light">/);
});

test("the resume PDF is in the repo and linked from the bar, the intro and the footer", () => {
  const pdf = "assets/Harigovind-R-Resume.pdf";
  assert.ok(existsSync(new URL(`../${pdf}`, import.meta.url)), `${pdf} is missing`);
  const links = [...html.matchAll(new RegExp(`<a class="([^"]*)" href="${pdf}"[^>]*>`, "g"))];
  assert.deepEqual(links.map((m) => m[1]), ["bar__link", "btn", "dock__link"]);
  for (const [a] of links) assert.match(a, /target="_blank" rel="noopener"/, "opens in a new tab");
  const dock = (html.match(/<nav class="dock"[\s\S]*?<\/nav>/) || [""])[0];
  assert.match(dock, new RegExp(`href="${pdf}"[^>]*aria-label="Resume \\(PDF\\)"`), "the icon-only link has a name");
});
