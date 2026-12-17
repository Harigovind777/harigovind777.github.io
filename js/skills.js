/* The skill index. Without this script every skill lists its projects under
   its name. With it the names wrap as one block of words, and tapping one opens
   a single panel on the full line beneath the row that word sits on. */

export function initSkills(root) {
  if (!root) return;
  const panel = document.createElement("li");
  panel.className = "skills__panel";
  panel.id = "skills-panel";
  panel.setAttribute("role", "region");
  panel.hidden = true;
  root.querySelectorAll(".skill__name").forEach((b) => b.setAttribute("aria-controls", panel.id));

  let open = null;   // the open skill's <li>

  // Words on the same line overlap the open word vertically; the first word
  // that starts below its bottom begins the next line, and the panel goes
  // just before it.
  function place() {
    if (!open) return;
    panel.hidden = true;
    const bottom = open.getBoundingClientRect().bottom;
    let next = open.nextElementSibling;
    while (next && (next === panel || next.getBoundingClientRect().top < bottom - 0.5)) next = next.nextElementSibling;
    root.insertBefore(panel, next);
    panel.hidden = false;
  }

  function show(li) {
    if (open) open.querySelector(".skill__name").setAttribute("aria-expanded", "false");
    open = li;
    const btn = li.querySelector(".skill__name");
    btn.setAttribute("aria-expanded", "true");
    panel.setAttribute("aria-label", `Work that uses ${btn.firstChild.textContent}`);
    panel.replaceChildren(...[...li.querySelector(".skill__work").childNodes].map((n) => n.cloneNode(true)));
    root.classList.add("has-open");
    place();
  }

  function close() {
    if (!open) return;
    open.querySelector(".skill__name").setAttribute("aria-expanded", "false");
    open = null;
    panel.hidden = true;
    root.classList.remove("has-open");
  }

  root.addEventListener("click", (e) => {
    const btn = e.target.closest(".skill__name");
    if (!btn) return;
    const li = btn.closest(".skill");
    if (li === open) close(); else show(li);
  });

  // On the document: Safari doesn't focus a button when it is clicked.
  // An Esc inside an open dialog (a project's sheet) belongs to the dialog.
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !open || e.target.closest?.("dialog")) return;
    const btn = open.querySelector(".skill__name");
    close();
    btn.focus();
  });

  // Lines rewrap when the width changes or the display font arrives.
  // Placing waits a frame: moving the panel inside the observer's own callback
  // would resize what it observes and trip the browser's loop guard.
  let width = root.clientWidth;
  new ResizeObserver(() => {
    if (root.clientWidth === width) return;   // the panel itself changes only the height
    width = root.clientWidth;
    requestAnimationFrame(place);
  }).observe(root);
  document.fonts?.ready.then(place);
}
