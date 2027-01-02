/* My Journey: a 5-level pixel-art jump-and-run game inside the hero banner.
   Traces Hari's path: Trivandrum -> Kochi & CVV -> NIELIT Kozhikode -> WildID Fieldwork -> AI Lab. */
const LETTERS = {
  C: ['###', '#..', '#..', '#..', '###'],
  V: ['#.#', '#.#', '#.#', '#.#', '.#.'],
  N: ['#..#', '##.#', '#.##', '#..#', '#..#'],
  I: ['#', '#', '#', '#', '#'],
  E: ['###', '#..', '##.', '#..', '###'],
  L: ['#..', '#..', '#..', '#..', '###'],
  T: ['###', '.#.', '.#.', '.#.', '.#.'],
  S: ['###', '#..', '###', '..#', '###'],
  U: ['#.#', '#.#', '#.#', '#.#', '###'],
  R: ['##.', '#.#', '##.', '#.#', '#.#'],
  A: ['###', '#.#', '###', '#.#', '#.#'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
  Z: ['###', '..#', '.#.', '#..', '###'],
  F: ['###', '#..', '##.', '#..', '#..'],
  G: ['###', '#..', '#.#', '#.#', '###'],
  P: ['###', '#.#', '###', '#..', '#..']
}
function sign(text, x, y, c) {
  for (const k of text) {
    if (k !== ' ' && LETTERS[k]) sprite(sc, LETTERS[k], { '#': c }, x, y)
    x += k === ' ' ? 3 : (LETTERS[k] ? LETTERS[k][0].length + 1 : 4)
  }
}

const STOPS = [
  { name: 'Padmanabhaswamy Temple', w: 150, draw(x, g, N, D, L) {
    gopuram(x, g, N, D, L)
    palm(x - 48, g, 24, -1, D); palm(x + 48, g, 24, 1, D)
  } },
  { name: 'Kovalam Lighthouse', w: 140, draw(x, g, N, D, L) {
    const night = L !== D
    box(x - 44, g - 12, 88, 12, D)
    lighthouse(x, g - 10, N, D, night)
    palm(x - 32, g - 10, 18, -1, D); palm(x + 30, g - 10, 16, 1, D)
  } },
  { name: 'Kochi Fishing Nets', w: 170, draw(x, g, N, D) {
    box(x - 74, g - 5, 148, 5, '#1e3552')
    fishingNet(x - 32, g - 4, D); fishingNet(x + 14, g - 4, D)
    palm(x - 62, g, 22, 1, D); palm(x + 62, g, 22, -1, D)
  } },
  { name: 'Chinmaya Vishwa Vidyapeeth', w: 200, draw(x, g) {
    const C = '#f2e6cf', S = '#c9b48a', R = '#b24837', K = '#344c5c'
    for (const a of [-84, 24]) {
      box(x + a, g - 34, 60, 34, C); box(x + a - 2, g - 38, 64, 4, R)
      for (let y = 0; y < 2; y++) for (let i = 6; i < 54; i += 10) box(x + a + i, g - 28 + y * 13, 6, 8, K)
    }
    box(x - 28, g - 44, 56, 44, C); box(x - 32, g - 49, 64, 5, R)
    for (let i = -20; i <= 20; i += 10) box(x + i - 1, g - 34, 3, 28, S)
    arch(x, g, 14, 18, K)
    box(x - 12, g - 46, 24, 9, '#2b4d3e'); sign('CVV', x - 8, g - 44, '#fff')
    palm(x - 90, g, 24, -1, '#2a4a2b'); palm(x + 90, g, 24, 1, '#2a4a2b')
  } },
  { name: 'Kozhikode Beach', w: 180, draw(x, g) {
    box(x - 82, g - 6, 164, 6, '#233c59')
    box(x - 56, g - 16, 112, 3, '#6b472b')
    for (let i = -50; i <= 50; i += 14) box(x + i, g - 13, 2, 13, '#4c321e')
    for (const i of [-42, 0, 42]) { box(x + i, g - 28, 1, 12, '#3a2c22'); box(x + i - 1, g - 30, 3, 3, '#ffd97a') }
    palm(x - 72, g, 26, 1, '#27422a'); palm(x + 72, g, 24, -1, '#27422a')
  } },
  { name: 'NIELIT Kozhikode', w: 190, draw(x, g) {
    const C = '#dce3ec', S = '#94a2b8', K = '#28394f', A = '#1d758c'
    box(x - 84, g - 38, 168, 38, C); box(x - 86, g - 41, 172, 3, S)
    for (let y = 0; y < 3; y++) for (let i = -76; i < 74; i += 12) box(x + i, g - 33 + y * 11, 8, 7, (i + y) % 3 ? K : '#ffe29c')
    box(x - 24, g - 51, 48, 10, A); sign('NIELIT', x - 18, g - 49, '#fff')
    arch(x, g, 16, 14, K)
  } },
  { name: 'ZSI Marine Lab', w: 190, draw(x, g) {
    const C = '#e3f0f2', S = '#8bb5bd', K = '#1f5366'
    box(x - 78, g - 34, 156, 34, C); box(x - 80, g - 37, 160, 3, S)
    for (let i = -68; i < 66; i += 14) { box(x + i, g - 26, 9, 10, K); box(x + i + 1, g - 25, 7, 3, '#7de0e6') }
    box(x - 14, g - 47, 28, 10, '#146a7d'); sign('ZSI', x - 7, g - 45, '#fff')
    box(x - 10, g - 12, 20, 12, K)
  } },
  { name: 'Coastal Reef', w: 180, draw(x, g) {
    box(x - 86, g - 8, 172, 8, '#17546e')
    for (let i = -70; i <= 70; i += 18) { box(x + i, g - 12, 8, 6, '#e26a58'); box(x + i + 5, g - 14, 5, 8, '#f0a642') }
    palm(x - 76, g, 24, 1, '#264d2b'); palm(x + 76, g, 24, -1, '#264d2b')
  } },
  { name: 'AI GPU Cluster', w: 200, draw(x, g) {
    const C = '#545c78', S = '#333952', K = '#1c2036'
    box(x - 90, g - 34, 180, 34, C); box(x - 92, g - 37, 184, 3, S)
    for (let i = -84; i < 82; i += 14) {
      box(x + i, g - 28, 9, 24, K)
      for (let y = 0; y < 5; y++) { box(x + i + 1, g - 26 + y * 4, 5, 1, '#6a7496'); box(x + i + 7, g - 26 + y * 4, 1, 1, (i + y) % 3 ? '#56e388' : '#ffb347') }
    }
    box(x - 24, g - 50, 48, 11, K); sign('SUTRAM', x - 19, g - 47, '#ffd23f')
  } },
  { name: '3D Scaffold Lab', w: 150, draw(x, g) {
    const C = '#7c859e', S = '#454c66'
    for (let y = 0; y < 74; y += 8) {
      box(x - 12, g - y - 8, 24, 1, S)
      for (let i = 0; i < 8; i++) { box(x - 10 + i * 2.5, g - y - i, 2, 1, S); box(x + 8 - i * 2.5, g - y - i, 2, 1, S) }
    }
    box(x - 13, g - 76, 2, 76, C); box(x + 11, g - 76, 2, 76, C)
    box(x - 15, g - 79, 30, 3, C); box(x - 1, g - 86, 2, 7, '#ff5a4d')
    box(x - 36, g - 26, 20, 26, S); box(x + 18, g - 26, 20, 26, S)
  } }
]

const FOOD_INK = { c: '#b5653a', t: '#8a4b25', w: '#ffffff', k: '#5e321a', b: '#8f4a24', g: '#5fae3c', y: '#ffd23f', o: '#f28c28', r: '#e2483d', p: '#f6d8a8', s: '#d8d8e0', q: '#35c7d4' }
const FOOD = {
  'chaya': ['..w.w..', '.w.w...', 'ccccccc', 'cpppppc', '.ccccc.', '.ccccc.', '..ccc..'],
  'pazham pori': ['..oooo.', '.oyyyyo', 'oyyyyyo', 'oyyyyoo', '.ooooo.', '..kkk..'],
  'banana chips': ['.yyyy..', 'yyooyy.', 'yoyyoy.', 'yyooyy.', '.yyyy..'],
  'parotta': ['..ppp..', '.pwwpp.', 'ppwppwp', '.pwwpp.', '..ppp..'],
  'halwa': ['..rrrr.', '.rkkrr.', 'rrrkrrr', 'rrrrrrr', '.kkkkk.'],
  'biryani': ['..o.g..', '.yywoyy', 'ywyyowy', 'sssssss', '.sssss.'],
  'coral': ['..q.q..', '.qqqqq.', 'qqwqwqq', '.qqqqq.', '..qqq..'],
  'chip': ['.y.y.y.', 'ggggggg', 'yg...gy', 'gg.w.gg', 'yg...gy', 'ggggggg', '.y.y.y.']
}

/* Levels in tiles of T pixels */
const T = 10
const LEVELS = [
  { name: 'Trivandrum', tip: 'Hold jump in the air to glide on your kite', h: 7.5, back: [0, 1], food: ['chaya', 'pazham pori'], ink: ['#4da84c', '#6b4327', '#4a2c18', '#b5493a', '#f3e6cf'], len: 100, tea: 48, exit: 'bus',
    gaps: [[25, 3], [43, 4], [70, 5]], decks: [[13, 3, 4], [32, 3, 4], [37, 5, 4], [58, 3, 5], [80, 3, 4]],
    blocks: [[20, 'crate', 1], [54, 'crate', 2], [64, 'crate', 1], [86, 'crate', 1]], foes: [[16, 0, 'monkey', 4], [35, 0, 'auto', 6], [60, 0, 'monkey', 3], [80, 0, 'auto', 4]] },
  { name: 'Kochi & CVV', tip: 'Squash the 8 am alarms, dodge flying assignments', h: 17.2, back: [2, 3], food: ['banana chips', 'parotta'], ink: ['#6ea64d', '#5f4634', '#3d2c20', '#e08938', '#fff3d8'], len: 112, tea: 56, exit: 'metro',
    gaps: [[22, 4], [44, 5], [68, 6], [90, 5]], decks: [[12, 3, 4], [28, 3, 4], [33, 6, 4], [52, 3, 5], [76, 3, 4], [82, 6, 4]],
    blocks: [[18, 'crate', 1], [40, 'crate', 2], [63, 'crate', 1], [86, 'crate', 2]], foes: [[15, 0, 'alarm', 5], [34, 0, 'alarm', 6], [42, 5, 'paper', 7], [60, 0, 'alarm', 5], [78, 4, 'paper', 7], [98, 0, 'alarm', 4]] },
  { name: 'NIELIT Kozhikode', tip: 'Bounce off autos, squash backend bugs', h: 20.5, back: [4, 5], food: ['halwa', 'biryani'], ink: ['#9fa8bd', '#4a5268', '#2d3345', '#1d758c', '#d8f0f4'], len: 114, tea: 58, exit: 'metro',
    gaps: [[18, 5], [36, 7], [58, 6], [82, 8]], decks: [[11, 3, 4], [26, 3, 4], [38, 4, 4], [52, 3, 4], [67, 3, 5], [85, 4, 4]],
    blocks: [[15, 'crate', 1], [32, 'crate', 2], [49, 'crate', 1], [77, 'crate', 2]], foes: [[24, 0, 'auto', 6], [46, 0, 'bug', 6], [64, 4, 'gull', 8], [73, 0, 'auto', 5], [96, 0, 'bug', 5]] },
  { name: 'ZSI Marine Fieldwork', tip: 'Watch for swooping gulls over the backwaters', h: 9.2, back: [6, 7], food: ['coral', 'chaya'], ink: ['#45a596', '#285f70', '#183f4d', '#d97b38', '#fff0d6'], len: 116, tea: 60, exit: 'boat',
    gaps: [[16, 6], [32, 8], [52, 7], [74, 9], [94, 6]], decks: [[23, 3, 4], [35, 4, 4], [48, 3, 4], [64, 3, 4], [77, 4, 4], [86, 3, 4]],
    blocks: [[12, 'crate', 1], [45, 'crate', 2], [69, 'crate', 1], [91, 'crate', 1]], foes: [[27, 4, 'gull', 7], [43, 5, 'gull', 8], [62, 0, 'bug', 5], [75, 5, 'gull', 8], [98, 4, 'gull', 7]] },
  { name: 'AI Lab · Sutram & Thesis', tip: 'Squash decoder-loop bugs, dodge flames, catch the rocket', h: 5.6, back: [8, 9], food: ['chip'], ink: ['#aab0c4', '#4a5068', '#343950', '#ffb347', '#2a2e42'], len: 120, tea: 62, exit: 'rocket',
    gaps: [[22, 5], [40, 8], [57, 4], [78, 10], [98, 6]], decks: [[12, 3, 4], [30, 3, 4], [35, 6, 4], [42, 3, 3], [69, 3, 5], [80, 3, 3], [85, 5, 3], [100, 4, 4]],
    blocks: [[18, 'crate', 1], [53, 'crate', 2], [75, 'crate', 1], [94, 'crate', 2]], foes: [[15, 0, 'bug', 6], [16, 0, 'fire', 0], [36, 0, 'bug', 7], [32, 0, 'fire', 0], [51, 0, 'fire', 0], [72, 0, 'bug', 6], [66, 0, 'fire', 0], [72, 3, 'bug', 3], [91, 0, 'fire', 0], [108, 0, 'bug', 4], [106, 0, 'fire', 0]] }
]

const HERO = { k: '#1e1612', s: '#c98a5b', w: '#f4efe2', t: '#2a8f6a', b: '#2f4a7a' }
const TORSO = ['...kkkk..', '..kkkkkk.', '..kksskk.', '..ssssks.', '...ssss..', '..ttttt..', '.stwwtts.', '.stwwtts.', '..ttttt..', '..ttttt..']
const LEGS = [['..bb.bb..', '.bb...bb.', '.k.....k.'], ['...bbb...', '...bb....', '...kk....'], ['..bb.bb..', '..bb.bb..', '..kk.kk..']]
const BLOCK = {
  crate: { w: 10, h: 10, ink: { d: '#7a4a1e', l: '#c98f4a', b: '#7a4a1e' }, rows: ['dddddddddd', 'dllllllllb', 'dlddddddlb', 'dllllllllb', 'dllllllllb', 'dlddddddlb', 'dllllllllb', 'dllllllllb', 'dlddddddlb', 'dddddddddd'] }
}
const FOES = {
  monkey: { v: .45, w: 11, h: 9, ink: { b: '#7b5b41', s: '#d9ab84', k: '#1d1410' }, rows: [['..bbb....b.', '.bsssb....b', '.kskbb....b', '.ssssbbbbb.', '..ssbbbbbb.', '...bbbbbbb.', '...bb..bbb.', '...bb...bb.', '..ss...ss..'], ['..bbb...b..', '.bsssb...b.', '.kskbb...b.', '.ssssbbbbb.', '..ssbbbbbb.', '...bbbbbbb.', '...bbbbbb..', '....bbbb...', '....ssss...']] },
  auto: { v: 1, w: 22, h: 15, bounce: true, ink: { y: '#f5c02c', g: '#1f2329', k: '#111114', w: '#bfe3f2', l: '#fff3c4' }, rows: [['....yyyyyyyyyyyyyy....', '...yyyyyyyyyyyyyyyy...', '...ww.k.....k.....k...', '..www.k.....k.....k...', '..ww..k.....k.....k...', '.www..k.....k.....k...', '.ggggggggggggggggggg..', 'gggggggggggggggggggg..', 'lgggggggggggggggggggg.', 'lgggggggggggggggggggg.', 'gggggggggggggggggggggg', '.kkkkgggggggggkkkkkgg.', '.kwwk.........kwwwk...', '.kwwk.........kwwwk...', '..kk...........kkk....']] },
  gull: { v: .72, w: 11, h: 8, flies: true, ink: { w: '#f5f6fa', g: '#8f96a8', o: '#f28c28', k: '#15151c' }, rows: [['.....gg....', '.....ggg...', '.ww..ggg...', 'okwwwwggww.', '.wwwwwwwwww', '...wwwww...', '...........', '...........'], ['...........', '...........', '.ww........', 'okwwwwwwww.', '.wwwwgggwww', '...wwggg...', '.....ggg...', '.....gg....']] },
  bug: { v: .55, w: 11, h: 8, ink: { r: '#e2483d', k: '#1b1016', w: '#fff' }, rows: [['.k..k......', '..kk.rrrr..', '.kkkrrkrrr.', 'kwkkrrrrkrr', 'kkkkrkrrrrr', '.kkkrrrrkr.', '..k.k.k.k..', '.k..k.k..k.'], ['k..k.......', '.kkk.rrrr..', '.kkkrrkrrr.', 'kwkkrrrrkrr', 'kkkkrkrrrrr', '.kkkrrrrkr.', '..k.k.k.k..', '..k..k.k...']] },
  alarm: { v: .6, w: 11, h: 12, ink: { r: '#e2483d', w: '#fff8e6', k: '#1d1410', y: '#ffc62e' }, rows: [['yy.......yy', 'yyy.rrr.yyy', '..rrwwwrr..', '.rwwwkwwwr.', '.rwwwkwwwr.', 'rwwwwkwwwwr', 'rwwwwkkkwwr', '.rwwwwwwwr.', '.rwwwwwwwr.', '..rrwwwrr..', '..k.rrr.k..', '.kk.....kk.'], ['.yy.....yy.', '.yy.rrr.yy.', '..rrwwwrr..', '.rwwwkwwwr.', '.rwwwkwwwr.', 'rwwwwkwwwwr', 'rwwwwkkkwwr', '.rwwwwwwwr.', '.rwwwwwwwr.', '..rrwwwrr..', '...krrrk...', '...kk.kk...']] },
  paper: { v: .75, w: 11, h: 9, flies: true, ink: { w: '#fbfaf4', g: '#9aa0b4', r: '#e2483d' }, rows: [['..wwwwwwww.', '..wrrrwwww.', '..wwwwwwww.', '.wwggggggw.', '.wwwwwwwww.', '.wggggggww.', 'wwwwwwwww..', 'wwggggwww..', 'wwwwwwwww..'], ['...........', '.wwwwwwwww.', '.wrrrwwwww.', 'wwwwwwwwwww', 'wwgggggggww', 'wwwwwwwwwww', '.wggggggww.', '.wwwwwwwww.', '...........']] },
  fire: { v: 0, w: 8, h: 24, ink: {}, rows: [] }
}

const pics = {}
function pic(key, w, h, draw) {
  if (pics[key]) return pics[key]
  const c = pics[key] = document.createElement('canvas'), main = sc
  c.width = w; c.height = h; sc = c.getContext('2d'); draw(); sc = main
  return c
}
const rowsPic = (key, rows, ink, flip) => pic(key + (flip ? '<' : ''), rows[0].length, rows.length, () => sprite(sc, flip ? rows.map(r => [...r].reverse().join('')) : rows, ink))
const foodPic = f => pic(f, FOOD[f][0].length + 2, FOOD[f].length + 2, () => {
  const edge = Object.fromEntries(Object.keys(FOOD_INK).map(k => [k, '#1b120d']))
  for (const [i, j] of [[0, 1], [2, 1], [1, 0], [1, 2]]) sprite(sc, FOOD[f], edge, i, j)
  sprite(sc, FOOD[f], FOOD_INK, 1, 1)
})

const RIDES = {
  bus: { w: 52, h: 25, vx: 1.9, vy: 0, draw() { // KSRTC red & yellow bus
    box(1, 2, 50, 19, '#c93228'); box(2, 0, 47, 2, '#f5efe0'); box(1, 13, 50, 2, '#ffd23f'); box(46, 4, 5, 8, '#24364f'); box(50, 16, 2, 2, '#fff3c4')
    for (let x = 4; x < 36; x += 8) box(x, 4, 6, 7, '#24364f'); box(37, 4, 7, 17, '#24364f'); box(40, 4, 1, 17, '#c93228')
    for (const x of [8, 40]) { box(x, 19, 6, 6, '#1c1c1f'); box(x + 2, 21, 2, 2, '#b4bacb') }
  } },
  metro: { w: 62, h: 24, vx: 2.4, vy: 0, draw() { // Kochi Metro teal & white
    box(0, 2, 60, 18, '#eef2f6'); box(60, 6, 2, 14, '#eef2f6'); box(0, 0, 60, 2, '#8d98a8'); box(0, 13, 62, 3, '#1fa59a')
    for (const x of [3, 17, 31, 45]) { box(x, 5, 6, 6, '#24364f'); box(x + 7, 5, 5, 14, '#c2cad6') }
    box(56, 5, 5, 6, '#24364f'); box(0, 20, 60, 2, '#3a3e4c'); for (const x of [6, 14, 42, 50]) box(x, 21, 5, 3, '#1c1c1f')
  } },
  boat: { w: 54, h: 22, vx: 1.8, vy: 0, draw() { // Kerala Kettuvallam / research boat
    box(4, 14, 46, 6, '#5c3822'); box(0, 12, 6, 4, '#5c3822'); box(48, 12, 6, 4, '#5c3822')
    box(12, 4, 30, 10, '#c79b5b'); box(14, 2, 26, 2, '#a37a42')
    for (const x of [16, 24, 32]) box(x, 7, 5, 4, '#ffd77a')
    box(2, 20, 50, 2, '#5bc5d4')
  } },
  rocket: { w: 24, h: 74, vx: 0, vy: 1, draw() {
    for (let y = 0; y < 14; y++) { const k = 5 * Math.sqrt(y / 13) + .5; box(12 - k, y, k * 2, 1, '#eef0f6') }
    box(6, 14, 12, 52, '#eef0f6'); box(15, 14, 3, 52, '#b4bacb'); box(6, 30, 12, 2, '#24283a'); box(6, 48, 12, 2, '#24283a')
    box(10, 18, 4, 4, '#24364f'); box(11, 35, 2, 9, '#f28c28')
    for (let y = 0; y < 14; y++) { const k = y * .45; box(6 - k, 54 + y, k, 1, '#f28c28'); box(18, 54 + y, k, 1, '#c76a17') }
    box(8, 66, 3, 4, '#3a3e4c'); box(13, 66, 3, 4, '#3a3e4c')
  } }
}

let best = +store.get('journey') || 0, backs = []
const keys = { left: false, right: false, jump: false }
const letGo = () => { keys.left = keys.right = keys.jump = false }
const pad = n => String(Math.floor(n)).padStart(5, '0')
const over = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y

function world(n) {
  const L = LEVELS[n], solids = [], food = []
  let from = -4
  for (const [x, w] of [...L.gaps, [L.len, 0]]) { solids.push({ x: from * T, y: -90, w: (x - from) * T, h: 90, kind: 'ground' }); from = x + w }
  for (const [x, y, w] of L.decks) solids.push({ x: x * T, y: y * T - 5, w: w * T, h: 5, kind: 'deck', thin: true })
  for (const [x, kind, high] of L.blocks) for (let i = 0; i < high; i++) solids.push({ x: x * T, y: i * T, w: BLOCK[kind].w, h: BLOCK[kind].h, kind })
  const snack = (x, y) => food.push({ x, y, w: 8, h: 7, kind: L.food[food.length % L.food.length] })
  for (const [x, y, w] of L.decks) for (let i = 0; i < w; i += 1.5) snack((x + i) * T + 2, y * T + 5)
  for (const [x, w] of L.gaps) for (const t of [.15, .5, .85]) snack((x + w * t) * T - 4, 24 + (t === .5 ? 10 : 0))
  const foes = L.foes.map(([x, y, kind, range], i) => ({ kind, x: x * T, y: y * T, y0: y * T, w: FOES[kind].w, h: FOES[kind].h, a: (x - range) * T, b: x * T, dir: -1, t: i * 47 }))
  const ride = RIDES[L.exit]
  return { n, L, solids, food, foes, ride, exit: { x: (L.len - 3) * T - ride.w, y: 0 }, all: food.length }
}
const born = x => ({ x, y: 0, w: 7, h: 13, vx: 0, v: 0, ground: true, face: 1, walk: 0 })
function enter(n, score = 0, lives = 3) {
  game = { ...world(n), state: 'play', score, lives, me: born(20), home: 20, tea: false, cam: 0, tick: 0, want: 0, late: 0, safe: 0, bits: [], got: 0 }
  sceneFor(); toast(LEVELS[n].name, LEVELS[n].tip); $('#card').hidden = true
  ;[392, 523, 659].forEach((f, i) => beep(f, i * .08, .1))
}
function sceneFor() {
  if (!W) return
  const main = sc, L = game.L, [, , , wall, dark] = palette(L.h)
  backs = L.back.map(i => {
    const s = STOPS[i], c = document.createElement('canvas')
    c.width = s.w; c.height = H; sc = c.getContext('2d')
    s.draw(s.w / 2, H - 9, css(wall), css(dark), isNight(L.h) ? '#f7b955' : css(dark))
    return c
  })
  sc = main
  old.width = W; old.height = H; old.getContext('2d').drawImage(still, 0, 0)
  fade = MOTION ? 1 : 0; paint()
}
let toastEnd
function toast(title, text) {
  $('#place b').textContent = title; $('#place span').textContent = text; $('#place').hidden = false
  if (MOTION) Motion.animate('#place', { opacity: [0, 1], x: [-12, 0] }, { duration: .35 })
  clearTimeout(toastEnd); toastEnd = setTimeout(() => { $('#place').hidden = true }, 4500)
}
function card(title, tip, start) { $('#card b').textContent = title; $('#tip').textContent = tip; $('#start').textContent = start; $('#card').hidden = false; $('#place').hidden = true }
function openGame(yes) {
  letGo(); $('#banner').classList.toggle('playing', yes); $('#hud').hidden = !yes; $('#place').hidden = true
  $$('.seg, .tools, .dots, .games').forEach(x => { x.hidden = yes })
  if (yes) {
    game = { ...world(0), state: 'title', score: 0, lives: 3, me: born(20), cam: 0, tick: 0, bits: [], safe: 0, wait: 0 }
    size(); sceneFor(); card('MY JOURNEY', 'Five levels: Trivandrum, Kochi, Kozhikode, ZSI & the AI Lab.', matchMedia('(pointer: coarse)').matches ? 'Use the buttons below. Tap to start' : 'Arrows or A and D to run, space to jump. Press space or click to start')
    $('#quit').focus({ preventScroll: true }); if (!MOTION) requestAnimationFrame(loop)
  } else { game = null; size(); paint(); $('#play').focus({ preventScroll: true }); if (!MOTION) frame(0) }
}
function press() {
  if (!game) return
  if (game.state === 'play') { keys.jump = true; game.want = 7 }
  else if (game.state !== 'leave' && performance.now() > game.wait) enter(game.state === 'over' ? game.n : 0)
}
function record() { if (game.score <= best) return false; best = Math.floor(game.score); store.set('journey', best); return true }
function end(state, title, tip, start) { game.state = state; game.wait = performance.now() + 700; letGo(); const top = record(); card(title, `${tip} ${game.score} points${top ? ', a new best' : ''}.`, start) }
function burst(x, y, c, n = 7) { for (let i = 0; i < n; i++) game.bits.push({ x, y, vx: (Math.random() - .5) * 2.4, v: 1 + Math.random() * 2, c, t: 26 }) }
function hurt() {
  const G = game
  if (G.safe || G.state !== 'play') return
  G.lives--; G.state = 'fall'; G.tick = 0; G.me.v = 3.4; beep(300, 0, .3, .07, 'sawtooth', 90)
}

function step() {
  const G = game, m = G.me
  G.tick++
  for (const b of G.bits) { b.x += b.vx; b.y += b.v; b.v -= .2; b.t-- }
  G.bits = G.bits.filter(b => b.t > 0)
  if (G.state === 'fall') {
    m.v -= .22; m.y += m.v
    if (G.tick < 55) return
    if (!G.lives) return end('over', 'GAME OVER', `You got as far as ${G.L.name}.`, 'Press space or tap to try this level again')
    G.me = born(G.home); G.safe = 90; G.state = 'play'; letGo(); return
  }
  if (G.state === 'leave') {
    const s = Math.min(1, G.tick / 60); G.exit.x += G.ride.vx * s * 1.6; G.exit.y += G.ride.vy * s * (G.L.exit === 'rocket' ? 1.8 : 1)
    if (G.L.exit === 'rocket' && G.tick % 2) G.bits.push({ x: G.exit.x + 8 + Math.random() * 8, y: G.exit.y, vx: (Math.random() - .5) * 1.6, v: -1, c: ['#fff3c4', '#ffb347', '#f2662c', '#b4bacb'][G.tick % 4], t: 30 })
    if (G.tick < 120) return
    if (LEVELS[G.n + 1]) enter(G.n + 1, G.score, G.lives)
    else end('won', 'YOU SHIPPED IT', 'From Trivandrum to production.', 'Press space or tap to play again')
    return
  }
  if (G.state !== 'play') return
  if (G.safe) G.safe--
  if (G.want) G.want--
  const push = keys.right - keys.left
  m.vx = push ? Math.max(-1.75, Math.min(1.75, m.vx + push * .13)) : Math.abs(m.vx) < .14 ? 0 : m.vx - Math.sign(m.vx) * .14
  if (push) m.face = push
  m.walk += Math.abs(m.vx)
  m.x = Math.max(0, Math.min(G.L.len * T - 8, m.x + m.vx))
  for (const s of G.solids) if (!s.thin && over(m, s)) { m.x = m.x + m.w / 2 < s.x + s.w / 2 ? s.x - m.w : s.x + s.w; m.vx = 0 }
  G.late = m.ground ? 6 : Math.max(0, G.late - 1)
  if (G.want && G.late) { m.v = 4; G.want = G.late = 0; beep(420, 0, .12, .04, 'square', 640) }
  if (m.v > 1.6 && !keys.jump && !m.flung) m.v = 1.6
  m.v -= .22
  m.kite = keys.jump && m.v < -.75 && !m.ground
  m.v = Math.max(m.kite ? -.75 : -5, m.v)
  const was = m.y
  m.y += m.v; m.ground = false
  for (const s of G.solids) {
    if (m.x >= s.x + s.w || m.x + m.w <= s.x) continue
    const top = s.y + s.h
    if (m.v <= 0 && was >= top - .01 && m.y <= top) { m.y = top; m.v = 0; m.ground = true; m.flung = m.kite = false }
    else if (!s.thin && m.v > 0 && over(m, s)) { m.y = s.y - m.h; m.v = 0 }
  }
  if (m.y < -30) { m.y = -30; G.safe = 0; return hurt() }
  for (const f of G.food) if (!f.gone && over(m, f)) { f.gone = true; G.got++; G.score += 50; beep(784, 0, .07); beep(1047, .06, .09); burst(f.x + 4, f.y + 4, '#ffd23f', 4) }
  if (!G.tea && m.x > G.L.tea * T) { G.tea = true; G.home = G.L.tea * T; G.score += 100; toast('Chaya kada', 'Checkpoint saved — you start here if you fall'); beep(659, 0, .1); beep(880, .1, .14) }
  for (const f of G.foes) {
    f.t++
    if (f.kind === 'fire') { if (f.t % 150 > 90 && m.x + m.w > f.x + 1 && m.x < f.x + 7 && m.y < f.h - 3) hurt(); continue }
    f.x += f.dir * FOES[f.kind].v
    if (f.x < f.a) f.dir = 1; else if (f.x > f.b) f.dir = -1
    if (FOES[f.kind].flies) f.y = f.y0 + Math.sin(f.t / 22) * 9
    if (f.gone || !over(m, f)) continue
    if (m.v < 0 && was >= f.y + f.h - 5) {
      m.y = f.y + f.h; m.flung = !!FOES[f.kind].bounce; m.v = m.flung ? 5.1 : keys.jump ? 4 : 2.8; m.kite = false
      if (m.flung) { beep(300, 0, .09, .05); beep(380, .09, .12, .05); if (!f.hit) { f.hit = true; G.score += 100 } }
      else { f.gone = true; G.score += 100; burst(f.x + 5, f.y + 4, FOES[f.kind].ink.r || '#d8d8e0'); beep(220, 0, .1, .06, 'square', 110) }
    } else hurt()
  }
  if (G.state === 'play' && m.x + m.w > G.exit.x + 8 && m.y < G.ride.h) {
    const time = Math.max(0, 60 - Math.floor(G.tick / 60)) * 10
    G.score += time; G.state = 'leave'; G.tick = 0; toast('All aboard', `${G.got} of ${G.all} snacks, +${time} for time`)
    ;[523, 659, 784, 1047].forEach((f, i) => beep(f, i * .09, .14))
  }
}

function play() {
  const G = game, m = G.me, g = H - 9, [top, mid, low, deck, trim] = G.L.ink, all = G.L.len * T
  const X = x => Math.round(x - cam), Y = (y, h) => Math.round(g - y - h), put = (p, x, y) => ctx.drawImage(p, X(x), Y(y, p.height))
  G.cam += (Math.max(0, Math.min(all - W, m.x - W * .38 + m.face * 14)) - G.cam) * .12
  const cam = Math.round(G.cam)
  backs.forEach((b, i) => ctx.drawImage(b, Math.round(W * .5 + i * Math.max(230, W * .62) - cam * .32 - b.width / 2), 0))
  ctx.fillStyle = `rgba(8,10,28,${$('#card').hidden ? .22 : .62})`; ctx.fillRect(0, 0, W, H)
  const fill = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h) }
  for (const s of G.solids) {
    const x = X(s.x)
    if (x > W || x + s.w < 0) continue
    if (s.kind === 'ground') { fill(x, g, s.w, H - g, mid); fill(x, g, s.w, 2, top); for (let i = 5; i < s.w - 3; i += 16) fill(x + i, g + 5, 3, 1, low); fill(x, g + 2, 1, H, low); fill(x + s.w - 1, g + 2, 1, H, low) }
    else if (s.kind === 'deck') { fill(x, Y(s.y, 5), s.w, 5, deck); fill(x, Y(s.y, 5), s.w, 1, trim); for (let i = 2; i < s.w; i += 8) fill(x + i, Y(s.y, 3), 4, 2, trim) }
    else put(rowsPic(s.kind, BLOCK[s.kind].rows, BLOCK[s.kind].ink), s.x, s.y)
  }
  for (let i = 0; i < G.L.gaps.length; i++) fill(X(G.L.gaps[i][0] * T), g, G.L.gaps[i][1] * T, H - g, '#0a0c18')
  // Chaya kada (Kerala tea stall checkpoint)
  const tx = X(G.L.tea * T), ty = g - 22
  fill(tx + 1, ty + 4, 1, 18, '#7a4a1e'); fill(tx + 22, ty + 4, 1, 18, '#7a4a1e'); for (let i = 0; i < 24; i += 4) fill(tx + i, ty, 4, 5, i % 8 ? '#f4ecd8' : G.tea ? '#2fa58b' : '#e2483d')
  fill(tx + 2, ty + 14, 20, 8, '#a8692f'); fill(tx + 2, ty + 14, 20, 1, '#d99a55'); fill(tx + 5, ty + 9, 6, 5, '#b4bacb'); fill(tx + 11, ty + 10, 2, 1, '#b4bacb'); fill(tx + 15, ty + 11, 2, 3, '#c98a5b')
  if (G.tea && G.tick % 40 < 20) fill(tx + 8, ty + 6, 1, 2, '#ffffffaa'); else if (G.tea) fill(tx + 7, ty + 7, 1, 2, '#ffffffaa')
  for (const f of G.food) if (!f.gone) put(foodPic(f.kind), f.x - 1, f.y - 1 + Math.round(Math.sin((G.tick + f.x) / 14)))
  for (const f of G.foes) {
    if (f.gone) continue
    if (f.kind === 'fire') {
      const t = f.t % 150, x = X(f.x)
      fill(x - 1, g - 2, 10, 2, '#24283a')
      if (t > 90) for (let i = 0; i < f.h; i += 2) { const w = Math.max(2, 8 - Math.floor(i / 4) + (f.t + i) % 3 - 1); fill(x + 4 - w / 2, g - 4 - i, w, 2, i < 8 ? '#fff3c4' : i < 16 ? '#ffb347' : '#f2662c') }
      else if (t > 60) fill(x + 3, g - 4 - f.t % 3, 2, 2, '#ffb347')
      continue
    }
    const a = FOES[f.kind], k = Math.floor(f.t / 9) % a.rows.length
    put(rowsPic(f.kind + k, a.rows[k], a.ink, f.dir > 0), f.x, f.y)
  }
  put(pic(G.L.exit + '!', G.ride.w, G.ride.h, G.ride.draw), G.exit.x, G.exit.y)
  if (G.state === 'play' && G.tick % 40 < 26) { const ax = X(G.exit.x + G.ride.w / 2), ay = Y(G.ride.h + 5, 6); for (let i = 0; i < 4; i++) fill(ax - 3 + i, ay + i, 7 - i * 2, 1, '#ffd23f') }
  for (const b of G.bits) fill(X(b.x), Y(b.y, 2), 2, 2, b.c)
  if (!['leave', 'won'].includes(G.state) && !(G.safe % 8 > 3)) {
    const back = m.face < 0, leg = !m.ground ? 0 : m.vx ? Math.floor(m.walk / 7) % 2 : 2
    if (m.kite) {
      const kx = X(m.x + 3), ky = Y(m.y, 13) - 13
      for (let i = -6; i <= 6; i++) { const w = 7 - Math.abs(i); fill(kx - w, ky + i, w * 2 + 1, 1, i < 0 ? '#e8445a' : '#f7c548') }
      fill(kx, ky + 7, 1, 8, '#ffffffbb')
    }
    put(rowsPic('hero', TORSO, HERO, back), m.x - 1, m.y + 3); put(rowsPic('legs' + leg, LEGS[leg], HERO, back), m.x - 1, m.y)
  }
  const line = `${'♥'.repeat(G.lives)}${'·'.repeat(3 - G.lives)}  ${pad(G.score)}  HI ${pad(best)}`
  if ($('#score').textContent !== line) $('#score').textContent = line
}

$('#play').onclick = () => openGame(true)
$('#quit').onclick = e => { e.stopPropagation(); openGame(false) }
const KEY = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump' }
addEventListener('keydown', e => {
  if (!game || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key === 'Escape') return openGame(false)
  const k = KEY[e.code]
  if (!k) return
  e.preventDefault()
  if (e.repeat) return
  if (k === 'jump') press(); else keys[k] = true
})
addEventListener('keyup', e => { const k = game && KEY[e.code]; if (k) { e.preventDefault(); keys[k] = false } })
addEventListener('blur', letGo)
const steer = $('#steer'), point = e => { const r = steer.getBoundingClientRect(), right = e.clientX > r.left + r.width / 2; keys.right = right; keys.left = !right }
steer.onpointerdown = e => { e.stopPropagation(); if (game.state !== 'play') return press(); steer.setPointerCapture(e.pointerId); point(e) }
steer.onpointermove = e => { if (steer.hasPointerCapture(e.pointerId)) point(e) }
steer.onpointerup = steer.onpointercancel = () => { keys.left = keys.right = false }
$('#banner').addEventListener('pointerdown', e => { if (game && !e.target.closest('button')) { e.preventDefault(); press() } })
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (!steer.contains(e.target)) keys.jump = false })
