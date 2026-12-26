// A first-person walk between the displays or along the water. Only an
// explicit shutter press saves a local photograph; nothing is sent away.
import { camera, renderer } from './engine.js'
const el = (id) => document.getElementById(id)
const points = [65, 49, 32, 22]
const clamp = (x) => Math.max(0, Math.min(points.length - 1, x))
let index = 0,
  shutter = false
let lowered = false,
  raised = false
export let scenic = false,
  eyeLevel = 1.372
// At a parapet raise the camera above eye level. Switching heights or
// leaving the finder restores the ordinary handheld position.
export function liftCamera() {
  raised = true
  eyeLevel = 1.66
}
function setHeight(active) {
  raised = false
  lowered = active
  el('lowView').setAttribute('aria-pressed', String(active))
  el('lowView').textContent = active ? '高く' : '低く'
  const label = active ? '目の高さに戻す' : '低い位置で撮る'
  el('lowView').title = label + ' (C)'
  el('lowView').setAttribute('aria-label', label)
}
export function adjustFinder(dt) {
  if (scenic)
    eyeLevel +=
      ((lowered ? 0.762 : raised ? 1.66 : 1.372) - eyeLevel) *
      (1 - Math.exp(-8.4 * dt))
}
function lens(i) {
  index = clamp(i)
  camera.fov = scenic ? points[index] : 53.5
  camera.updateProjectionMatrix()
  const zoom =
    Math.tan((points[0] * Math.PI) / 360) /
    Math.tan((points[index] * Math.PI) / 360)
  el('focal').textContent = zoom.toFixed(1) + '×'
  el('wider').disabled = index === 0
  el('closer').disabled = index === points.length - 1
}
export function toggleFinder() {
  scenic = !scenic
  setHeight(false)
  eyeLevel = 1.372
  if (
    !scenic &&
    el('photoNotice').textContent.startsWith('写真帳に記録しました')
  )
    el('photoNotice').textContent = ''
  document.body.classList.toggle('scenic', scenic)
  el('finder').hidden = !scenic
  shutter = false
  lens(0)
}
export function finderInput(code) {
  if (['Escape', 'KeyV'].includes(code)) toggleFinder()
  if (code === 'KeyC') setHeight(!lowered)
  if (code === 'Equal' || code === 'NumpadAdd') lens(index + 1)
  if (code === 'Minus' || code === 'NumpadSubtract') lens(index - 1)
  if (code === 'Enter' || code === 'Space') shoot()
}
function shoot() {
  shutter = true
}
export function creditedPhoto(image) {
  const canvas = document.createElement('canvas')
  canvas.width = image.width
  canvas.height = image.height
  const ctx = canvas.getContext('2d')
  ctx.drawImage(image, 0, 0)
  const size = Math.max(10, Math.round(canvas.width * 0.008))
  ctx.font = size + 'px sans-serif'
  ctx.fillStyle = 'rgba(16,21,23,.71)'
  const credit = '© OpenStreetMap contributors  ·  国土地理院 標高タイル加工'
  ctx.fillRect(
    size,
    size * -3 + canvas.height,
    ctx.measureText(credit).width + size,
    1.74 * size,
  )
  ctx.fillStyle = 'white'
  ctx.fillText(credit, size * 1.5, canvas.height - 1.79 * size)
  return canvas
}
export function expose(record) {
  if (!shutter || !scenic) return
  shutter = false
  const canvas = creditedPhoto(renderer.domElement)
  record?.(canvas)
  el('flash').animate([{ opacity: 0.55 }, { opacity: 0 }], { duration: 215 })
  canvas.toBlob(
    (blob) => {
      if (!blob) return
      const link = document.createElement('a')
      link.download =
        'Okawachiyama-' +
        new Date().toISOString().replace(/[:.]/g, '-') +
        '.jpg'
      link.href = URL.createObjectURL(blob)
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    },
    'image/jpeg',
    0.965,
  )
}
export function zoom() {
  return scenic ? points[index] / 65 : 1
}
el('wider').onclick = () => lens(index - 1)
el('closer').onclick = () => lens(index + 1)
el('lowView').onclick = () => setHeight(!lowered)
el('shutter').onclick = shoot
el('return').onclick = toggleFinder
renderer.domElement.addEventListener(
  'wheel',
  (e) => {
    if (!scenic) return
    e.preventDefault()
    lens(index + Math.sign(e.deltaY))
  },
  { passive: false },
)
