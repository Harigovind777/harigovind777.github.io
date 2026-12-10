/* The badge on its lanyard. The strap is a simulated rope (rope.js) drawn as an
   SVG path; the badge is plain HTML hung from the rope's end and turned in 3D
   as it swings. Only the badge takes drags, so the page scrolls everywhere
   else. A tap without a drag turns the badge over. */

import { createRope, STEP } from "./rope.js";

const SEGMENTS = 14;
const ANCHOR_Y = -24;      // the strap starts just above the top of the screen
const TAP_SLOP = 6;        // px a press may wander and still count as a tap
const KICK = 600;          // px/s sideways nudge from the arrow keys

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Ease toward a target by a share k per 60th of a second, whatever the frame rate.
const ease = (k, dt) => 1 - Math.pow(1 - k, dt * 60);

export function createLanyard({ stage, strap, badge, onMotion = () => {}, reduced = false }) {
  const band = strap.querySelector("#strap-band");
  const weave = strap.querySelector("#strap-weave");
  const textPath = strap.querySelector("#strap-path");
  const probe = stage.parentElement.querySelector(".hero__probe");
  const flips = [...badge.querySelectorAll(".badge__flip")];
  const front = badge.querySelector(".badge__front");
  const back = badge.querySelector(".badge__back");

  /* ── turning over: any click on the badge that wasn't a drag or a link */
  let draggedAt = -1e9;
  function setFlipped(on) {
    const hadFocus = badge.contains(document.activeElement);
    badge.classList.toggle("is-flipped", on);
    flips.forEach((b) => b.setAttribute("aria-pressed", String(on)));
    front.inert = on;
    back.inert = !on;
    if (hadFocus) (on ? back : front).querySelector(".badge__flip")?.focus({ preventScroll: true });
  }
  setFlipped(false);
  badge.addEventListener("click", (e) => {
    if (performance.now() - draggedAt < 400) { e.preventDefault(); e.stopPropagation(); return; }
    if (e.target.closest("a")) return;
    setFlipped(!badge.classList.contains("is-flipped"));
  });

  if (reduced) return { destroy() {} };   // the CSS layout hangs it still

  /* ── geometry */
  let width = 0, length = 0, cardW = 0;
  function measure() {
    width = stage.clientWidth;
    length = probe.offsetHeight - ANCHOR_Y;
    cardW = badge.offsetWidth;
  }
  measure();
  let rope = createRope({ anchor: { x: width / 2, y: ANCHOR_Y }, segments: SEGMENTS, length });
  stage.classList.add("is-live");
  cardW = badge.offsetWidth;

  const end = () => rope.points[SEGMENTS];
  const drawnEnd = () => rope.view()[SEGMENTS];
  const local = (e) => {
    const r = stage.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  // The rope keeps the hold within the strap's reach; this keeps it below the anchor.
  function holdAt(x, y) {
    rope.pin(SEGMENTS, x, Math.max(y, ANCHOR_Y + 10));
  }

  /* ── dragging
     A drag starts on the badge but is followed, and ended, on the window: the
     pointer can leave the badge before the drag is under way, and the release
     can happen where the badge never hears it (off the page, or after the
     window loses focus). A drag that misses its release would hold the badge
     wherever it was last, so every way a press can end lets go. */
  let drag = null;
  badge.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (drag) {
      if (e.pointerType === "touch") return;
      release();
    }
    const p = local(e), q = drawnEnd();
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: p.x - q.x, oy: p.y - q.y, moved: false };
  });
  const onMove = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (e.pointerType !== "touch" && e.buttons === 0) { release(); return; }   // the release was missed
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < TAP_SLOP) return;
      drag.moved = true;
      try { badge.setPointerCapture(e.pointerId); } catch {}
      badge.classList.add("is-dragging");
    }
    const p = local(e);
    holdAt(p.x - drag.ox, p.y - drag.oy);
    wake();
  };
  function release(e) {
    if (!drag || (e && e.pointerId !== undefined && e.pointerId !== drag.id)) return;
    if (drag.moved) {
      rope.unpin();
      draggedAt = performance.now();
      badge.classList.remove("is-dragging");
      if (badge.hasPointerCapture?.(drag.id)) {
        try { badge.releasePointerCapture(drag.id); } catch {}
      }
    }
    drag = null;
    wake();
  }
  const letGo = () => release();
  addEventListener("pointermove", onMove);
  addEventListener("pointerup", release);
  addEventListener("pointercancel", release);
  addEventListener("blur", letGo);
  badge.addEventListener("lostpointercapture", release);

  badge.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const q = end();
    q.px = q.x - (e.key === "ArrowRight" ? 1 : -1) * KICK * STEP;
    wake();
  });

  /* ── drawing */
  let angle = 0, turn = 0, lastX = drawnEnd().x;
  function render(dt) {
    const pts = rope.view();
    let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
    for (let i = 1; i < SEGMENTS; i++) {
      const mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2;
      d += ` Q${pts[i].x.toFixed(1)},${pts[i].y.toFixed(1)} ${mx.toFixed(1)},${my.toFixed(1)}`;
    }
    const q = pts[SEGMENTS], r = pts[SEGMENTS - 1];
    d += ` L${q.x.toFixed(1)},${q.y.toFixed(1)}`;
    band.setAttribute("d", d);
    weave.setAttribute("d", d);
    textPath.setAttribute("d", d);

    const vx = (q.x - lastX) / dt;
    lastX = q.x;
    angle += (-Math.atan2(q.x - r.x, q.y - r.y) - angle) * ease(0.35, dt);
    turn += (clamp(vx * 0.04, -35, 35) - turn) * ease(0.2, dt);
    badge.style.transform =
      `translate3d(${(q.x - cardW / 2).toFixed(2)}px,${q.y.toFixed(2)}px,0) ` +
      `rotate(${angle.toFixed(4)}rad) rotateY(${turn.toFixed(2)}deg)`;
    onMotion(rope.speed(), rope.angle());
  }

  /* ── the loop: runs while something moves and the badge is on screen */
  let raf = 0, last = 0, still = 0, onScreen = true;
  function frame(now) {
    raf = 0;
    if (last && now <= last) {
      if (onScreen && !document.hidden) raf = requestAnimationFrame(frame);
      return;
    }
    const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60;
    last = now;
    rope.advance(dt);
    render(dt);
    const resting = !drag && rope.speed() < 2 && Math.abs(rope.angle()) < 0.003;
    still = resting ? still + 1 : 0;
    if (still < 90 && onScreen && !document.hidden) raf = requestAnimationFrame(frame);
    else last = 0;
  }
  function wake() {
    still = 0;
    if (!raf && onScreen && !document.hidden) raf = requestAnimationFrame(frame);
  }

  const io = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; if (onScreen) wake(); });
  io.observe(stage);
  const onVisibility = () => { if (document.hidden) release(); else wake(); };
  document.addEventListener("visibilitychange", onVisibility);

  const ro = new ResizeObserver(() => {
    const oldLength = length;
    measure();
    if (Math.abs(length - oldLength) > 3) {
      release();
      rope = createRope({ anchor: { x: width / 2, y: ANCHOR_Y }, segments: SEGMENTS, length });
      lastX = drawnEnd().x;
    } else {
      rope.setAnchor(width / 2, ANCHOR_Y);
    }
    wake();
  });
  ro.observe(stage);

  // Arrive with a swing: start held out to one side, then let go.
  holdAt(width / 2 + length * 0.75, ANCHOR_Y + length * 0.62);
  for (let i = 0; i < 20; i++) rope.advance(1 / 60);
  rope.unpin();
  lastX = drawnEnd().x;
  render(1 / 60);
  wake();

  return {
    destroy() {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", release);
      removeEventListener("pointercancel", release);
      removeEventListener("blur", letGo);
    },
  };
}
