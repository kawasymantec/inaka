// The drawing coordinates match the 200-unit front panel in bellPorcelain.
// Project the outer throwing profile in finalBell onto the workbench.
const profile = [
  [0, 3.9],
  [1.36, 8.8],
  [6.75, 14.87],
  [9.46, 29.73],
  [22.97, 56.76],
  [43.24, 79.73],
  [66.22, 91.89],
  [91.89, 96.62],
  [135.14, 97.3],
  [178.38, 100],
  [191.89, 101.35],
  [195.95, 98.65],
  [196.63, 94.6],
]
export const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(n, b))
export function radius(y) {
  for (let i = 1; i < profile.length; i++) {
    const [h, r] = profile[i]
    if (y <= h) {
      const [a, b] = profile[i - 1]
      return b + (r - b) * clamp((y - a) / (h - a))
    }
  }
  return 0
}
export const tilt = 0.104
export function project(x, y) {
  const r = radius(y),
    a = (x * Math.PI) / 300
  return [r * Math.sin(a), y + tilt * r * Math.cos(a)]
}

// Each of the two strokes follows a distinctive line on the selected bell.
// The first begins in a short, already-painted section left by Kiyoshi.
const designs = {
  楓: {
    lines: [
      [
        [-67, -51],
        [-56, -28],
        [-47, -15],
        [-46, -11],
        [-41, 4],
        [-38, 24],
        [-50, 43],
      ],
      [
        [60, -20],
        [50, -4],
        [41, 7],
        [35, 14],
        [22, 26],
        [7, 33],
        [-15, 33],
      ],
    ],
    washes: [
      [[-46, -24], 0, '左の葉には、川の深いとこの青を。'],
      [[42, 5], 1, '右の葉は、秋を先取りして朱にしようか。'],
    ],
  },
  蓮: {
    lines: [
      [
        [0, 54],
        [-3, 28],
        [-21, 15],
        [-40, 5],
        [-54, -5],
        [-65, -10],
        [-69, -11],
      ],
      [
        [0, 13],
        [6, -6],
        [31, -20],
        [44, -26],
        [53, -30],
        [55, -33],
        [54, -36],
      ],
    ],
    washes: [
      [[-62, 24], 0, '葉っぱは、水の底みたいな深い青に。'],
      [[0, -20], 1, '花びらには、朝もやみたいな薄い青を。'],
    ],
  },
  千鳥: {
    lines: [
      [
        [-68, -14],
        [-54, -30],
        [-40, -23],
        [-29, -25],
        [-16, -29],
        [-6, -56],
        [10, -53],
      ],
      [
        [19, 6],
        [26, -3],
        [37, 0],
        [47, 3],
        [59, 5],
        [73, -7],
        [84, -2],
      ],
    ],
    washes: [
      [[-18, -22], 0, '羽根を広げた二羽は、空より濃い青で。'],
      [[-74, -12], 1, 'くちばしは、夕焼けの色に。ほんの少し。'],
    ],
  },
  山桜: {
    lines: [
      [
        [-85, 32],
        [-67, 23],
        [-45, 10],
        [-27, 5],
        [-4, -1],
        [44, -36],
        [76, -40],
      ],
      [
        [2, -8],
        [5, 13],
        [27, 23],
        [41, 25],
        [55, 27],
        [61, 35],
        [66, 45],
      ],
    ],
    washes: [
      [[20, 12], 0, '枝と葉は、山陰みたいな濃い青で。'],
      [[-25, -9], 1, '花にはほんのり、頬にさす紅の色を。'],
    ],
  },
}
function sample(path) {
  const points = []
  for (let k = 0; k + 3 < path.length; k += 3) {
    const [a, b, c, d] = path.slice(k, k + 4)
    for (let j = k ? 1 : 0; j <= 64; j++) {
      const t = j / 64,
        q = 1 - t
      points.push(
        a.map(
          (n, i) =>
            q * q * q * n +
            3 * q * q * t * b[i] +
            3 * q * t * t * c[i] +
            t * t * t * d[i],
        ),
      )
    }
  }
  const length = [0]
  for (let i = 1; i < points.length; i++)
    length.push(
      length.at(-1) +
        Math.hypot(
          points[i][0] - points[i - 1][0],
          points[i][1] - points[i - 1][1],
        ),
    )
  const last = Math.round(length.at(-1)),
    out = []
  for (let j = 0, i = 1; j <= last; j++) {
    const distance = (length.at(-1) * j) / last
    while (i < length.length - 1 && length[i] < distance) i++
    const f = (distance - length[i - 1]) / (length[i] - length[i - 1])
    out.push(points[i - 1].map((v, k) => v + (points[i][k] - v) * f))
  }
  return out
}
export function paintingPlan(motif, gold) {
  const design = designs[motif] ?? designs.楓
  const curve = ([x, y]) => project(0.948 * x, 108 + 0.948 * y)
  return [
    ...design.lines.map((points, i) => ({
      kind: 'line',
      route: sample(points.map(curve)),
      ink: 0,
      title: i ? '二筆目' : '一筆目',
      name: i ? 'ハル' : '清',
      words: i
        ? '湊、そこからでよかよ。じいちゃんの線は、そのまま残そうね。'
        : '線が少し、震えてしもうた。……湊、ここから先を頼めるか。',
    })),
    ...design.washes.map(([point, ink, words], i) => ({
      kind: 'wash',
      point: curve(point),
      ink,
      words,
      title: i ? '差し色' : 'だみ',
      name: 'ハル',
    })),
    ...(gold
      ? [
          {
            kind: 'gold',
            ink: 2,
            route: sample(
              [
                [-110, 189],
                [-39, 189],
                [39, 189],
                [110, 189],
              ].map((p) => project(...p)),
            ),
            title: '金の縁',
            name: '湊',
            words: 'じいちゃん、ここだけは手ぇ添えて。二人で引こう。',
          },
        ]
      : []),
    {
      kind: 'done',
      title: '仕上がり',
      name: '湊',
      words: 'じいちゃん、ここの線、どっちが描いたかわからんね。',
    },
  ]
}
export function paintWork(motif, gold, unfinished) {
  const steps = paintingPlan(motif, gold)
  let i = unfinished?.step ?? 0
  const start = () => (i === 0 ? Math.round(steps[0].route.length * 0.16) : 0)
  let progress = unfinished?.progress ?? start()
  let selected = -1,
    hold = 0,
    misses = 0
  const current = () => steps[i]
  function advance() {
    i++
    progress = start()
    selected = -1
    hold = misses = 0
    return 'next'
  }
  // A continuous mark can stop anywhere. Even coarse pointer samples
  // may cross several points but must remain close to the next bend.
  function trace(x, y, tolerance = 8) {
    const path = current().route
    if (!path) return
    const distance = (i) => Math.hypot(path[i][0] - x, path[i][1] - y)
    let nearest = progress
    for (let j = progress + 1; j < path.length && j <= progress + 19; j++) {
      if (distance(j) < distance(nearest)) nearest = j
    }
    if (distance(nearest) > tolerance) return 'outside'
    progress = nearest
    if (progress >= path.length - 3) return advance()
    return 'tracing'
  }
  return {
    steps,
    get step() {
      return i
    },
    get task() {
      return current()
    },
    get cursor() {
      return current().route?.[progress] ?? current().point
    },
    get selected() {
      return selected
    },
    get progress() {
      return progress
    },
    get initial() {
      return start()
    },
    get canUndo() {
      return i > 0 || progress > start()
    },
    get hold() {
      return hold
    },
    get misses() {
      return misses
    },
    get ready() {
      return hold >= 0.56 && (hold <= 0.86 || misses >= 2)
    },
    get over() {
      return hold > 0.86 && misses < 2
    },
    snapshot() {
      return { step: i, progress }
    },
    choose(n) {
      if (current().kind !== 'wash') return
      hold = 0
      selected = n
      return n === current().ink ? 'loaded' : 'wrong'
    },
    trace,
    guide(units) {
      const path = current().route
      if (!path) return
      progress += Math.floor(units)
      if (progress >= path.length - 1) return advance()
      return 'tracing'
    },
    press(seconds) {
      if (current().kind !== 'wash') return
      if (selected !== current().ink) return 'pick'
      hold = clamp(hold + seconds / 2.28)
      return this.ready ? 'ready' : this.over ? 'full' : 'wet'
    },
    release() {
      if (!hold) return
      if (this.ready) return advance()
      misses++
      const error = hold > 0.86 ? 'late' : 'early'
      hold = 0
      return error
    },
    lift() {
      hold = 0
    },
    undo() {
      if (progress <= start() && i > 0) i--
      progress = start()
      hold = misses = 0
      selected = -1
    },
  }
}
