"""Skill constellation — one layout, two outputs.

Every skill is an edge away from the work that proves it, so nothing on the
page is an unbacked claim. Node size is the number of projects a skill appears
in, deliberately *not* bytes of code: by volume this repo set is dominated by
Dart and Python, which would argue against the web-first framing.

Emits:
  assets/skills.svg   self-animating (SMIL), for the GitHub profile README,
                      which strips JavaScript
  index.html          the Stack section: every skill by category, with its
                      icon, its brand colour for each theme and (when it is in
                      a project) the work behind it, as static HTML between
                      the <!-- skills:start --> and <!-- skills:end --> markers.
                      Icons come from skill-icons.json (a Simple Icons subset).

    python3 build_constellation.py
"""
import html as _html
import math
import os
import re
import zlib

W, H = 1060, 680
CX, CY = W / 2, H / 2 + 6
PR = (236, 180)     # project ring radii (x, y)
SR = (380, 288)     # skill ring radii

INK = "#000000"      # black
PAPER = "#f1eee8"    # bone: project nodes and text
MUTED = "#8c8a85"
AMBER = "#f1eee8"    # project nodes (bone in the black-and-red design)
VERMIL = "#ff2a1f"   # skill nodes: lanyard red
CYAN = "#f1eee8"     # the light that travels each edge

# ── the graph ────────────────────────────────────────────────────────────────
PROJECTS = [
    ("wildid",    "WildID",          "team"),
    ("thesis",    "Bone Scaffold",   "thesis"),
    ("nielit",    "NIELIT",          "internship"),
    ("agentapi",  "Agent-Ready API", "project"),
    ("medlab",    "Medlab",          "internship"),
    ("portfolio", "This Site",       "project"),
    ("voter",     "Voter Lookup",    "project"),
    ("zsi",       "ZSI Field App",   "project"),
    ("resume",    "Resume Analyzer", "project"),
    ("pictalog",  "Pictalog",        "project"),
    ("glasslock", "GlassLock",       "project"),
]

# How each project is named and linked from the portfolio's skill index.
PAGE = {
    "wildid":    ("WildID",                  "#work-wildid"),
    "thesis":    ("Bone scaffold lab",       "#work-scaffold"),
    "nielit":    ("NIELIT",                  "#job-nielit"),
    "agentapi":  ("Agent-ready task API",    "#work-agentapi"),
    "medlab":    ("Medlab Enterprises",      "#work-medlab"),
    "portfolio": ("This site",               "https://github.com/Harigovind777/harigovind777.github.io"),
    "voter":     ("Panchayath voter lookup", "#work-voter"),
    "zsi":       ("ZSI field app",           "#work-zsi"),
    "resume":    ("AI resume analyzer",      "#work-resume"),
    "pictalog":  ("Pictalog",                "#work-pictalog"),
    "glasslock": ("GlassLock",               "#work-glasslock"),
}
KIND = {"team": "team project", "thesis": "thesis", "internship": "internship", "project": "project"}

SKILLS = {
    "javascript": "JavaScript", "typescript": "TypeScript", "nodejs": "Node.js",
    "express": "Express", "htmlcss": "HTML/CSS", "python": "Python",
    "django": "Django", "flask": "Flask", "pytorch": "PyTorch",
    "sklearn": "scikit-learn", "numpy": "NumPy", "scipy": "SciPy",
    "pandas": "pandas", "flutter": "Flutter", "dart": "Dart",
    "swift": "Swift", "fastapi": "FastAPI", "react": "React",
}

EDGES = [
    ("wildid", s) for s in ("flutter", "dart", "pytorch", "python", "flask")
] + [
    ("thesis", s) for s in ("python", "numpy", "scipy", "sklearn", "pandas")
] + [
    ("nielit", s) for s in ("python", "django", "sklearn", "pandas")
] + [
    ("agentapi", s) for s in ("nodejs", "express", "javascript")
] + [
    ("medlab", s) for s in ("htmlcss", "javascript")
] + [
    ("portfolio", s) for s in ("javascript", "htmlcss")
] + [
    ("voter", s) for s in ("typescript", "htmlcss")
] + [
    ("zsi", s) for s in ("flutter", "dart")
] + [
    ("resume", s) for s in ("htmlcss", "javascript")
] + [
    ("pictalog", s) for s in ("python", "fastapi", "react", "typescript")
] + [
    ("glasslock", s) for s in ("swift",)
]

# ── layout ───────────────────────────────────────────────────────────────────
pang = {p[0]: -math.pi / 2 + i * (2 * math.pi / len(PROJECTS))
        for i, p in enumerate(PROJECTS)}

conn = {s: [p for p, k in EDGES if k == s] for s in SKILLS}


def circ_mean(angles):
    x = sum(math.cos(a) for a in angles)
    y = sum(math.sin(a) for a in angles)
    return math.atan2(y, x)


want = {s: circ_mean([pang[p] for p in ps]) for s, ps in conn.items()}
order = sorted(SKILLS, key=lambda s: want[s] % (2 * math.pi))
n = len(order)
step = 2 * math.pi / n


def ang_diff(a, b):
    return abs((a - b + math.pi) % (2 * math.pi) - math.pi)


# evenly space the skills (guarantees no label collisions) but rotate the whole
# ring to sit as close as possible to where each skill actually wants to be
best, best_cost = 0.0, 1e9
for k in range(360):
    off = k * math.pi / 180
    cost = sum(ang_diff(off + i * step, want[s]) for i, s in enumerate(order))
    if cost < best_cost:
        best, best_cost = off, cost

sang = {s: best + i * step for i, s in enumerate(order)}

nodes = {}
for pid, label, kind in PROJECTS:
    a = pang[pid]
    nodes[pid] = {"id": pid, "label": label, "type": "project", "kind": kind,
                  "x": round(CX + PR[0] * math.cos(a), 1),
                  "y": round(CY + PR[1] * math.sin(a), 1),
                  "r": 9, "ang": a}
for sid, label in SKILLS.items():
    a = sang[sid]
    c = len(conn[sid])
    nodes[sid] = {"id": sid, "label": label, "type": "skill", "count": c,
                  "x": round(CX + SR[0] * math.cos(a), 1),
                  "y": round(CY + SR[1] * math.sin(a), 1),
                  "r": 8 + (c - 1) * 4.5, "ang": a}


def curve(a, b):
    """Quadratic path bowed toward the centre, so edges weave."""
    mx, my = (a["x"] + b["x"]) / 2, (a["y"] + b["y"]) / 2
    qx, qy = mx + (CX - mx) * 0.42, my + (CY - my) * 0.42
    return (f'M{a["x"]:.1f},{a["y"]:.1f} Q{qx:.1f},{qy:.1f} '
            f'{b["x"]:.1f},{b["y"]:.1f}')


edges = [{"p": p, "s": s, "d": curve(nodes[p], nodes[s])} for p, s in EDGES]

# ── output 1: animated SVG for the README ────────────────────────────────────
def label_anchor(node):
    ca = math.cos(node["ang"])
    r = node["r"]
    if abs(ca) < 0.30:
        return "middle", 0, (-(r + 10) if math.sin(node["ang"]) < 0 else r + 19)
    if ca > 0:
        return "start", r + 9, 4
    return "end", -(r + 9), 4


out = [
    f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '
    f'viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" '
    f'aria-label="Skill constellation: each skill linked to the projects that use it">',
    '<defs>',
    f'<radialGradient id="bg"><stop offset="0" stop-color="#1a0605"/>'
    f'<stop offset="1" stop-color="{INK}"/></radialGradient>',
    '<filter id="glow" x="-60%" y="-60%" width="220%" height="220%">'
    '<feGaussianBlur stdDeviation="5" result="b"/>'
    '<feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>',
    '</defs>',
    f'<rect width="{W}" height="{H}" rx="18" fill="url(#bg)"/>',
]

for i, e in enumerate(edges):
    out.append(f'<path id="e{i}" d="{e["d"]}" fill="none" stroke="{PAPER}" '
               f'stroke-opacity=".13" stroke-width="1.1"/>')

# a pulse of light travels each edge, staggered so the graph reads as alive
for i, e in enumerate(edges):
    dur, delay = 3.2, (i % 10) * 0.62
    out.append(
        f'<circle r="2.6" fill="{CYAN}" opacity="0">'
        f'<animateMotion dur="{dur}s" begin="{delay:.2f}s" repeatCount="indefinite">'
        f'<mpath xlink:href="#e{i}"/></animateMotion>'
        f'<animate attributeName="opacity" values="0;.95;.95;0" keyTimes="0;.12;.85;1" '
        f'dur="{dur}s" begin="{delay:.2f}s" repeatCount="indefinite"/></circle>')

for pid, label, kind in PROJECTS:
    nd = nodes[pid]
    a, dx, dy = label_anchor(nd)
    out.append(
        f'<g><path d="M{nd["x"]},{nd["y"]-11} L{nd["x"]+11},{nd["y"]} '
        f'L{nd["x"]},{nd["y"]+11} L{nd["x"]-11},{nd["y"]} Z" fill="{AMBER}" '
        f'filter="url(#glow)"><animate attributeName="opacity" values=".75;1;.75" '
        f'dur="4.4s" begin="{zlib.crc32(pid.encode())%7*0.4:.1f}s" repeatCount="indefinite"/></path>'
        f'<text x="{nd["x"]+dx}" y="{nd["y"]+dy}" fill="{PAPER}" font-size="14.5" '
        f'font-weight="600" text-anchor="{a}" '
        f'font-family="Helvetica Neue,Helvetica,Arial,sans-serif">{label}</text></g>')

for sid, label in SKILLS.items():
    nd = nodes[sid]
    a, dx, dy = label_anchor(nd)
    out.append(
        f'<g><circle cx="{nd["x"]}" cy="{nd["y"]}" r="{nd["r"]:.1f}" fill="{VERMIL}" '
        f'stroke="{PAPER}" stroke-opacity=".55" stroke-width="1.2">'
        f'<animate attributeName="r" values="{nd["r"]:.1f};{nd["r"]+1.6:.1f};{nd["r"]:.1f}" '
        f'dur="5s" begin="{(zlib.crc32(sid.encode())%9)*0.5:.1f}s" repeatCount="indefinite"/></circle>'
        f'<text x="{nd["x"]+dx}" y="{nd["y"]+dy}" fill="{MUTED}" font-size="13" '
        f'text-anchor="{a}" font-family="Menlo,DejaVu Sans Mono,monospace">{label}</text></g>')

out.append(f'<ellipse cx="{CX}" cy="{CY}" rx="118" ry="34" fill="{INK}" opacity=".82"/>')
out.append(f'<text x="{CX}" y="{CY-8}" text-anchor="middle" fill="{PAPER}" '
           f'font-size="17" font-weight="700" opacity=".92" '
           f'font-family="Helvetica Neue,Helvetica,Arial,sans-serif">Every skill,</text>')
out.append(f'<text x="{CX}" y="{CY+14}" text-anchor="middle" fill="{AMBER}" '
           f'font-size="17" font-weight="700" opacity=".92" '
           f'font-family="Helvetica Neue,Helvetica,Arial,sans-serif">wired to the proof</text>')
out.append('</svg>')

svg = "\n".join(out)
open("skills.svg", "w", encoding="utf-8").write(svg)

# ── output 2: the Stack section in the portfolio ─────────────────────────────
# One categorized list. Every skill is a pill with its icon; a skill that is in
# a project also carries how many, opens a panel listing them, and names those
# projects in data-work, from which the page works out what was used together.
import colorsys
import json

ICONS = json.load(open("skill-icons.json", encoding="utf-8"))["icons"]

# Hairline glyphs (16 × 16, stroke only) for the things that have no logo to
# use: the methods, object detection, and two tools whose marks Simple Icons
# no longer carries (VS Code, Playwright). A finite element mesh; a Gaussian
# process fit, its band pinching at each observation; two signals of
# different fidelity fused into one; a train/test split with a gap between;
# request and response; a detection box; an editor; a browser test passing.
GLYPHS = {
    "fem":      '<path d="M2 13.5 8 2.5l6 11zM5 8h6M5 8l3 5.5L11 8"/>',
    "gp":       '<path opacity=".42" d="M2 10C3.5 5.5 6.5 4 8 7c1.5-3.5 4.5-3 6 1M2 10c1.5 3 4.5 1.5 6-3 1.5 4 4.5 5 6 1"/>'
                '<path d="M2 10c2-1.4 4-3 6-3s4 .4 6 1"/>'
                '<g fill="currentColor" stroke="none"><circle cx="2" cy="10" r="1.1"/><circle cx="8" cy="7" r="1.1"/><circle cx="14" cy="8" r="1.1"/></g>',
    "fusion":   '<path d="M1.5 4.5c1.4-1.6 2.8-1.6 4.2 0S8.6 8 10.5 8h4M1.5 11.5c1.4 1.6 2.8 1.6 4.2 0S8.6 8 10.5 8"/>',
    "leakage":  '<rect x="1.75" y="4.25" width="7.5" height="7.5" rx="1.25"/><rect x="11" y="4.25" width="3.25" height="7.5" rx="1.25"/>',
    "rest":     '<path d="M3 5.25h9.5M10.5 3.25l2 2-2 2M13 10.75H3.5M5.5 8.75l-2 2 2 2"/>',
    "detect":   '<path d="M2 5V2.75A.75.75 0 0 1 2.75 2H5M11 2h2.25a.75.75 0 0 1 .75.75V5M14 11v2.25a.75.75 0 0 1-.75.75H11M5 14H2.75A.75.75 0 0 1 2 13.25V11"/><circle cx="8" cy="8" r="2.25"/>',
    "editor":   '<rect x="1.75" y="2.75" width="12.5" height="10.5" rx="1.75"/><path d="M6.5 6.25 4.75 8l1.75 1.75M9.5 6.25 11.25 8 9.5 9.75"/>',
    "browser":  '<rect x="1.75" y="2.75" width="12.5" height="10.5" rx="1.75"/><path d="M1.75 5.75h12.5M5.5 9.5l1.75 1.5 3.25-3.25"/>',
}

# (id, name, icon, brand colour). An id that is a key of SKILLS is a skill
# with projects behind it. Icons are Simple Icons slugs, or "~glyph". A brand
# colour of None means the page's own blue pen.
STACK = [
    ("Languages", [
        ("python", "Python", "python", None), ("javascript", "JavaScript", "javascript", None),
        ("typescript", "TypeScript", "typescript", None), ("java", "Java", "openjdk", "#e76f00"),
        ("dart", "Dart", "dart", None), ("swift", "Swift", "swift", None),
        ("htmlcss", "HTML/CSS", "html5", None)]),
    ("Frameworks", [
        ("django", "Django", "django", None), ("flask", "Flask", "flask", None),
        ("fastapi", "FastAPI", "fastapi", None), ("express", "Express", "express", None),
        ("nodejs", "Node.js", "nodedotjs", None), ("react", "React", "react", None),
        ("tailwind", "Tailwind CSS", "tailwindcss", None), ("flutter", "Flutter", "flutter", None)]),
    ("Data and ML", [
        ("pytorch", "PyTorch", "pytorch", None), ("sklearn", "scikit-learn", "scikitlearn", None),
        ("pandas", "pandas", "pandas", None), ("numpy", "NumPy", "numpy", None),
        ("scipy", "SciPy", "scipy", None), ("detection", "object detection", "~detect", None)]),
    ("Databases", [
        ("mysql", "MySQL", "mysql", None), ("sqlite", "SQLite", "sqlite", None),
        ("firebase", "Firebase", "firebase", None)]),
    ("Tools", [
        ("git", "Git", "git", None), ("github", "GitHub", "github", None),
        ("vscode", "VS Code", "~editor", "#007acc"), ("xcode", "Xcode", "xcode", None),
        ("androidstudio", "Android Studio", "androidstudio", None),
        ("playwright", "Playwright", "~browser", "#2ead33")]),
    ("Methods", [
        ("fem", "Finite element methods", "~fem", None), ("gp", "Gaussian processes", "~gp", None),
        ("fusion", "multi-fidelity fusion", "~fusion", None),
        ("leakage", "leakage-aware validation", "~leakage", None),
        ("rest", "REST API design", "~rest", None)]),
]

# Colours chosen by hand: near-black marks turn white on dark paper, and the
# two darkest brands get a lighter shade of their own hue.
ACCENTS = {
    "express": ("#111111", "#ffffff"), "flask": ("#111111", "#ffffff"), "github": ("#111111", "#ffffff"),
    "django": ("#092e20", "#44b78b"), "pandas": ("#150458", "#818cf8"),
}
PAPER_LIGHT, PAPER_DARK = "#ffffff", "#111318"   # --paper in styles.css, both themes
MIN_CONTRAST = 3.4                                 # WCAG asks 3:1 of icons; the margin keeps it on a lit pill's tint


def luminance(hexc):
    def ch(v):
        v /= 255
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = (int(hexc[i:i + 2], 16) for i in (1, 3, 5))
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)


def contrast(a, b):
    la, lb = sorted((luminance(a), luminance(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def tune(hexc, paper, darker):
    """The brand's hue at the nearest lightness that stands out on the paper."""
    r, g, b = (int(hexc[i:i + 2], 16) / 255 for i in (1, 3, 5))
    h, l, s_ = colorsys.rgb_to_hls(r, g, b)
    out = hexc
    while contrast(out, paper) < MIN_CONTRAST and 0 < l < 1:
        l = max(0.0, l - 0.01) if darker else min(1.0, l + 0.01)
        out = "#" + "".join(f"{round(v * 255):02x}" for v in colorsys.hls_to_rgb(h, l, s_))
    return out


def accents(sid, icon, brand):
    if sid in ACCENTS:
        return ACCENTS[sid]
    base = brand or (ICONS[icon]["hex"] if not icon.startswith("~") else None)
    if not base:
        return None
    return tune(base, PAPER_LIGHT, darker=True), tune(base, PAPER_DARK, darker=False)


def icon_svg(icon):
    if icon.startswith("~"):
        return ('<svg class="skill__icon skill__icon--line" viewBox="0 0 16 16" aria-hidden="true" focusable="false" '
                'fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'
                + GLYPHS[icon[1:]] + '</svg>')
    return ('<svg class="skill__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
            f'<path d="{ICONS[icon]["path"]}"/></svg>')


kind_of = {pid: kind for pid, _, kind in PROJECTS}


def link(pid):
    label, href = PAGE[pid]
    ext = "" if href.startswith("#") else ' target="_blank" rel="noopener"'
    return (f'<a href="{href}"{ext}>{_html.escape(label)}'
            f'<span>{KIND[kind_of[pid]]}</span></a>')


listed = [sid for _, row in STACK for sid, *_ in row]
missing = [SKILLS[s] for s in SKILLS if s not in listed]
if missing:
    raise SystemExit(f"skills in projects but not in the Stack list: {missing}")

rows, n_work = [], 0
for cat, row in STACK:
    items = []
    for sid, name, icon, brand in row:
        acc = accents(sid, icon, brand)
        style = f' style="--al:{acc[0]};--ad:{acc[1]}"' if acc else ""
        label = f'{icon_svg(icon)}<span class="skill__label">{_html.escape(name)}</span>'
        if sid in SKILLS:
            n_work += 1
            c = len(conn[sid])
            items.append(
                f'      <li class="skill" data-skill="{sid}" data-work="{" ".join(conn[sid])}"{style}>'
                f'<button class="skill__name" type="button" aria-pressed="false">{label}'
                f'<span class="skill__n">{c}<span class="sr-only"> project{"s" if c != 1 else ""}</span></span></button>\n'
                f'        <p class="skill__work" id="skill-{sid}">' + "".join(link(p) for p in conn[sid]) + '</p></li>')
        else:
            items.append(f'      <li class="skill skill--plain" data-skill="{sid}"{style}><span class="skill__name">{label}</span></li>')
    slug_ = re.sub(r"[^a-z]+", "-", cat.lower())
    rows.append(f'    <div class="stack__row"><dt id="stack-{slug_}">{cat}</dt><dd>\n'
                f'      <ul class="stack__list" aria-labelledby="stack-{slug_}">\n'
                + "\n".join(items) + '\n      </ul></dd></div>')
block = ('<!-- skills:start (generated by assets/build_constellation.py) -->\n'
         '  <dl class="stack" id="skills">\n' + "\n".join(rows) + '\n  </dl>\n'
         '  <!-- skills:end -->')
items = [sid for sid in listed if sid in SKILLS]

idx = "../index.html"
page = open(idx, encoding="utf-8").read()
page2, n_sub = re.subn(r"<!-- skills:start.*?<!-- skills:end -->",
                       lambda _: block, page, count=1, flags=re.DOTALL)
if not n_sub:
    raise SystemExit("index.html has no <!-- skills:start --> ... <!-- skills:end --> markers")
open(idx, "w", encoding="utf-8").write(page2)

print(f"skills.svg  {os.path.getsize('skills.svg')/1024:.0f}KB   "
      f"nodes={len(nodes)} edges={len(edges)}   stack: {len(listed)} skills, {n_work} with projects")
print("skill fan-out:", ", ".join(
    f"{SKILLS[s]}={len(conn[s])}" for s in sorted(conn, key=lambda k: -len(conn[k]))[:5]))
