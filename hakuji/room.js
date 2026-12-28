import * as T from 'three'
import { createCrewFilm } from './crewFilm.js'
import { releaseSet } from './releaseSet.js'
import { spot, table, floor } from '../haruHome/plot.js'

// Use the same table and rush mat as the walkable house. The floor is local
// to the house and rotated relative to the OSM street.
export function enterRoom({
  host,
  hero,
  camera,
  render,
  finish,
  sfx,
  score,
  button = false,
}) {
  const ui = document.createElement('div')
  ui.className = 'hj-room'
  ui.innerHTML =
    '<button class="hj-seat"></button><div class="hj-room-prompt"></div>'
  host.append(ui)
  const cue = ui.firstElementChild,
    hint = ui.lastElementChild
  const token = new AbortController(),
    opts = { signal: token.signal }
  let active = false,
    inRange = false,
    elapsed = 0
  function key(e) {
    if (
      e.repeat ||
      e.metaKey ||
      e.altKey ||
      e.ctrlKey ||
      document.body.classList.contains('hj-paused')
    )
      return
    if (
      e.code === 'KeyE' ||
      e.code === 'Enter' ||
      (!button &&
        !inRange &&
        ['KeyW', 'KeyA', 'ArrowUp', 'ArrowLeft'].includes(e.code))
    ) {
      e.preventDefault()
      if (!active) cue.click()
    }
  }
  window.addEventListener('keydown', key, opts)
  function dispose() {
    token.abort()
    ui.remove()
    hero.g.visible = true
  }

  if (button) {
    // Continue the kneeling pose from the last frame. The close-up centres
    // the switch, keeping a touch on the actual cap equivalent to the cue.
    const film = createCrewFilm({ name: 'sit' })
    cue.textContent = '隠しボタンを押す　E'
    hint.textContent = '座卓の下の青いボタンを押す'
    cue.style.left = '50%'
    cue.style.top = '29%'
    cue.onclick = () => {
      active = true
      cue.disabled = cue.hidden = hint.hidden = true
    }
    ui.onclick = (e) => {
      if (e.target !== ui || active) return
      const distance = Math.hypot(
        innerWidth / 2 - e.clientX,
        innerHeight / 2 - e.clientY,
      )
      if (distance < Math.max(40, Math.min(innerWidth, innerHeight) * 0.17))
        cue.click()
    }
    return {
      scene: film.scene,
      camera: film.camera,
      update(dt) {
        if (active) {
          const prev = elapsed
          elapsed += dt
          if (prev < 0.302 && elapsed >= 0.302) {
            sfx('click', 0.74)
            score.play('launch')
          }
          if (elapsed >= 0.58) return finish()
        }
        film.camera.aspect = camera.aspect
        film.frame(13, 1.5 + elapsed, 1.5, dt)
      },
      dispose() {
        releaseSet(film.scene)
        dispose()
      },
    }
  }

  const start = spot(2.35, -2.18),
    s = spot(table.x - 0.127, table.z + 0.87)
  const focus = spot(2, -3.08)
  const player = hero.g.position
  const target = new T.Vector3(s.x, floor.y + 0.08, s.z)
  const pt = target.clone()
  let dirty = true,
    aspect = -1
  player.set(start.x, floor.y, start.z)
  hero.g.rotation.y = start.yaw + Math.PI * 0.28
  hero.g.visible = true
  hero.motion.reset()
  hero.motion.update(0.03, 0)
  function use() {
    if (inRange) {
      finish()
      return
    }
    active = true
    cue.disabled = true
    cue.textContent = '座卓へ…'
    hint.textContent = 'ハルが座布団に近づいています'
  }
  cue.onclick = use
  function draw() {
    aspect = camera.aspect
    const a = spot(2.21, -0.21)
    camera.position.set(a.x, floor.y + 2.14, a.z)
    camera.lookAt(focus.x, floor.y + 0.46, focus.z)
    camera.updateMatrixWorld()
    const p = pt.copy(target).project(camera)
    cue.style.left = Math.max(21, Math.min(79, (1 + p.x) * 50)) + '%'
    cue.style.top = Math.max(19, Math.min(75, (1 - p.y) * 50 - 8)) + '%'
    render({ focus: player, time: elapsed, minute: 1102 })
    dirty = false
  }
  cue.textContent = '座布団へ　E'
  hint.textContent = '藍色の座布団に近づく'
  ui.onclick = (e) => {
    if (e.target === ui && !active && !inRange) use()
  }
  function update(dt) {
    elapsed += dt
    if (active && dt > 0) {
      for (let left = dt; left > 0.00001; left -= 0.025) {
        const step = Math.min(0.025, left)
        const dx = s.x - player.x,
          dz = s.z - player.z,
          dist = Math.hypot(dx, dz)
        const speed = Math.min(1.42, dist * 6) / Math.max(0.01, dist)
        hero.motion.move(step, dx * speed, dz * speed, 0, (x, z) => {
          player.x += x
          player.z += z
        })
        player.y =
          floor.y + 0.085 * (1 - T.MathUtils.smoothstep(dist, 0.165, 0.4))
        hero.motion.update(step, 0)
        if (dist < 0.06 || (elapsed > 6 && dist < 0.3)) {
          player.set(s.x, floor.y + 0.085, s.z)
          hero.g.rotation.y = s.yaw
          hero.motion.reset()
          hero.motion.update(0.03, 0)
          active = false
          inRange = true
          cue.textContent = '座る　E'
          cue.disabled = false
          hint.textContent = '座布団に座る'
          break
        }
      }
      dirty = true
    }
    if (dirty || aspect !== camera.aspect) draw()
  }
  return { update, dispose }
}
