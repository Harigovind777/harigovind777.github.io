# Portfolio redesign: the lanyard badge

Date: 2026-12-02. Site: harigovind777.github.io (this repo).

## Intent

Harigovind wants his portfolio rebuilt in the style of the Framer template
"Lanyard — Interactive 3D Badge" (lanyard-portfolio.framer.website): black and
red, a huge condensed name across the bottom of the first screen, and an ID
badge on a red lanyard that swings when you drag it. He has no photo to use and
asked for the design to be made "innovative" rather than copied.

The readers are recruiters and engineers deciding whether to interview a
B.Tech AI & ML student (class of 2027) for an internship or junior role in web
development or applied ML. In a minute on the page they should remember the
badge, see real shipped work, and find a way to contact him.

## Goals

- The template's look and feel, built as an original design in this repo.
- A badge that is fun to play with and works on every phone.
- The gyroid, computed live, takes the place of the photo everywhere.
- All current content carried over, and the portfolio brought up to date:
  Bhaktiganam, GlassLock and Pictalog added; the bone scaffold figures re-taken
  from that repo's current results.

## Non-goals

- A photo of him, a CMS, a blog, a light theme, a framework.
- The template's freelance sections (Services, Clients, Values).

## Anti-goals (a failure even if it works)

- A copy of the template: its text, photos, logos, or its exact layout.
- Libraries or a build step: the site stays hand-written HTML, CSS and
  JavaScript, and the only network request beyond the site is the webfonts.
- A badge that traps scrolling on a phone, or text that is hard to read over
  the gyroid.

## Approaches considered (for the badge)

| | Approach | Trade-off |
|---|---|---|
| A | three.js + a physics library, real 3D card and strap | closest to the template; ~700 KB of libraries, needs WebGL, text painted into a canvas (soft, not readable by screen readers) |
| **B** | **2D rope physics + an HTML card turned in CSS 3D** | **chosen**: no libraries, works on every phone, the card stays real HTML (crisp text, links, the live gyroid canvas); reads as 3D through tilt and turn |
| C | CSS sway only, no dragging | lightest; loses the moment that makes the template memorable |

He picked B.

## Design

### Tokens

| Token | Value | Use |
|---|---|---|
| `--black` | `#000000` | page |
| `--panel` | `#141414` | raised surfaces, rows |
| `--line` | `#2A2A2A` | hairlines |
| `--bone` | `#F1EEE8` | text; a warm bone white, after the thesis |
| `--muted` | `#8C8A85` | secondary text |
| `--red` | `#FF2A1F` | the lanyard, the surname, the footer block, active states |

Type: **Big Shoulders Display** 800–900 for the giant name and section titles
(condensed, industrial; not the usual Bebas/Anton), **Geist** for body text,
**Geist Mono** for small labels, the badge's fine print and section numbers.
All from Google Fonts.

### First screen

```
[HR mark]                                        ( Menu ≡ )
                     ║  red strap, "HARIGOVIND" printed down it
                     ╠═ clip
                ┌───────────────┐
                │ Portfolio  2026│
[■ Trivandrum,  │ ┌───────────┐ │      I build web systems, and
   Kerala.     ]│ │  gyroid   │ │      models I try hard to break
                │ └───────────┘ │      before anyone else can.
                │ ● Open to internships
                │ Harigovind    │
                │ Web dev · ML  │
                │ github/…  ▌▐▌▌│
                └───────────────┘
HARIGOVIND R           ← giant, bone white with the R in red
         (a dim, slow, red gyroid field fills the background)
```

### What makes it more than the template

1. **The gyroid replaces the photo.** A large, dim, red-on-black gyroid field
   sits where the template has a portrait, and the badge's photo window shows
   the same surface up close. Both are computed live, with the existing
   lookup-table renderer.
2. **Swing to slice.** The badge's motion drives the gyroid's slice depth:
   dragging and swinging the badge scrubs through the 3D scaffold, in the
   window and in the background at once.
3. **The badge flips.** A tap without a drag (or Enter when focused) turns it
   over: the back is a contact card with email, LinkedIn and GitHub.
4. **The barcode is real.** Code 128 of `github.com/Harigovind777`, readable
   by a phone's barcode scanner.

### Sections

Numbered in page order, `(01)`–`(05)`, in Geist Mono:

1. **Work**: a giant headline, then every project as a big row of condensed
   type, dim until hovered or tapped, which lights it red and opens its
   details (summary, measured numbers, tags, link, and a real screenshot where
   the project has an interface we can capture: Bhaktiganam, Bone Scaffold
   Lab, Medlab). WildID and the bone scaffold stay first.
2. **Experience**: Medlab and NIELIT as bordered rows, role on the left,
   what he did on the right.
3. **About**: one large paragraph from the current tagline and intro, plus a
   small red-and-black chip ("B.Tech AI & ML · class of 2027").
4. **Stack**: the existing skill constellation, restyled black and red, with
   the three new projects added as nodes.
5. **Education & languages**: as now, restyled.

Footer: a red block with three columns (Pages, Contact, Elsewhere) and
"HARIGOVIND R" in giant black type across the bottom. The menu is a
full-screen overlay of the section names in the display face.

### Behaviour and quality floor

- Phones: the badge is smaller and draggable by touch; only the badge takes
  the drag, so the page still scrolls everywhere else.
- `prefers-reduced-motion`: the badge hangs still with a slight fixed tilt,
  the gyroid shows one frame, and nothing reveals on scroll.
- Rendering pauses when the hero is off screen or the tab is hidden.
- Keyboard: the badge is focusable; Enter flips it and the arrow keys nudge it.
- Contrast holds over the gyroid; visible focus rings; works without
  JavaScript as a plain readable page.

## Builder's calls (made in this design, open to correction)

- The Japanese theme goes (kanji, petals, hanko stamps, dusk sky); the new
  design replaces it.
- New favicon and social preview image (`og.jpg`) made from the new hero.
- Project screenshots are captured with Playwright and stored in
  `assets/shots/`.
- Pictalog is labelled "in progress"; GlassLock and Pictalog link to their
  public repos.
- README updated to describe the new design.

## Left to the builder

Physics constants, exact type sizes and spacing, the gyroid colour ramp, the
strap texture, and how the menu animates.
