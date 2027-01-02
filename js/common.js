const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)]
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const store = { get: k => { try { return localStorage[k] } catch {} }, set: (k, v) => { try { localStorage[k] = v } catch {} } }

/* Draws text rows as pixels: each letter is a key of `ink`, a dot is empty. */
function sprite(c, rows, ink, x = 0, y = 0) {
  rows.forEach((row, j) => [...row].forEach((k, i) => { if (ink[k]) { c.fillStyle = ink[k]; c.fillRect(x + i, y + j, 1, 1) } }))
}

/* Sound. Everything is synthesized with Web Audio, zero external audio files. */
let audio, muted = store.get('sound') === 'off'
function note(freq, at = 0, length = .12, volume = .05, type = 'square', to = freq) {
  audio ??= new AudioContext()
  if (audio.state === 'suspended') audio.resume()
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + length)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(volume, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + length)
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + length)
}
const beep = (...a) => { if (!muted && navigator.userActivation?.hasBeenActive !== false) note(...a) }

/* Golden Kanikonna & marigold petals burst from clicks on interactive controls. */
addEventListener('click', e => {
  if (!e.target.closest('a, button') || calm || !e.clientX) return
  for (let i = 0; i < 8; i++) {
    const p = document.createElement('i'), a = i * Math.PI / 4
    p.className = 'petal'; p.style.cssText = `left:${e.clientX - 3}px;top:${e.clientY - 3}px;background:${i % 2 ? '#f5b041' : '#f28c28'}`
    document.body.append(p)
    Motion.animate(p, { x: Math.cos(a) * 26, y: Math.sin(a) * 26, scale: 0 }, { duration: .45, ease: 'easeOut' }).then(() => p.remove())
  }
  beep(620, 0, .05, .02)
})

function setTheme(t) { root.dataset.theme = t; store.set('theme', t); dispatchEvent(new Event('theme')) }
const flipTheme = () => { setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'); beep(root.dataset.theme === 'dark' ? 240 : 420, 0, .1) }

$('#copy-email').onclick = async e => {
  const b = e.currentTarget
  try { await navigator.clipboard.writeText($('.contact a').textContent); b.title = 'Copied' } catch { b.title = 'Copy failed' }
  b.setAttribute('aria-label', b.title); b.style.color = b.title === 'Copied' ? 'var(--now)' : 'red'
  setTimeout(() => { b.title = ''; b.style.color = ''; b.setAttribute('aria-label', 'Copy email address') }, 1500)
}

/* Kerala meadow with golden Kanikonna blossoms & marigolds across the bottom edge. */
const field = $('#field')
function grow() {
  const w = Math.ceil(document.body.clientWidth / 8), h = 16, c = field.getContext('2d')
  if (field.width === w && field.height === h) return
  field.width = w; field.height = h
  let q = 13; const r = n => (q = (q * 16807) % 2147483647) % n, dot = (x, y, k) => { c.fillStyle = k; c.fillRect(x, y, 1, 1) }
  const G = ['#2e7d32', '#3f9940', '#5cb85c', '#1f5e24']
  for (let x = 0; x < w; x++) {
    const t = 3 + r(5) + (r(9) === 0 ? 4 : 0), k = G[r(4)]
    for (let y = 0; y < t; y++) dot(x, h - 1 - y, y === t - 1 ? '#7cd967' : k)
  }
  for (let x = 3; x < w; x += 6 + r(7)) { // golden Kanikonna clusters
    const t = 9 + r(4)
    for (let y = 0; y < t; y++) dot(x, h - 1 - y, '#388e3c')
    for (const [i, j] of [[0, 0], [-1, 1], [1, 1], [0, 1], [-1, 3], [1, 2], [0, 2]]) dot(x + i, h - 1 - t + j, r(3) ? '#ffd52e' : '#f5a623')
  }
  for (let x = Math.round(w * .12); x < w; x += Math.round(w / 4) + r(5)) { // warm Kerala marigolds & hibiscus accents
    for (let y = 0; y < 8; y++) dot(x, h - 1 - y, '#256029')
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      if (Math.abs(i) + Math.abs(j) < 4) dot(x + i, h - 9 + j, Math.abs(i) + Math.abs(j) < 2 ? '#d63e22' : '#f5821f')
    }
  }
  c.fillStyle = '#1b4d20'; c.fillRect(0, h - 2, w, 2)
}
grow(); addEventListener('resize', grow)

/* A Kerala White-throated Kingfisher that flies around the margins. Touch it and it tumbles dizzy, shakes it off, and flies away. */
if (!calm) {
  const ink = { t: '#1ea7cc', d: '#0d6e8c', l: '#67d4ef', r: '#d94826', k: '#1a1a1a', c: '#8c3c20', w: '#fff', y: '#ffd23f' }
  const body = ['...........ccc.', '..........ccccc', '..........cwkcr', '.........wwccrr', '........cwwww..', '.....ddttttll..', '...ddtttttlll..', '.ddd.ttttlll...', 'dd.....ttl.....', '........kk.....']
  const shut = body.map((r, i) => i === 2 ? '..........ckkcr' : r)
  const up = ['.......dd......', '......ddd......', '......dddt.....', '.......dddt....', '.......dddt....', '........ddd....']
  const down = ['.......dddt....', '.......dddt....', '......dddt.....', '......ddd......', '.....ddd.......']
  const layer = () => { const c = Object.assign(document.createElement('canvas'), { width: 15, height: 14, className: 'bird' }); c.setAttribute('aria-hidden', 'true'); document.body.append(c); return c }
  const cv = layer(), c = cv.getContext('2d'), halo = layer(), hc = halo.getContext('2d')
  let x = innerWidth * .7, y = 90, vx = 0, vy = 0, to = { x, y }, next = 0, side = 1, turn = 0, spin = 0
  let state = 'fly', since = 0, clear = true, chirps = 0, last = 0, lag = 0, look
  const off = () => innerWidth < 1012 ? scrollY : 0, floor = () => innerHeight - 40 + off()
  const go = (s, now) => { state = s; since = now; chirps = 0 }

  const chirp = () => { beep(1700, 0, .1, .06, 'triangle', 1100); beep(1350, .11, .2, .06, 'triangle', 480) }
  function touch(e) {
    const near = Math.hypot(x + 22 - e.clientX, y - off() + 21 - e.clientY) < 28
    if (!near) clear = true
    if (!near || state !== 'fly' || !(clear || e.type === 'pointerdown')) return
    clear = false; go('fall', performance.now())
    if (e.type === 'pointerdown') {
      const stop = ev => { ev.preventDefault(); ev.stopImmediatePropagation() }
      addEventListener('click', stop, { capture: true, once: true })
      setTimeout(() => removeEventListener('click', stop, true), 700)
    }
    vx = Math.max(-3, Math.min(3, (x + 22 - e.clientX) * .15)); vy = -4; spin = side * 11
    if (e.type === 'pointerdown' && navigator.userActivation?.hasBeenActive === false) addEventListener('pointerup', () => setTimeout(chirp), { once: true })
    else chirp()
    for (let i = 0; i < 6; i++) {
      const p = document.createElement('i')
      p.className = 'petal'; p.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;background:${i % 2 ? ink.t : ink.l}`
      document.body.append(p)
      Motion.animate(p, { x: (i - 2.5) * 16, y: [0, -22 - i * 3, 70 + i * 9], rotate: 200 + i * 60, opacity: [1, 1, 0] }, { duration: 1.3, ease: 'easeInOut' }).then(() => p.remove())
    }
  }
  addEventListener('pointermove', touch); addEventListener('pointerdown', touch)

  function step(now) {
    const t = now - since
    if (state === 'fly') {
      if (now > next) {
        const gap = (innerWidth - 832) / 2, wide = gap > 90
        to = { x: wide ? (Math.random() < .5 ? Math.random() * (gap - 70) : innerWidth - gap + 15 + Math.random() * (gap - 70)) : 20 + Math.random() * (innerWidth - 80), y: wide ? 60 + Math.random() * (innerHeight - 260) : 60 + Math.random() * 70 }
        next = now + 3500 + Math.random() * 3000
      }
      vx = (vx + (to.x - x) * .0009) * .965; vy = (vy + (to.y - y) * .0009 + Math.sin(now / 260) * .03) * .965
      if (Math.abs(vx) > .25) side = Math.sign(vx)
      turn *= .9
    } else if (state === 'fall') {
      vy += .45; turn += spin
      if (y + vy >= floor()) {
        y = floor()
        beep(130, 0, .16, .16, 'triangle', 45)
        if (vy > 5) { vy *= -.32; vx *= .6; spin *= .6 } else { vx = vy = 0; go('stun', now) }
      }
    } else {
      vx = vy = 0; y = floor()
      if (state === 'stun') { turn = 180 + Math.sin(t / 90) * Math.max(0, 8 - t / 60); if (t > 2000) go('wake', now) }
      else if (t < 300) { turn = 180 * (1 - t / 300); y -= Math.sin(t / 300 * Math.PI) * 16 }
      else if (t < 900) turn = Math.sin(t / 32) * 15
      else if (t < 1700) { turn = 0; if (look !== t > 1300) { look = t > 1300; side = -side } }
      else if (t < 2500) y -= Math.abs(Math.sin((t - 1700) / 400 * Math.PI)) * 13
      else if (t < 2700) turn = side * -12
      else { go('fly', now); vy = -9; vx = side * 3; next = 0; look = undefined; beep(900, 0, .1, .05, 'triangle', 1500) }
      if (state === 'wake' && t > 900 + chirps * 800 && chirps < 2) { chirps++; beep(1300, 0, .07, .04, 'triangle', 1900); beep(1500, .1, .09, .04, 'triangle', 1100) }
    }
    x = Math.max(4, Math.min(innerWidth - 50, x + vx)); y += vy
  }
  function fly(now) {
    requestAnimationFrame(fly)
    lag = Math.min(100, lag + now - last); last = now
    for (; lag >= 1000 / 60; lag -= 1000 / 60) step(now)
    const t = now - since, stun = state === 'stun', wake = state === 'wake', sy = y - off()
    cv.style.transform = `translate(${x}px, ${sy}px) scaleX(${side}) rotate(${turn}deg)`
    c.clearRect(0, 0, 15, 14)
    sprite(c, stun || state === 'fall' || (wake && t % 700 < 120) ? shut : body, ink, 0, 3)
    const flap = stun || (wake && (t < 300 || (t > 900 && t < 1700))) ? 0 : Math.floor(now / (wake || vy < -2 || state === 'fall' ? 55 : 110)) % 2
    sprite(c, flap ? up : down, ink, 0, flap ? 2 : 8)
    halo.hidden = !stun
    if (stun) {
      hc.clearRect(0, 0, 15, 14)
      for (let i = 0; i < 3; i++) { const a = now / 230 + i * 2.1; sprite(hc, ['.y.', 'yyy', '.y.'], ink, Math.round(6 + Math.cos(a) * 6), Math.round(5 + Math.sin(a) * 2)) }
      halo.style.transform = `translate(${x}px, ${sy - 26}px)`
    }
  }
  requestAnimationFrame(fly)
}
