import {
  T,
  group,
  scene,
  mesh,
  cyl,
  ball,
  line,
  bake,
  texture,
} from '../engine.js'
import { waterAt } from '../ripples.js'
import {
  echoSite,
  notes,
  bearing,
  distance,
  sightline,
  range,
  struck,
  lob,
  createScore,
} from './echoRules.js'
import './echo.css'
export { echoSite }

const { max, min, exp, cos, sin, PI } = Math
const half = PI / 2
function pattern(note, i) {
  const map = texture(512, 256, (c, w, h) => {
    c.fillStyle = '#fffdf1'
    c.fillRect(0, 0, w, h)
    c.fillStyle = note.color
    c.fillRect(0, 22, w, 11)
    c.fillRect(0, 204, w, 7)
    c.fillRect(0, 221, w, 14)
    c.fillStyle = '#b88a37'
    c.fillRect(0, 236, w, 6)
    c.fillRect(0, 42, w, 5)
    c.strokeStyle = note.color
    c.lineWidth = 5
    for (let j = 0; j < 6; j++) {
      const x = ((j + 0.5) * w) / 6,
        y = h * 0.56
      if (i === 0) {
        for (let r = 11; r < 48; r += 11) {
          c.beginPath()
          c.arc(x, y + 22, r, PI, PI * 2)
          c.stroke()
        }
      } else if (i === 1) {
        c.beginPath()
        c.moveTo(x - 36, y + 23)
        c.lineTo(x - 3, y - 52)
        c.lineTo(x + 35, y + 23)
        c.moveTo(x - 15, y - 21)
        c.lineTo(x + 9, y - 21)
        c.stroke()
      } else {
        c.beginPath()
        c.arc(x, y - 11, 29, 0, 2 * PI)
        c.fill()
      }
    }
  })
  return new T.MeshPhongMaterial({
    map,
    side: T.DoubleSide,
    shininess: 46,
    specular: 0xa5a593,
    emissive: 0xfdd07a,
    emissiveIntensity: 0,
  })
}
function tag(note) {
  const map = texture(192, 288, (c, w, h) => {
    c.fillStyle = note.color
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#fbe8bf'
    c.lineWidth = 4
    c.strokeRect(10, 10, w - 20, h - 20)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#fffdea'
    c.font = '900 155px "Noto Serif CJK JP",serif'
    c.fillText(note.name, w / 2, h * 0.48)
  })
  return new T.MeshBasicMaterial({ map })
}

// Each porcelain chime hangs clear of its tethered float. The same pivot
// responds to the demonstration and to the splash of the thrown pebble.
function createRack(root, note, i) {
  const y = waterAt(note.x, note.z) ?? note.y
  const base = group(root, note.x, y, note.z, bearing(echoSite, note))
  const frame = group(base)
  cyl(frame, 0x74512d, 0, 0.04, 0, 0.241, 0.044, 0.25, 24)
  cyl(frame, 0xb98547, 0, 0.079, 0, 0.212, 0.044, 0.229, 24)
  cyl(frame, 0x8d713d, 0, 0.1, 0, 0.165, 0.038, 0.182, 24)
  cyl(frame, 0x835837, 0, 0.683, -0.169, 0.023, 1.17, 0.026)
  line(frame, 0x996539, [0, 1.21, -0.215], [0, 1.21, 0.113], 0.026)
  line(frame, 0x816445, [0, 1.064, -0.172], [0, 1.193, -0.019], 0.014)
  cyl(frame, 0xd7c39a, 0, 1.195, -0.169, 0.032, 0.084)
  line(frame, 0x72563d, [0, 1.2, 0.057], [0, 1.122, 0.057], 0.009)
  bake(frame)
  const pivot = group(base, 0, 1.126, 0.057)
  const mat = pattern(note, i)
  const geo = new T.LatheGeometry(
    [
      [0.189, -0.379],
      [0.213, -0.372],
      [0.215, -0.345],
      [0.222, -0.263],
      [0.208, -0.168],
      [0.175, -0.106],
      [0.108, -0.058],
      [0.046, -0.042],
      [0.026, -0.012],
      [0.002, -0.01],
    ].map(([r, y]) => new T.Vector2(r, y)),
    44,
  )
  mesh(pivot, geo, mat, 0, 0, 0)
  const leaf = group(pivot, 0, -0.364, 0)
  cyl(leaf, 0x533b30, 0, -0.102, 0, 0.007, 0.24)
  ball(leaf, 0xdbc28f, 0, -0.057, 0, 0.032, 0.044, 0.032, true)
  const card = group(leaf, 0, -0.321, 0)
  const paper = tag(note)
  mesh(card, new T.PlaneGeometry(0.239, 0.329), paper, 0, 0, 0.003)
  mesh(
    card,
    new T.PlaneGeometry(0.239, 0.329),
    paper,
    0,
    0,
    -0.003,
  ).rotation.y = PI
  const pulse = new T.MeshBasicMaterial({
    color: 0xffefab,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const ring = mesh(
    base,
    new T.RingGeometry(0.316, 0.345, 56),
    pulse,
    0,
    0.078,
    0,
  )
  ring.rotation.x = -half
  ring.castShadow = ring.receiveShadow = false
  // A second glint on the brass hook remains above the avatar's head, even
  // when Haru is directly between the camera and the point of impact.
  const hook = mesh(
    base,
    new T.TorusGeometry(0.078, 0.014, 6, 24),
    pulse,
    0,
    1.401,
    0,
  )
  hook.castShadow = hook.receiveShadow = false
  const glowMap = texture(96, 96, (c) => {
    const g = c.createRadialGradient(48, 48, 2, 48, 48, 48)
    g.addColorStop(0, '#fffce0eb')
    g.addColorStop(1, '#ffe0a000')
    c.fillStyle = g
    c.fillRect(0, 0, 96, 96)
  })
  const glow = new T.Sprite(
    new T.SpriteMaterial({
      map: glowMap,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  )
  glow.scale.set(1.58, 1.58, 1)
  glow.position.set(0, 0.937, 0.064)
  base.add(glow)
  let time = -10
  return {
    ring(t) {
      time = t
    },
    animate(t, selected, playing) {
      const age = t - time,
        power = age >= 0 ? exp(-age * 2.25) : 0
      base.rotation.y = bearing(echoSite, note) + 0.043 * sin(t * 1.5 + i)
      base.position.y =
        y + 0.017 * sin(t * 3 + i) + 0.046 * power * sin(age * 11)
      pivot.rotation.z = 0.038 * sin(t * 2.3 + i) + 1.02 * power * sin(age * 14)
      pivot.rotation.x =
        0.093 * sin(t * 1.68 + i) + 0.55 * power * sin(age * 12.2)
      leaf.rotation.z = 0.166 * sin(t * 4.2 + i) - 1.11 * power * sin(age * 16)
      card.rotation.y = 0.18 * cos(t * 2.4 + i)
      mat.emissiveIntensity = power * 1.91 + (selected ? 0.22 : 0)
      ring.visible = playing && (selected || power > 0.04)
      hook.visible = selected
      hook.position.y = 1.412 + 0.042 * cos(t * 3.6)
      ring.scale.setScalar(1 + 0.12 * cos(t * 3.6) + power * 0.67)
      pulse.opacity = selected ? 0.93 : power
      glow.visible = power > 0.032
      glow.material.opacity = power * 0.97
    },
  }
}

function makeUi() {
  const root = document.createElement('div')
  root.id = 'echo'
  root.innerHTML =
    '<div><b></b><span></span></div><small aria-live="polite"></small>'
  const hud = document.getElementById('hud')
  hud.append(root)
  const label = root.querySelector('b'),
    slot = root.querySelector('span'),
    hint = root.querySelector('small')
  let title,
    blurb,
    current = -1,
    lit = -1,
    until = 0
  return {
    root,
    note(i, t) {
      lit = i
      until = t + 0.74
    },
    update(score, selection, t, limit) {
      const head = score.won
        ? '響き合った'
        : score.miss
          ? 'もう一度'
          : score.demo
            ? 'お手本'
            : '水音 ' + score.count + '/3'
      const aim = selection?.i
      const status = score.won
        ? '三つの音がそろった'
        : score.miss
          ? '音が違った。もう一度聞こう'
          : score.demo
            ? '音と光の順番を覚える'
            : limit === 1
              ? '浅瀬が遠い。滝に近づこう'
              : limit === -1
                ? '近すぎる。少し離れよう'
                : aim === undefined
                  ? '向きを変え、水面の輪を探す'
                  : '「' + notes[aim].name + '」の足元へ投石'
      if (head !== title) {
        label.textContent = head
        title = head
      }
      if (status !== blurb) {
        hint.textContent = status
        blurb = status
      }
      if (current !== score.pattern) {
        current = score.pattern
        slot.replaceChildren(
          ...current.map((i) => {
            const tile = document.createElement('i')
            tile.textContent = notes[i].name
            tile.style.setProperty('--ink', notes[i].color)
            return tile
          }),
        )
      }
      for (const [i, tile] of Array.from(slot.children).entries()) {
        const show = score.revealed(i)
        const mark = show ? notes[current[i]].name : '？'
        if (tile.textContent !== mark) tile.textContent = mark
        tile.classList.toggle('echo-unknown', !show)
        tile.classList.toggle('echo-now', lit === current[i] && t < until)
        tile.classList.toggle('echo-done', i < score.count)
      }
    },
  }
}

export function createEcho({ sound, finish, random = Math.random }) {
  let score,
    rack,
    root,
    ui,
    last = null,
    visible = false,
    review = false
  function start() {
    if (!root) {
      root = group(scene)
      rack = notes.map((n, i) => createRack(root, n, i))
      ui = makeUi()
      document.addEventListener('visibilitychange', () => {
        if (score && document.hidden) {
          review = true
          hide()
        }
      })
    }
    hide()
    score = createScore(random)
    last = null
    review = false
  }
  function hide() {
    if (ui) ui.root.hidden = true
    if (root) root.visible = false
    visible = false
    last = null
  }
  function stop() {
    hide()
    score = null
  }
  function play(i, t) {
    sound.fairSound(notes[i].cue, 1.47)
    rack[i].ring(t)
    ui.note(i, t)
  }
  function update(player, yaw, t, show) {
    if (!score) return
    if (distance(player, echoSite) > 17) {
      stop()
      return
    }
    if (!show || document.hidden) {
      if (visible) review = true
      hide()
      return
    }
    if (review) {
      review = false
      if (score.demo) score.replay()
    }
    visible = true
    ui.root.hidden = false
    root.visible = true
    const dt = last === null ? 0 : min(0.14, max(0, t - last))
    last = t
    const next = score.tick(dt)
    if (next === 'finish') {
      const result = { attempts: score.attempts }
      stop()
      finish(result)
      return
    }
    if (next !== undefined) play(next, t)
    const selection = sightline(player, yaw)
    const limit = range(player, selection)
    for (const [i, target] of rack.entries())
      target.animate(
        t,
        !limit && selection?.i === i && !score.demo && !score.won,
        !score.won,
      )
    ui.update(score, selection, t, limit)
  }
  return {
    start,
    stop,
    update,
    get active() {
      return !!score
    },
    replay() {
      score?.replay()
    },
    aim(player, yaw) {
      if (!visible || !score || score.won) return
      const selected = sightline(player, yaw)
      if (selected && !range(player, selected)) return lob(player, selected)
    },
    splash(p, t) {
      if (!visible || !score) return
      const i = struck(p)
      if (score.accept(i)) play(i, t)
    },
  }
}
