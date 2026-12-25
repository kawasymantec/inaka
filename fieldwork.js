// Short neighbourhood jobs set in the street. Travel uses Haru's ordinary
// locomotion and collision checks, including the last steps up to a prop.
import { T, group, scene, box, mesh, cyl, bake, texture, pi } from './engine.js'
import * as audio from './sound.js'
export const circular = '回覧板の行方',
  mowing = '夏の草刈り'
const smooth = T.MathUtils.smoothstep
const { sin, cos, hypot } = Math
function bulletin() {
  const g = group(scene)
  box(g, 0x3e4c45, 0, 0, 0, 0.242, 0.012, 0.33)
  box(g, 0xf1e6c9, 0, 0.007, 0, 0.226, 0.006, 0.319)
  const map = texture(272, 384, (c, w, h) => {
    c.fillStyle = '#e7dec1'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#2e302e'
    c.textAlign = 'center'
    c.font = 'bold 44px serif'
    c.fillText('回 覧 板', 136, 78)
    c.font = 'bold 19px serif'
    c.fillText('風鈴まつり　当番表', 136, 119)
    c.fillStyle = '#5c5d56'
    for (let i = 0; i < 8; i++)
      c.fillRect(19, 140 + i * 16, 233 - ((i * 177) % 79), 4)
    for (let i = 0; i < 3; i++) c.fillRect(19, 284 + i * 36, 237, 1)
    for (let i = 0; i < 7; i++) c.fillRect(19 + i * 39.25, 284, 1, 72)
    c.strokeStyle = '#ae3624'
    c.lineWidth = 3
    for (let i = 0; i < 4; i++) {
      c.beginPath()
      c.arc(38 + i * 39, 301, 13, 0, 2 * pi)
      c.stroke()
      c.fillStyle = '#ae3624'
      c.font = 'bold 15px serif'
      c.fillText('印', 38 + i * 39, 306)
    }
  })
  mesh(
    g,
    new T.PlaneGeometry(0.22, 0.311),
    new T.MeshLambertMaterial({ map }),
    0,
    0.0105,
    0,
  ).rotation.x = -pi / 2
  box(g, 0x857e68, 0, 0.013, -0.14, 0.114, 0.009, 0.022)
  box(g, 0x33302b, 0, 0.017, -0.155, 0.066, 0.014, 0.021)
  bake(g)
  g.visible = false
  return g
}
function grassHook() {
  const g = group(scene)
  cyl(g, 0x946033, 0, 0, -0.103, 0.016, 0.35, 0.019).rotation.x = pi / 2
  cyl(g, 0x49352b, 0, 0, -0.267, 0.018, 0.074, 0.019).rotation.x = pi / 2
  const edge = new T.Shape()
  edge.moveTo(0.008, -0.266)
  edge.quadraticCurveTo(-0.109, -0.334, -0.273, -0.245)
  edge.quadraticCurveTo(-0.13, -0.403, 0.013, -0.317)
  edge.lineTo(0.008, -0.266)
  const blade = new T.ExtrudeGeometry(edge, {
    depth: 0.004,
    bevelSize: 0.001,
    bevelThickness: 0.001,
    bevelSegments: 1,
    curveSegments: 10,
  })
  mesh(
    g,
    blade,
    new T.MeshPhongMaterial({
      color: 0x999c99,
      specular: 0xb8bfcb,
      shininess: 34,
    }),
    0,
    0,
    0,
  ).rotation.x = pi / 2
  bake(g)
  g.visible = false
  return g
}

export function createFieldwork({
  hero,
  save,
  neighbourhood,
  verge,
  notify,
  finish,
  checkpoint,
}) {
  const { mail } = neighbourhood
  const paper = bulletin(),
    tool = grassHook()
  const heading = new T.Quaternion(),
    flat = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), mail.r)
  const angle = new T.Euler(),
    hand = new T.Vector3(),
    destination = new T.Vector3()
  const target = () =>
    save.errand === circular
      ? mail
      : save.errand === mowing
        ? verge.targets[save.cut]
        : null
  const spot = () => {
    const at = target()
    if (!at) return
    if (save.errand === circular)
      return { x: at.x + sin(at.r) * 0.7, z: at.z + cos(at.r) * 0.7 }
    return { x: at.x, z: at.z - 0.61 }
  }
  const description = () =>
    save.errand === circular
      ? '二組の回覧受けに届ける'
      : 'カーブミラーの前の草を刈る　' + save.cut + ' / 3'
  const label = () =>
    save.errand === circular
      ? '回覧板を入れる'
      : '草を刈る　' + save.cut + ' / 3'
  const holdPoint = new T.Vector3(),
    corner = new T.Vector3()
  // Guide the fingertips to the rear corner of the board, then feed it
  // into the mouth of the box. Keep the wrist outside the metal rim.
  function carry() {
    const slide = smooth(elapsed, 1.055, 1.41)
    const d = 0.179 - 0.369 * slide
    destination.set(mail.x + d * sin(mail.r), mail.y, mail.z + d * cos(mail.r))
    holdPoint
      .set(-0.092, 0.005, 0.134 + 0.089 * slide)
      .applyQuaternion(flat)
      .add(destination)
    hero.motion.carry(save.errand === circular && elapsed < 1.41, holdPoint)
  }
  const p = hero.g.position
  const range = () => {
    const q = spot()
    return q ? hypot(q.x - p.x, q.z - p.z) : Infinity
  }
  let moveTo = null,
    elapsed = 0,
    approaching = 0,
    reached = false,
    sounded = false
  function begin() {
    if (!target() || moveTo || hero.motion.busy) return
    moveTo = spot()
    elapsed = approaching = 0
    sounded = reached = false
  }
  function stop() {
    moveTo = null
    elapsed = approaching = 0
    sounded = reached = false
    tool.visible = paper.visible = false
  }
  function pace(dt) {
    if (!moveTo) {
      carry()
      return
    }
    const u = moveTo.x - p.x,
      v = moveTo.z - p.z,
      d = Math.hypot(u, v)
    if (!reached) {
      approaching += dt
      if (d > 0.063) {
        if (approaching > 3.35) {
          stop()
          notify('少し回り込んで正面から近づこう')
          return [0, 0]
        }
        const speed = Math.min(1.17 / d, 7.35)
        return [u * speed, v * speed]
      }
      reached = true
      hero.motion.act(save.errand === circular ? 'post' : 'cut', target())
    }
    elapsed += dt
    carry()
    if (!sounded && elapsed > (save.errand === circular ? 1.24 : 0.984)) {
      sounded = true
      if (save.errand === circular) audio.hit(1157, 0.128, 0.243)
      else audio.footfall(false, true, false)
    }
    if (elapsed > 1.94) {
      stop()
      if (save.errand === mowing && save.cut < 2) {
        save.cut++
        checkpoint()
        notify('あと' + (3 - save.cut) + 'か所')
      } else finish()
    }
    return [0, 0]
  }
  function update(t, focus, walking) {
    const done = save.extras
    neighbourhood.update(focus, done.includes(circular))
    const progress = smooth(elapsed, 0.927, 1.217)
    verge.update(t, focus, done.includes(mowing) ? 3 : save.cut, progress)
    const holding = walking && save.errand === circular && elapsed < 1.41
    if (walking) carry()
    else hero.motion.carry(false)
    paper.visible = holding && hero.g.visible
    if (paper.visible) {
      const lift = smooth(elapsed, 0.49, 1.02),
        slide = smooth(elapsed, 1.055, 1.41)
      const h = hero.g.rotation.y
      hero.hands[0].localToWorld(hand.set(7, -30, -6))
      heading.setFromEuler(
        angle.set(0.058 + 0.045 * sin(t * 4.1), h - 0.034, 1.424, 'YXZ'),
      )
      paper.quaternion.copy(heading).slerp(flat, lift)
      corner
        .set(0.106 - 0.198 * lift, 0.005, 0.021 + 0.113 * lift + 0.089 * slide)
        .applyQuaternion(paper.quaternion)
      paper.position
        .copy(hand)
        .sub(corner)
        .lerp(destination, smooth(elapsed, 0.861, 1.025))
    }
    const cutting = walking && save.errand === mowing && reached
    tool.visible = !!(
      cutting &&
      hero.g.visible &&
      elapsed > 0.18 &&
      elapsed < 1.733
    )
    if (tool.visible) {
      const arc = smooth(elapsed, 0.746, 1.164)
      hero.hands[1].localToWorld(hand.set(-6, -30, -6))
      tool.position.copy(hand)
      tool.rotation.set(
        -0.468 - 0.352 * Math.sin(arc * pi),
        hero.g.rotation.y - 0.68 + 1.41 * arc,
        -0.137 + 0.287 * arc,
        'YXZ',
      )
    }
  }
  return {
    target,
    spot,
    range,
    description,
    label,
    begin,
    stop,
    pace,
    update,
    get busy() {
      return !!moveTo
    },
  }
}
