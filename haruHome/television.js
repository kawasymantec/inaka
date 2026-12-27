import { T, group, box, cyl, mesh, texture } from '../engine.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { beams, sill, iron, contact, panel } from './finish.js'
import { tv, table, solid } from './plot.js'

// Lacquered cabinet and a deep tube set, with a faint reflection of the shoji.
export function television(room) {
  const g = group(room, tv.x, 0, tv.z, -Math.PI / 2)
  solid(tv.x, tv.z, 0.58, 1.13, 1.13)
  contact(g, 0, 0, 0, 1.33, 0.75)
  box(g, beams, 0, 0.2, 0, 1.08, 0.33, 0.47)
  for (const k of [-1, 1]) {
    box(g, iron, 0.38 * k, 0.044, 0, 0.15, 0.088, 0.36)
    box(g, sill, 0.264 * k, 0.2, 0.246, 0.514, 0.264, 0.036)
    box(g, iron, 0.264 * k, 0.229, 0.275, 0.15, 0.031, 0.021)
  }
  box(g, sill, 0, 0.387, 0, 1.15, 0.069, 0.565)
  box(g, iron, 0, 0.451, 0, 0.72, 0.06, 0.405)
  mesh(
    g,
    new RoundedBoxGeometry(0.96, 0.651, 0.466, 2, 0.049),
    0x211f20,
    0,
    0.8,
    0,
  )
  mesh(
    g,
    new RoundedBoxGeometry(0.89, 0.553, 0.05, 2, 0.018),
    0x424140,
    0,
    0.806,
    0.22,
  )
  const glass = new T.MeshBasicMaterial({
    map: texture(384, 288, (a, w, h) => {
      const grad = a.createLinearGradient(0, 0, 30, h)
      grad.addColorStop(0, '#0a1118')
      grad.addColorStop(1, '#35454c')
      a.fillStyle = grad
      a.fillRect(0, 0, w, h)
      a.save()
      a.translate(248, 0)
      a.transform(1, 0.079, -0.22, 1, 0, 0)
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 5; i++) {
          a.fillStyle = 'rgba(204,230,237,' + (0.075 - 0.01 * i) + ')'
          a.fillRect(j * 25, i * 37, 22, 33)
        }
      a.restore()
    }),
  })
  panel(g, glass, -0.047, 0.805, 0.248, 0.738, 0.498)
  for (let i = 0; i < 19; i++)
    box(g, 0x19191c, 0.368, 0.661 + 0.011 * i, 0.249, 0.084, 0.005, 0.008)
  for (const y of [0.91, 1])
    cyl(g, 0x171b1c, 0.368, y, 0.26, 0.036, 0.029, 0.036, 24).rotation.x =
      Math.PI / 2
  box(
    g,
    new T.MeshBasicMaterial({ color: 0xfc7035 }),
    0.37,
    0.607,
    0.255,
    0.024,
    0.01,
    0.008,
  )
  const switchBase = group(room, table.x - 0.127, 0.249, table.z + 0.397)
  box(switchBase, iron, 0, 0.004, 0, 0.129, 0.089, 0.054)
  for (const [r, z, c] of [
    [0.039, 0.034, 0xa89262],
    [0.031, 0.046, 0x11263c],
    [0.026, 0.054, new T.MeshBasicMaterial({ color: 0x43dafa })],
  ]) {
    cyl(switchBase, c, 0, 0.002, z, r, 0.012, r, 36).rotation.x = Math.PI / 2
  }
}
