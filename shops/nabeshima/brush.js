// Coordinates in the drawings are brush units, 720 across the well.
// Separate dark outline, watery underglaze and translucent enamel. Keep
// several strengths of the same cobalt for overlapping strokes.
export const blue = '#173967',
  dark = '#132b55',
  azure = '#3e6292',
  pale = '#97acc5',
  red = '#a1261e',
  cinnabar = '#ca3a1d',
  gold = '#efbe39',
  emerald = '#11876a',
  cream = '#f5f4e7',
  ivory = '#f1f0e2',
  tau = Math.PI * 2

export function place(c, x, y, angle = 0, s = 1, h = s) {
  c.save()
  c.translate(x, y)
  if (angle) c.rotate(angle)
  if (s !== 1 || h !== 1) c.scale(s, h)
}
export function radial(c, r, ...tones) {
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r)
  tones.forEach((t, i) => g.addColorStop(i / (tones.length - 1), t))
  return g
}
export function ink(c, path, color, w = 1, fill) {
  const p = typeof path === 'string' ? new Path2D(path) : path
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (color && w) {
    c.lineWidth = w
    c.strokeStyle = color
    c.stroke(p)
  }
  return p
}
export function dot(c, x, y, r, fill, line, w = 1) {
  const p = new Path2D()
  p.arc(x, y, r, 0, tau)
  ink(c, p, line, w, fill)
}
export function sprig(
  c,
  x,
  y,
  angle,
  len,
  fat,
  base,
  outline = blue,
  rib = cream,
  bend = 0.23,
) {
  place(c, x, y, angle, len / 50, fat / 10)
  const p = new Path2D()
  p.moveTo(0, 0)
  p.bezierCurveTo(0, -12, -17, -23, 13 * bend, -50)
  p.bezierCurveTo(15 + 6 * bend, -26, 7, -14, 0, 0)
  ink(c, p, outline, 1, base)
  if (rib) ink(c, 'M0 -2 Q-2 -24 1 -40', rib, 0.8)
  c.restore()
}
export function petal(c, r, ratio = 1, fill = red, line = dark, w = 0.75) {
  place(c, 0, 0, 0, (r * ratio) / 26, r / 26)
  ink(
    c,
    'M0 0 C-12 -9 -12 -25 -4 -25 Q0 -27 4 -25 C13 -24 10 -9 0 0Z',
    line,
    w,
    fill,
  )
  c.restore()
}
export function chrys(
  c,
  x,
  y,
  r,
  bright,
  shade,
  border,
  center = gold,
  n = 15,
) {
  place(c, x, y, 0, r / 30)
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < n; i++) {
      c.rotate(tau / n)
      petal(
        c,
        (j ? 20 : 30) + Math.sin(i * 24.71) * 1.3,
        j ? 0.69 : 0.51,
        i % 3 ? (j ? shade : bright) : j ? bright : shade,
        border,
        1.24,
      )
    }
    c.rotate(0.151)
  }
  dot(c, 0, 0, 6.3, center, border, 1.2)
  for (let i = 0; i < 7; i++) {
    c.rotate(tau / 7)
    dot(c, 0, 3.85, 1.18, border)
  }
  c.restore()
}
// Two opposed shoots spiral out from the central flower. Rear petals
// get the paler cobalt. Joining strokes end on the next repeated sprig.
export function arabesque(c, x, y, s = 1, colour = false, flower = true) {
  place(c, x, y, 0, s)
  const line = colour ? '#8c2e1a' : blue,
    fill = colour ? emerald : azure
  for (let dir of [-1, 1]) {
    place(c, 0, 0, 0, dir, 1)
    ink(
      c,
      'M0 2 C41 56 79 9 53 -7 C28 -23 18 15 39 13 C52 11 42 -1 37 4 M60 0 C77 20 96 16 96 -1 M9 -1 C31 0 17 -34 47 -26 Q70 -21 79 -29',
      line,
      1.76,
    )
    for (let [u, v, a, k] of [
      [21, 19, 1.92, 22],
      [34, 26, -2.23, 22],
      [52, 24, 2.5, 19],
      [57, 18, 0.81, 19],
      [63, 4, 1.06, 27],
      [74, 11, 1.27, 18],
      [27, -19, -0.54, 24],
      [46, -26, 0.38, 18],
      [57, -24, 0.94, 16],
      [75, -27, -0.23, 14],
    ]) {
      sprig(c, u, v, a, k, 5.6, fill, line, colour ? '#eee9bc' : pale)
    }
    ink(c, 'M3 0 Q6 -24 1 -41 Q18 -33 11 -23 Q23 -26 16 -35', line, 1.6, fill)
    dot(c, 42, 8, 2.5, line)
    c.restore()
  }
  if (flower)
    chrys(
      c,
      0,
      0,
      22,
      colour ? gold : '#c4d0d9',
      colour ? '#fff1b1' : '#81a4c6',
      line,
      colour ? '#fcdf58' : dark,
      11,
    )
  c.restore()
}
// Low-amplitude iron flecks and developing marks. Scatter is seeded so
// the same piece looks identical on the shelf and on the turntable.
export function patina(c, id) {
  let seed = id
  for (let i = 0; i < 17800; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    let x = (seed & 65535) / 89 - 368,
      y = ((seed >>> 16) & 65535) / 89 - 368
    const w = i % 31 === 0 ? 2.25 : i % 2 ? 0.87 : 1.43
    c.fillStyle = i % 3 ? '#58453012' : '#fffbe728'
    c.fillRect(x, y, w, w * 0.82)
  }
}
