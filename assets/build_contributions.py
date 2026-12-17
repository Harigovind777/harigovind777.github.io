"""Writes the GitHub contribution calendar into index.html.

The page makes no requests beyond itself and its webfonts, so the calendar is
a snapshot, not a live widget: run this to refresh it.

    cd assets && python3 build_contributions.py

Needs the GitHub CLI, signed in (`gh auth login`). The calendar goes between
the `contributions:start` and `contributions:end` markers.
"""
import json
import re
import subprocess
from datetime import date
from pathlib import Path

USER = "Harigovind777"
PAGE = Path(__file__).resolve().parent.parent / "index.html"
LEVELS = {"NONE": 0, "FIRST_QUARTILE": 1, "SECOND_QUARTILE": 2, "THIRD_QUARTILE": 3, "FOURTH_QUARTILE": 4}
MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
WEEKDAYS = "Sun Mon Tue Wed Thu Fri Sat".split()

QUERY = """query($login: String!) { user(login: $login) { contributionsCollection {
  contributionCalendar { totalContributions weeks { contributionDays {
    date weekday contributionCount contributionLevel } } } } } }"""


def fetch():
    out = subprocess.run(["gh", "api", "graphql", "-f", f"query={QUERY}", "-f", f"login={USER}"],
                         check=True, capture_output=True, text=True).stdout
    return json.loads(out)["data"]["user"]["contributionsCollection"]["contributionCalendar"]


def label(day):
    d = date.fromisoformat(day["date"])
    n = day["contributionCount"]
    what = "No contributions" if n == 0 else f"{n} contribution{'s' if n != 1 else ''}"
    return f"{what} on {WEEKDAYS[day['weekday']]} {d.day} {MONTHS[d.month - 1]} {d.year}"


def render(cal):
    weeks = cal["weeks"]
    total = cal["totalContributions"]

    # A month's name goes over the first week that starts in it, unless the
    # previous name is too close (GitHub does the same).
    months, last_col = [], -9
    prev = None
    for col, week in enumerate(weeks):
        m = date.fromisoformat(week["contributionDays"][0]["date"]).month
        if m != prev and col - last_col >= 3 and col <= len(weeks) - 2:
            months.append(f'<span style="grid-column:{col + 1}">{MONTHS[m - 1]}</span>')
            last_col = col
        prev = m

    cells = []
    for col, week in enumerate(weeks):
        days = week["contributionDays"]
        if col == 0:   # the first week can start after Sunday
            cells += ['<i class="c c-pad"></i>'] * days[0]["weekday"]
        for day in days:
            cells.append(f'<i class="c c{LEVELS[day["contributionLevel"]]}" title="{label(day)}"></i>')

    first = date.fromisoformat(weeks[0]["contributionDays"][0]["date"])
    last = date.fromisoformat(weeks[-1]["contributionDays"][-1]["date"])
    span = f"{first.day} {MONTHS[first.month - 1]} {first.year} to {last.day} {MONTHS[last.month - 1]} {last.year}"
    return (
        f'  <p class="cal__total"><b>{total}</b> contributions in the last year</p>\n'
        f'  <div class="cal" role="img" aria-label="Contribution calendar: {total} contributions from {span}">\n'
        f'    <div class="cal__scroll">\n'
        f'      <div class="cal__grid" style="--weeks:{len(weeks)}">\n'
        f'        <div class="cal__months" aria-hidden="true">{"".join(months)}</div>\n'
        f'        <div class="cal__days" aria-hidden="true"><span></span><span>Mon</span><span></span>'
        f'<span>Wed</span><span></span><span>Fri</span><span></span></div>\n'
        f'        <div class="cal__cells">{"".join(cells)}</div>\n'
        f'      </div>\n'
        f'    </div>\n'
        f'    <p class="cal__key" aria-hidden="true">Less <i class="c c0"></i><i class="c c1"></i>'
        f'<i class="c c2"></i><i class="c c3"></i><i class="c c4"></i> More</p>\n'
        f'  </div>\n'
    )


def main():
    html = PAGE.read_text(encoding="utf8")
    block = render(fetch())
    new, n = re.subn(r"(<!-- contributions:start[^>]*-->\n)[\s\S]*?[ \t]*<!-- contributions:end -->",
                     lambda m: m.group(1) + block + "  <!-- contributions:end -->", html)
    if n != 1:
        raise SystemExit("index.html needs one contributions:start / contributions:end pair")
    PAGE.write_text(new, encoding="utf8")
    print(f"wrote the calendar into {PAGE.name}")


if __name__ == "__main__":
    main()
