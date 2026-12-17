/* The banner: a live slice through the gyroid. Sliding a pointer (or a finger)
   across it moves the slice deeper or shallower, so you cut through the
   scaffold the way a CT scan would. A vertical swipe still scrolls the page:
   the banner only claims horizontal movement (touch-action: pan-y). */

import { renderGyroid, BANNER, Z_MID, Z_AMP } from "./gyroid.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createBanner({ root, canvas, readout, reduced }) {
  const ctx = canvas.getContext("2d");
  let w = 0, h = 0, k = 0, off = 0, img = null;
  let z = Z_MID, zTarget = Z_MID, phase = 0, drift = 0;
  let dirty = true;

  function size() {
    const r = root.getBoundingClientRect();
    // 1.5 device pixels per CSS pixel at most: the struts are soft-edged, so
    // past that the extra pixels cost frames without looking any sharper.
    const scale = Math.min(devicePixelRatio || 1, 1.5);
    const nw = Math.max(1, Math.round(r.width * scale));
    const nh = Math.max(1, Math.round(r.height * scale));
    if (nw === w && nh === h) return;
    w = canvas.width = nw;
    h = canvas.height = nh;
    k = (2 * Math.PI) / (BANNER.cell * scale);
    off = Math.round(BANNER.offset * scale);
    img = ctx.createImageData(w, h);
    dirty = true;
  }

  function draw() {
    renderGyroid(img.data, w, h, z, phase, BANNER, k, off);
    ctx.putImageData(img, 0, 0);
    if (readout) readout.textContent = `z = ${z.toFixed(3)}`;
    root.style.setProperty("--depth", ((z - (Z_MID - Z_AMP)) / (2 * Z_AMP)).toFixed(3));
  }

  // The banner is a slider for screen readers: it reports the depth it is
  // heading to, not every frame on the way there.
  const announce = () => {
    root.setAttribute("aria-valuenow", zTarget.toFixed(2));
    root.setAttribute("aria-valuetext", `z = ${zTarget.toFixed(3)}`);
  };

  // Slide to slice: the pointer's place across the banner sets the depth.
  let lastX = null;
  const scrub = (e) => {
    const r = root.getBoundingClientRect();
    const u = clamp((e.clientX - r.left) / r.width, 0, 1);
    zTarget = Z_MID + (u * 2 - 1) * Z_AMP;
    if (lastX !== null) drift += (e.clientX - lastX) * 0.0012;
    lastX = e.clientX;
    root.classList.add("is-touched");
    announce();
    wake();
  };
  root.addEventListener("pointermove", scrub);
  root.addEventListener("pointerdown", scrub);
  root.addEventListener("pointerleave", () => { lastX = null; });
  root.addEventListener("pointercancel", () => { lastX = null; });

  // Keyboard: the banner is focusable; the arrow keys move the slice.
  root.addEventListener("keydown", (e) => {
    const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    zTarget = clamp(zTarget + step * Z_AMP * 0.2, Z_MID - Z_AMP, Z_MID + Z_AMP);
    root.classList.add("is-touched");
    announce();
    wake();
  });

  let onScreen = true, raf = 0, last = 0;
  function frame(now) {
    raf = 0;
    if (!onScreen || document.hidden) return;
    const settling = Math.abs(zTarget - z) > 0.0005 || Math.abs(drift) > 0.0005;
    if (now - last >= 1000 / 30) {
      last = now;
      z += (zTarget - z) * 0.14;
      phase += drift;
      drift *= 0.9;
      if (!reduced) phase += 0.0016;   // a slow idle drift, unless motion is reduced
      draw();
      dirty = false;
    }
    if (!reduced || settling || dirty) raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf && onScreen && !document.hidden) raf = requestAnimationFrame(frame); }

  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; wake(); }).observe(root);
  document.addEventListener("visibilitychange", wake);
  new ResizeObserver(() => { size(); draw(); wake(); }).observe(root);

  size();
  draw();
  root.classList.add("is-live");
  wake();
}
