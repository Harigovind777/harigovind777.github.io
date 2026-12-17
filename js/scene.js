/* The banner: the Kerala backwaters at the visitor's own time of day.

   Every colour in the drawing is a CSS custom property, and the day is a list
   of keyframes (night, dawn, morning, noon, afternoon, dusk, blue hour). The
   scene shows the colours for the visitor's clock, blended between the two
   nearest keyframes, with the sun or moon on its arc. Dragging across the
   scene runs the day forward or back; a tap on the water leaves a ripple.
   A vertical swipe still scrolls the page (touch-action: pan-y). */

const COLOURS = ["skyTop", "skyBot", "sun", "hill", "bank", "water1", "water2", "shine",
  "palm", "trunk", "hull", "thatch", "window", "sil", "ink"];
const LEVELS = ["stars", "flies", "birds", "glow", "lamp"];
const CSS_NAME = { skyTop: "sky-top", skyBot: "sky-bot", water1: "water-1", water2: "water-2", ink: "scene-ink" };
// Every custom property the script sets on the scene: its colours and
// levels, and where the sun, the moon and the glint under them sit.
export const VARS = [...COLOURS, ...LEVELS].map((k) => CSS_NAME[k] || k)
  .concat("glint", "sun-x", "sun-y", "moon-x", "moon-y", "light-x");

// Hours into the day, and how the scene looks at that hour.
export const KEYS = [
  { h: 0, skyTop: "#0b1430", skyBot: "#1f2e58", sun: "#f1eedf", hill: "#18244a", bank: "#0e1733", water1: "#1d2c55", water2: "#0b1430",
    shine: "#a9bbec", palm: "#09112a", trunk: "#0c142c", hull: "#171c33", thatch: "#20263f", window: "#ffc96e", sil: "#0a1128", ink: "#ffffff",
    stars: 1, flies: 1, birds: 0, glow: 0.22, lamp: 1 },
  { h: 4.8, skyTop: "#1a2858", skyBot: "#76679a", sun: "#f6e6d8", hill: "#383d68", bank: "#20274b", water1: "#5a5986", water2: "#1f2850",
    shine: "#ebc8d8", palm: "#181d3a", trunk: "#1f203b", hull: "#27283f", thatch: "#353550", window: "#ffc96e", sil: "#181c36", ink: "#ffffff",
    stars: 0.55, flies: 0.4, birds: 0, glow: 0.3, lamp: 0.8 },
  { h: 6.2, skyTop: "#6a8fd2", skyBot: "#ffc49a", sun: "#ffcf78", hill: "#8b8fba", bank: "#48586e", water1: "#f2b99b", water2: "#5c7cad",
    shine: "#fff0d2", palm: "#2c4638", trunk: "#463b33", hull: "#563a29", thatch: "#866744", window: "#4a3626", sil: "#363846", ink: "#18213d",
    stars: 0, flies: 0, birds: 0.8, glow: 0.6, lamp: 0.15 },
  { h: 8.5, skyTop: "#5ea2e9", skyBot: "#d0e9f8", sun: "#fff3c6", hill: "#8eb4ca", bank: "#4d7e5e", water1: "#a8d6e7", water2: "#3d8eae",
    shine: "#ffffff", palm: "#2e7b4d", trunk: "#77583c", hull: "#6a452f", thatch: "#c39a5b", window: "#3b2a1f", sil: "#2d3a44", ink: "#132c4a",
    stars: 0, flies: 0, birds: 1, glow: 0.5, lamp: 0 },
  { h: 12, skyTop: "#3c8ee7", skyBot: "#bfe3fc", sun: "#fffbea", hill: "#7eafc8", bank: "#3e7951", water1: "#8ed0e5", water2: "#2a84aa",
    shine: "#ffffff", palm: "#2a7647", trunk: "#755539", hull: "#6a452f", thatch: "#c99f61", window: "#3b2a1f", sil: "#2a3943", ink: "#132c4a",
    stars: 0, flies: 0, birds: 1, glow: 0.42, lamp: 0 },
  { h: 16, skyTop: "#4a8edd", skyBot: "#f2dfb9", sun: "#ffe8a6", hill: "#8ea8be", bank: "#436f4e", water1: "#ced9c7", water2: "#387e9f",
    shine: "#fff6dd", palm: "#2b6a44", trunk: "#6e4e34", hull: "#623e29", thatch: "#bf8e51", window: "#3b2a1f", sil: "#2e3941", ink: "#132c4a",
    stars: 0, flies: 0, birds: 0.9, glow: 0.55, lamp: 0 },
  { h: 17.9, skyTop: "#3e5090", skyBot: "#ff9d6d", sun: "#ffad64", hill: "#6a5f87", bank: "#2f3451", water1: "#f09f80", water2: "#3c497a",
    shine: "#ffd1a5", palm: "#1e2640", trunk: "#29293c", hull: "#2e2537", thatch: "#483949", window: "#ffc46a", sil: "#1d2136", ink: "#ffffff",
    stars: 0.1, flies: 0.3, birds: 0.5, glow: 0.75, lamp: 0.6 },
  { h: 18.9, skyTop: "#1b2652", skyBot: "#4d5088", sun: "#f1eedf", hill: "#272d56", bank: "#161d3b", water1: "#3b4072", water2: "#141c3b",
    shine: "#c9c4eb", palm: "#10172f", trunk: "#141a31", hull: "#1c1d34", thatch: "#262841", window: "#ffc46a", sil: "#11172d", ink: "#ffffff",
    stars: 0.7, flies: 0.9, birds: 0, glow: 0.28, lamp: 1 },
];
KEYS.push({ ...KEYS[0], h: 24 });

const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
const smooth = (u) => u * u * (3 - 2 * u);
export const wrap = (m) => ((m % 1440) + 1440) % 1440;

/* The colours and levels for an hour of the day (0–24). */
export function paletteAt(h) {
  h = ((h % 24) + 24) % 24;
  let i = 0;
  while (KEYS[i + 1].h <= h) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const u = smooth((h - a.h) / (b.h - a.h));
  const out = {};
  for (const k of COLOURS) {
    const x = hex(a[k]), y = hex(b[k]);
    out[k] = `rgb(${x.map((v, j) => Math.round(v + (y[j] - v) * u)).join(" ")})`;
  }
  for (const k of LEVELS) out[k] = +(a[k] + (b[k] - a[k]) * u).toFixed(3);
  return out;
}

/* Where the light sits: the sun crosses from about 5:40 to 18:40, the moon
   from 18:30 to 6. `up` is its height above the water line, 0 to 1. The arc
   starts and ends below the line, so the sun is seen low over the hills at
   dawn and dusk instead of vanishing behind them. */
const arc = (p) => ({ x: 60 + 648 * p, y: 196 - 170 * Math.sin(Math.PI * p), up: Math.max(0, Math.sin(Math.PI * p)) });
export function sunAt(h) {
  const p = (h - 5.65) / 13;
  return p < -0.1 || p > 1.1 ? { x: -100, y: 420, up: 0 } : arc(p);
}
export function moonAt(h) {
  const p = (((h - 18.5) % 24) + 24) % 24 / 11.5;
  return p > 1.1 ? { x: -100, y: 420, up: 0 } : arc(p);
}

export function formatTime(minutes) {
  const m = Math.floor(wrap(minutes)) % 1440;   // like any clock: 2:53:40 is still 2:53
  const h = Math.floor(m / 60), mm = String(m % 60).padStart(2, "0");
  return `${((h + 11) % 12) + 1}:${mm} ${h < 12 ? "am" : "pm"}`;
}

// The scene goes with the theme: dark is midnight, light is noon. "Switch to
// your time" follows the visitor's own clock instead.
export const NIGHT = 0;
export const NOON = 720;

/* Everything the scene needs for a moment of the day, as custom properties. */
export function varsAt(minutes) {
  const h = minutes / 60;
  const p = paletteAt(h), s = sunAt(h), m = moonAt(h);
  const light = s.up >= m.up ? s : m;
  const out = {};
  for (const k of [...COLOURS, ...LEVELS]) out[CSS_NAME[k] || k] = p[k];
  out.glint = +(Math.min(1, light.up * 1.6) * (light === s ? 0.9 : 0.55)).toFixed(3);
  Object.assign(out, { "sun-x": +s.x.toFixed(1), "sun-y": +s.y.toFixed(1), "moon-x": +m.x.toFixed(1), "moon-y": +m.y.toFixed(1), "light-x": +light.x.toFixed(1) });
  return out;
}

const nowMinutes = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60; };
export function createScene({ root, clock, nowBtn, reduced, start = NIGHT }) {
  const svg = root.querySelector("svg");
  const ripples = svg.querySelector("#ripples");
  let minutes = start, live = false, sweeping = 0;

  function paint() {
    for (const [k, v] of Object.entries(varsAt(minutes))) root.style.setProperty(`--${k}`, v);
    const text = formatTime(minutes);
    clock.textContent = text;
    root.setAttribute("aria-valuenow", String(Math.floor(minutes) % 1440));
    root.setAttribute("aria-valuetext", live ? `${text}, your time now` : text);
    root.classList.toggle("is-scrubbed", !live);
    nowBtn.hidden = live;
  }

  const halt = () => { cancelAnimationFrame(sweeping); sweeping = 0; };
  const set = (m) => { halt(); minutes = wrap(m); live = false; root.classList.add("is-touched"); paint(); };
  const toNow = () => { halt(); minutes = nowMinutes(); live = true; paint(); };

  /* Runs the day forward to a time, so switching to light is a sunrise and
     switching to dark is a dusk. With reduced motion it just arrives. */
  function sweep(target) {
    halt();
    live = false;
    const from = minutes, span = wrap(target - from) || 0;
    if (reduced || span === 0) { minutes = wrap(target); paint(); return; }
    const t0 = performance.now(), dur = 900 + span * 0.9;   // 12 hours ≈ 1.5 s
    const step = (now) => {
      const u = Math.min(1, (now - t0) / dur);
      const e = u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
      minutes = wrap(from + span * e);
      paint();
      sweeping = u < 1 ? requestAnimationFrame(step) : 0;
      if (u >= 1) { minutes = wrap(target); paint(); }
    };
    sweeping = requestAnimationFrame(step);
  }

  // Drag to run the day: a full width of drag is a full day, so there is no
  // jump when a finger first lands.
  let drag = null;
  root.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.target.closest("button")) return;
    drag = { x: e.clientX, y: e.clientY, m: minutes, moved: false, id: e.pointerId };
  });
  root.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 6) return;
    if (!drag.moved) { drag.moved = true; root.setPointerCapture?.(e.pointerId); root.classList.add("is-dragging"); }
    set(drag.m + (dx / root.clientWidth) * 1440);
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved && e.type === "pointerup") ripple(e.clientX, e.clientY);
    drag = null;
    root.classList.remove("is-dragging");
  };
  root.addEventListener("pointerup", end);
  root.addEventListener("pointercancel", end);

  // A tap on the water leaves a ring that spreads and fades.
  function ripple(cx, cy) {
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const pt = new DOMPoint(cx, cy).matrixTransform(ctm.inverse());
    if (pt.y < 199) return;
    const ring = document.createElementNS("http://www.w3.org/2000/svg", "ellipse");
    ring.setAttribute("cx", pt.x.toFixed(1));
    ring.setAttribute("cy", pt.y.toFixed(1));
    ring.setAttribute("rx", "5");
    ring.setAttribute("ry", "1.6");
    ring.style.transformOrigin = `${pt.x.toFixed(1)}px ${pt.y.toFixed(1)}px`;
    ripples.append(ring);
    const done = () => ring.remove();
    ring.addEventListener("animationend", done);
    setTimeout(done, 2200);   // reduced motion: there is no animation to end
    root.classList.add("is-touched");
  }

  // Keyboard: it is a slider. Arrows move half an hour, Page Up/Down three
  // hours, Home and End go to the start and end of the day.
  root.addEventListener("keydown", (e) => {
    const step = { ArrowRight: 30, ArrowUp: 30, ArrowLeft: -30, ArrowDown: -30, PageUp: 180, PageDown: -180 }[e.key];
    if (e.key === "Home" || e.key === "End") { e.preventDefault(); set(e.key === "Home" ? 0 : 1439); return; }
    if (!step) return;
    e.preventDefault();
    set(minutes + step);
  });
  nowBtn.addEventListener("click", toNow);

  // While it follows the clock, keep up with it.
  setInterval(() => { if (live && !document.hidden) { minutes = nowMinutes(); paint(); } }, 30000);

  // The drawing's own motion (the boat, the palm, the net) stops while the
  // scene is off screen.
  new IntersectionObserver(([e]) => root.classList.toggle("is-paused", !e.isIntersecting)).observe(root);
  if (reduced) root.classList.add("is-still");

  paint();
  root.classList.add("is-live");
  return { set, toNow, sweep, get minutes() { return minutes; } };
}
