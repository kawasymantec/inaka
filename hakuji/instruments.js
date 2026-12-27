// Instrument faces are printed on the actual dials, not screen-space buttons.
import * as T from 'three'
const tau = Math.PI * 2
export function canvas(w, h, draw) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  const ctx = el.getContext('2d')
  draw?.(ctx, w, h)
  const t = new T.CanvasTexture(el)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
export function gauge(unit = 'V') {
  return canvas(384, 384, (g) => {
    const gradient = g.createRadialGradient(184, 218, 50, 192, 192, 200)
    gradient.addColorStop(0, '#ffe4a8')
    gradient.addColorStop(0.75, '#edc782')
    gradient.addColorStop(1, '#573d25')
    g.fillStyle = gradient
    g.fillRect(0, 0, 384, 384)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.translate(192, 240)
    for (let i = 0; i <= 40; i++) {
      const a = 1.04 * (i / 20 - 1)
      g.save()
      g.rotate(a)
      g.fillStyle = i > 34 ? '#d73b12' : '#221e12'
      g.fillRect(-2, -195, 4, i % 5 === 0 ? 27 : 12)
      g.restore()
      if (i % 10 === 0) {
        g.font = '600 31px Arial'
        g.fillText(i * 2.5, 141 * Math.sin(a), -141 * Math.cos(a))
      }
    }
    g.fillStyle = '#473621'
    g.font = '700 42px Georgia'
    g.fillText(unit, 0, -61)
    g.font = 'bold 18px sans-serif'
    g.fillText('IMARI · 01', 0, 66)
  })
}
export function plaque(text, ink = '#efdaa9', fill = '#13202a', size = 54) {
  return canvas(512, 96, (g, w, h) => {
    g.fillStyle = fill
    g.fillRect(0, 0, w, h)
    g.fillStyle = ink
    g.font = 'bold ' + size + 'px "Noto Sans CJK JP","Yu Gothic",sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(text, w / 2, h * 0.49, w * 0.93)
  })
}
export function crt() {
  const map = canvas(1024, 512)
  const g = map.image.getContext('2d')
  const grid = canvas(1024, 512, (a, w, h) => {
    const bg = a.createRadialGradient(495, 270, 72, 510, 260, 534)
    bg.addColorStop(0, '#114b60')
    bg.addColorStop(1, '#061425')
    a.fillStyle = bg
    a.fillRect(0, 0, w, h)
    a.strokeStyle = '#85edde23'
    a.lineWidth = 1.5
    a.beginPath()
    for (let x = 0; x < w; x += 32) {
      a.moveTo(x, 0)
      a.lineTo(x, h)
    }
    for (let y = 0; y < h; y += 32) {
      a.moveTo(0, y)
      a.lineTo(w, y)
    }
    a.stroke()
    a.fillStyle = '#03081223'
    for (let i = 0; i < h; i += 4) a.fillRect(0, i, w, 2)
  })
  const border = (x, y, w, h, stroke) => {
    g.strokeStyle = stroke
    g.lineWidth = 2
    g.strokeRect(x, y, w, h)
  }
  function txt(t, x, y, s, color = '#adfbff', align = 'left') {
    g.textAlign = align
    g.font = '600 ' + s + 'px "Noto Sans CJK JP",monospace'
    g.fillStyle = color
    g.fillText(t, x, y)
  }
  let frame = -1
  function draw(mode, time, value) {
    const k = mode < 2 ? 0 : mode * 10000000 + Math.floor(time * 15)
    if (k === frame) return
    frame = k
    g.drawImage(grid.image, 0, 0)
    if (mode === 6) {
      // Loss of hydraulic pressure followed by a cascading blackout.
      const f = Math.max(0, 1 - value * 1.21)
      const flash = 0.5 + 0.5 * Math.cos(time * 11)
      g.fillStyle = '#22080a'
      g.fillRect(0, 0, 1024, 512)
      g.fillStyle = '#6f160f'
      for (let k = -256; k < 1100; k += 52) {
        g.beginPath()
        g.moveTo(k, 44)
        g.lineTo(k + 22, 44)
        g.lineTo(k + 48, 12)
        g.lineTo(k + 26, 12)
        g.fill()
        g.fillRect(k, 465, 32, 11)
      }
      txt('HAKUJI    /    01', 54, 106, 23, '#f58166')
      txt('駆動系統　・　圧力低下', 970, 106, 26, '#ff9473', 'right')
      g.fillStyle = 'rgba(255,49,25,' + (0.57 + flash * 0.37) + ')'
      g.fillRect(44, 139, 936, 153)
      txt(
        value < 0.47 ? '緊 急 警 報' : '操 縦 不 能',
        512,
        246,
        82,
        '#fff7db',
        'center',
      )
      for (let j = 0; j < 3; j++) {
        txt(['左脚', '右脚', '主動力'][j], 47, 351 + j * 44, 24, '#ff9270')
        const fraction = j === 0 ? 0 : j === 1 ? Math.max(0, f - 0.64) : f
        for (let i = 0; i < 64; i++) {
          g.fillStyle = i < 64 * fraction ? '#ff7841' : '#5e1813'
          g.fillRect(178 + 10 * i, 334 + 44 * j, 8, 15)
        }
        txt(
          Math.floor(100 * fraction) + ' %',
          965,
          351 + j * 44,
          24,
          '#ffd4ab',
          'right',
        )
      }
      if (value > 0.72) {
        // The collapsing video sync is confined to the physical monitor.
        for (let k = 0; k < 15; k++) {
          const y = (k * 217 + time * 1320) % 512
          g.drawImage(
            map.image,
            0,
            y,
            1024,
            6,
            Math.sin(k + time * 17) * 66,
            y,
            1024,
            6,
          )
        }
      }
    } else if (mode < 2) {
      g.fillStyle = '#06101a'
      g.fillRect(0, 0, 1024, 512)
    } else {
      const ready = mode >= 4
      const line = ready ? '#80fff0' : '#59c6de'
      border(27, 24, 970, 464, '#a0edff78')
      txt('白 磁 一 号', 54, 86, 35)
      txt('IMARI    /    01', 55, 124, 21, '#76cadf')
      txt('第一格納庫', 967, 79, 27, line, 'right')
      txt(ready ? '機体診断' : '動力系統', 967, 118, 21, '#ffcb7f', 'right')
      const p = mode === 4 ? Math.min(1, time / 2.3) : mode > 4 ? 1 : value
      for (let i = 0; i < 4; i++) {
        txt(
          ['主電源', '動力接続', '炉心出力', '冷却系'][i],
          55,
          199 + i * 61,
          20,
        )
        const f = [
          1,
          mode > 2 ? 1 : value,
          mode > 3 ? 1 : value,
          ready ? 1 : 0,
        ][i]
        for (let j = 0; j < 14; j++) {
          g.fillStyle = j < 14 * f ? (i === 2 ? '#ffc161' : line) : '#267586'
          g.fillRect(171 + 8 * j, 184 + i * 61, 6, 16)
        }
      }
      g.strokeStyle = line
      g.lineWidth = 2
      g.beginPath()
      for (let i = 0; i < 186; i++) {
        const f = i * 0.14 + time * 4
        g.lineTo(
          771 + i,
          227 +
            Math.sin(f) * 11 +
            Math.sin(3 * f) * 5 +
            Math.sin(f * 0.5) ** 24 * 59,
        )
      }
      g.stroke()
      txt(
        (mode === 5 ? '100' : Math.floor(p * 100)) + ' %',
        959,
        371,
        44,
        line,
        'right',
      )
      g.save()
      g.translate(519, 245)
      for (let i = 0; i < 100; i++) {
        g.rotate(tau / 100)
        g.fillStyle = i / 100 < p ? '#adfff3' : '#428694'
        g.fillRect(0, -191, i % 5 ? 2 : 4, i % 5 ? 6 : 14)
      }
      g.restore()
      txt(
        [
          '',
          '',
          '電源安定　／　動力待機',
          '動力接続　／　点火待機',
          '全身診断中',
          '全系統正常　　発進許可',
        ][mode] || '',
        512,
        462,
        26,
        ready ? line : '#ffc781',
        'center',
      )
    }
    map.needsUpdate = true
  }
  return { map, draw, dispose: () => grid.dispose() }
}
