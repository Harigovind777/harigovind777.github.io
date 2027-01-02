/* Sutram-4B card: smoothly translates Kerala Manglish phrases to English and back. */
{
  const EN = [
    'Sutram-4B · English', '0.00% loops',
    'What’s going on, bro?', 'natural',
    'It rained and ruined everything', 'idiom',
    'This turned out awesome!', 'slang',
    '37.33 chrF++ · 5.8× BLEU', '125 MB QLoRA'
  ]
  const words = $$('.day b, .day i'), ML = words.map(w => w.textContent)
  let english = false, seen = false
  const card = $('.day')
  if (card) {
    new IntersectionObserver(([e]) => { seen = e.isIntersecting }).observe(card)
    if (!calm) setInterval(async () => {
      if (!seen || document.hidden) return
      await Motion.animate(words, { opacity: 0, y: -5 }, { duration: .18, delay: Motion.stagger(.025) })
      english = !english
      words.forEach((w, i) => { w.textContent = (english ? EN : ML)[i] })
      Motion.animate(words, { opacity: [0, 1], y: [5, 0] }, { duration: .25, delay: Motion.stagger(.025) })
    }, 4500)
  }
}

/* WildID card: draws the ensemble vs single-model accuracy curves on scroll and hover. */
if (!calm && $('.chart')) {
  const draw = () => {
    Motion.animate('.line', { pathLength: [0, 1] }, { duration: 1.3, ease: 'easeInOut' })
    Motion.animate('.gap', { opacity: [0, .13] }, { duration: .5, delay: 1 })
    Motion.animate('.dot, .chart .name', { opacity: [0, 1] }, { duration: .3, delay: 1.2 })
  }
  Motion.inView('.chart', () => { draw() })
  $('.chart').closest('article').addEventListener('pointerenter', draw)
}

/* Bone Scaffold Lab thesis case study modal. */
{
  const dlg = $('#thesis-dialog')
  const open = () => {
    if (!dlg) return
    dlg.showModal(); beep(330); beep(495, .08)
    if (!calm) Motion.animate(dlg, { opacity: [0, 1], y: [24, 0], scale: [.95, 1] }, { type: 'spring', stiffness: 320, damping: 24 })
  }
  if ($('#open-thesis')) $('#open-thesis').onclick = open
  if ($('#open-thesis-shot')) $('#open-thesis-shot').onclick = open
  if (dlg) dlg.onclick = e => { if (e.target === dlg) dlg.close() }
}
