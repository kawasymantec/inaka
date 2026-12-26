import { T } from './engine.js'
import { footing } from './terrain.js'
import { galleries } from './gallery.js'
import { counters } from './fair/program.js'

const { atan2, sin, cos, PI } = Math

function site(frame, u, v) {
  const { x, z, c, s } = frame
  const X = x + u * c + v * s
  const Z = z - u * s + v * c
  return { x: X, y: footing(X, Z), z: Z }
}

function scene(keeper, visitor, counter, lens) {
  visitor.yaw = atan2(visitor.x - keeper.x, visitor.z - keeper.z)
  return { ...keeper, yaw: visitor.yaw + PI, visitor, counter, lens }
}

export function shopLocations() {
  return galleries.map((floor) => {
    const { id, kind, side, table } = floor
    let keeper, visitor, counter, lens
    if (table) {
      // Look diagonally across the table from just inside the sliding door.
      // The narrower openings need their seller closer to the centre aisle.
      const u = table.u * side
      const shift = floor.opening < 1.8 ? 0.24 : 0.05
      keeper = site(floor, u - shift * side, table.v - 0.96)
      visitor = site(floor, 0.93 * side, table.v + 0.76)
      counter = site(floor, u, table.v)
      // Stay to the far side of the entrance to clear the doorpost on
      // portrait phones while fitting the plate and the seller together.
      lens = site(floor, -0.42 * side, -0.78)
    } else if (floor.d > 3) {
      keeper = site(floor, 1.33 * side, -floor.d + 1.34)
      visitor = site(floor, -0.16 * side, -1.28)
      lens = site(floor, -0.36 * side, -1.3)
    } else {
      // The narrowest gallery has only a 54 cm gap between the front
      // screen and the rear display cabinet. Stand under the eaves.
      keeper = site(floor, 1.39, 1.11)
      visitor = site(floor, 0.3, 1.98)
      lens = site(floor, 0.27, 2.05)
    }
    return { id, kind, floor, ...scene(keeper, visitor, counter, lens) }
  })
}

export function stallLocations() {
  return counters.map((item) => {
    const { origin: x, yaw, kind } = item
    const frame = { x, z: -14, c: cos(yaw), s: sin(yaw) }
    const u = [0.23, -0.76, -0.36, 0.64, -0.59, -0.27][kind]
    const keeper = site(frame, u, 0.035)
    const visitor = site(frame, 0, 2.38)
    const counter = site(frame, u, 0.89)
    const lens = site(frame, u * 0.75, 2.53)
    return { ...item, ...scene(keeper, visitor, counter, lens) }
  })
}

const face = new T.Vector3()
export function shopView(camera, location, actor) {
  const { lens, floor, counter } = location
  actor.head.localToWorld(face.set(0, 32, -15))
  const height = !floor ? 1.43 : !counter ? 1.35 : 1.49
  camera.position.set(lens.x, location.y + height, lens.z)
  if (floor && counter && camera.aspect >= 0.81) {
    const shift = 0.57 * floor.side
    camera.position.x += shift * floor.c - 0.59 * floor.s
    camera.position.z -= shift * floor.s + 0.59 * floor.c
  }
  const { x, y, z } = camera.position
  let yaw = atan2(x - face.x, z - face.z)
  if (floor && counter) {
    const toDisplay = atan2(x - counter.x, z - counter.z) - yaw
    yaw += atan2(sin(toDisplay), cos(toDisplay)) * 0.5
  }
  // With the eyes at 30% of the frame, the closest dishes remain above
  // the dialogue panel. Use the live projection so the framing survives
  // device rotations and the camera's field-of-view setting.
  if ((!floor || !counter) && innerHeight <= 510 && camera.aspect > 1) {
    yaw -= atan2(0.46, camera.projectionMatrix.elements[0])
  }
  const rise = atan2(face.y - y, Math.hypot(x - face.x, z - face.z))
  const pitch = atan2(0.4, camera.projectionMatrix.elements[5]) - rise
  camera.rotation.set(-pitch, yaw, 0, 'YXZ')
}
