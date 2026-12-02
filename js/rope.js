/* The lanyard: a chain of points joined by fixed-length links, moved by Verlet
   integration. The first point is the anchor at the top of the screen; the last
   one is where the badge hangs. Dragging the badge pins the last point to the
   pointer; letting go releases it with whatever speed the drag gave it. */

const ITERATIONS = 8;
const DAMPING = 0.985;
const MAX_DT = 1 / 30;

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
  let lastDt = 1 / 60;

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

    step(dt, gravity = 2200) {
      if (!(dt > 0)) return;
      dt = Math.min(dt, MAX_DT);
      lastDt = dt;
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

    setAnchor(x, y) {
      const dx = x - top.x, dy = y - top.y;
      top.x = x; top.y = y;
      // Carry the whole rope along, so a resize doesn't fling it.
      points.forEach((p) => { p.x += dx; p.y += dy; p.px += dx; p.py += dy; });
    },

    pin(i, x, y) {
      pinned = i;
      pinAt.x = x; pinAt.y = y;
    },

    unpin() {
      pinned = -1;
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
