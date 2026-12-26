import {
  forms,
  circle,
  leaf,
  blossom,
  wave,
  vine,
  width,
  row,
  turntable,
} from './shops/porcelainStudio.js'
const pi = Math.PI
import './workshop.css'

const storeKey = 'inaka-porcelain-v1'
const glazes = [
  {
    name: '白磁',
    body: '#f6f5ee',
    light: '#fdfefc',
    line: '#193e72',
    wash: '#5b83ab',
    petal: '#c9492e',
    heart: '#872014',
    trim: '#af7939',
  },
  {
    name: '青磁',
    body: '#94c6b5',
    light: '#d6e7ca',
    line: '#16434c',
    wash: '#327168',
    petal: '#fff0cd',
    heart: '#dd742e',
    trim: '#8a5a28',
  },
  {
    name: '瑠璃釉',
    body: '#16396e',
    light: '#496e9e',
    line: '#f6f3e0',
    wash: '#91b2d4',
    petal: '#df9e34',
    heart: '#ae3916',
    trim: '#f5c365',
  },
]
const motifs = [{ name: '牡丹唐草' }, { name: '青海波' }, { name: '菊花文' }]
const options = [forms, glazes, motifs]
let active = false
export function openWorkshop(floor, close) {
  if (active) return
  active = true
  try {
    start(floor, close)
  } catch (error) {
    active = false
    close()
    throw error
  }
}

function read() {
  try {
    const selected = JSON.parse(localStorage.getItem(storeKey))
    if (
      Array.isArray(selected) &&
      selected.length === 3 &&
      selected.every((n, i) => Number.isInteger(n) && options[i][n])
    )
      return selected
  } catch {}
}
function paint(c, state) {
  const [shape, tone, kind] = state,
    p = glazes[tone]
  c.fillStyle = p.body
  c.fillRect(0, 0, width, row * 2)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  const top = shape === 2 ? 0.307 : 0.102,
    base = shape === 2 ? 0.864 : 0.829
  const y0 = row * top,
    y1 = row * base
  const fade = c.createLinearGradient(0, 0, 0, row)
  fade.addColorStop(0, p.light)
  fade.addColorStop(0.051, p.body)
  fade.addColorStop(0.82, p.body)
  fade.addColorStop(1, p.wash)
  c.globalAlpha = 0.27
  c.fillStyle = fade
  c.fillRect(0, 0, width, row)
  c.globalAlpha = 1
  c.save()
  c.beginPath()
  c.rect(0, y0, width, y1 - y0)
  c.clip()
  if (kind === 1) {
    const r = width / (shape === 0 ? 32 : 22)
    for (let i = 0; i < 10; i++)
      for (let j = -1; j <= width / (2 * r) + 1; j++)
        wave(c, p, r * (2 * j + (i % 2)), y0 + (i * (y1 - y0)) / 8, r * 1.049)
  } else {
    const n = shape === 0 ? 8 : 5
    for (let i = -1; i <= n; i++) {
      c.save()
      c.translate(((i + 0.5) * width) / n, (y0 + y1) * 0.5)
      c.scale(width / n / 200, (y1 - y0) / 126)
      vine(c, p, kind)
      c.restore()
    }
  }
  c.restore()
  for (let [y, h, color] of [
    [0.014, 7, p.trim],
    [0.047, 4, p.line],
    [top - 0.031, 6, p.line],
    [top - 0.014, 2, p.wash],
    [base + 0.017, 3, p.line],
    [base + 0.034, 8, p.line],
    [0.926, 8, p.trim],
    [0.979, 3, p.line],
  ]) {
    c.fillStyle = color
    c.fillRect(0, row * y, width, h)
  }
  if (shape === 2) {
    for (let i = 0; i < 24; i++) {
      const x = ((i + 0.5) * width) / 24
      c.save()
      c.translate(x, row * 0.194)
      c.scale(1.57, 1.77)
      leaf(c, p, 0, 28, -1.25, 1.4)
      circle(c, -11, -19, 2.32, p.trim)
      c.restore()
    }
  }
  c.fillStyle = '#c7b49b'
  c.fillRect(0, row - 5, width, 5)
  // Radial UVs on the inside keep the round medallion and lip lines intact
  // as the sides taper into the well.
  c.save()
  c.translate(row * 0.5, row * 1.5)
  const radius = row * 0.5 - 6
  c.beginPath()
  c.arc(0, 0, radius, 0, pi * 2)
  c.clip()
  if (shape !== 0) {
    for (let [s, color] of [
      [0.971, p.trim],
      [0.947, p.line],
      [0.932, p.wash],
    ]) {
      c.lineWidth = 3
      c.strokeStyle = color
      c.beginPath()
      c.arc(0, 0, s * radius, 0, 2 * pi)
      c.stroke()
    }
    blossom(c, p, kind === 1 ? 2 : kind, 0, 0, shape === 1 ? 48 : 24)
  } else {
    if (kind === 1) {
      for (let i = 0; i < 13; i++)
        for (let k = 0; k < 7; k++)
          wave(c, p, -392 + (k * 2 + (i % 2)) * 67, -376 + i * 68, 67)
      circle(c, 0, 0, radius * 0.426, p.body)
    } else {
      for (let i = 0; i < 9; i++) {
        c.rotate((2 * pi) / 9)
        c.save()
        c.translate(0, -274)
        c.scale(0.9, 1.15)
        vine(c, p, kind)
        c.restore()
      }
    }
    for (let [s, l, t] of [
      [0.985, 4, p.trim],
      [0.954, 7, p.line],
      [0.921, 2, p.line],
      [0.487, 4, p.line],
      [0.462, 2, p.trim],
    ]) {
      c.beginPath()
      c.arc(0, 0, radius * s, 0, 2 * pi)
      c.strokeStyle = t
      c.lineWidth = l
      c.stroke()
    }
    if (kind === 1) circle(c, 0, 0, radius * 0.48, p.body)
    blossom(c, p, kind === 1 ? 2 : kind, -5, 0, kind === 0 ? 112 : 136, 0.29)
  }
  c.restore()
  // A small summer seal on the base, visible when turned over.
  c.save()
  c.translate(1.5 * row, 1.5 * row)
  c.rotate(0.066)
  c.lineWidth = 10
  c.strokeStyle = p.line
  c.strokeRect(-95, -95, 190, 190)
  c.fillStyle = p.line
  c.font = 'bold 158px "Noto Serif CJK JP",serif'
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  c.fillText('夏', 0, -1)
  c.restore()
}

const icon = {
  undo: '<path d="M3 4v6h6M4 10a9 9 0 1 1 1 8"/>',
  close: '<path d="M5 5l14 14M5 19 19 5"/>',
  hand: '<path d="M5 7c0 12 14 12 14 0H5zm4 10v2h6v-2M2 13v6m-2-4 2-2 2 2m18-2v6m-2-4 2-2 2 2"/>',
  book: '<path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1zm0 0v14"/>',
  mark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  check: '<path d="M3 12l6 6L21 5"/>',
  zoom: '<circle cx="10" cy="10" r="7"/><path d="M15.3 15.3l6 6M10 7v6m-3-3h6"/>',
  spin: '<path d="M7 7c-3 1-5 3-5 5 0 3 4 5 10 5s10-2 10-5c0-2-2-4-5-5m-3 6-4 4 4 4"/>',
}
const symbol = (key) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24">' + icon[key] + '</svg>'
function controls() {
  const root = document.createElement('div')
  root.id = 'workshop'
  root.tabIndex = -1
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-modal', 'true')
  root.setAttribute('aria-labelledby', 'workshop-name')
  const rows = options
    .map(
      (choices, i) =>
        '<div class="wk-line"><div class="wk-label"><span>' +
        ['器の形', '釉薬', '上絵'][i] +
        '</span><kbd>' +
        (i + 1) +
        '</kbd></div><div class="wk-options">' +
        choices
          .map(
            ({ name }, j) =>
              '<button type="button" data-part="' +
              i +
              '" data-choice="' +
              j +
              '"><canvas aria-hidden="true" width="128" height="128"></canvas>' +
              name +
              '</button>',
          )
          .join('') +
        '</div></div>',
    )
    .join('')
  root.innerHTML =
    '<div class="wk-stage">' +
    '<div class="wk-mark"><small>大川内山　窯元通り</small><div id="workshop-name">絵付け体験 <i>秘<br>窯</i></div></div>' +
    '<button id="workshop-close" aria-label="店内へ戻る" title="店内へ戻る（Esc）">' +
    symbol('close') +
    '<span>店内へ戻る</span><kbd>Esc</kbd></button>' +
    '<div class="wk-tools">' +
    '<div class="wk-caption"><span id="workshop-art"></span><small id="workshop-scale"></small></div>' +
    '<div class="wk-actions"><button id="workshop-hold" title="手に取る（H）"></button>' +
    '<button id="workshop-zoom" aria-label="拡大" title="拡大（＋）">' +
    symbol('zoom') +
    '</button></div></div>' +
    '<div class="wk-tip">' +
    symbol('spin') +
    '<span>ドラッグ<span class="wk-desktop">・矢印キー</span>で回す</span></div>' +
    '</div><div class="wk-sheet">' +
    rows +
    '<div class="wk-footer"><div class="wk-note" role="status" aria-live="polite"></div>' +
    '<div class="wk-record"><button id="workshop-recall">' +
    symbol('book') +
    '記録を見る</button>' +
    '<button id="workshop-save"></button></div></div></div>'
  return root
}
function sample(canvas, part, index, tone) {
  const ctx = canvas.getContext('2d'),
    p = glazes[part === 1 ? index : tone]
  ctx.clearRect(0, 0, 128, 128)
  ctx.save()
  if (part === 0) {
    const f = forms[index],
      k = Math.min(94 / (2 * f.radius), 94 / f.height)
    ctx.translate(64, 64 + f.height * k * 0.5)
    ctx.scale(k, -k)
    for (let sign of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(0, 0)
      for (let i = 0; i <= f.lip; i++)
        ctx.lineTo(sign * f.profile[i][0], f.profile[i][1])
      ctx.lineTo(0, f.height)
      ctx.fillStyle = '#244666'
      ctx.fill()
    }
    ctx.fillStyle = '#e9e7dc'
    ctx.beginPath()
    ctx.ellipse(0, f.height - 0.14, f.diameter * 0.435, 2.63 / k, 0, 0, 2 * pi)
    ctx.fill()
  } else {
    const g = ctx.createRadialGradient(44, 38, 8, 70, 69, 57)
    g.addColorStop(0, p.light)
    g.addColorStop(0.57, p.body)
    g.addColorStop(1, p.wash)
    circle(ctx, 64, 64, 54, g)
    ctx.clip()
    if (part === 2) {
      if (index === 1)
        for (let j = 0; j < 6; j++)
          for (let i = 0; i < 4; i++)
            wave(ctx, p, (i * 2 + (j % 2)) * 24, 28 + j * 22, 24)
      else blossom(ctx, p, index, 64, 64, 49)
    }
    ctx.fillStyle = '#ffffff8f'
    ctx.beginPath()
    ctx.ellipse(40, 29, 17.7, 5, -0.51, 0, pi * 2)
    ctx.fill()
  }
  ctx.restore()
}
function start(floor, close) {
  const root = controls(),
    find = (s) => root.querySelector(s)
  const stage = find('.wk-stage'),
    save = find('#workshop-save'),
    recall = find('#workshop-recall'),
    hold = find('#workshop-hold'),
    zoomButton = find('#workshop-zoom')
  const note = find('.wk-note'),
    all = [...root.querySelectorAll('[data-part]')]
  let record = read(),
    state = record?.slice() ?? [0, 0, 0]
  const initial = -0.31 + 0.02 * Math.round(Math.abs(floor?.x || 0) % 6)
  let raised = false,
    scale = 1
  const { on, inspect, setZoom, set, finish } = turntable({
    root,
    stage,
    initial,
    painter: paint,
    change: syncButtons,
    shortcut,
    close() {
      active = false
      close()
    },
  })
  function syncButtons(held, magnify) {
    raised = held
    scale = magnify
    hold.innerHTML =
      symbol(held ? 'undo' : 'hand') + (held ? '台に戻す' : '手に取る')
    hold.title = (held ? '台に戻す' : '手に取る') + '（H）'
    hold.setAttribute('aria-pressed', held)
    const enlarged = magnify > 1.04
    zoomButton.setAttribute('aria-pressed', enlarged)
    zoomButton.setAttribute('aria-label', enlarged ? '縮小' : '拡大')
    zoomButton.title = enlarged ? '縮小（−）' : '拡大（＋）'
  }
  function shortcut(code) {
    if (code === 'KeyH' || code === 'Space') hold.click()
    if (code === 'Enter') save.click()
    if (/^Digit[123]$/.test(code)) {
      const i = Number(code.slice(-1)) - 1
      choose(i, (state[i] + 1) % options[i].length)
    }
  }
  function refresh(message = '') {
    for (const choice of all) {
      const i = Number(choice.dataset.part),
        j = Number(choice.dataset.choice)
      choice.setAttribute('aria-pressed', state[i] === j)
      sample(choice.firstElementChild, i, j, state[1])
    }
    const f = forms[state[0]]
    find('#workshop-art').textContent = motifs[state[2]].name + '　' + f.name
    find('#workshop-scale').textContent =
      '口径 ' +
      f.diameter.toFixed(1) +
      ' cm　高さ ' +
      f.height.toFixed(1) +
      ' cm'
    const same = record?.every((n, i) => n === state[i])
    recall.disabled = !record || same
    save.disabled = Boolean(same)
    save.innerHTML =
      symbol(same ? 'check' : 'mark') +
      (same ? '記録済み' : record ? '記録を更新' : '作品を記録')
    note.textContent =
      message ||
      (same
        ? 'この端末に記録した作品です'
        : record
          ? '更新すると、前の作品が入れ替わります'
          : 'この端末に作品を１点残せます')
    set(state[0], state)
  }
  function choose(i, j) {
    if (state[i] === j) return
    state[i] = j
    if (i === 0) inspect(false)
    refresh()
  }
  function write() {
    try {
      localStorage.setItem(storeKey, JSON.stringify(state))
      record = state.slice()
      refresh('作品を記録しました。ほかの窯元でも見られます')
    } catch {
      note.textContent =
        '記録できませんでした。ブラウザの保存設定をご確認ください'
    }
  }
  on(find('#workshop-close'), 'click', finish)
  for (let el of all)
    on(el, 'click', () => choose(+el.dataset.part, +el.dataset.choice))
  on(save, 'click', write)
  on(recall, 'click', () => {
    state = record.slice()
    inspect(true)
    refresh('記録した作品を手に取りました')
  })
  on(hold, 'click', () => inspect(!raised))
  on(zoomButton, 'click', () => setZoom(scale > 1.04 ? 1 : 1.39))
  refresh()
}
