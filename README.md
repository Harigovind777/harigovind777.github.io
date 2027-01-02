# harigovind777.github.io

My portfolio — [harigovind777.github.io](https://harigovind777.github.io)

Hand-written HTML, CSS, and JavaScript with zero build step and zero framework overhead.

## Highlights

- **Trivandrum & Kerala pixel-art skyline (`js/home.js`)**: Bayer-dithered sky following live IST time in Trivandrum (plus time-of-day dots), featuring Padmanabhaswamy Temple gopuram, Kovalam Lighthouse, a Kerala Chinese fishing net, coconut palms, a drifting houseboat, and cursor-following kites.
- **Playable "My Journey" platformer (`js/journey.js`)**: 5-level pixel-art jump-and-run game built right inside the banner — Trivandrum → Kochi & CVV → NIELIT Kozhikode → ZSI Marine Fieldwork → AI Lab — with keyboard and mobile touch controls.
- **Human & Agent views (`llms.txt`)**: Toggle between the visual portfolio and a copyable plain-text profile served from `/llms.txt`.
- **Interactive details (`js/common.js`, `js/banners.js`)**: Pull-chain brass lantern theme toggle, live Trivandrum IST clock, keyboard shortcuts (`T` theme, `M` mute, `A` Agent view, `G` game, `?` help), pixel cassette player (*Pavizha Mazha*), click petal bursts with Web Audio chimes, a flying Kerala White-throated Kingfisher companion, live GitHub contributions graph (with `contributions.json` fallback), animated Sutram-4B Manglish ↔ English preview card, and animated WildID accuracy curve.
- **Projects page (`projects.html`, `js/projects.js`)**: Painted isometric tin trunks whose lids spring open on hover, with URL hash deep-links and one-click link copying.
- **SEO, PWA & 404**: Includes `robots.txt`, `sitemap.xml`, `manifest.webmanifest`, JSON-LD `Person` metadata, `/llms.txt` discovery, and a themed `404.html`.
- **Made in Kerala sunset banner & bottom meadow**: Pixel-art Kerala backwaters sunset canvas and a full-width Kanikonna & marigold meadow across the footer.

## Layout

```
index.html                 main portfolio page
projects.html              all projects as interactive painted trunks
llms.txt                   plain-text profile for AI agents & the Agent toggle
style.css                  dark & light theme styles, responsive layout
contributions.json         saved GitHub contributions fallback snapshot
js/motion.js               Motion animation library (MIT)
js/common.js               pixel sprite helper, Web Audio, petals, meadow, kingfisher
js/home.js                 skyline, lantern, cassette player, Human/Agent view, graph, sunset
js/journey.js              playable 5-level Kerala-to-AI banner game
js/banners.js              Sutram-4B live translation switcher, WildID chart, thesis dialog
js/projects.js             painted trunks SVG generator & modal interactions
assets/                    avatar, resume PDF, project screenshots, OG preview, skills.svg
tests/content.test.mjs     Node verification tests
```

## Verify locally

```bash
node --test tests/content.test.mjs
python3 -m http.server 8099
```
