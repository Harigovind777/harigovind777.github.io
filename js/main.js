/* Harigovind R: portfolio. No framework, no build step.
   The badge swings on its lanyard; its motion slices the gyroid shown in the
   badge's window and in the field behind the name. */

import { createLanyard } from "./lanyard.js";
import { createGyroidView, BADGE, FIELD, Z_MID, Z_AMP } from "./gyroid.js";
import { barcodeSVG } from "./code128.js";
import { initSkills } from "./skills.js";

const $ = (s) => document.querySelector(s);
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ── the badge
   The barcode encodes my GitHub username. The full URL needs 319 bars, too
   dense to scan off a badge this size; the username's 198 bars scan fine. */
$("#barcode").innerHTML = barcodeSVG("Harigovind777", 40, 10);

const badgeView = createGyroidView($("#gyroid-badge"), BADGE);
const fieldView = createGyroidView($("#gyroid-field"), FIELD);
const depthLabel = $("#badge-depth");
let z = Z_MID, zTarget = Z_MID, drift = 0;

function drawGyroids(now) {
  badgeView.draw(z, now / 6500 + drift);
  fieldView.draw(z, now / 9000 + drift * 0.6);
  depthLabel.textContent = `z = ${z.toFixed(3)}`;
}

createLanyard({
  stage: $("#stage"),
  strap: $("#strap"),
  badge: $("#badge"),
  reduced,
  // Swing to slice: the further the badge swings, the deeper the slice.
  onMotion(speed, angle) {
    zTarget = Z_MID + clamp(angle / 0.9, -1, 1) * Z_AMP;
    drift += speed * 0.000004;
  },
});

if (reduced) {
  drawGyroids(0);
} else {
  const hero = $(".hero");
  let onScreen = true, raf = 0, last = 0;
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    if (now - last < 1000 / 30) return;
    last = now;
    z += (zTarget - z) * 0.12;
    drawGyroids(now);
  };
  const run = () => { if (!raf && onScreen && !document.hidden) raf = requestAnimationFrame(loop); };
  const halt = () => { cancelAnimationFrame(raf); raf = 0; };
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; onScreen ? run() : halt(); }).observe(hero);
  document.addEventListener("visibilitychange", () => (document.hidden ? halt() : run()));
  drawGyroids(performance.now());
  run();
}

/* ── top bar and menu */
const bar = $("#top-bar");
const menuBtn = $(".menu-btn");
const menu = $("#menu");
const main = $("#main");
const foot = $("#contact");
const onScroll = () => bar.classList.toggle("is-solid", scrollY > 40 && menu.hidden);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

function setMenu(open, returnFocus) {
  menu.hidden = !open;
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.querySelector(".menu-btn__label").textContent = open ? "Close" : "Menu";
  document.body.classList.toggle("menu-open", open);
  main.inert = open;
  foot.inert = open;
  onScroll();
  if (open) menu.querySelector("a").focus();
  else if (returnFocus) menuBtn.focus();
}
menuBtn.addEventListener("click", () => setMenu(menu.hidden, true));
menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false, false); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !menu.hidden) {
    e.stopImmediatePropagation();
    setMenu(false, true);
  }
}, true);

/* ── work rows: one open at a time (native where <details name> is supported) */
const rows = [...document.querySelectorAll(".row")];
rows.forEach((row) => row.addEventListener("toggle", () => {
  if (row.open) rows.forEach((other) => { if (other !== row && other.open) other.open = false; });
}));

// A link to a project (from the skill index, say) opens its row on the way there.
const openRow = (hash) => {
  const row = hash.startsWith("#work-") && document.getElementById(hash.slice(1));
  if (row && row.tagName === "DETAILS") {
    rows.forEach((other) => { if (other !== row && other.open) other.open = false; });
    row.open = true;
  }
};
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#work-"]');
  if (a) openRow(a.getAttribute("href"));
});
addEventListener("hashchange", () => openRow(location.hash));
openRow(location.hash);

/* ── stack: the skill index */
initSkills($("#skills"));
