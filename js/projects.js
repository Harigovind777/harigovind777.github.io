/* Painted tin trunks. The lid lifts on hover and focus; a click opens the project details. */
const COLORS = [
  ['#1d7f86', '#125b62'],
  ['#b8442f', '#8a2f20'],
  ['#2f63a8', '#1f457a'],
  ['#6b8f2a', '#4b681b'],
  ['#c67a1c', '#935711'],
  ['#8d3b63', '#662746'],
  ['#3c7a57', '#26543b'],
  ['#5b4b99', '#3f3370'],
  ['#a85a32', '#7a3f21']
]
const flower = (x, y, s, skew) => `<g transform="translate(${x} ${y}) skewY(${skew}) scale(${s})"><circle r="9" fill="#f6b73c"/><circle r="5" fill="#d9531e"/>${[0, 60, 120, 180, 240, 300].map(a => `<circle r="4" cx="${10 * Math.cos(a / 57.3)}" cy="${10 * Math.sin(a / 57.3)}" fill="#ffd977"/>`).join('')}</g>`

$$('.trunk').forEach((b, i) => {
  const [a, d] = COLORS[i % COLORS.length], gold = 'fill="none" stroke="#e9b44c" stroke-width="3" stroke-linejoin="round"'
  b.querySelector('.art').innerHTML = `<svg viewBox="0 0 156 182" aria-hidden="true">
    <ellipse cx="78" cy="160" rx="70" ry="16" fill="#0003"/>
    <path d="M6 72 78 36l72 36-72 36z" fill="#2b1708"/><path d="M26 72 78 46l52 26-52 26z" fill="#ffb52e" opacity=".8"/>
    <path d="M6 72l72 36v66L6 138z" fill="${a}"/><path d="M150 72l-72 36v66l72-36z" fill="${d}"/>
    <path d="M10 78l64 32v56l-64-32z" ${gold}/><path d="M146 78l-64 32v56l64-32z" ${gold} opacity=".75"/>
    ${flower(42, 122, 1, 26.5)}${flower(114, 122, 1, -26.5)}
    <g class="lid"><path d="M4 48 78 11l74 37-74 37z" fill="${a}"/><path d="M4 48 78 11l74 37-74 37z" fill="#fff" opacity=".16"/><path d="M20 48 78 19l58 29-58 29z" ${gold}/>
    <path d="M4 48l74 37v26L4 74z" fill="${a}"/><path d="M152 48 78 85v26l74-37z" fill="${d}"/><path d="M4 48l74 37 74-37M4 74l74 37 74-37M78 85v26M4 48v26M152 48v26" ${gold}/>
    <path d="M36 74l12 6v18l-12-6z" fill="#e8e3d5"/><path d="M40 84l4 2v5l-4-2z" fill="#333"/></g></svg>`
  const lid = b.querySelector('.lid'), dialog = b.nextElementSibling
  const slug = b.textContent.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')
  dialog.id = slug
  const go = dialog.querySelector('.go')
  if (go) {
    const share = document.createElement('button')
    share.type = 'button'; share.className = 'copy-link'; share.textContent = 'Copy link'
    share.onclick = async () => {
      const url = `${location.origin}${location.pathname}#${slug}`
      try { await navigator.clipboard.writeText(url); share.textContent = 'Copied!' } catch { share.textContent = 'Copy failed' }
      setTimeout(() => { share.textContent = 'Copy link' }, 1500)
    }
    go.append(share)
  }
  let open = 0
  const lift = y => { open = y; Motion.animate(lid, { y: open ? -26 : 0, rotate: open ? -5 : 0 }, calm ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 15 }) }
  const rest = () => { if (!dialog.open) lift(0) }
  b.onpointerenter = b.onfocus = () => lift(1)
  b.onpointerleave = b.onblur = rest
  b.onclick = () => {
    lift(1); dialog.showModal(); beep(330); beep(495, .08)
    history.replaceState(null, '', '#' + slug)
    if (!calm) Motion.animate(dialog, { opacity: [0, 1], y: [24, 0], scale: [.95, 1] }, { type: 'spring', stiffness: 320, damping: 24 })
  }
  dialog.onclick = e => { if (e.target === dialog) dialog.close() }
  dialog.onclose = () => { lift(0); if (location.hash === '#' + slug) history.replaceState(null, '', location.pathname) }
  if (location.hash === '#' + slug) { lift(1); dialog.showModal() }
})
