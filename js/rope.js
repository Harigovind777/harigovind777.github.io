/* The lanyard: a chain of points joined by fixed-length links, moved by Verlet
   integration. The first point is the anchor at the top of the screen; the last
   one is where the badge hangs. Dragging the badge pins the last point to the
   pointer; letting go releases it with whatever speed the drag gave it.

   Verlet stores speed as "how far the point moved last step", so every step must
   be the same length: a frame cut into three steps would otherwise move half as
   far again as one cut into two. advance() runs whole fixed steps and keeps the
   leftover time, and view() draws the rope that fraction of the way between its
   last two steps, so the motion on screen follows the clock exactly. */

const ITERATIONS = 8;
const DAMPING = 0.985;
const MAX_DT = 1 / 30;
export const STEP = 1 / 120;
const MAX_FRAME = 0.1;     // after a long stall, don't try to catch up all at once
const TRAIL = 0.05;        // a throw's speed is the hold's speed over its last 50 ms
const GRAVITY = 2200;      // px/s²

export function createRope({ anchor, segments, length }) {
  const seg = length / segments;
  const points = [];
  for (let i = 0; i <= segments; i++) {
    const y = anchor.y + i * seg;
    points.push({ x: anchor.x, y, px: anchor.x, py: y });
  }
  const top = { x: anchor.x, y: anchor.y };
  let pinned = -1;
  const pinAt = { x: 0, y: 0 };
  let trail = [];          // where the held point was at each recent step, and when
  let clock = 0;
  let lastDt = 1 / 60;
  let spare = 0;           // simulated time owed to the next step, in seconds
  const shown = points.map((p) => ({ x: p.x, y: p.y }));

  function hangStraight() {
    points.forEach((p, i) => {
      p.x = p.px = top.x;
      p.y = p.py = top.y + i * seg;
    });
  }

  function fix(i) {
    return i === 0 || i === pinned;
  }

  function constrain() {
    points[0].x = top.x;
    points[0].y = top.y;
    if (pinned > 0) { points[pinned].x = pinAt.x; points[pinned].y = pinAt.y; }
    for (let i = 0; i < segments; i++) {
      const a = points[i], b = points[i + 1];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1e-6;
      const diff = (d - seg) / d;
      const fa = fix(i), fb = fix(i + 1);
      if (fa && fb) continue;
      const wa = fa ? 0 : fb ? 1 : 0.5;
      const wb = fb ? 0 : fa ? 1 : 0.5;
      a.x += dx * diff * wa; a.y += dy * diff * wa;
      b.x -= dx * diff * wb; b.y -= dy * diff * wb;
    }
  }

  return {
    points,

    step(dt, gravity = GRAVITY) {
      if (!(dt > 0)) return;
      dt = Math.min(dt, MAX_DT);
      lastDt = dt;
      clock += dt;
      if (pinned > 0) {
        trail.push({ x: pinAt.x, y: pinAt.y, t: clock });
        while (trail.length > 2 && clock - trail[1].t >= TRAIL) trail.shift();
      }
      for (let i = 1; i <= segments; i++) {
        const p = points[i];
        if (i === pinned) { p.px = p.x; p.py = p.y; continue; }
        const vx = (p.x - p.px) * DAMPING;
        const vy = (p.y - p.py) * DAMPING;
        p.px = p.x; p.py = p.y;
        p.x += vx;
        p.y += vy + gravity * dt * dt;
      }
      for (let k = 0; k < ITERATIONS; k++) constrain();
      if (!points.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))) hangStraight();
    },

    // Run as many whole STEPs as the frame's time covers.
    advance(dt) {
      if (!(dt > 0)) return;
      spare += Math.min(dt, MAX_FRAME);
      while (spare >= STEP) { this.step(STEP); spare -= STEP; }
    },

    // Where to draw each point: between its last two steps, by the time owed.
    view() {
      const t = spare / STEP;
      points.forEach((p, i) => {
        shown[i].x = p.px + (p.x - p.px) * t;
        shown[i].y = p.py + (p.y - p.py) * t;
      });
      shown[0].x = top.x; shown[0].y = top.y;
      return shown;
    },

    setAnchor(x, y) {
      const dx = x - top.x, dy = y - top.y;
      top.x = x; top.y = y;
      // Carry the whole rope along, so a resize doesn't fling it.
      points.forEach((p) => { p.x += dx; p.y += dy; p.px += dx; p.py += dy; });
      if (pinned > 0) {
        pinAt.x += dx; pinAt.y += dy;
        trail.forEach((t) => { t.x += dx; t.y += dy; });
      }
    },

    // Hold point i at (x, y), or as near as the strap reaches: a strap held past
    // its length would stretch, then snap back the moment it is let go.
    pin(i, x, y) {
      if (pinned !== i) trail = [];
      pinned = i;
      const dx = x - top.x, dy = y - top.y;
      const d = Math.hypot(dx, dy), reach = i * seg;
      const k = d > reach ? reach / d : 1;
      pinAt.x = top.x + dx * k; pinAt.y = top.y + dy * k;
    },

    // Let go. The point leaves from where it was held, at the speed it was moving.
    unpin() {
      if (pinned < 0) return;
      const p = points[pinned];
      let vx = 0, vy = 0;
      if (trail.length > 1) {
        const a = trail[0], b = trail[trail.length - 1];
        vx = (b.x - a.x) / (b.t - a.t);
        vy = (b.y - a.y) / (b.t - a.t);
      }
      p.x = pinAt.x; p.y = pinAt.y;
      p.px = p.x - vx * lastDt; p.py = p.y - vy * lastDt;
      pinned = -1;
      trail = [];
      // A throw may swing the badge up to its anchor's height but no higher:
      // past that it would loop over the top of the screen. Cap every point's
      // speed at what would carry it, from where it is, up to that height.
      for (let i = 1; i <= segments; i++) {
        const q = points[i];
        const ux = (q.x - q.px) / lastDt, uy = (q.y - q.py) / lastDt;
        const v = Math.hypot(ux, uy), cap = Math.sqrt(2 * GRAVITY * Math.max(q.y - top.y, 0));
        if (v > cap) { q.px = q.x - ux * (cap / v) * lastDt; q.py = q.y - uy * (cap / v) * lastDt; }
      }
    },

    // Radians of the last link from straight down; positive when the end swings right.
    angle() {
      const a = points[segments - 1], b = points[segments];
      return Math.atan2(b.x - a.x, b.y - a.y);
    },

    // Pixels per second of the end of the rope.
    speed() {
      const p = points[segments];
      return Math.hypot(p.x - p.px, p.y - p.py) / lastDt;
    },
  };
}
