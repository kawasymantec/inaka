import { T } from './engine.js'

// Drape flat cloth around the same stations used to cut the shirt. Each
// additional panel stays in the torso's existing indexed draw, follows
// its tilt, and ends above the moving knee and elbow envelopes.
const palette = [
  0x374969, 0x8c503b, 0x48534b, 0x795743, 0x3c4553, 0x97714a, 0x3a6060,
]
const lerp = (a, b, t) => a + (b - a) * t

export function outerwear(cloth, rows, style) {
  const { variant, apron, hunter, bag, shirt, face } = style
  if (!apron && !hunter && !bag) return
  const tint = new T.Color(
    hunter ? 0xf86715 : palette[(variant + face) % palette.length],
  )
  // The second sheet's cleanest work fabric is terracotta canvas.
  const summer = shirt >= 5
  const dye = summer
    ? new T.Color(4.4, 10.1, 12.4)
    : new T.Color(1.29, 1.31, 1.34)
  tint.multiply(dye)
  const webbing = new T.Color(hunter ? 0x40392c : 0x553f32).multiply(dye)
  const stitch = tint.clone().multiplyScalar(1.53)
  const dark = tint.clone().multiplyScalar(0.56)
  const brass = new T.Color(0xb2915d).multiply(dye)
  const vStart = rows[0][0]
  function curve(d, x, rear, extra) {
    let i = 1
    while (i < rows.length - 2 && rows[i][0] < d) i++
    const lo = rows[i - 1],
      hi = rows[i]
    const pos = Math.min(1, Math.max(0, (d - lo[0]) / (hi[0] - lo[0])))
    const boxy = Math.min(1, Math.max(0, (d - 144) / 32))
    const w = lerp(lo[1], hi[1], pos)
    const h = lerp(lo[2], hi[2], pos)
    const c = Math.sqrt(Math.max(0.013, 1 - (x / w) ** 2))
    const z = lerp(lo[4], hi[4], pos)
    const ripple =
      0.47 * Math.sin(0.31 * x + 0.03 * d) +
      0.31 * Math.cos(0.19 * x - 0.11 * d)
    const depth =
      h * c * (1 + (0.267 * boxy * x * x) / (w * w)) + ripple + 1.36 + extra
    return [x * (1 + 0.184 * c * c * boxy), -d, z + (rear ? depth : -depth)]
  }

  // Rows are [height from crown, left edge, right edge, lift, shade].
  function panel(lines, color = tint, rear = false, across = 10) {
    const cut = lines.map(([d, a, b, lift = 0, shade = 1]) => {
      const row = []
      for (let i = 0; i <= across; i++) {
        const t = i / across
        const x = lerp(a, b, rear ? 1 - t : t)
        const p = curve(d, x, rear, lift)
        const u = summer ? 1657 + x * 1.41 : 1655 + x * 1.32
        const v = summer ? 222 + (d - vStart) * 0.89 : 200 + (d - vStart) * 1.28
        row.push([...p, u, v, shade * (1 - 0.12 * (2 * t - 1) ** 4), color])
      }
      return row
    })
    cloth.surface(cut)
  }
  function strip(a, b, lo, hi, color, lift, back = false) {
    panel(
      [
        [lo, a, b, lift],
        [hi, a, b, lift],
      ],
      color,
      back,
      3,
    )
  }
  // Carry a strap across the shoulder. Keeping the forward and returning
  // panels joined here avoids the cut ends visible from above.
  function shoulder(x, width, color) {
    const d = vStart + 11
    const contour = []
    for (let i = 0; i <= 8; i++) {
      const a = (Math.PI * i) / 8
      const row = []
      for (let j = 0; j <= 3; j++) {
        const xx = x + width * (j / 3 - 0.5)
        const dy = 5.3 - 0.225 * (Math.abs(xx) - 19)
        const rr = 18.9 - 0.54 * (Math.abs(xx) - 19)
        row.push([
          xx,
          -d + dy * Math.sin(a),
          -1 + rr * Math.cos(a),
          summer ? 1658 + xx : 1653 + xx,
          228 + i * 6,
          1.05,
          color,
        ])
      }
      contour.push(row)
    }
    cloth.surface(contour)
  }
  function pocket(x, d, r, h, color) {
    panel(
      [
        [d, x - r, x + r, 1.6, 0.79],
        [d + 1, x - r, x + r, 2.5, 1.1],
        [d + 4, x - r, x + r, 3.06],
        [d + h - 2, x - r, x + r, 2.1],
        [d + h, x - r + 2, x + r - 2, 1, 0.68],
      ],
      color,
      false,
      6,
    )
    strip(x - r + 0.4, x + r - 0.4, d + 1, d + 1.77, stitch, 3.27)
  }
  if (apron) {
    const high = apron === 'bib'
    if (high) {
      for (const k of [-1, 1]) {
        const f = k * 19.5
        shoulder(f, 6, tint)
        panel(
          [
            [vStart + 7, f - 3, f + 3, -1],
            [vStart + 12, f - 3, f + 3, 2],
            [82, f - 3, f + 3, 1.3],
            [95, f - 3, f + 3, 0.7],
          ],
          tint,
          false,
          3,
        )
        panel(
          [
            [vStart + 7, f - 3, f + 3, -2],
            [vStart + 12, f - 3, f + 3, 1.4],
            [85, f - 3, f + 3, 1.1],
            [110, -3, 3, 1],
            [127, -f - 3, -f + 3, 1],
            [146, -k * 30 - 3, -k * 30 + 3, 1],
          ],
          tint,
          true,
          3,
        )
      }
      panel([
        [89, -23, 23, 1.32, 0.77],
        [90, -23, 23, 1.49, 1.21],
        [92, -23, 23, 1.1],
        [108, -26, 26, 0.57],
        [121, -28, 28, 0.42],
        [136, -33, 33, 0.34],
        [147, -36, 36, 0.53],
      ])
      for (const x of [-19, 19]) strip(x - 1, x + 1, 92, 94, brass, 1.8)
      if (variant % 3 === 0) pocket(-9, 106, 11, 21, tint)
    }
    for (const back of [true, false])
      panel(
        [
          [141, -36, 36, 1.1, 0.72],
          [143, -36, 36, 1.61, 1.21],
          [148, -36, 36, 1.57],
          [150, -36, 36, 1.22, 0.78],
        ],
        tint,
        back,
        16,
      )
    panel(
      [
        [147, -35, 35, 0.82],
        [153, -35, 35, 0.71],
        [171, -37, 37, 0.93],
        [183, -37, 37, 0.94],
        [194, -38, 38, 1.28],
        [197, -38, 38, 1.36, 0.78],
        [199, -38, 38, 2.1, 1.12],
      ],
      tint,
      false,
      16,
    )
    if (variant % 2 === 0) {
      pocket(-16, 154, 12, 28, tint)
      pocket(16, 154, 12, 28, tint)
    } else pocket(0, 154, 23, 28, tint)
  }
  if (hunter) {
    for (const k of [-1, 1]) {
      shoulder(k * 19, 10, tint)
      const edge = (d, a, b, lift = 0) => [
        d,
        k < 0 ? -b : a,
        k < 0 ? -a : b,
        lift,
      ]
      panel([
        edge(70, 14, 20, -1.5),
        edge(74, 13, 27, 1),
        edge(82, 12, 32),
        edge(95, 9, 35),
        edge(109, 6, 37),
        edge(123, 3, 38),
        edge(139, 2, 38),
        edge(161, 2, 38),
        edge(177, 2, 38),
        edge(186, 2, 39),
      ])
      strip(k * 3 - 1, k * 3 + 1, 124, 178, webbing, 1.06)
      pocket(k * 20, 111, 11, 18, tint)
      pocket(k * 20, 145, 14, 31, tint)
      strip(k * 20 - 13, k * 20 + 13, 149, 153, webbing, 3.93)
      strip(k * 20 - 1, k * 20 + 1, 152, 155, brass, 4.3)
    }
    panel(
      [
        [72, -19, 19, -1.2],
        [76, -28, 28, 0.96],
        [93, -36, 36],
        [124, -37, 37],
        [152, -37, 37],
        [180, -37, 37],
        [186, -36, 36, 0.5, 0.7],
      ],
      tint,
      true,
      16,
    )
    panel(
      [
        [103, -36, 36, 1],
        [109, -36, 36, 1],
      ],
      new T.Color(1.1, 1.03, 0.64),
      true,
      16,
    )
  }
  if (bag) {
    const side = variant % 2 === 0 ? 1 : -1
    shoulder(side * 19, 6, webbing)
    for (const back of [true, false]) {
      panel(
        [
          [69, 19, -1],
          [73, 20, 1.77],
          [87, 16, 1.26],
          [107, 6, 1.18],
          [126, -5, 1],
          [144, -15, 1.23],
          [157, -22, 1.25],
          [169, -27, 1.07],
        ].map(([d, x, a]) => [d, side * x - 3, side * x + 3, a]),
        webbing,
        back,
        3,
      )
    }
    // Join the strap around the waist at the lower end of the bag.
    const loop = []
    for (let i = 0; i <= 12; i++) {
      const angle = (0.25 + (0.5 * i) / 12) * Math.PI
      const x = -side * 42 * Math.sin(angle)
      const z = -side * 32 * Math.cos(angle)
      loop.push([
        [x, -164, z, 1657, 231 + i * 5, 0.92, webbing],
        [x, -170, z, 1670, 231 + i * 5, 1, webbing],
      ])
    }
    cloth.surface(loop)
    const center = -side * 16
    const a = center - 17,
      b = center + 17
    panel(
      [
        [143, a, b, 2, 0.7],
        [145, a - 1, b + 1, 5],
        [152, a - 1, b + 1, 9],
        [169, a - 1, b + 1, 9],
        [175, a, b, 7],
        [176, a + 2, b - 2, 1, 0.62],
      ],
      tint,
    )
    panel(
      [
        [144, a, b, 5.5],
        [147, a, b, 9.87],
        [155, a, b, 10.7],
        [159, a + 2, b - 2, 10.38, 0.8],
        [160, a + 2, b - 2, 9.55, 0.57],
      ],
      dark,
    )
    strip(center - 2, center + 2, 154, 165, webbing, 11)
    strip(center - 1.6, center + 1.6, 157, 160, brass, 11.51)
  }
}
