# Skill index: replacing the skill graph, removing Bhaktiganam

Short design (small change). Approved approach: **Skill index**.

## Why
The user asked to remove the skill graph in the Stack section and the
Bhaktiganam project, and to introduce something new in the graph's place.
The graph's job (every skill backed by work that uses it) stays; its form
changes to something a recruiter can read at a glance on a phone.

## Approaches considered
- **Skill index** (picked): big condensed skill names, sized by how many
  projects use them; tap one and the projects behind it open underneath,
  each linking to its row. Plain text, fast, readable on a phone.
- Skill passes on a strap: swaying badge-style passes that flip. Playful, but
  repeats the hero's trick and dilutes the badge as the one loud thing.
- Filter the work by skill: chips above the Work list. Practical, but turns
  Stack into only the grouped tool list.

## Design
- **Remove Bhaktiganam** from the portfolio: work row 03 and its screenshot
  (`assets/shots/bhaktiganam.jpg`), and its node and links in the skill data.
  The rows that follow renumber 01–09. The Bhaktiganam site itself stays live.
- **Remove the graph**: `js/constellation.js`, its CSS, the inline graph JSON,
  the hover hint and "read it as a list" fallback.
- **Skill index** in its place, in Stack under the section head:
  - One `<li>` per skill (18 today), ordered by count, then name. The name is
    set in the display face, uppercase, in three sizes by project count
    (4+, 2–3, 1), with the count as a small red superscript.
  - Each item holds its projects as links. Without JavaScript they show under
    each name, so the index reads as a plain index.
  - With JavaScript the names wrap as one block of words. Tapping one marks it
    red and opens a panel on the full line under the row that word sits on,
    listing its projects (name, and what kind: team project, thesis,
    internship, project). Tapping it again, or Esc, closes it; one open at a
    time. Buttons carry `aria-expanded`/`aria-controls`.
  - Project links go to the work rows (new ids `work-<slug>`) and open that
    row. NIELIT links to its Experience entry. "This site" links to the
    site's GitHub repo.
- **Data stays in one place**: `assets/build_constellation.py` keeps the skill
  and project mapping. It now writes the index's HTML into `index.html`
  between markers instead of the graph JSON, and still writes `skills.svg`
  for the GitHub profile (now without Bhaktiganam).
- The Stack subtitle, "Also:" line and grouped toolbelt stay.

## Tests
- Content (node): no "Bhaktiganam" in the page; work rows numbered 01..09
  without gaps; every skill-index link points at an id that exists; no graph
  markup left.
- Page (Playwright, both engines): tapping a skill opens its panel directly
  under its line with the right projects; a project link opens its row;
  without JavaScript the projects are listed under each skill; nothing
  overflows at 320 px.

## Left to the builder
Exact type sizes and spacing, within the existing tokens.
