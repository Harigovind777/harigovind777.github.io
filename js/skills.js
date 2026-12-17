/* The stack. Every skill with projects behind it names them (data-work);
   from those, each skill knows the skills it was used with. Pointing at one
   with a mouse, or reaching it with the keyboard, lights it and those; the
   rest dim. Tapping one chooses it: it stays lit, and a single panel opens on
   the full line beneath it, listing the work. Tapping it again, Clear, or Esc
   lets it go. Without this script every skill lists its work under its name. */

/* For each skill, the other skills that share at least one project with it. */
export function neighbours(work) {
  const out = {};
  for (const [s, ps] of Object.entries(work)) {
    const mine = new Set(ps);
    out[s] = Object.keys(work).filter((o) => o !== s && work[o].some((p) => mine.has(p)));
  }
  return out;
}

export function initSkills(root) {
  if (!root) return;
  const chips = [...root.querySelectorAll(".skill")];
  const byId = new Map(chips.map((c) => [c.dataset.skill, c]));
  const work = Object.fromEntries(chips.filter((c) => c.dataset.work).map((c) => [c.dataset.skill, c.dataset.work.split(" ")]));
  const near = neighbours(work);

  const panel = document.createElement("li");
  panel.className = "skills__panel";
  panel.id = "skills-panel";
  panel.setAttribute("role", "region");
  panel.hidden = true;
  root.querySelectorAll("button.skill__name").forEach((b) => b.setAttribute("aria-controls", panel.id));

  let chosen = null;     // the chosen skill's <li>
  let pointed = null;    // under the mouse
  let focused = null;    // reached with the keyboard
  let leaving = 0;

  function paint() {
    const lit = pointed || focused || chosen;
    const others = new Set(lit ? near[lit.dataset.skill].map((s) => byId.get(s)) : []);
    root.classList.toggle("is-tracing", Boolean(lit));
    for (const c of chips) {
      c.classList.toggle("is-lit", c === lit);
      c.classList.toggle("is-near", others.has(c));
      c.classList.toggle("is-chosen", c === chosen);
    }
  }

  // The panel goes after the last pill on the chosen pill's line: pills on the
  // same line overlap it vertically, the first that starts below it begins
  // the next line.
  function place() {
    if (!chosen) return;
    panel.hidden = true;
    const bottom = chosen.getBoundingClientRect().bottom;
    let next = chosen.nextElementSibling;
    while (next && (next === panel || next.getBoundingClientRect().top < bottom - 0.5)) next = next.nextElementSibling;
    chosen.parentElement.insertBefore(panel, next);
    panel.hidden = false;
  }

  const nameOf = (c) => c.querySelector(".skill__label").textContent;

  function choose(c) {
    if (chosen) chosen.querySelector(".skill__name").setAttribute("aria-pressed", "false");
    chosen = c;
    c.querySelector(".skill__name").setAttribute("aria-pressed", "true");
    panel.setAttribute("aria-label", `Work that uses ${nameOf(c)}`);
    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "skills__clear";
    clear.textContent = "Clear";
    clear.setAttribute("aria-label", `Clear ${nameOf(c)}`);
    panel.replaceChildren(...[...c.querySelector(".skill__work").childNodes].map((n) => n.cloneNode(true)), clear);
    root.classList.add("has-open");
    place();
    paint();
  }

  function letGo() {
    if (!chosen) return;
    chosen.querySelector(".skill__name").setAttribute("aria-pressed", "false");
    chosen = null;
    panel.hidden = true;
    root.classList.remove("has-open");
    paint();
  }

  root.addEventListener("click", (e) => {
    if (e.target.closest(".skills__clear")) {
      const btn = chosen?.querySelector(".skill__name");
      letGo();
      btn?.focus();
      return;
    }
    const btn = e.target.closest("button.skill__name");
    if (!btn) return;
    const c = btn.closest(".skill");
    if (c === chosen) letGo(); else choose(c);
  });

  // Only a mouse points: a finger's tap would otherwise leave a skill lit.
  // Crossing the gap between two pills shouldn't flash the whole list, so
  // letting go of one waits a moment for the next.
  root.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse") return;
    const c = e.target.closest(".skill[data-work]");
    clearTimeout(leaving);
    if (c) { if (c !== pointed) { pointed = c; paint(); } }
    else if (pointed) leaving = setTimeout(() => { pointed = null; paint(); }, 90);
  });
  root.addEventListener("pointerleave", (e) => {
    if (e.pointerType !== "mouse" || !pointed) return;
    clearTimeout(leaving);
    leaving = setTimeout(() => { pointed = null; paint(); }, 90);
  });

  // The keyboard gets the same preview; a mouse click (no focus ring) doesn't.
  root.addEventListener("focusin", (e) => {
    const c = e.target.closest(".skill[data-work]");
    focused = c && e.target.matches(":focus-visible") ? c : null;
    paint();
  });
  root.addEventListener("focusout", (e) => {
    if (e.relatedTarget && root.contains(e.relatedTarget)) return;   // focusin will say where
    focused = null;
    paint();
  });

  // On the document: Safari doesn't focus a button when it is clicked.
  // An Esc inside an open dialog (a project's sheet) belongs to the dialog.
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !chosen || e.target.closest?.("dialog")) return;
    const btn = chosen.querySelector(".skill__name");
    letGo();
    btn.focus();
  });

  // Lines rewrap when the width changes or the font arrives. Placing waits a
  // frame: moving the panel inside the observer's own callback would resize
  // what it observes and trip the browser's loop guard.
  let width = root.clientWidth;
  new ResizeObserver(() => {
    if (root.clientWidth === width) return;   // the panel itself changes only the height
    width = root.clientWidth;
    requestAnimationFrame(place);
  }).observe(root);
  document.fonts?.ready.then(place);
}
