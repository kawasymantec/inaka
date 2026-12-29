import * as T from 'three'

const { min, max, round, PI, sin } = Math
const { smoothstep } = T.MathUtils
const tau = 2 * PI
const ice = '#e6faff',
  mint = '#88e7ff',
  blue = '#87bfe9',
  amber = '#ffcb8f',
  lilac = '#c1acff',
  dark = '#041122'
const mono = 'ui-monospace,Menlo,Consolas,"DejaVu Sans Mono",monospace'
const sans = 'Arial,Helvetica,"Liberation Sans",sans-serif'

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

export function createBootDisplay(scene) {
  // Transparent phosphor layer. The spherical screen supplies the background.
  const canvas = document.createElement('canvas')
  const g = canvas.getContext('2d')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter
  const glass = new T.Mesh(
    new T.PlaneGeometry(2, 1.5, 56, 36),
    new T.MeshBasicMaterial({
      map,
      toneMapped: false,
      transparent: true,
      depthWrite: false,
    }),
  )
  // Project a fixed angular patch onto the inner surface of the dome.
  // The neutral sight line follows the pilot's posture, never her head turn.
  glass.material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      vec3 ray=normalize(vec3(position.x/projectionMatrix[0][0],
        (position.y+.25)/projectionMatrix[1][1],-1.));
      vec3 localEye=modelMatrix[3].xyz-vec3(0.,-.23,-.04);
      float a=dot(mat3(modelMatrix)*ray,localEye);
      vec3 transformed=ray*(sqrt(a*a+1.41*1.41-dot(localEye,localEye))-a);
    `,
    )
  }
  glass.renderOrder = -15
  glass.frustumCulled = false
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
  function halo(x, y, rx, ry, color) {
    g.save()
    g.translate(x, y)
    g.scale(rx, ry)
    const glow = g.createRadialGradient(0, 0, 0, 0, 0, 1)
    glow.addColorStop(0, color + '85')
    glow.addColorStop(0.26, color + '44')
    glow.addColorStop(1, color + '00')
    bar(-1, -1, 2, 2, glow)
    g.restore()
  }
  function panel(age, mode) {
    // The upper and lower rails are arcs on the same horizon; avoid any
    // edge that would read as a rectangular screen when viewed in profile.
    const extent = min(w * 0.47, half + 225)
    const bend = (extent * extent + 112 * 112) / 224
    const angle = Math.asin(extent / bend)
    halo(0, 317, extent, 307, '#071b36')
    if (mode === 'log') return
    for (const side of [-1, 1]) {
      g.save()
      g.translate(0, 317)
      g.scale(1, side)
      g.translate(0, bend - 227)
      for (const sign of [-1, 1]) {
        g.save()
        g.scale(sign, 1)
        g.rotate(-PI / 2)
        ring(bend, angle * 0.35, angle, '#6cb7ff5c', 1.4)
        ring(bend - 6, angle * 0.66, angle * 0.83, '#86ddffad', 2)
        ring(bend + 3, angle * 0.91, angle * 0.97, '#b49effaf', 3)
        if (!narrow) {
          const glint = angle * (0.68 + 0.13 * sin(age * 2))
          ring(bend, glint, glint + 0.018, mint, 3)
        }
        g.restore()
      }
      g.restore()
    }
  }

  // A pair of opposed guides and a three-point lock give the optical
  // instruments a common axis. Their markings rotate independently.
  const arrow = new Path2D('M0 -12 L12 8 H5 L0 0 L-5 8 H-12Z M0 6 L5 14 H-5Z')
  const guide = new Path2D('M0 -14 L28 -8 V8 L0 14 Q-4 0 0 -14Z')
  function dial(r, t, p, lock = false) {
    g.save()
    g.scale(r / 160, r / 160)
    // Backlight on the upper rim. Draw ticks in one dashed path per band.
    halo(0, -152, 130, 44, '#9b64f9')
    halo(0, 137, 99, 46, '#2169ab')
    ring(162, 0, tau, '#88c1ff65', 1)
    ring(155, 0, tau, '#51709eaf', 2)
    ring(146, 0, tau, '#5585a754', 10)
    g.save()
    g.rotate(t * 0.18)
    const pitch = (tau * 128) / 144
    g.setLineDash([1.3, pitch - 1.3])
    ring(128, 0, tau, '#8bd6ffab', 6)
    g.setLineDash([2.1, (tau * 128) / 24 - 2.1])
    ring(128, 0, tau, ice, 10)
    g.restore()
    ring(119, 0, tau, '#86b9f578', 1.6)
    // A continuous inner progress arc and segmented outer index.
    g.rotate(-PI / 2)
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12
      const b = a + tau / 12
      ring(146, a + 0.028, b - 0.028, i < 12 * p ? '#71c5ed' : '#51658a', 6)
      ring(142, a + 0.028, b - 0.26, i < 12 * p ? mint : '#4b7795', 3)
    }
    ring(153, 0, tau * p, mint, 2)
    ring(153, tau * p - 0.15, tau * p, ice, 3)
    g.rotate(PI / 2)
    for (const side of [-1, 1]) {
      g.save()
      g.scale(side, 1)
      g.translate(-146 - 15 * (1 - p), 0)
      g.fillStyle = dark
      g.strokeStyle = mint
      g.lineWidth = 1.8
      g.fill(guide)
      g.stroke(guide)
      bar(0, -11, 5, 22, mint)
      g.restore()
    }
    g.rotate(-0.26 * t * (1 - smoothstep(p, 0.6, 1)))
    for (let j = 0; j < 3; j++) {
      g.rotate(tau / 3)
      ring(104, -1.22, -0.48, '#8eceff98', 2)
      ring(104, -2.66, -1.92, '#8eceff98', 2)
      g.save()
      g.translate(0, -95 - 8 * (1 - p))
      g.fillStyle = lock ? ice : lilac
      g.fill(arrow)
      g.restore()
    }
    g.restore()
  }
  // Local scanner readout on the glass. The print is drawn, never sampled
  // from the player. Its creases and ridges light up behind the scan line.
  const palm = new Path2D(
    'M-27 94 Q-26 75 -38 62 C-55 39 -51 16 -54 -2 L-61 -47 C-63 -62 -46 -67 -43 -50 L-35 -14 Q-32 -11 -32 -18 L-39 -74 C-41 -90 -22 -94 -20 -78 L-14 -22 Q-12 -15 -10 -21 L-10 -91 C-10 -108 10 -108 10 -91 L10 -19 Q13 -14 14 -22 L20 -74 C22 -89 41 -86 39 -70 L34 -12 Q33 -1 31 12 C33 15 44 1 54 -8 C65 -18 76 -7 68 4 L50 31 C42 57 23 65 23 94Z',
  )
  const creases = new Path2D(
    'M-46 3 Q-14 14 23 1 M-41 18 C-2 11 9 16 23 23 Q-1 33 4 67 M-31 24 Q-1 34 -10 64 M-24 78 L21 76 M-23 84 L21 83',
  )
  const ridges = new Path2D()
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
    for (let j = 1; j < 12; j++) {
      ridges.moveTo(u + j * 3.9, v)
      ridges.arc(u, v, j * 3.9, 0, tau)
    }
  }
  function auth(age) {
    const t = age + 1.85
    const scan = smoothstep(t, 0.02, 0.62)
    const valid = scan === 1
    const ink = valid ? mint : amber
    const radius = narrow ? 109 : min(162, half * 0.31)
    const x = narrow ? 0 : -half * 0.57
    g.save()
    g.translate(x, narrow ? 233 : 320)
    dial(radius, t, scan, valid)
    g.scale(radius / 219, radius / 219)
    g.lineWidth = 3.1
    g.strokeStyle = mint
    g.stroke(palm)
    g.save()
    g.clip(palm)
    bar(-78, -103, 156, 199, '#4282c28c')
    bar(-78, -103, 156, 199 * scan, '#69dbff93')
    g.strokeStyle = '#c8f6ffb0'
    g.lineWidth = 1.42
    g.stroke(ridges)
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
    const tx = narrow ? 0 : half * 0.376
    const width = half * (narrow ? 1.86 : 1.12)
    const y = narrow ? 386 : 241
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
    bar(tx - width / 2, y + 36, width, 1.7, ink)
    bar(tx - width / 2, y + 34, width * scan * 0.18, 5, ink)
    bar(
      tx + width / 2 - width * scan * 0.18,
      y + 34,
      width * scan * 0.18,
      5,
      ink,
    )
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
      g.globalAlpha =
        smoothstep(y, 231, 264) * (0.29 + 0.71 * smoothstep(y, 231, 408))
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
    const radius = min(127, half * 0.32)
    g.save()
    g.translate(half * 0.63, 317)
    dial(radius, age, progress, green)
    text(
      round(100 * progress) + '%',
      0,
      -8,
      radius * 0.37,
      ice,
      'center',
      mono,
      radius,
    )
    text(green ? 'PASS' : group[0], 0, 34, radius * 0.24, accent)
    g.restore()
    text('HAKUJI   /   01', half * 0.63, 477, 18, blue)
  }
  function banner(age) {
    const elapsed = age - 3.4
    const open = smoothstep(elapsed, 0, 0.24)
    const accent = mint
    const radius = min(half * 0.89, 192) * (0.76 + 0.24 * open)
    g.save()
    g.translate(0, 318)
    text('SYSTEM   /   READY', 0, -216, min(24, half * 0.079), accent)
    g.save()
    g.globalAlpha = 0.75
    dial(radius, age, 1, true)
    g.restore()
    const height = min(86, radius * 0.5)
    const back = g.createLinearGradient(-half, 0, half, 0)
    back.addColorStop(0, dark + '00')
    back.addColorStop(0.18, dark + 'ef')
    back.addColorStop(0.82, dark + 'ef')
    back.addColorStop(1, dark + '00')
    bar(-half, -height, half * 2, height * 2, back)
    halo(0, -height, half * 0.78, 24, '#775eee')
    halo(0, height, half * 0.66, 26, '#4272da')
    for (const s of [-1, 1]) {
      g.save()
      g.scale(s, 1)
      g.beginPath()
      g.moveTo(0, -height)
      g.lineTo(half * 0.73 * open, -height)
      g.lineTo(half * 0.87 * open, -height - 19)
      g.lineTo(half * open, -height - 19)
      g.strokeStyle = blue
      g.lineWidth = 1.5
      g.stroke()
      bar(half * 0.92 * open, -height - 21, half * 0.08 * open, 5, lilac)
      bar(half * 0.17 * open, height, half * 0.66 * open, 2, accent)
      bar(half * 0.83 * open, height - 2, half * 0.071 * open, 5, ice)
      g.restore()
    }
    g.save()
    g.beginPath()
    g.rect(-half, -open * height, half * 2, open * 2 * height)
    g.clip()
    g.shadowColor = '#76c7ffbf'
    g.shadowBlur = 13
    text(
      'HAKUJI 01',
      0,
      -height * 0.29,
      min(91, half * 0.34),
      ice,
      'center',
      sans,
      half * 1.83,
    )
    g.shadowBlur = 0
    text('ONLINE', 0, height * 0.54, min(37, half * 0.156), accent)
    g.restore()
    for (const s of [-1, 1]) {
      g.save()
      g.translate(s * (min(121, 0.51 * half) + 36 * (1 - open)), height * 0.54)
      g.rotate((-s * PI) / 2)
      g.scale(0.72, 0.72)
      g.fillStyle = accent
      g.fill(arrow)
      g.restore()
    }
    if (elapsed < 0.4) {
      g.globalAlpha = 1 - smoothstep(elapsed, 0.11, 0.4)
      halo(0, 0, half, height, '#dbf8ff')
    }
    g.restore()
  }
  function switches(mask) {
    const slot = half * 0.5
    const size = min(32, slot * 0.217)
    text('LIMB POWER', 0, 321, min(32, slot * 0.258), blue)
    for (let i = 0; i < 4; i++) {
      const on = mask & (1 << i)
      const col = on ? mint : amber
      const x = (i - 1.5) * slot
      const radius = min(slot * 0.446, 86)
      g.save()
      g.translate(x, 200)
      halo(0, 0, radius, radius, on ? '#276cb1' : '#5d394b')
      ring(radius, 0, tau, col + '76', 1.5)
      for (let j = 0; j < 4; j++) {
        const a = (j * PI) / 2
        ring(radius * 0.92, a + 0.12, a + 1.45, col, 3)
      }
      text(limbs[i], 0, -size * 0.57, size, ice, 'center', sans, slot * 0.72)
      text(on ? 'ON' : 'STBY', 0, size * 0.66, size * 0.88, col)
      g.restore()
    }
  }
  function frame({ camera, age = 0, aspect = 1, mask = 0, mode }) {
    glass.position.copy(camera.position)
    glass.quaternion.copy(camera.quaternion)
    glass.visible =
      (mode === 'auth' && age >= -1.85) ||
      (age >= 0 && ['log', 'boot', 'switches'].includes(mode))
    if (!glass.visible) return
    // Freeze the board while waiting for manual input. The other pages use
    // the same clock as the pilot's controls, including when the game pauses.
    const tick = mode === 'switches' ? mask : Math.floor(age * 30)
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
    g.clearRect(-w / 2, 0, w, 750)
    if (mode !== 'switches') panel(age, mode)
    if (mode === 'auth') auth(age)
    else if (mode === 'log') log(age)
    else if (mode === 'switches') switches(mask)
    else banner(age)
    // Fade out at the glass boundary. Keep every pixel outside the
    // instruments transparent so turning the head reveals no flat seam.
    g.save()
    g.globalCompositeOperation = 'destination-in'
    const fade = g.createLinearGradient(0, 0, 0, 750)
    fade.addColorStop(0, '#0000')
    fade.addColorStop(0.14, '#000')
    fade.addColorStop(0.66, '#000')
    fade.addColorStop(0.8, '#0000')
    if (mode === 'auth') g.globalAlpha = smoothstep(age, -1.85, -1.7)
    bar(-w / 2, 0, w, 750, fade)
    const side = g.createLinearGradient(-w / 2, 0, w / 2, 0)
    side.addColorStop(0, '#0000')
    side.addColorStop(0.07, '#000')
    side.addColorStop(0.93, '#000')
    side.addColorStop(1, '#0000')
    g.globalAlpha = 1
    bar(-w / 2, 0, w, 750, side)
    g.restore()
    map.needsUpdate = true
  }
  function dispose() {
    scene.remove(glass)
    glass.geometry.dispose()
    glass.material.dispose()
    map.dispose()
    canvas.width = canvas.height = 1
  }
  return { frame, dispose }
}
