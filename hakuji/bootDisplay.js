import * as T from 'three'

const { min, max, round, PI, sin } = Math
const { smoothstep } = T.MathUtils
const ice = '#effffc',
  mint = '#73ffe1',
  blue = '#88cfe8',
  amber = '#ffc571',
  dark = '#02101d'
const mono = 'ui-monospace,Menlo,Consolas,monospace'
const sans = 'Arial, Helvetica, sans-serif'

// The diagnostic pass reads the sensors. Power to the four limbs remains
// disconnected until the pilot closes the individual circuits.
const checks = [
  [
    'PWR',
    'POWER',
    'AUX POWER',
    'BUS VOLTAGE',
    'INSULATION',
    'CURRENT LIMIT',
    'BACKUP BUS',
  ],
  [
    'CTL',
    'CONTROL',
    'FLIGHT CPU',
    'MAIN MEMORY',
    'STABILIZER',
    'INERTIAL UNIT',
    'CONTROL SYNC',
  ],
  [
    'ENV',
    'COCKPIT',
    'PILOT SEAT',
    'PILOT ID',
    'BULKHEAD',
    'HATCH LOCK',
    'CABIN SEAL',
  ],
  [
    'COM',
    'COMMS',
    'CONTROL LINK',
    'INTERCOM',
    'AUDIO ROUTING',
    'SIGNAL LEVEL',
    'CLOCK SYNC',
  ],
  [
    'DRV',
    'DRIVE',
    'L ARM ANGLE',
    'R ARM ANGLE',
    'L LEG LOAD',
    'R LEG LOAD',
    'JOINT ALIGNMENT',
  ],
  [
    'VIS',
    'VIDEO',
    'WIDE INPUT',
    'RANGEFINDER',
    'OPTICAL AXIS',
    'DISPLAY SYNC',
    'MAIN DISPLAY',
  ],
]
const lines = checks.flatMap(([code, , ...parts]) =>
  parts.map((part, i) => [code + '-0' + (i + 1), part]),
)
const limbs = ['L ARM', 'R ARM', 'L LEG', 'R LEG']
const pad = (n) => String(n).padStart(2, '0')

export function createBootDisplay() {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 2)
  scene.background = new T.Color(dark)
  camera.position.z = 1
  // Only the upper glass needs a dynamic texture. Match its bottom edge to
  // the clear colour behind the instrument tray. One draw, no depth writes.
  const canvas = document.createElement('canvas')
  const g = canvas.getContext('2d', { alpha: false })
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter
  const glass = new T.Mesh(
    new T.PlaneGeometry(2, 1.5),
    new T.MeshBasicMaterial({
      map,
      toneMapped: false,
      depthWrite: false,
      depthTest: false,
    }),
  )
  glass.position.y = 0.25
  glass.visible = false
  scene.add(glass)
  let w, half, narrow, previous
  function text(
    s,
    x,
    y,
    size,
    colour = ice,
    align = 'center',
    font = mono,
    limit = w,
  ) {
    g.fillStyle = colour
    g.textAlign = align
    g.font = 'bold ' + size + 'px ' + font
    g.fillText(s, x, y, limit)
  }
  function bar(x, y, a, b, col = mint) {
    g.fillStyle = col
    g.fillRect(x, y, a, b)
  }
  function ring(r, a, b, col, weight = 2) {
    g.beginPath()
    g.arc(0, 0, r, a, b)
    g.strokeStyle = col
    g.lineWidth = weight
    g.stroke()
  }
  function panel(age) {
    const light = g.createRadialGradient(0, 318, 28, 0, 318, max(520, w * 0.6))
    light.addColorStop(0, '#0c3445')
    light.addColorStop(0.55, '#071e32')
    light.addColorStop(1, dark)
    bar(-w / 2, 0, w, 750, light)
    for (let x = 0; x <= w / 2; x += 40) {
      for (const sign of [-1, 1]) bar(x * sign, 0, 1, 750, '#4fcaff13')
    }
    for (let y = 0; y < 750; y += 40) bar(-w / 2, y, w, 1, '#4fcaff13')
    for (const sign of [-1, 1]) {
      g.save()
      g.scale(sign, 1)
      for (let j = 0; j < 49; j++) {
        const long = j % 4 === 0
        bar(
          half + 14,
          132 + j * 8,
          long ? 15 : 6,
          long ? 2 : 1.5,
          long ? '#77dfe999' : '#75bfc677',
        )
      }
      if (!narrow) {
        for (let i = 0; i < 12; i++) {
          const height =
            9 + 28 * (1 + sin(i * 0.92 + age * 7) * sin(i * 0.29 - age * 4))
          bar(half + 51 + i * 9, 320 - height / 2, 5, height, '#73f8f066')
        }
        bar(half + 43, 275, 125, 1, blue)
        bar(half + 43, 365, 125, 1, blue)
      }
      g.restore()
    }
    const fade = g.createLinearGradient(0, 550, 0, 750)
    fade.addColorStop(0, dark + '00')
    fade.addColorStop(1, dark)
    bar(-w / 2, 550, w, 200, fade)
  }
  // Local scanner readout on the glass. The print is drawn, never sampled
  // from the player. Its creases and ridges light up behind the scan line.
  const palm = new Path2D(
    'M-27 94 Q-26 75 -38 62 C-55 39 -51 16 -54 -2 L-61 -47 C-63 -62 -46 -67 -43 -50 L-35 -14 Q-32 -11 -32 -18 L-39 -74 C-41 -90 -22 -94 -20 -78 L-14 -22 Q-12 -15 -10 -21 L-10 -91 C-10 -108 10 -108 10 -91 L10 -19 Q13 -14 14 -22 L20 -74 C22 -89 41 -86 39 -70 L34 -12 Q33 -1 31 12 C33 15 44 1 54 -8 C65 -18 76 -7 68 4 L50 31 C42 57 23 65 23 94Z',
  )
  const creases = new Path2D(
    'M-46 3 Q-14 14 23 1 M-41 18 C-2 11 9 16 23 23 Q-1 33 4 67 M-31 24 Q-1 34 -10 64 M-24 78 L21 76 M-23 84 L21 83',
  )
  function auth(age) {
    const t = age + 1.85
    const scan = smoothstep(t, 0.02, 0.62)
    const valid = scan === 1
    const ink = valid ? mint : amber
    const radius = narrow ? 85 : 132
    const x = narrow ? 0 : -half * 0.57
    g.save()
    g.translate(x, narrow ? 247 : 320)
    dial(radius, t, scan)
    g.scale(radius / 157, radius / 157)
    g.lineWidth = 2
    g.strokeStyle = mint
    g.stroke(palm)
    g.save()
    g.clip(palm)
    bar(-78, -103, 156, 199, '#23999f61')
    bar(-78, -103, 156, 199 * scan, '#35eec979')
    for (const [u, v] of [
      [-51, -48],
      [-30, -73],
      [0, -90],
      [30, -72],
      [58, 0],
      [-45, 56],
      [38, 60],
      [10, -5],
    ]) {
      g.save()
      g.translate(u, v)
      for (let j = 1; j < 12; j++) ring(j * 3.9, 0, PI * 2, '#82ffe598', 1.42)
      g.restore()
    }
    g.strokeStyle = dark
    g.lineWidth = 4
    g.stroke(creases)
    g.restore()
    if (!valid) {
      g.shadowColor = ink
      g.shadowBlur = 15
      bar(-85, 207 * scan - 108, 170, 3, ice)
    }
    g.restore()
    const tx = narrow ? 0 : half * 0.32
    const width = half * (narrow ? 1.86 : 1.17)
    const y = narrow ? 381 : 241
    text(
      valid ? 'PILOT AUTHENTICATED' : 'SCANNING PALM',
      tx,
      y,
      min(50, width * 0.089),
      valid ? ice : ink,
      'center',
      sans,
      width,
    )
    bar(tx - width / 2, y + 36, width, 2, ink)
    if (valid) {
      text(
        'HARU',
        tx,
        y + (narrow ? 84 : 105),
        narrow ? 54 : 93,
        mint,
        'center',
        sans,
      )
    } else {
      text(round(scan * 100) + '%', tx, y + (narrow ? 84 : 105), 54, amber)
    }
    if (!narrow)
      text(
        valid ? 'BIOMETRIC   /   MATCH' : 'BIOMETRIC   /   SCAN',
        tx,
        443,
        24,
        ink,
      )
  }
  function log(age) {
    const progress = smoothstep(age, 0, 3.29)
    const count = progress * lines.length
    const done = Math.floor(count)
    const group = checks[min(checks.length - 1, Math.floor(done / 5))]
    const size = min(33, half * 0.116)
    const edge = narrow ? half : half * 0.19
    const green = done === lines.length
    const accent = green ? mint : amber
    const span = edge + half
    text('SELF TEST', -half, 185, size, ice, 'left', sans, span * 0.37)
    text(
      green ? 'PASS' : group[1],
      -half + span * 0.433,
      185,
      size * 0.86,
      accent,
      'left',
      mono,
      span * 0.3,
    )
    text(
      pad(done) + ' / ' + lines.length,
      edge,
      185,
      size * 0.8,
      blue,
      'right',
      mono,
      span * 0.24,
    )
    for (let i = 0; i < lines.length; i++) {
      const unit = span / lines.length
      bar(
        -half + i * unit,
        215,
        unit - 2,
        6,
        i < done ? mint : i === done ? amber : '#246072',
      )
    }
    g.save()
    g.beginPath()
    g.rect(-half, 231, span, 267)
    g.clip()
    for (let i = max(0, done - 6); i < min(lines.length, done + 1); i++) {
      const [channel, part] = lines[i]
      const y = 478 - (count - i) * 41
      const active = i === done
      g.globalAlpha = 0.23 + 0.77 * smoothstep(y, 231, 408)
      text(
        channel,
        -half,
        y,
        size * 0.78,
        active ? amber : blue,
        'left',
        mono,
        span * 0.235,
      )
      text(
        part,
        -half + span * 0.27,
        y,
        size * 0.91,
        ice,
        'left',
        sans,
        span * 0.58,
      )
      text(
        active ? '...' : 'OK',
        edge,
        y,
        size * 0.8,
        active ? amber : mint,
        'right',
      )
    }
    g.restore()
    if (narrow) return
    const radius = min(110, half * 0.32)
    g.save()
    g.translate(half * 0.63, 317)
    dial(radius, age, progress)
    text(round(100 * progress) + '%', 0, -8, radius * 0.44)
    text(green ? 'PASS' : group[0], 0, 34, radius * 0.24, accent)
    g.restore()
    text('HAKUJI   /   01', half * 0.63, 477, 18, blue)
  }
  function dial(r, t, p) {
    ring(r, 0, 2 * PI, '#285367', 5)
    ring(r, -PI / 2, 2 * PI * p - PI / 2, mint, 5)
    ring(r * 0.82, 0.2, PI * 2 - 0.2, '#659fae')
    for (let i = 0; i < 60; i++) {
      const a = (i * PI) / 30
      ring(
        r + 10,
        a,
        a + 0.031,
        i % 5 === 0 ? ice : '#629daa',
        i % 5 === 0 ? 10 : 5,
      )
    }
    for (let i = 0; i < 3; i++) {
      const a = t * 1.52 + (i * PI * 2) / 3
      ring(r * 0.74, a, a + 0.47, amber, 3)
    }
  }
  function banner(age, boot) {
    const elapsed = age - 3.4
    const open = boot ? smoothstep(elapsed, 0, 0.19) : 1
    const accent = boot ? mint : amber
    const size = min(117, half * 0.31)
    g.save()
    g.translate(0, 326)
    g.save()
    g.globalAlpha = 0.32
    dial(min(half * 0.73, 208), age, 1)
    g.restore()
    const h = narrow ? 100 : 76
    bar(-half, -h, half * 2, h * 2, '#031528e8')
    for (const s of [-1, 1]) {
      bar(-half * open, s * h, half * 2 * open, 2, accent)
      bar(-half * open, s * h - 2, half * 0.15 * open, 6, accent)
      bar(half * 0.85 * open, s * h - 2, half * 0.15 * open, 6, accent)
    }
    text(
      boot ? 'SYSTEM   /   READY' : 'OPTICAL   /   CAM 01',
      0,
      -h - 28,
      min(24, half * 0.091),
      accent,
    )
    g.save()
    g.beginPath()
    g.rect(-half, -open * h, half * 2, open * 2 * h)
    g.clip()
    g.shadowColor = boot ? '#6cfff5aa' : '#fcaa5277'
    g.shadowBlur = 14
    if (boot) {
      const unit = narrow ? min(91, half * 0.34) : size
      const offset = narrow ? 0 : -half * 0.32
      text(
        'HAKUJI 01',
        offset,
        narrow ? -38 : -3,
        unit,
        ice,
        'center',
        sans,
        half * (narrow ? 1.89 : 1.24),
      )
      g.shadowBlur = 0
      const x = narrow ? 0 : half * 0.666
      const y = narrow ? 44 : 0
      const badge = narrow ? min(240, half * 1.08) : half * 0.6
      const height = narrow ? 64 : 108
      bar(x - badge / 2, y - height / 2, badge, height, mint)
      text('ONLINE', x, y, height * 0.64, dark, 'center', sans, badge * 0.87)
    } else {
      if (narrow) {
        text(
          'MAIN CAMERA',
          0,
          -31,
          min(80, half * 0.24),
          ice,
          'center',
          sans,
          half * 1.86,
        )
        text('STANDBY', 0, 43, min(48, half * 0.175), amber)
      } else {
        text(
          'MAIN CAMERA STANDBY',
          0,
          -2,
          min(82, half * 0.16),
          ice,
          'center',
          sans,
          half * 1.91,
        )
      }
    }
    g.restore()
    for (let i = -12; i < 13; i++)
      bar(
        (i * half) / 13 - 2,
        h + 27,
        4,
        9,
        (i + 12) / 25 <= open ? accent : blue,
      )
    if (boot && elapsed < 0.4)
      bar(
        -half,
        -h,
        2 * half,
        2 * h,
        'rgba(173,255,247,' + 0.58 * (1 - smoothstep(elapsed, 0.11, 0.4)) + ')',
      )
    g.restore()
  }
  function switches(mask) {
    const slot = half * 0.5
    const size = min(32, slot * 0.25)
    for (let i = 0; i < 4; i++) {
      const on = mask & (1 << i)
      const col = on ? mint : amber
      const x = (i - 1.5) * slot
      bar(x - slot * 0.46, 150, slot * 0.92, 70, on ? '#0d4c52' : '#392d22')
      bar(x - slot * 0.46, 150, slot * 0.92, 4, col)
      text(limbs[i], x, 176, size, ice, 'center', sans, slot * 0.81)
      text(
        on ? 'ON' : 'STBY',
        x,
        205,
        size * 0.8,
        col,
        'center',
        mono,
        slot * 0.81,
      )
      bar(x - 1, 220, 2, 69, col)
      bar(x - slot * 0.31, 289, slot * 0.62, 5, col)
    }
    text('LIMB POWER', 0, 360, 32, blue, 'center', mono, half * 1.9)
  }
  function frame({ age = 0, aspect = 1, mask = 0, mode }) {
    glass.visible =
      (mode === 'auth' && age >= -1.85) ||
      (age >= 0 && ['log', 'boot', 'switches', 'camera'].includes(mode))
    if (!glass.visible) return
    // Freeze the board while waiting for manual input. The other pages use
    // the same clock as the pilot's controls, including when the game pauses.
    const tick =
      mode === 'switches'
        ? mask
        : Math.floor(age * (mode === 'camera' ? 12 : 30))
    const key = mode + ' ' + aspect + ' ' + tick
    if (previous === key) return
    previous = key
    w = 1000 * aspect
    half = min(522, w * 0.421)
    narrow = aspect < 1.11
    const scale = min(1.55, 1920 / w)
    const width = round(w * scale),
      height = round(750 * scale)
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    g.setTransform(width / w, 0, 0, height / 750, width / 2, 0)
    g.textBaseline = 'middle'
    panel(age)
    if (mode === 'auth') auth(age)
    else if (mode === 'log') log(age)
    else if (mode === 'switches') switches(mask)
    else banner(age, mode === 'boot')
    for (let y = 0; y < 590; y += 4) bar(-w / 2, y, w, 1, '#0213221d')
    if (mode === 'auth' && age < -1.7)
      bar(
        -w / 2,
        0,
        w,
        750,
        'rgba(2,16,29,' + (1 - smoothstep(age, -1.85, -1.7)) + ')',
      )
    map.needsUpdate = true
  }
  function dispose() {
    scene.remove(glass)
    glass.geometry.dispose()
    glass.material.dispose()
    map.dispose()
    canvas.width = canvas.height = 1
  }
  return { scene, camera, frame, dispose }
}
