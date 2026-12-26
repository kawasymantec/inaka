import {
  sheet,
  line,
  oval,
  path,
  linear,
  tau,
  random,
} from '../fair/bellsInk.js'
import { porcelain, workbench, brush, paintDish } from './paintWare.js'
import { clamp, paintWork } from './paintRules.js'
import './paint.css'

// Keep the hand-off even if the player steps away to look round the kiln.
// Only finish commits the choice to the story.
const unfinished = new Map()
const { min, max, abs, hypot, cos, sin, PI } = Math
const blues = ['#153a71', '#679ac3'],
  cinnabar = '#ae3026'
let desk
function surface(motif, gold) {
  const root = document.createElement('section')
  root.className = 'painting'
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-modal', 'true')
  root.setAttribute('aria-labelledby', 'paint-title')
  root.tabIndex = -1
  root.innerHTML = `
    <div class="pt-head">
      <button data-pt="close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5l-8 7 8 7"/></svg>中断</button>
      <div><small>登り窯　絵付け</small><h2 id="paint-title">一筆のつづき</h2></div>
      <button data-pt="undo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5l-6 6 6 5M5 11h8q7 0 7 5t-7 5"/></svg>戻す</button>
    </div>
    <div class="pt-scene">
      <canvas aria-label="手前の風鈴に絵を描く" aria-describedby="paint-help"></canvas>
      <div class="pt-slip"><b></b><span></span></div>
      <small class="pt-rotate" hidden>左右に回して確かめる</small>
    </div>
    <div class="pt-read">
      <div class="pt-caption" aria-live="polite"><b></b><p></p></div>
      <div class="pt-action">
        <div id="paint-help" role="status"></div>
        <div class="pt-dishes"></div>
        <button data-pt="help"></button>
        <button data-pt="finish" hidden>筆を置く</button>
        <small class="pt-keys"></small>
      </div>
    </div>`
  const el = (sel) => root.querySelector(sel)
  el('.pt-slip b').textContent = motif
  el('.pt-slip span').textContent = gold ? '金彩' : '色絵'
  const pale = motif === '蓮'
  const colors = [blues[0], pale ? blues[1] : cinnabar]
  const names = ['呉須', pale ? '淡い青' : '朱']
  for (let i = 0; i < 2; i++) {
    const b = document.createElement('button')
    b.dataset.ink = i
    const dish = paintDish(colors[i])
    dish.setAttribute('aria-hidden', 'true')
    b.append(dish, document.createTextNode(names[i]))
    b.setAttribute('aria-pressed', 'false')
    el('.pt-dishes').append(b)
  }
  return {
    root,
    colors,
    rotate: el('.pt-rotate'),
    stage: el('.pt-scene canvas'),
    help: el('#paint-help'),
    dishes: el('.pt-dishes'),
    keys: el('.pt-keys'),
    speaker: el('.pt-caption b'),
    caption: el('.pt-caption p'),
    undo: el('[data-pt=undo]'),
    hold: el('[data-pt=help]'),
    done: el('[data-pt=finish]'),
  }
}
function translate(c, x, y, a, k, render) {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.scale(k, k)
  render()
  c.restore()
}
function drawBrush(c, tool, x, y, a, k) {
  translate(c, x + 2, y + 3, a, k, () => {
    const shade = linear(
      c,
      0,
      -11,
      0,
      11,
      [0, '#150d0a00'],
      [0.5, '#19090443'],
      [1, '#160c0900'],
    )
    path(c, 'M0 0L211 -23V18Z', shade)
  })
  translate(c, x, y, a, k, () => c.drawImage(tool, -4, -18, 238, 36))
}
function curve(c, route, start = 0, end = route.length - 1) {
  c.beginPath()
  for (let i = start; i <= end; i++) c.lineTo(...route[i])
}
function stroke(c, task, end) {
  const r = task.route
  if (end < 1) return
  c.save()
  curve(c, r, 0, end)
  c.strokeStyle = task.kind === 'gold' ? '#d79d35' : '#153867'
  c.lineWidth = task.kind === 'gold' ? 4.35 : 1.64
  c.lineJoin = c.lineCap = 'round'
  c.stroke()
  for (let j = 1; j <= end; j += 2) {
    const [x, y] = r[j]
    oval(c, x, y, 0.68 + 0.48 * abs(sin(j * 0.15)), 0.78, '#15387751')
  }
  c.restore()
}
function stillLife(c, w, brushes) {
  const rand = random(1283)
  // The turned cedar stand and its thin rim of raw wood.
  for (let i = 0; i < 16; i++)
    oval(c, 1 + i * 0.87, 195 + i * 0.43, 109 + i, 12 + i * 0.8, '#180d0910')
  oval(c, 0, 195, 106, 18, '#311a0e')
  oval(c, 0, 193, 106, 17, '#98613e')
  oval(c, 0, 191, 106, 18, '#c59b6e')
  oval(c, 0, 191, 103, 16, '#31241f')
  oval(c, 0, 191, 100, 15, '#4c3325')
  oval(c, 0, 192, 98, 13, '#221914')
  for (let i = 0; i < 115; i++) {
    const t = rand() * PI
    oval(c, 105 * cos(t), 193 + 17 * sin(t), 0.56, 0.21, '#1e0f0c70')
  }
  // The spare brush lies in the shadow of the glazing bowl.
  if (w > 167) {
    drawBrush(c, brushes[0], -126, 152, -1.76, 0.99)
    drawBrush(c, brushes[1], -155, 138, -1.62, 0.73)
    for (let j = 0; j < 81; j++) {
      const x = -140 + rand() * 34,
        y = 135 + rand() * 29
      oval(
        c,
        x,
        y,
        0.18 + rand() ** 5 * 1.46,
        0.39 + rand() ** 5 * 1.55,
        '#1216276e',
      )
    }
  }
  if (w > 174) {
    const cx = min(w - 48, 171),
      cy = 36
    for (let i = 0; i < 8; i++)
      oval(c, cx + 3, cy + 10, 36 + i, 34 + i, '#1b0d0b16')
    c.drawImage(paintDish(blues[0]), cx - 45, cy - 45, 90, 90)
  }
}
function studio(ui, work, motif, gold) {
  const canvas = ui.stage,
    c = canvas.getContext('2d')
  let w, h, k, x0, y0, mat
  const brushes = [brush(true), brush(false)]
  const { layers, turn } = porcelain(motif, gold, innerWidth > 980 ? 4 : 3)
  const magnifier = sheet(172, 172, 1)
  function loupe() {
    const [x, y] = work.cursor
    const radius = min(46, max(31, w * 0.108)) / k
    const px = clamp(x, -w / (2 * k) + radius + 2, w / (2 * k) - radius - 2)
    const py = max(-y0 / k + radius + 1, y - 2.33 * radius)
    const transform = c.getTransform()
    const scale = transform.a
    const side = radius * scale * 1.35
    magnifier.clearRect(0, 0, 172, 172)
    magnifier.drawImage(
      canvas,
      x * scale + transform.e - side * 0.5,
      y * scale + transform.f - side * 0.5,
      side,
      side,
      0,
      0,
      172,
      172,
    )
    c.save()
    c.beginPath()
    c.arc(px, py, radius, 0, tau)
    c.fillStyle = '#daceb1'
    c.fill()
    c.lineWidth = 3 / k
    c.strokeStyle = '#4c3927'
    c.stroke()
    c.lineWidth = 2 / k
    c.strokeStyle = '#ffedb2'
    c.stroke()
    c.clip()
    c.drawImage(
      magnifier.canvas,
      px - radius,
      py - radius,
      2 * radius,
      2 * radius,
    )
    c.restore()
  }
  const drawLayer = (i) => c.drawImage(layers[i], -104, 0, 208, 212)
  function resize() {
    const r = canvas.getBoundingClientRect(),
      d = min(2, devicePixelRatio || 1)
    if (w === r.width && h === r.height && mat) return
    w = r.width
    h = r.height
    if (w < 1 || h < 1) return
    k = min(w / 248, h / 257)
    x0 = w / 2
    y0 = (h - 212 * k) * 0.5
    canvas.width = Math.ceil(w * d)
    canvas.height = Math.ceil(h * d)
    c.setTransform(d * k, 0, 0, d * k, x0 * d, y0 * d)
    mat = sheet(canvas.width, canvas.height, 1)
    mat.setTransform(c.getTransform())
    stillLife(mat, w / (2 * k), brushes)
  }
  function fromPage(x, y) {
    resize()
    const b = canvas.getBoundingClientRect()
    return [(x - b.left - x0) / k, (y - b.top - y0) / k]
  }
  function base() {
    c.save()
    c.resetTransform()
    c.clearRect(0, 0, c.canvas.width, c.canvas.height)
    c.drawImage(mat.canvas, 0, 0)
    c.restore()
    const r = work.task
    let i = min(4, max(0, work.step - 1))
    drawLayer(i)
    if (work.step === 1)
      stroke(c, work.steps[0], work.steps[0].route.length - 1)
    if (r.route) {
      if (r.kind === 'gold') {
        c.save()
        const [x] = work.cursor
        c.beginPath()
        c.rect(-110, 0, x + 110, 212)
        c.clip()
        drawLayer(4)
        c.restore()
      } else stroke(c, r, work.progress)
    }
    if (r.kind === 'wash' && work.hold > 0) {
      c.save()
      c.globalAlpha = min(1, work.hold * 1.43)
      c.beginPath()
      c.arc(...r.point, 17 + 225 * work.hold, 0, tau)
      c.clip()
      drawLayer(i + 1)
      c.restore()
    }
    oval(c, 0, 1.95, 11, 2.17, '#e0e5d7')
    oval(c, 0, 1.4, 4.6, 1.14, '#423e35')
    oval(c, 0, 2.12, 4, 0.33, '#fffbed')
  }
  function guide(t, drawing, first) {
    const p = work.task
    const [x, y] = work.cursor
    const selected = p.kind === 'wash',
      gold = p.kind === 'gold'
    if (p.route) {
      curve(c, p.route, work.progress)
      c.strokeStyle = '#525d6373'
      c.lineWidth = 1.42
      c.setLineDash([2, 2.61])
      c.lineCap = 'round'
      c.stroke()
      c.setLineDash([])
      const end = p.route.at(-1)
      oval(c, ...end, 3, 3, '#faf4d5')
      oval(c, ...end, 2, 2, '#b3793b')
      const at = min(work.progress + 13, p.route.length - 1),
        a = p.route[at - 2],
        b = p.route[at]
      translate(c, ...b, Math.atan2(b[1] - a[1], b[0] - a[0]), 1, () =>
        line(c, 'M-3 -2.2L0 0L-3 2.2', '#90612a', 1.31),
      )
    }
    const ring = (r, f, color, width, offset = 0) => {
      c.beginPath()
      c.arc(x, y, r, tau * (offset - 0.25), tau * (offset - 0.25 + f))
      c.lineWidth = width
      c.strokeStyle = color
      c.stroke()
    }
    const pulse = 1.28 + sin(t * 4)
    if (selected) {
      ring(14, 1, '#fffbedb0', 5)
      ring(14, 1, '#163444bb', 3.6)
      ring(14, work.misses >= 2 ? 0.44 : 0.3, '#f6ce67', 3.25, 0.56)
      ring(14, work.hold, work.over ? '#cc4b3c' : '#78d7d1', 1.54)
      const a = work.hold * tau - PI * 0.5
      oval(c, x + 14 * cos(a), y + 14 * sin(a), 2.83, 2.83, '#19202d')
      oval(c, x + 14 * cos(a), y + 14 * sin(a), 1.8, 1.8, '#fff7cf')
    } else {
      ring(6 + pulse * 0.46, 1, '#fffbedb6', 2.04)
      ring(6 + pulse * 0.46, 1, '#875d22', 0.98)
    }
    oval(c, x, y, 3.1, 3.1, '#ffffed')
    oval(
      c,
      x,
      y,
      2.25,
      2.25,
      selected
        ? ui.colors[work.selected] || '#8a7762'
        : gold
          ? '#d1a050'
          : blues[0],
    )
    const tool = brushes[selected && work.selected === 1 ? 1 : 0]
    if (first) {
      // Kiyoshi lets the brush settle. The child picks it up on the other
      // side of the bench. A touch takes it over immediately.
      const tremor =
        (1 - clamp((t - 0.55) / 0.34)) * (sin(36 * t) + sin(51 * t) * 0.38)
      const lift = clamp((t - 0.87) / 0.51)
      c.save()
      c.globalAlpha = 1 - lift
      drawBrush(
        c,
        tool,
        x + tremor - 22 * lift,
        y + 0.44 * tremor - 11 * lift,
        2.708 + 0.012 * tremor,
        0.92,
      )
      c.restore()
      c.save()
      c.globalAlpha = clamp((t - 1.08) / 0.62)
      drawBrush(
        c,
        tool,
        x + 1 + 15 * (1 - c.globalAlpha),
        y + 0.35 + 8 * (1 - c.globalAlpha),
        0.58,
        0.9,
      )
      c.restore()
    } else
      drawBrush(
        c,
        tool,
        x + (drawing ? 0 : 1),
        y + (drawing ? 0 : 0.35),
        drawing ? 0.63 : 0.58,
        0.9,
      )
  }
  function draw(t, drawing, zoom) {
    resize()
    if (!mat) return
    base()
    if (work.task.kind !== 'done') {
      guide(t, drawing, !drawing && t > 0 && t < 1.7 && !work.canUndo)
      if (zoom) loupe()
    }
  }
  return {
    resize,
    fromPage,
    draw,
    turn,
    get scale() {
      return k
    },
  }
}

export function openPainting({
  motif = '楓',
  gold = false,
  close,
  finish,
  sound = {},
}) {
  const id = motif + Number(gold)
  const memory = unfinished.get(id)
  const work = paintWork(motif, gold, memory)
  const ui = surface(motif, gold),
    { root, stage, hold } = ui
  const controller = new AbortController()
  const listen = (node, key, fn, capture = false) =>
    node.addEventListener(key, fn, { signal: controller.signal, capture })
  const previous = document.activeElement
  let spin = 0,
    pointer = null,
    assist = 0,
    disposed = false,
    frame,
    lastTick = 0,
    drawable = 0,
    playback = 0,
    started = 0
  let note = '',
    noteUntil = 0
  const say = (str, duration = 2.9) => {
    note = str
    noteUntil = playback + duration
  }
  const quiet = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const hit = (hz, d = 0.09, v = 0.08) => sound.hit?.(hz, d, v)
  const cue = () => {
    sound.unlock?.()
    hit(1620, 0.096, 0.097)
  }
  desk ??= workbench().toDataURL('image/jpeg', 0.922)
  root.style.backgroundImage =
    'linear-gradient(#170e0ab8, transparent 29%, #100a0542 69%, #0d0706ac),url(' +
    desk +
    ')'
  document.body.append(root)
  root.focus({ preventScroll: true })
  let scene
  try {
    scene = studio(ui, work, motif, gold)
  } catch (error) {
    dispose()
    throw error
  }
  function resize() {
    cancel()
    scene.resize()
    scene.draw(quiet ? 0 : playback, false)
  }
  function dispose() {
    if (disposed) return
    disposed = true
    cancelAnimationFrame(frame)
    controller.abort()
    root.remove()
    if (previous?.isConnected) previous.focus({ preventScroll: true })
  }
  function leave(done) {
    if (disposed) return
    if (done) {
      if (work.task.kind !== 'done' || ui.done.disabled) return
      unfinished.delete(id)
      cue()
    } else unfinished.set(id, work.snapshot())
    dispose()
    if (done) finish()
    else close()
  }
  function write(node, text) {
    if (node.textContent !== text) node.textContent = text
  }
  function show() {
    const task = work.task
    const wash = task.kind === 'wash',
      done = task.kind === 'done'
    root.dataset.paint = task.kind
    root.dataset.step = work.step
    ui.undo.disabled = !work.canUndo
    ui.rotate.hidden = !done
    ui.speaker.textContent = task.name
    ui.caption.textContent = task.words
    ui.done.hidden = !done
    ui.done.disabled = done
    ui.dishes.hidden = !wash
    hold.hidden = wash || done
    hold.textContent = '手を添える'
    ui.keys.textContent = done
      ? '← → で回す　Enter で仕上げる'
      : wash
        ? '1・2 で色を選び、Space を長押し'
        : 'Space 長押しで手を添える'
    ui.dishes
      .querySelectorAll('button')
      .forEach((b, i) =>
        b.setAttribute('aria-pressed', String(i === work.selected)),
      )
    started = playback
    hint()
  }
  function hint() {
    const task = work.task
    if (task.kind === 'done') {
      const reply = playback - started > 0.92
      write(ui.help, reply ? '清　「そいで、よか。」' : '')
      if (reply) ui.done.disabled = false
      return
    }
    let text
    if (task.kind === 'wash') {
      text =
        work.hold > 0
          ? work.ready
            ? 'いま、筆を離そう'
            : work.over
              ? 'にじみすぎたら、もう一度。'
              : 'そのまま、黄色の所まで'
          : work.selected === task.ink
            ? '器の丸を長押し。黄色の所で離す'
            : 'どちらの絵の具を使う？'
    } else
      text = pointer?.guided
        ? 'そのまま、筆を進めよう'
        : '丸から点線をなぞるか、「手を添える」を長押し。'
    if (work.hold === 0 && !pointer && noteUntil > playback) text = note
    write(ui.help, task.title + '　' + text)
  }
  function next() {
    pointer = null
    assist = 0
    noteUntil = 0
    if (work.task.kind === 'done') hit(1830, 0.45, 0.115)
    else hit(820, 0.18, 0.12)
    show()
    root.focus({ preventScroll: true })
  }
  function cancel() {
    pointer = null
    assist = 0
    work.lift()
  }
  function begin(id, type, p, offset = 0) {
    const task = work.task
    const guided = type === 'guide'
    if (pointer) return
    if (task.kind === 'done') {
      if (!guided) pointer = { id, p, spin }
      return
    }
    sound.unlock?.()
    if (task.kind === 'wash' && task.ink !== work.selected) {
      say('まず、絵の具の小皿を選ぼう。')
      return
    }
    if (!guided) {
      const [x, y] = work.cursor
      if (hypot(x - p[0], y - p[1]) > max(15, 26 / scene.scale)) {
        say(
          task.route ? '細筆の先の丸から、続けよう。' : '丸い印に筆を置こう。',
        )
        return
      }
    }
    pointer = {
      id,
      guided,
      p,
      dx: guided ? 0 : work.cursor[0] - p[0],
      dy: guided ? 0 : work.cursor[1] - p[1],
      offset: !guided && offset,
    }
    noteUntil = 0
    hit(540, 0.122, 0.056)
    hint()
  }
  function move(e) {
    if (pointer?.id !== e.pointerId || pointer.guided) return
    if (work.task.kind === 'done') {
      spin =
        pointer.spin +
        (pointer.p[0] - scene.fromPage(e.clientX, e.clientY)[0]) * 0.012
      scene.turn(spin)
      return
    }
    if (!work.task.route) return
    const A = pointer.p,
      B = scene.fromPage(e.clientX, e.clientY)
    const [u, v] = [B[0] - A[0], B[1] - A[1]]
    const n = Math.ceil(hypot(u, v) / 1.3)
    for (let j = 1; j <= n; j++) {
      const r = work.trace(
        A[0] + (u * j) / n + pointer.dx,
        A[1] + (v * j) / n + pointer.dy,
        max(8, 15 / scene.scale),
      )
      if (r === 'outside') {
        say('筆を上げて、丸い印から続けよう。')
        cancel()
        return
      }
      if (r === 'next') {
        next()
        return
      }
    }
    pointer.p = B
    if (work.canUndo) ui.undo.disabled = false
  }
  function end(id) {
    if (pointer?.id !== id) return
    const status = work.release()
    cancel()
    if (status === 'next') next()
    else if (status === 'early') say('もう少しゆっくり。黄色に入るまで待とう。')
    else if (status === 'late') say('もう少し早く、黄色の所で離そう。')
    else if (work.task.route) say('いまの丸から、また続けられるよ。')
    hint()
  }
  function option(i) {
    if (pointer || work.task.kind !== 'wash') return
    const result = work.choose(i)
    cue()
    if (result === 'wrong') say('ハルの言葉を聞いて、もう一方の色を。')
    else noteUntil = 0
    show()
  }
  function undo() {
    if (!work.canUndo) return
    cancel()
    if (spin) {
      spin = 0
      scene.turn(0)
    }
    work.undo()
    noteUntil = 0
    cue()
    show()
  }
  for (const node of [stage, hold]) {
    listen(node, 'pointerdown', (e) => {
      if (e.button || pointer) return
      e.preventDefault()
      node.setPointerCapture(e.pointerId)
      begin(
        e.pointerId,
        node === stage ? 'free' : 'guide',
        scene.fromPage(e.clientX, e.clientY),
        e.pointerType === 'touch' ? 1 : 0,
      )
    })
    listen(node, 'pointermove', move)
    listen(node, 'pointerup', (e) => end(e.pointerId))
    for (const type of ['pointercancel', 'lostpointercapture'])
      listen(node, type, (e) => {
        if (e.pointerId === pointer?.id) cancel()
      })
  }
  listen(root, 'click', (e) => {
    const b = e.target.closest('button')
    if (!b) return
    const action = b.dataset.pt
    if (action === 'close') return leave(false)
    if (action === 'finish') return leave(true)
    if (action === 'undo') undo()
    else if (b.dataset.ink !== undefined) option(Number(b.dataset.ink))
    root.focus({ preventScroll: true })
  })
  listen(root, 'contextmenu', (e) => e.preventDefault())
  listen(
    window,
    'keydown',
    (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.code === 'Tab') return
      if (e.code === 'Enter' && e.target.tagName === 'BUTTON') return
      e.stopImmediatePropagation()
      e.preventDefault()
      if (e.repeat) return
      if (e.code === 'Escape') leave(false)
      else if (e.code === 'Backspace' || e.code === 'KeyU') undo()
      else if (e.code === 'Digit1' || e.code === 'Digit2')
        option(Number(e.code.at(-1)) - 1)
      else if (e.code === 'Space') begin('keyboard', 'guide')
      else if (e.code === 'Enter' && work.task.kind === 'done') leave(true)
      else if (
        (e.code === 'ArrowRight' || e.code === 'ArrowLeft') &&
        work.task.kind === 'done'
      ) {
        spin += e.code === 'ArrowRight' ? -0.289 : 0.289
        scene.turn(spin)
      }
    },
    true,
  )
  listen(
    window,
    'keyup',
    (e) => {
      if (e.code === 'Space') end('keyboard')
    },
    true,
  )
  listen(window, 'resize', resize)
  listen(window, 'blur', cancel)
  listen(document, 'visibilitychange', () => {
    lastTick = 0
    cancel()
  })
  function tick(now) {
    if (disposed) return
    const dt = lastTick ? clamp((now - lastTick) / 1000, 0, 0.092) : 0
    lastTick = now
    playback += dt
    if (pointer) {
      if (work.task.kind === 'wash') work.press(dt)
      else if (pointer.guided) {
        assist += dt * 31
        if (assist >= 1) {
          if (work.guide(assist) === 'next') next()
          else {
            assist %= 1
            ui.undo.disabled = !work.canUndo
          }
        }
      }
    }
    hint()
    if (pointer || now >= drawable) {
      scene.draw(quiet ? 0 : playback, !!pointer, pointer?.offset)
      drawable = now + (quiet ? 116 : 60)
    }
    frame = requestAnimationFrame(tick)
  }
  if (memory) say('途中から、筆を継ごう。')
  show()
  resize()
  frame = requestAnimationFrame(tick)
  return { dispose }
}
