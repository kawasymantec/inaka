import { Vector3, MathUtils } from 'three'

// Timing follows the operator's first clear look up from their instrument.
// Choose the open side of each shot once, even if the face crosses centre.
const members = {
  32: ['千里眼のフミ', '作戦指揮', -1, 0.53],
  33: ['鋼の源', '機体整備班長', -1, 1.03],
  34: ['紅蓮の清', '耐熱装甲開発', 1, 0.67],
  35: ['水門の番人サヨ', '施設管理', 1, 0.38],
  36: ['白磁の鬼姫ハル', '開発主任兼操縦士', -1, 0.48],
}
const { clamp, smoothstep } = MathUtils
export function crewTitles(frame) {
  const root = document.createElement('div')
  root.className = 'hj-id'
  root.hidden = true
  root.innerHTML = `<svg width="100%" height="100%" aria-hidden="true">
    <path pathLength="1" fill="none" stroke="currentColor" stroke-width="1.4"/>
    <path d="M-4 0 0-4 4 0 0 4Z" fill="currentColor"/>
  </svg><div class="hj-sign"><span></span><b></b></div>`
  frame.append(root)
  const [wire, pin] = root.querySelectorAll('path')
  const sign = root.lastElementChild
  const face = new Vector3()
  const reduced = globalThis.matchMedia?.(
    '(prefers-reduced-motion: reduce)',
  ).matches
  let cut
  function hide() {
    root.hidden = true
  }
  function draw(n, t, d, camera, anchor) {
    const info = members[n]
    if (!info || !anchor) return hide()
    const [name, post, side, start] = info
    const age = t - start
    const remaining = Math.min(d - 0.4 - t, 3.66 - age)
    if (age <= 0 || remaining <= 0) return hide()
    if (cut !== n) {
      cut = n
      sign.firstElementChild.textContent = post
      sign.lastElementChild.textContent = name
      root.dataset.side = side > 0 ? 'right' : 'left'
      root.dataset.pilot = String(n === 36)
    }
    // Project the eye socket after animation, before the renderer updates
    // the lens. Use CSS pixels so resolution scaling cannot move the label.
    const w = innerWidth,
      h = innerHeight
    camera.updateMatrixWorld()
    anchor.getWorldPosition(face).applyMatrix4(camera.matrixWorldInverse)
    if (face.z >= -camera.near) return hide()
    const r = (0.108 * h * camera.projectionMatrix.elements[5]) / (-2 * face.z)
    face.applyMatrix4(camera.projectionMatrix)
    const x = (1 + face.x) * w * 0.5,
      y = (1 - face.y) * h * 0.5
    const edge = Math.max(12, w * 0.038)
    const narrow = w / h < 1.24
    const units = 1.9 + Math.max(post.length * 1.91, name.length * 2.37)
    const em = Math.min(
      clamp(Math.min(w * 0.034, h * 0.029), 10, 23),
      ((narrow ? 0.87 : 0.32) * w) / units,
    )
    const width = em * units
    // On a tall screen use the space over the shoulder, leaving the
    // operator's hands, the captions and the top controls unobstructed.
    const flank = narrow ? 0.75 : 1.13
    const dotX = x + side * r * flank
    const dotY =
      y + r * (narrow ? (n === 35 ? -1.42 : -1.19) : n === 34 ? -0.12 : 0.19)
    const top = side < 0 && w > 560 ? em * 4 : em * 3.2 + 58
    const lineY = clamp(
      narrow || n === 34 ? dotY - em * 4.35 : dotY + em * 1.6,
      top,
      h * 0.64,
    )
    const left = clamp(
      dotX + side * em * 2.65 - (side < 0 ? width : 0),
      edge,
      w - edge - width,
    )
    const inner = side > 0 ? left : left + width
    // When the label sits above the head, attach the leader to its bottom
    // edge so it never runs through the name, even on a narrow phone.
    const below = narrow && side * (inner - dotX) < em
    const elbow = clamp(dotX + side * em * 1.3, left + em, left + width - em)
    const path =
      below && dotY < lineY + em * 3.15
        ? `M${inner},${lineY} H${inner + side * width}`
        : below
          ? `M${dotX},${dotY} L${elbow},${lineY + em * 3.15} M${inner},${lineY} H${inner + side * width}`
          : `M${dotX},${dotY} L${inner},${lineY} H${inner + side * width}`
    root.hidden = false
    root.style.fontSize = em + 'px'
    sign.style.width = width + 'px'
    sign.style.left = Math.round(left) + 'px'
    sign.style.top = Math.round(lineY) + 'px'
    wire.setAttribute('d', path)
    pin.style.visibility =
      below && dotY < lineY + em * 3.15 ? 'hidden' : 'visible'
    pin.setAttribute('transform', `translate(${dotX} ${dotY})`)
    // Use the reel clock for the wipe and hold, including pause, cut advance
    // and reduced motion. No CSS animation can outlive a skipped shot.
    const fade = smoothstep(age, 0, 0.1) * smoothstep(remaining, 0, 0.23)
    const write = reduced ? 1 : smoothstep(age, 0.045, 0.31)
    const reveal = reduced ? Number(age >= 0.32) : smoothstep(age, 0.32, 0.58)
    root.style.opacity = String(fade)
    wire.style.strokeDasharray = (reduced ? 1 : smoothstep(age, 0, 0.32)) + ' 1'
    sign.style.setProperty('--wipe', 100 * (1 - write) + '%')
    sign.lastElementChild.style.setProperty('--wipe', 100 * (1 - reveal) + '%')
    sign.lastElementChild.style.transform =
      'translateX(' + side * (reveal - 1) * 0.65 + 'em)'
  }
  return { hide, draw }
}
