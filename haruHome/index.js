import { television } from './television.js'
import { fan } from './fan.js'
import { wallClock } from './clock.js'
import { courtyard } from './garden.js'
import { kitchen } from './kitchen.js'
import { sittingRoom } from './washitsu.js'
import { T, scene, group } from '../engine.js'
import { floor, spot, near, ledge, prepareHome as reserve } from './plot.js'
import { addRoof, building } from './building.js'
import { pack, paper, linen } from './finish.js'
export { homeId, homeSite, restSite, shelfSite } from './plot.js'

export function prepareHome() {
  if (floor) return
  reserve()
  addRoof()
}

export function buildHome() {
  prepareHome()
  const g = group(scene, floor.x, floor.y, floor.z, spot(0, 0).yaw)
  const outer = group(g),
    inside = group(g),
    garden = group(g)
  building(outer)
  sittingRoom(inside)
  television(inside)
  courtyard(garden)
  kitchen(inside)
  const clock = wallClock(g, inside)
  const breeze = fan(g, inside)
  pack(outer)
  pack(inside)
  pack(garden)
  const display = group(g, ledge.x, ledge.y, ledge.z)
  function frame(camera, kind) {
    const portrait = T.MathUtils.clamp(1 / camera.aspect, 1, 2.33)
    const shelf = kind === 'shelf'
    const a = shelf
      ? spot(ledge.x + 0.059, ledge.z + 0.659 * portrait)
      : spot(-0.82 + 1.73 * (portrait - 1), -1.63 + 0.512 * (portrait - 1))
    const b = shelf ? spot(ledge.x, ledge.z) : spot(1.47, -4.47)
    camera.position.set(a.x, floor.y + (shelf ? ledge.y + 0.279 : 1.274), a.z)
    camera.lookAt(b.x, floor.y + (shelf ? ledge.y + 0.179 : 0.951), b.z)
  }
  const chandelier = spot(1.41, -4.65)
  function update(t, p, night, light, minute = 7 * 60 + t / 3) {
    const d = Math.hypot(p.x - floor.x, p.z - floor.z)
    g.visible = d < 164
    if (!g.visible) return
    inside.visible = d < 36
    garden.visible = d < 33
    clock(t, minute)
    breeze(t)
    display.visible = d < 25
    paper.emissiveIntensity = 0.63 + night * 1.17
    linen.emissiveIntensity = 0.039 + night * 0.37
    if (light && !light.intensity && d < 23) {
      light.position.set(chandelier.x, floor.y + 2.025, chandelier.z)
      light.color.set(0xffe8c8).lerp(linen.emissive, night)
      light.intensity =
        (1.44 + 4.41 * night) * (1 - T.MathUtils.smoothstep(d, 11, 23))
    }
  }
  return { display, frame, near, update }
}
