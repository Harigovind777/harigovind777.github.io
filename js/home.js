const MOTION = !calm

/* Pixel icons for the sound & theme controls (11x11 grid). */
const ICONS = {
  on: ['...........', '....#......', '...##..#...', '#####...#..', '#####.#.#..', '#####.#.#..', '#####.#.#..', '#####...#..', '...##..#...', '....#......', '...........'],
  off: ['...........', '....#......', '...##......', '#####.#...#', '#####..#.#.', '#####...#..', '#####..#.#.', '#####.#...#', '...##......', '....#......', '...........'],
  sun: ['.....#.....', '.#.......#.', '....###....', '...#####...', '..#######..', '#.#######.#', '..#######..', '...#####...', '....###....', '.#.......#.', '.....#.....'],
  moon: ['...........', '....###....', '..####.....', '..###......', '.####......', '.####......', '.#####...#.', '..#######..', '..#######..', '....###....', '...........']
}
const icon = (n, c) => `<svg viewBox="0 0 11 11" style="fill:${c}" aria-hidden="true">${ICONS[n].map((r, y) => [...r].map((k, x) => k === '#' ? `<path d="M${x} ${y}h1v1h-1z"/>` : '').join('')).join('')}</svg>`
const label = (b, html, text) => { b.innerHTML = html; b.setAttribute('aria-label', text); b.title = text }
const showSound = () => label($('#sound'), icon(muted ? 'off' : 'on', '#e8e8e8'), muted ? 'Turn sound on' : 'Turn sound off')
const showTheme = () => label($('#theme'), root.dataset.theme === 'dark' ? icon('sun', '#f5b041') : icon('moon', '#e8e8e8'), 'Switch the lights')
showSound(); showTheme(); addEventListener('theme', showTheme)
$('#theme').onclick = flipTheme
$('#sound').onclick = () => { muted = !muted; store.set('sound', muted ? 'off' : 'on'); if (muted) stopTape(); showSound() }

/* Brass Kerala hanging lantern: click or pull down to toggle dark/light theme. */
{
  const el = $('#lantern'), c = el.querySelector('canvas').getContext('2d')
  sprite(c, ['.......kk.......', '......k..k......', '......kkkk......', '.....dbbbbd.....', '....dbbbbbbd....', '...dbbbbbbbbd...', '..dddddddddddd..', '..b.oo.bb.oo.b..', '..booyybbyyoob..', '..boyyybbyyyob..', '..boywybbywyob..', '..boywybbywyob..', '..boyyybbyyyob..', '..booyybbyyoob..', '..b.oo.bb.oo.b..', '..dddddddddddd..', '...dbbbbbbbbd...', '.....dddddd.....', '.......bb.......', '.......dd.......'],
    { k: '#6b7080', b: '#c98b2b', d: '#8a5a17', o: '#f07f13', y: '#ffc43d', w: '#fff6cf' })
  let from = null, pull = 0
  const spring = { type: 'spring', stiffness: 380, damping: 11 }
  if (MOTION) Motion.animate(el, { rotate: [-3, 3] }, { duration: 2.4, ease: 'easeInOut', repeat: Infinity, repeatType: 'mirror' })
  el.onpointerdown = e => { from = e.clientY; el.setPointerCapture(e.pointerId) }
  el.onpointermove = e => { if (from !== null) { pull = Math.max(0, Math.min(56, e.clientY - from)); el.style.translate = `0 ${pull}px` } }
  el.onpointerup = el.onpointercancel = () => {
    if (from === null) return
    from = null
    if (pull) Motion.animate(pull, 0, { ...(MOTION ? spring : { duration: 0 }), onUpdate: v => { el.style.translate = `0 ${v}px` } })
  }
  el.onclick = () => { flipTheme(); if (!pull && MOTION) Motion.animate(0, 0, { ...spring, velocity: 700, onUpdate: v => { el.style.translate = `0 ${v}px` } }); pull = 0 }
}

/* Cassette: plays "Pavizha Mazha" from Athiran (K. S. Harisankar & P. S. Jayhari). Nothing loads from YouTube until clicked. */
const SONG = 'P-jKtzUuVcM'
let tapeTimer, reel = 0
function drawTape() {
  const c = $('#tape canvas').getContext('2d'), rows = ['.kkkkkkkkkkkkkkkkkkkk.', 'krrrrrrrrrrrrrrrrrrrrk', 'krwwwwwwwwwwwwwwwwwwrk', 'krwyyyyyyyyyyyyyyyywrk', 'krwwwwwwwwwwwwwwwwwwrk', 'krkkkkkkkkkkkkkkkkkkrk', 'krkk....kkkkkk....kkrk', 'krkk....kkkkkk....kkrk', 'krkk....kkkkkk....kkrk', 'krkk....kkkkkk....kkrk', 'krkkkkkkkkkkkkkkkkkkrk', 'krrrrrrrrrrrrrrrrrrrrk', 'krrrrkkkkkkkkkkkkrrrrk', 'krrrkkwkkkkkkkkwkkrrrk', '.kkkkkkkkkkkkkkkkkkkk.']
  c.clearRect(0, 0, 22, 15)
  sprite(c, rows, { k: '#26262b', r: '#2a8f6a', w: '#f4ecd8', y: '#f5b041' })
  for (const x of [4, 14]) sprite(c, reel % 2 ? ['.ww.', 'wkkw', 'wkkw', '.ww.'] : ['w..w', '.ww.', '.ww.', 'w..w'], { w: '#fff', k: '#26262b' }, x, 6)
}
function tapeOn(on) { $('#tape').setAttribute('aria-pressed', on); $('#tape').setAttribute('aria-label', on ? 'Stop the song' : 'Play Pavizha Mazha by K. S. Harisankar'); $('#player').hidden = !on }
function stopTape() { clearInterval(tapeTimer); tapeTimer = 0; $('#player iframe')?.remove(); tapeOn(false) }
$('#tape').onclick = () => {
  if (tapeTimer) return stopTape()
  if (muted) { muted = false; store.set('sound', 'on'); showSound() }
  const f = document.createElement('iframe')
  f.title = 'Pavizha Mazha by K. S. Harisankar, on YouTube'; f.allow = 'autoplay; encrypted-media'; f.referrerPolicy = 'strict-origin-when-cross-origin'
  f.src = `https://www.youtube-nocookie.com/embed/${SONG}?autoplay=1&loop=1&playlist=${SONG}&playsinline=1`
  $('#player').append(f)
  tapeTimer = setInterval(() => { reel++; drawTape() }, 230)
  tapeOn(true)
}
$('#player button').onclick = () => { stopTape(); $('#tape').focus({ preventScroll: true }) }
tapeOn(false)
drawTape()

/* Human and Agent views. Agent view loads llms.txt directly. */
let profile
$$('[data-view]').forEach(b => b.onclick = async () => {
  const agent = b.dataset.view === 'agent'
  $$('[data-view]').forEach(x => x.setAttribute('aria-pressed', x === b))
  $('#human').hidden = agent; $('#agent').hidden = !agent
  if (!agent || profile) return
  try {
    const r = await fetch('llms.txt')
    if (!r.ok) throw r.status
    $('#llms').textContent = profile = await r.text()
  } catch { $('#llms').textContent = 'Could not load the text. Open /llms.txt instead.' }
})
$('#copy').onclick = async e => {
  const b = e.currentTarget
  try { await navigator.clipboard.writeText($('#llms').textContent); b.textContent = 'Copied' } catch { b.textContent = 'Copy failed' }
  setTimeout(() => { b.textContent = 'Copy text' }, 1600)
}

/* Live Trivandrum (IST) clock beside location. */
{
  const el = $('#ist-time')
  if (el) {
    const fmt = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true })
    const tick = () => { el.textContent = '· ' + fmt.format(new Date()).toUpperCase() }
    tick(); setInterval(tick, 30000)
  }
}

/* Keyboard shortcuts: T (theme), M (sound), A (Human/Agent view), G (My Journey), ? (help). */
{
  const dlg = $('#keys-dialog')
  if (dlg) dlg.onclick = e => { if (e.target === dlg) dlg.close() }
  addEventListener('keydown', e => {
    if (game || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) return
    const k = e.key.toLowerCase()
    if (k === 't') flipTheme()
    else if (k === 'm') $('#sound')?.click()
    else if (k === 'a') {
      const next = $('[data-view][aria-pressed="false"]')
      if (next) next.click()
    } else if (k === 'g') $('#play')?.click()
    else if (e.key === '?' && dlg) { dlg.open ? dlg.close() : dlg.showModal() }
  })
}

/* Word-by-word focus reveal for bio + pointer radial spotlight on work cards. */
if (MOTION) {
  const bio = $('#bio'), words = bio.textContent.split(/(?<= )/)
  bio.replaceChildren(...words.map(w => Object.assign(document.createElement('span'), { textContent: w })))
  Motion.animate('#bio span', { opacity: [0, 1], filter: ['blur(8px)', 'blur(0px)'], y: [-8, 0] }, { duration: .4, delay: Motion.stagger(.032) })
}
$$('.job').forEach(j => j.onpointermove = e => {
  const r = j.getBoundingClientRect()
  j.style.setProperty('--x', e.clientX - r.left + 'px'); j.style.setProperty('--y', e.clientY - r.top + 'px')
})

/* GitHub contribution graph: live API with local contributions.json fallback. */
const load = url => fetch(url, { signal: AbortSignal.timeout(6000) }).then(r => r.ok ? r.json() : Promise.reject(r.status))
load('https://github-contributions-api.jogruber.de/v4/Harigovind777?y=last').catch(() => load('contributions.json')).then(({ contributions }) => {
  const when = (date, opts) => new Date(date).toLocaleDateString('en-GB', { timeZone: 'UTC', ...opts })
  const days = contributions, lead = new Date(days[0].date).getUTCDay(), months = []
  const cells = days.map(({ date, count, level }) => {
    const cell = document.createElement('i')
    if (level) cell.className = 'l' + level
    cell.title = `${count} contribution${count === 1 ? '' : 's'} on ${when(date, { day: 'numeric', month: 'long', year: 'numeric' })}`
    return cell
  })
  cells[0].style.gridRowStart = lead + 1
  let total = 0, month = days[0].date.slice(0, 7)
  days.forEach(({ date, count }, i) => {
    total += count
    if ((lead + i) % 7 || date.slice(0, 7) === month) return
    month = date.slice(0, 7)
    const m = document.createElement('span')
    m.textContent = when(date, { month: 'short' }).slice(0, 3); m.style.left = (lead + i) / 7 * 15 + 'px'; months.push(m)
  })
  $('#days').replaceChildren(...cells); $('#months').replaceChildren(...months)
  $('#days').setAttribute('aria-label', `${total} contributions on GitHub in the last year`)
  const box = $('.scroll'), show = v => { $('#count').textContent = Math.round(v).toLocaleString('en-US') }
  box.scrollLeft = box.scrollWidth
  show(total)
  if (MOTION) Motion.inView('.graph', () => { Motion.animate(0, total, { duration: 1.1, ease: 'easeOut', onUpdate: show }) })
}).catch(() => { $('.scroll').hidden = true })

/* Live merged PR counter. Falls back to the HTML snapshot if rate-limited or offline. */
fetch('https://api.github.com/search/issues?per_page=1&q=' + encodeURIComponent('is:pr is:merged author:Harigovind777 -user:Harigovind777'))
  .then(r => r.ok ? r.json() : Promise.reject(r.status)).then(d => { if (d.total_count) $('#pr-count').textContent = d.total_count }).catch(() => {})

/* Trivandrum & Kerala pixel skyline: live IST time first, dots switch to other times of day. */
const cv = $('#sky'), ctx = cv.getContext('2d'), PX = 2
const still = document.createElement('canvas'), old = document.createElement('canvas')
let game = null, sc = still.getContext('2d'), W, H, visible = true, stars = [], fade = 0, slide = 0
const nowThere = () => (Date.now() / 36e5 + 5.5) % 24
const apart = (a, b) => Math.min(Math.abs(a - b), 24 - Math.abs(a - b))
const others = [7, 12, 17.7, 21.5].sort((a, b) => apart(b, nowThere()) - apart(a, nowThere())).slice(0, 2).sort((a, b) => a - b)
const hour = () => game ? game.L.h : slide ? others[slide - 1] : nowThere()
// hour, sky top, sky bottom, far hills, structures, dark foreground
const KEYS = [
  [0, '0a0e24', '1f2a52', '1a2142', '131930', '090c1a'],
  [5, '151a3e', '4d3c66', '2b2a52', '1c1c39', '10112a'],
  [6.8, '4d6cab', 'f4aa7c', '96708c', '6a4a58', '43303f'],
  [9, '5aa0d8', 'cfe6ee', '8fa8b5', '9c7d5e', '5f4d3b'],
  [15.5, '4f94ce', 'e4e8d8', '93a59d', 'a8835b', '614c37'],
  [17.6, '4a4f95', 'f58f4c', '8d566d', '5c3544', '361f2e'],
  [19, '1c2152', '8d4c72', '3d315d', '271f40', '17132b'],
  [21, '0a0e24', '1f2a52', '1a2142', '131930', '090c1a'],
  [24, '0a0e24', '1f2a52', '1a2142', '131930', '090c1a']
]
const rgb = h => [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16))
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const css = c => `rgb(${c.map(Math.round)})`
function palette(h) {
  const i = KEYS.findIndex(k => k[0] > h), a = KEYS[i - 1], b = KEYS[i], t = (h - a[0]) / (b[0] - a[0])
  return [1, 2, 3, 4, 5].map(n => mix(rgb(a[n]), rgb(b[n]), t))
}
const isNight = h => h < 6 || h > 18

function box(x, y, w, h, c) { sc.fillStyle = c; sc.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)) }
function arch(cx, base, w, h, c) {
  for (let y = 0; y < h; y++) { const half = w / 2 * Math.min(1, Math.sqrt(y / (w * .55))); box(cx - half, base - h + y, half * 2, 1, c) }
}
function palm(cx, base, h, lean, c) {
  for (let y = 0; y < h; y++) {
    const t = y / h, px = cx + Math.sin(t * 1.4) * lean * t * 10
    box(px - (y < 4 ? 1 : 0), base - y, y < 5 ? 2 : 1, 1, c)
  }
  const tx = cx + Math.sin(1.4) * lean * 10, ty = base - h
  for (const [dx, dy] of [[-7, -2], [-6, 1], [-4, -4], [4, -4], [6, 1], [7, -2], [-3, 3], [3, 3]]) {
    for (let s = 0; s <= 6; s++) box(tx + dx * s / 6, ty + dy * s / 6 + (s * s) / 14, 1, 1, c)
  }
}
function gopuram(gx, g, N, D, L) {
  // Padmanabhaswamy Temple tiered Dravidian gopuram
  box(gx - 28, g - 12, 56, 12, N)
  for (let t = 0; t < 7; t++) {
    const w = 44 - t * 4.4, y = g - 12 - (t + 1) * 7
    box(gx - w / 2, y, w, 7, N)
    box(gx - w / 2 - 1, y + 6, w + 2, 1, D)
    for (let k = -w / 2 + 3; k < w / 2 - 3; k += 5) box(gx + k, y + 2, 2, 3, t % 2 ? D : L)
  }
  // Barrel-vaulted shala roof & 7 golden kalasams
  const topY = g - 61
  for (let y = 0; y < 6; y++) { const w = 16 - y * 1.2; box(gx - w / 2, topY - y, w, 1, N) }
  for (let i = -3; i <= 3; i++) box(gx + i * 2, topY - 8, 1, 3, L === D ? N : '#ffd97a')
  // Sanctum gateway
  arch(gx, g, 12, 15, D); box(gx - 3, g - 10, 6, 10, L)
}
function lighthouse(lx, g, N, D, night) {
  // Kovalam Lighthouse (red & white stripes with warm lantern room)
  for (let y = 0; y < 44; y++) {
    const w = 9 - y * .09, stripe = Math.floor(y / 6) % 2
    box(lx - w / 2, g - y - 1, w, 1, night ? (stripe ? '#6d2f3a' : '#8b889c') : (stripe ? '#c9413b' : '#eee9dc'))
  }
  box(lx - 4, g - 47, 8, 3, D)
  box(lx - 3, g - 52, 6, 5, night ? '#ffe48f' : '#d6e3ea')
  box(lx - 4, g - 54, 8, 2, D)
  box(lx - 2, g - 56, 4, 2, '#c9413b')
  box(lx, g - 58, 1, 2, D)
  if (night) { // gentle lighthouse light cones
    sc.fillStyle = 'rgba(255, 226, 140, .14)'
    sc.beginPath(); sc.moveTo(lx + 3, g - 50); sc.lineTo(lx + 68, g - 64); sc.lineTo(lx + 68, g - 40); sc.closePath(); sc.fill()
    sc.beginPath(); sc.moveTo(lx - 3, g - 50); sc.lineTo(lx - 58, g - 60); sc.lineTo(lx - 58, g - 42); sc.closePath(); sc.fill()
  }
}
function fishingNet(nx, g, D) {
  // Kerala Chinese fishing net (Cheena Vala)
  for (let i = 0; i < 22; i++) box(nx + i, g - i * .9, 1, 1, D)
  for (let i = 0; i < 16; i++) box(nx + i * .7, g - 2 - i * 1.1, 1, 1, D)
  for (let i = 0; i < 10; i++) box(nx - i, g - 6 - i * .6, 1, 1, D)
  box(nx - 10, g - 12, 1, 8, D); box(nx - 11, g - 4, 3, 2, D) // counterweight stone
  for (let i = 0; i < 18; i++) box(nx + 12 + i, g - 19 + i * .7, 1, 1, D)
  for (let i = 0; i < 14; i++) box(nx + 21 - i * .4, g - 19 + i * .9, 1, 1, D)
  for (let x = 15; x <= 30; x++) box(nx + x, g - 7 + Math.round(Math.sin((x - 15) / 15 * Math.PI) * 3), 1, 1, D)
}

function paint() {
  const h = hour(), [top, bot, far, wall, dark] = palette(h), night = isNight(h), g = game ? H - 9 : H - 15
  still.width = W; still.height = H
  // Bayer-dithered sky
  const im = sc.createImageData(W, H), bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
  const bands = Array.from({ length: 15 }, (_, i) => mix(top, bot, i / 14))
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = Math.min(1, y / g) ** 1.2 * 14, c = bands[Math.min(14, Math.floor(v + bayer[(y % 4) * 4 + x % 4] / 16))]
    im.data.set([...c, 255], (y * W + x) * 4)
  }
  sc.putImageData(im, 0, 0)
  // Sun or moon
  const day = (h - 6) / 12, t = night ? ((h + 6) % 24) / 12 : day, sx = W * (.12 + .76 * t), sy = H * (.68 - .48 * Math.sin(Math.PI * t))
  const disc = (x, y, r, c) => { for (let i = -r; i <= r; i++) { const w = Math.round(Math.sqrt(r * r - i * i)); box(x - w, y + i, w * 2, 1, c) } }
  disc(sx, sy, 7, night ? '#e9ebf5' : h > 16 || h < 8 ? '#ffd28a' : '#fff4c9')
  if (night) { box(sx - 3, sy - 2, 2, 2, '#c5cade'); box(sx + 2, sy + 2, 3, 2, '#c5cade'); box(sx + 1, sy - 4, 1, 1, '#c5cade') }
  const F = css(far), N = css(wall), D = css(dark), L = night ? '#f7b955' : D
  // Western Ghats rolling hills in the distance
  for (let x = 0; x < W; x++) {
    const hh = 11 + Math.round(6 * Math.sin(x / 36) + 4 * Math.cos(x / 17 + 1))
    box(x, g - hh, 1, hh, F)
  }
  if (game) return box(0, H - 9, W, 9, D) // journey.js renders level landmarks
  // Backwater strip at the base
  const waterTop = mix(bot, dark, .45), waterBot = mix(top, dark, .65)
  for (let y = g; y < H; y++) box(0, y, W, 1, css(mix(waterTop, waterBot, (y - g) / (H - g))))
  // Sun/moon shimmer on the backwater
  for (let i = 0; i < 6; i++) box(sx - 5 + (i % 2) * 2, g + 2 + i * 2, 10 - i, 1, night ? 'rgba(233,235,245,.45)' : 'rgba(255,238,185,.55)')
  // Distant Kerala tiled roofs & palms along the far bank
  for (let x = 8; x < W; x += 26) if (Math.abs(x - W * .68) > 36 && Math.abs(x - W * .88) > 18) palm(x, g + 1, 12 + (x % 7), (x % 3) - 1, N)
  // Chinese fishing net on the left bank
  box(0, g - 2, W * .24, 4, D)
  fishingNet(W * .16, g - 1, D)
  // Padmanabhaswamy Temple Gopuram
  gopuram(W * .68, g + 1, N, D, L)
  // Kovalam Lighthouse on the right headland
  box(W * .8, g - 3, W * .2, 5, D)
  lighthouse(W * .89, g - 2, N, D, night)
  // Framing foreground palms
  palm(W * .06, g + 2, 24, 1, D)
  palm(W * .95, g + 1, 22, -1, D)
  for (let i = 0, q = 13; i < W; i += 9) { q = (q * 57 + 29) % 97; if (q % 3 === 0) disc(i, g + 1, 2 + q % 2, D) }
}

const kite = { x: 0, y: 0, vx: 0, vy: 0 }, aim = { x: 0, y: 0, until: 0 }
function drawKite(k, c1, c2, ax, ay) {
  const line = isNight(hour()) ? 'rgba(255,255,255,.45)' : 'rgba(30,30,40,.5)'
  ctx.fillStyle = line
  const n = Math.max(1, Math.ceil(Math.hypot(k.x - ax, k.y - ay)))
  for (let i = 0; i <= n; i += 2) { const t = i / n; ctx.fillRect(Math.round(ax + (k.x - ax) * t), Math.round(ay + (k.y - ay) * t + Math.sin(Math.PI * t) * 9), 1, 1) }
  const x = Math.round(k.x), y = Math.round(k.y)
  for (let i = -6; i <= 6; i++) { const w = 6 - Math.abs(i); ctx.fillStyle = i < 0 ? c1 : c2; ctx.fillRect(x - w, y + i, w * 2 + 1, 1) }
  ctx.fillStyle = c1; ctx.fillRect(x - 1, y + 7, 3, 2)
}
function drawHouseboat(bx, by, night) {
  const x = Math.round(bx), y = Math.round(by)
  ctx.fillStyle = '#231914'; ctx.fillRect(x - 12, y, 24, 3); ctx.fillRect(x - 15, y - 1, 3, 2); ctx.fillRect(x + 12, y - 1, 3, 2)
  ctx.fillStyle = night ? '#3c2e26' : '#8a623c'; ctx.fillRect(x - 8, y - 4, 16, 4); ctx.fillRect(x - 6, y - 5, 12, 1)
  ctx.fillStyle = night ? '#ffc966' : '#3a2b20'
  ctx.fillRect(x - 5, y - 3, 2, 2); ctx.fillRect(x - 1, y - 3, 2, 2); ctx.fillRect(x + 3, y - 3, 2, 2)
  ctx.fillStyle = 'rgba(255, 204, 110, .25)'; if (night) ctx.fillRect(x - 7, y + 4, 14, 2)
}

const names = h => h < 10 ? 'Morning' : h < 16 ? 'Midday' : h < 19 ? 'Sunset' : 'Night'
const dotLabels = ['Now in Trivandrum', ...others.map(names)]
const dots = dotLabels.map((n, i) => {
  const b = document.createElement('button')
  b.type = 'button'; b.title = n; b.setAttribute('aria-label', n); b.onclick = () => { clearInterval(turn); show(i) }
  $('.dots').append(b)
  return b
})
function show(i) {
  slide = i; dots.forEach((d, n) => d.setAttribute('aria-pressed', n === i))
  if ($('#sky-label')) $('#sky-label').textContent = dotLabels[i]
  if (!W) return
  old.width = W; old.height = H; old.getContext('2d').drawImage(still, 0, 0)
  fade = MOTION ? 1 : 0; paint(); if (!MOTION) frame(0)
}
const turn = MOTION ? setInterval(() => { if (visible && !game) show((slide + 1) % 3) }, 9000) : 0

function frame(now) {
  ctx.globalAlpha = 1; ctx.drawImage(still, 0, 0)
  if (fade > 0) { ctx.globalAlpha = fade; ctx.drawImage(old, 0, 0); ctx.globalAlpha = 1; fade -= .05 }
  if (isNight(hour())) for (const [x, y, p] of stars) { ctx.fillStyle = `rgba(255,255,255,${.35 + .45 * Math.abs(Math.sin(now / 1400 + p))})`; ctx.fillRect(x, y, 1, 1) }
  if (game) return play()
  const g = H - 15, t = now / 1000
  // Gently drifting Kettuvallam houseboat on the backwater
  const boatX = ((t * 4 + W * .35) % (W + 40)) - 20
  drawHouseboat(boatX, g + 6 + Math.sin(t * 2) * .6, isNight(hour()))
  // Interactive kites
  if (now > aim.until) { aim.x = W * .4 + Math.sin(t * .5) * W * .07; aim.y = H * .34 + Math.sin(t * .8) * 7 }
  kite.vx = (kite.vx + (aim.x - kite.x) * .02) * .88; kite.vy = (kite.vy + (aim.y - kite.y) * .02) * .88
  kite.x += kite.vx; kite.y += kite.vy
  drawKite({ x: W * .55 + Math.sin(t * .4 + 2) * 9, y: H * .22 + Math.sin(t * .7) * 5 }, '#2fa58b', '#f1e3c0', W * .6, g)
  drawKite(kite, '#e8445a', '#f7c548', W * .3, g)
}
let last = 0, lag = 0
function loop(now) {
  if (MOTION || game) requestAnimationFrame(loop)
  lag = Math.min(100, lag + now - last); last = now
  const steps = Math.floor(lag / (1000 / 60))
  if (!visible || !steps) return
  lag -= steps * 1000 / 60
  for (let i = 0; i < steps && game; i++) step()
  frame(now)
}
function size() {
  const w = Math.round(cv.clientWidth / PX), h = Math.round(cv.clientHeight / PX)
  if (!w || (w === W && h === H)) return
  W = cv.width = w; H = cv.height = h
  stars = Array.from({ length: Math.round(W / 6) }, (_, i) => [(i * 137) % W, (i * i * 37 + i * 53) % Math.round(H * .55), i])
  kite.x = W * .4; kite.y = H * .34
  if (game) sceneFor(); else paint()
  frame(last)
}
$('#banner').addEventListener('pointermove', e => {
  const r = cv.getBoundingClientRect()
  aim.x = (e.clientX - r.left) / PX; aim.y = Math.min((e.clientY - r.top) / PX, H - 24); aim.until = performance.now() + 2500
})
show(0)
new ResizeObserver(size).observe(cv)
new IntersectionObserver(([e]) => { visible = e.isIntersecting }).observe(cv)
setInterval(() => { if (!slide) paint() }, 60000)
size()
requestAnimationFrame(loop)

/* Kerala Backwaters sunset illustration ("Made in Kerala"), drawn once. */
{
  const o = $('#orchard'), w = o.width = 416, h = o.height = 120, main = sc
  sc = o.getContext('2d')
  const R = (() => { let q = 17; return n => (q = (q * 16807) % 2147483647) % n })()
  const blob = (x, y, r, c) => { for (let i = -r; i <= r; i++) { const k = Math.round(Math.sqrt(r * r - i * i)); box(x - k, y + i, k * 2, 1, c) } }
  // Sunset sky
  for (let y = 0; y < 70; y++) for (let x = 0; x < w; x += 2) {
    box(x, y, 2, 1, css(mix(rgb('4b3d7a'), rgb('ffb463'), Math.min(1, Math.max(0, Math.round((y / 66 + ((x / 2 + y) % 2) * .05) * 12) / 12)))))
  }
  blob(208, 28, 13, '#ffe7a3')
  // Western Ghats hills
  for (let x = 0; x < w; x++) box(x, 60 - 7 * Math.sin(x / 52) - 4 * Math.sin(x / 21 + 1.4), 1, 30, '#6e496d')
  // Distant temple gopuram silhouette on the far shore
  for (let t = 0; t < 4; t++) box(296 - (10 - t * 2), 56 - t * 4, (10 - t * 2) * 2, 4, '#513558')
  box(293, 39, 6, 3, '#513558')
  // Golden backwater lagoon
  for (let y = 64; y < 104; y++) box(0, y, w, 1, css(mix(rgb('ea9762'), rgb('5a4e86'), Math.min(1, (y - 64) / 24))))
  for (let i = 0; i < 65; i++) box(R(w), 66 + R(20), 6 + R(14), 1, i % 3 ? '#f8c37e' : '#4a4072')
  for (let i = 0; i < 10; i++) box(203 - i, 66 + i * 2, 10 + i * 2, 1, '#ffe7a3')
  // Drifting houseboat silhouette on the backwater
  box(134, 79, 28, 4, '#36233b'); box(131, 78, 4, 2, '#36233b'); box(161, 78, 4, 2, '#36233b')
  box(140, 74, 16, 5, '#4c324f'); box(143, 76, 3, 2, '#ffd67a'); box(149, 76, 3, 2, '#ffd67a')
  // Green tropical banks
  for (let x = 0; x < w; x++) {
    const t = 89 - 5 * Math.sin(x / 72 + .5) - 2 * Math.sin(x / 15)
    box(x, t, 1, h, '#284f2b'); box(x, t, 1, 2, '#5e8838')
    if (R(3) === 0) box(x, t + 4 + R(24), 1, 3, '#3b6d33')
  }
  // Swaying Kerala coconut palms framing both sides
  const bigPalm = (x, base, height, lean) => {
    for (let y = 0; y < height; y++) {
      const p = y / height, px = x + Math.sin(p * 1.45) * lean * 18
      box(px, base - y, Math.max(2, Math.round(4 - p * 2)), 2, '#2f1e18')
    }
    const tx = x + Math.sin(1.45) * lean * 18, ty = base - height
    for (const [dx, dy, c] of [[-24, -4, '#1b381e'], [-20, 6, '#234a26'], [-14, -14, '#2a5a2d'], [14, -14, '#2a5a2d'], [22, -4, '#1b381e'], [18, 8, '#234a26'], [-8, 12, '#396e34'], [8, 12, '#396e34']]) {
      for (let s = 0; s <= 16; s++) {
        const u = s / 16
        box(tx + dx * u, ty + dy * u + u * u * 7, 2, 2, c)
      }
    }
    // Coconuts nestled at crown
    blob(tx - 1, ty + 2, 2, '#5c3b1e'); blob(tx + 2, ty + 3, 2, '#754d27')
  }
  bigPalm(26, 102, 54, 1)
  bigPalm(72, 96, 40, .8)
  bigPalm(342, 96, 42, -.8)
  bigPalm(388, 104, 56, -1)
  sc = main
}
