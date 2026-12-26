/* Hari Govind R: portfolio. No framework, no build step.
   Without this script the page still reads top to bottom: every project shows
   its full write-up, and every skill lists its work under its name. */

import { createScene, NIGHT, NOON } from "./scene.js";
import { initSkills } from "./skills.js";

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ── the backwaters: midnight in dark mode, noon in light */
const root = document.documentElement;
const current = () => (root.dataset.theme === "light" ? "light" : "dark");
const timeFor = (theme) => (theme === "dark" ? NIGHT : NOON);
const scene = createScene({ root: $("#scene"), clock: $("#scene-time"), nowBtn: $("#scene-now"), reduced, start: timeFor(current()) });

/* ── my time, beside where I am */
const localTime = $("#local-time");
const ist = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: true });
const showLocal = () => { localTime.textContent = `, where it’s ${ist.format(new Date()).replace(/\s?([ap])\.?m\.?/i, " $1m").toLowerCase()}`; };
showLocal();
setInterval(showLocal, 30000);

/* ── theme: dark until the toggle is used, then remembered. The scene goes
   with it: switching to light runs the day on to noon, switching back runs
   it on through dusk to midnight. */
const themeBtn = $("#theme");
const labelTheme = () => themeBtn.setAttribute("aria-label",
  current() === "dark" ? "Switch to light theme, and noon" : "Switch to dark theme, and midnight");
themeBtn.addEventListener("click", () => {
  const next = current() === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  try { localStorage.setItem("theme", next); } catch { /* private mode: just don't remember */ }
  labelTheme();
  scene.sweep(timeFor(next));
});
labelTheme();

/* ── the floating bar gets a surface once the page moves under it */
const bar = $("#bar");
const onScroll = () => bar.classList.toggle("is-raised", scrollY > 8);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* ── copy email. Without JS (or without clipboard access) it's a mailto link. */
const copyBtn = $("#copy-email");
const copyLabel = $(".btn__label", copyBtn);
if (navigator.clipboard?.writeText) {
  copyLabel.textContent = "Copy email";
  copyBtn.setAttribute("role", "button");
  let timer = 0;
  copyBtn.addEventListener("click", async (e) => {
    e.preventDefault();
    try {
      await navigator.clipboard.writeText(copyBtn.dataset.email);
    } catch {
      location.href = copyBtn.href;   // the copy was refused: fall back to the mail app
      return;
    }
    copyBtn.classList.add("is-done");
    copyLabel.textContent = "Copied";
    clearTimeout(timer);
    timer = setTimeout(() => { copyBtn.classList.remove("is-done"); copyLabel.textContent = "Copy email"; }, 1800);
  });
}

/* ── projects: a card opens its full write-up in a sheet */
const sheet = $("#sheet");
const sheetBody = $("#sheet-body");
let opener = null;

function openProject(card, from) {
  $("#sheet-title").textContent = $(".proj__open", card).textContent;
  const more = $(".proj__more", card).cloneNode(true);
  const meta = $(".proj__meta", more);
  $("#sheet-meta").textContent = meta ? meta.textContent : "";
  meta?.remove();
  $("#sheet-tile").replaceChildren($(".tile svg", card).cloneNode(true));
  sheetBody.replaceChildren(...more.childNodes);
  sheetBody.scrollTop = 0;
  opener = from || $(".proj__open", card);
  if (!sheet.open) sheet.showModal();
  history.replaceState(null, "", `#${card.id}`);
}

function closeSheet() { if (sheet.open) sheet.close(); }
sheet.addEventListener("close", () => {
  if (location.hash.startsWith("#work-")) history.replaceState(null, "", location.pathname + location.search);
  opener?.focus({ preventScroll: true });
  opener = null;
});
$(".sheet__close", sheet).addEventListener("click", closeSheet);
// A click on the backdrop lands on the <dialog> itself, outside its box.
sheet.addEventListener("click", (e) => {
  if (e.target !== sheet) return;
  const r = sheet.getBoundingClientRect();
  const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  if (!inside) closeSheet();
});

$$(".proj").forEach((card) => {
  $(".proj__open", card).addEventListener("click", (e) => openProject(card, e.currentTarget));
});

/* ── links into the page (from the skill index, say) open what they point at */
function follow(hash, from) {
  const el = hash && hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
  if (!el) return false;
  if (el.classList.contains("proj")) { openProject(el, from); return true; }
  if (el.tagName === "DETAILS") {
    el.open = true;
    el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
    $("summary", el).focus({ preventScroll: true });
    return true;
  }
  return false;
}
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || a.classList.contains("skip")) return;
  if (follow(a.getAttribute("href"), a)) e.preventDefault();
});
addEventListener("hashchange", () => follow(location.hash));
if (location.hash) follow(location.hash);

/* ── the heatmap starts scrolled to today on narrow screens */
const cal = $(".cal__scroll");
if (cal) cal.scrollLeft = cal.scrollWidth;

/* ── stack: the skill index */
initSkills($("#skills"));
