import {
  sheet,
  random,
  oval,
  path,
  line,
  linear,
  halo,
  grain,
  serif,
} from './bellsInk.js'
import { motifs } from './bellsPorcelain.js'

const { sin, cos, min, max, exp } = Math
const string = ['#193972', '#a32c19', '#226355', '#241d55']
const gold = '#c2994d'

function strip(id) {
  const g = sheet(86, 250)
  const rand = random(758 + id)
  g.fillStyle = ['#eff3f0', '#ffe9d7', '#e4f3de', '#dbdeef'][id]
  g.fillRect(0, 0, 86, 250)
  for (let j = 0; j < 1276; j++) {
    const x = rand() * 86,
      y = rand() * 250
    line(
      g,
      'M' +
        x +
        ' ' +
        y +
        ' q' +
        (rand() - 0.5) * 13 +
        ' ' +
        (rand() - 0.5) * 9 +
        ' ' +
        (rand() - 0.5) * 12 +
        ' ' +
        (rand() - 0.5) * 21,
      rand() > 0.51 ? '#5e301616' : '#ffffff54',
      0.18 + rand() * 0.72,
    )
  }
  g.lineWidth = 0.8
  g.strokeStyle = gold
  g.strokeRect(6, 6, 74, 238)
  g.textBaseline = 'middle'
  g.textAlign = 'center'
  g.font = 'bold 63px Georgia,serif'
  g.fillStyle = string[id]
  g.fillText(id + 1, 43, 59)
  line(g, 'M18 91 H68', gold, 1.3)
  path(g, 'M39 91 l4 -4 l4 4 l-4 4Z', gold)
  g.fillStyle = '#12182a'
  g.font = 'bold 31px ' + serif
  const name = motifs[id]
  for (let i = 0; i < name.length; i++)
    g.fillText(name[i], 43, 158 + (i - (name.length - 1) * 0.5) * 35)
  g.fillStyle = '#b03421'
  g.fillRect(52, 214, 20, 21)
  g.fillStyle = '#ffefda'
  g.font = 'bold 16px ' + serif
  g.fillText('窯', 62, 224)
  g.fillStyle = linear(
    g,
    0,
    0,
    0,
    250,
    [0, '#331a2038'],
    [0.31, '#ffffff00'],
    [0.58, '#e9bb7415'],
    [0.83, '#85634624'],
    [1, '#ffbd683b'],
  )
  g.fillRect(0, 0, 86, 250)
  g.fillStyle = linear(
    g,
    0,
    0,
    86,
    0,
    [0, '#5c391634'],
    [0.2, '#ffdaa328'],
    [0.59, '#ffffff00'],
    [0.9, '#75585213'],
    [1, '#4433221d'],
  )
  g.fillRect(0, 0, 86, 250)
  oval(g, 43, 13, 3.5, 3.5, '#947c61')
  oval(g, 43, 13, 2.8, 2.8, '#190f16')
  grain(g, 17)
  return g.canvas
}

function clapper(id) {
  const g = sheet(42, 56)
  g.translate(21, 0)
  const shine = linear(
    g,
    -17,
    0,
    17,
    0,
    [0, '#574131'],
    [0.12, '#bb9773'],
    [0.33, '#fff9cd'],
    [0.51, '#efe7da'],
    [0.8, '#968475'],
    [1, '#453133'],
  )
  path(
    g,
    'M-10 8 Q-12 2 -7 3 L7 3 Q12 2 10 9 L7 22 Q25 37 13 43 Q0 50 -13 43 Q-25 37 -7 22Z',
    shine,
    '#59452c',
    0.62,
  )
  path(g, 'M-16 33 Q0 37 16 33 L17 38 Q0 43 -17 38Z', string[id])
  line(g, 'M-15 40 Q0 44 15 40', gold, 1.65)
  line(g, 'M-11 10 Q0 13 11 10 M-7 19 Q0 22 7 19', string[id], 2.54)
  for (let i = -3; i <= 3; i++) {
    const x = 4.4 * i,
      y = 36.6 - i * i * 0.38
    oval(g, x, y, 0.83, 1.09, gold)
  }
  oval(g, -7, 28, 2.3, 4, '#ffffffd5', 0.4)
  line(g, 'M-8 7 Q-11 16 -3 20', '#ffffff7a', 1.9)
  oval(g, 0, 47, 4, 2, gold)
  oval(g, 0, 49, 2.4, 4, '#371c13')
  return g.canvas
}

function twine(g, id, from, to, w) {
  const col = string[id]
  const light = linear(
    g,
    -0.5 * w,
    0,
    0.5 * w,
    0,
    [0, '#10090c'],
    [0.27, col],
    [0.42, '#a07f69'],
    [0.68, col],
    [1, '#100910'],
  )
  g.fillStyle = light
  g.fillRect(-w * 0.5, from, w, to - from)
  g.beginPath()
  for (let i = from; i < to; i += 2.83) {
    g.moveTo(-w * 0.48, i)
    g.lineTo(w * 0.52, i + 2)
  }
  g.strokeStyle = '#11081189'
  g.lineWidth = 0.67
  g.stroke()
}
export function chime(body, id) {
  return { id, body, paper: strip(id), tongue: clapper(id) }
}

function fly(g, paper, angle, wave) {
  // Join consecutive paper sections at the same displaced intersection.
  // Foreshortening and the oblique fold vary independently of clapper motion.
  g.save()
  g.rotate(angle)
  g.scale(0.93 + 0.055 * cos(wave), 1)
  const w = paper.width
  const n = 10,
    h = 250 / n
  for (let i = 0; i < n; i++) {
    const a = i / n,
      b = (i + 1) / n
    const x = a * a * sin(wave + a * 4.2) * 15
    const next = b * b * sin(wave + b * 4.2) * 15
    g.save()
    g.translate(x, i * h)
    g.transform(1, 0, (next - x) / h, 1, 0, 0)
    g.drawImage(paper, 0, i * h * 2, w, h * 2, -43, 0, 86, h + 0.56)
    g.restore()
  }
  g.restore()
}

export function drawBell(g, b, t, struck, selected) {
  const { id } = b
  const age = t - struck
  const w = t * 0.93 + id * 2.28
  const hit = exp(-age * 2.29),
    swing = hit * sin(age * 13 + 0.26) * (id % 2 ? 1 : -1)
  const bright = min(1, max(0, (0.679 - age) * 3.7))
  const x = 100 + 200 * id
  const lean = 0.008 * sin(w * 1.28) + 0.011 * cos(w * 1.81) + 0.048 * swing
  const y = [54, 71, 57, 66][id]
  const jiggle = hit * sin(age * 19 + 0.83) * (id % 2 ? -1 : 1)
  const active = selected ? 0.22 : 0
  if (bright || active) {
    g.save()
    g.globalAlpha = max(bright, active)
    halo(g, x, 73 + y + 93, 189, '#fff7bdff', '#ffb34700')
    halo(g, x, 73 + y + 82, 146, '#ffd449ed', '#ffc14d00')
    g.restore()
  }
  g.save()
  g.translate(x, 73)
  g.rotate(lean)
  twine(g, id, 0, y, 4.62)
  for (let k = 0; k < 3; k++)
    oval(g, 0, y - 12 + k * 3.2, 5.5, 2.05, k % 2 ? '#b67838' : '#492519')
  g.translate(0, y)
  g.drawImage(b.body, -95, -15, 190, 176)
  if (bright) {
    g.save()
    g.globalAlpha = bright * 0.34
    g.globalCompositeOperation = 'screen'
    g.drawImage(b.body, -95, -15, 190, 176)
    g.restore()
  }
  // Clapper swings about its own short tether inside the porcelain shell.
  g.translate(0, 143)
  g.rotate(-lean * 0.61 + 0.31 * jiggle + 0.034 * sin(w * 2.1))
  twine(g, id, 0, 20, 3.8)
  g.drawImage(b.tongue, -21, 12, 42, 56)
  g.translate(0, 64)
  g.rotate(0.068 * sin(w) - 0.32 * jiggle + 0.064 * swing)
  twine(g, id, -3, 40, 3.5)
  g.translate(0, 26)
  if (bright) {
    g.save()
    g.globalAlpha = bright
    halo(g, 0, 68, 114, '#fffccfff', '#ffc74f00')
    g.restore()
  }
  const angle =
    -lean + 0.071 * sin(0.81 * w) + 0.033 * sin(2.41 * w) - 0.079 * swing
  fly(g, b.paper, angle, 2.81 * w + hit * 3)
  line(g, 'M0 -3 Q-6 12 0 13 Q5 12 0 -3', '#30151b', 2.91)
  line(g, 'M0 -2 Q-4 11 0 12', '#c58b48', 0.74)
  if (bright) {
    g.save()
    g.globalAlpha = bright
    g.rotate(angle)
    oval(g, 0, 59, 35, 35, '#7a270e')
    oval(g, 0, 59, 33.1, 33.1, '#ffcc4d')
    g.fillStyle = '#401e0d'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = 'bold 62px Georgia,serif'
    g.fillText(id + 1, 0, 61)
    g.restore()
  }
  g.restore()
}
