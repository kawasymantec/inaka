import { T } from '../engine.js'
import { available, readDisplay } from './display.js'
import { cabinet } from './cabinet.js'
import './stay.css'

const pad = (n) => String(Math.floor(n)).padStart(2, '0')
const clock = (n) => pad(n / 60) + ':' + pad(n % 60)
const times = [
  ['朝', 390],
  ['昼', 720],
  ['夕方', 1050],
]
const getPanel = () => document.getElementById('panel')

export function createStay({
  haruHome,
  save,
  panel,
  close,
  sound,
  present,
  persist,
  refresh,
  notify,
  allowTime,
}) {
  let activity,
    list = [],
    piece
  const shelf = cabinet(haruHome.display)

  function selected() {
    list = available(save.pots)
    const stored = readDisplay(save.display, save.pots)
    return list.find((p) => p.id === stored)
  }
  shelf.show(selected())

  function leave() {
    close()
    refresh()
  }
  function exit() {
    if (!activity) return
    if (activity === 'shelf') {
      getPanel().onkeydown = null
      shelf.show(selected())
    }
    activity = piece = null
  }
  function rest() {
    activity = 'rest'
    const canWait = allowTime()
    const choose = (minute) => {
      if (activity !== 'rest') return
      if (!allowTime()) return rest()
      const tomorrow = save.minute >= minute
      save.minute = minute
      persist()
      leave()
      notify(
        (tomorrow ? '翌日　' : '') + clock(minute) + '　ひと休みしました',
        2380,
      )
    }
    const actions = canWait
      ? times.map(([time, m]) => [
          (save.minute >= m ? '明日の' : '') + time + '　' + clock(m),
          () => choose(m),
        ])
      : []
    actions.push(['立ち上がる', leave])
    const text = canWait
      ? '麦茶を一杯。何時まで休もうかね。'
      : 'ちょっとひと息。麦茶を飲んだら、そろそろ行こうかね。'
    panel(
      'home',
      '座卓でひと休み',
      '<div class="stay-rest"><time>' +
        clock(save.minute) +
        '</time><p>' +
        text +
        '</p></div>',
      actions,
    )
    if (canWait) {
      const buttons = getPanel().querySelectorAll('button')
      times.forEach(([label, time], i) => {
        const day = (time <= save.minute ? '明日の' : '') + label
        buttons[i].innerHTML =
          '<span>' + day + '</span><time>' + clock(time) + '</time>'
      })
    }
    refresh()
  }
  function show(p) {
    activity = 'shelf'
    piece = p
    shelf.show(p)
    const index = list.indexOf(p)
    const existing = p.id === readDisplay(save.display, save.pots)
    const source = p.dish
      ? '<span>伊万里市の資料による再現</span>　<span>' + p.era + '</span>'
      : p.shop + '　<span>創作の器</span>'
    const step = (n) => {
      if (activity !== 'shelf' || piece !== p) return
      show(list[(index + n + list.length) % list.length])
    }
    const confirm = () => {
      if (activity !== 'shelf' || piece !== p || existing) return
      if (readDisplay(p.id, save.pots) !== p.id) return show(selected())
      save.display = p.id
      persist()
      sound.fairSound('ceramic', 0.38, 1.12)
      leave()
      notify(p.product + 'を飾りました', 2140)
    }
    function view() {
      if (activity !== 'shelf' || piece !== p) return
      present(p, () => {
        const saved = selected()
        show(list.find((item) => item.id === p.id) ?? saved)
      })
    }
    panel(
      'home',
      '飾り棚',
      '<div class="stay-item"><span class="stay-number">' +
        pad(index + 1) +
        ' / ' +
        pad(list.length) +
        '</span><strong>' +
        p.product +
        '</strong><small>' +
        source +
        '</small></div>',
      [
        [existing ? '展示中' : '飾る', confirm],
        ['前へ', () => step(-1)],
        ['次へ', () => step(1)],
        ['詳しく見る', view],
        ['閉じる', leave],
      ],
    )
    const root = getPanel()
    root.querySelector('.primary').disabled = existing
    root.onkeydown = (e) => {
      if (activity !== 'shelf') return
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        e.stopPropagation()
        step(e.key === 'ArrowLeft' ? -1 : 1)
      }
    }
    refresh()
  }
  function open(kind) {
    if (activity) exit()
    if (kind === 'rest') rest()
    else if (kind === 'shelf') show(selected())
    else return false
    return true
  }
  // Keep the focal point in the unobstructed part of the frame without
  // leaving an off-axis projection matrix behind in the walking camera.
  const ray = new T.Vector3(),
    forward = new T.Vector3(0, 0, -1),
    rotation = new T.Quaternion()
  function frame(camera) {
    if (!activity) return
    const panel = getPanel().getBoundingClientRect()
    const side = panel.left > innerWidth * 0.42
    const width = side ? panel.left : innerWidth
    const height = side ? innerHeight : panel.top
    const tan = Math.tan((camera.fov * Math.PI) / 360) / camera.zoom
    const span = (Math.min(width, height) / innerHeight) * tan
    if (activity === 'shelf') shelf.frame(camera, span)
    else haruHome.frame(camera, 'rest')
    ray
      .set(
        (width / innerWidth - 1) * camera.aspect * tan,
        (1 - height / innerHeight) * tan,
        -1,
      )
      .normalize()
    camera.quaternion.multiply(rotation.setFromUnitVectors(ray, forward))
  }
  return {
    open,
    frame,
    exit,
    get active() {
      return !!activity
    },
  }
}
