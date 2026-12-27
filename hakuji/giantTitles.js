import { MathUtils } from 'three'

// The cut clock owns the lettering, light sweep and two sound cues. A pause,
// touch skip or orientation change cannot make the name strike twice.
export function giantTitles(host, hero, sfx) {
  const [epithet, name, start, end] = hero
    ? ['秘窯の守護神', '白磁一号', 9.48, 12.18]
    : ['星喰らいの彗星獣', 'ヨイバミ', 0.04, 3.36]
  const title = document.createElement('div')
  title.className = 'hj-giant'
  title.dataset.giant = hero ? 'guardian' : 'comet'
  title.hidden = true
  // Split the two brush passes and the tiny dry marks at their ends so
  // the light travels through the ink before crossing the raised lettering.
  title.innerHTML = `<svg viewBox="0 0 500 180" aria-hidden="true" preserveAspectRatio="none">
    <path d="M0 93Q195 29 479 48L430 56L493 58L457 66L485 69L446 75L472 90L428 92L497 96L455 104L472 108L434 116L478 118Q385 151 17 164L88 150L13 153L43 147L1 142L80 126L19 128L54 118L14 117L71 102Z"/>
    <path d="M61 77Q250 17 458 38L324 42Q179 48 61 77M7 171Q156 145 479 129L394 144L480 137L492 143Q244 146 7 171M26 176L260 156L163 170Z"/>
    <path fill="currentColor" d="M8 83Q182 21 449 39Q204 27 8 83M67 165Q364 134 494 132L370 141L461 139L409 144Z"/>
  </svg>
  <span>${epithet}</span>
  <strong data-name="${name}">${name}</strong>
  <i aria-hidden="true"></i>`
  host.append(title)
  const reduced = globalThis.matchMedia?.(
    '(prefers-reduced-motion: reduce)',
  ).matches
  const { smoothstep } = MathUtils
  let announced = false,
    struck = false
  function hide() {
    if (!title.hidden) title.hidden = true
  }
  function draw(time) {
    if (time < start || time >= end) return hide()
    const age = time - start,
      impact = time - (hero ? 10.2 : 0.76)
    if (!announced) {
      sfx(hero ? 'glint' : 'omen')
      announced = true
    }
    if (!struck && impact >= 0) {
      sfx(hero ? 'herotitle' : 'beasttitle')
      struck = true
    }
    const reveal = smoothstep(age, 0, 0.38)
    const shine = reduced ? 1 : smoothstep(impact, 0.09, 0.93)
    const zoom = reduced
      ? 1
      : 1 +
        0.176 * (1 - smoothstep(impact, 0, 0.12)) -
        0.036 * (1 - smoothstep(impact, 0.12, 0.29))
    const style = title.style
    title.hidden = false
    style.opacity = String(
      smoothstep(age, 0, 0.106) * smoothstep(end - time, 0, 0.32),
    )
    style.setProperty('--reveal', (reduced ? 0 : 100 - 100 * reveal) + '%')
    style.setProperty(
      '--brush',
      (reduced
        ? struck
          ? 0
          : 100
        : 100 - 100 * smoothstep(impact, -0.095, 0.054)) + '%',
    )
    style.setProperty('--strike', struck ? '1' : '0')
    style.setProperty('--zoom', String(zoom))
    style.setProperty('--sweep', -24 + 151 * shine + '%')
    style.setProperty(
      '--flare',
      String(reduced || !struck ? 0 : 0.51 * (1 - smoothstep(impact, 0, 0.31))),
    )
  }
  return { draw, hide, dispose: () => title.remove() }
}
