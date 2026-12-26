// A low, oscillating summer fan. Mesh the blades with a shallow helical
// pitch and use one draw for the wire cage, motor and central badge.
import { T, group, box, line, cyl, mesh, bake } from '../engine.js'
import { solid } from './plot.js'
import { contact } from './finish.js'
const { PI, sin, cos } = Math
const enamel = 0xced5bc,
  grille = 0xa8b1a9,
  teal = 0x448989
export function fan(g, room) {
  const x = 3.813,
    z = -6.614
  const p = group(room, x, 0, z, -0.736)
  contact(p, 0, 0, 0, 0.46, 0.447)
  cyl(p, enamel, 0, 0.034, 0, 0.146, 0.068, 0.177, 21)
  cyl(p, 0x697b77, 0, 0.007, 0, 0.175, 0.014, 0.175, 21)
  cyl(p, teal, 0, 0.179, 0, 0.041, 0.239, 0.077, 11)
  cyl(p, grille, 0, 0.336, 0, 0.027, 0.183, 0.027, 9)
  for (let i = 0; i < 4; i++)
    box(
      p,
      i === 0 ? 0x9a473a : enamel,
      -0.046 + i * 0.03,
      0.074,
      0.095,
      0.023,
      0.015,
      0.044,
    )
  line(p, 0x312e28, [0.067, 0.008, -0.111], [0.173, 0.005, -0.335], 0.006)
  line(p, 0x312e28, [0.173, 0.005, -0.335], [0.373, 0.009, -0.221], 0.006)
  solid(x, z, 0.391, 0.363, 0.89)
  const head = group(g, x, 0.488, z)
  const mount = group(head, 0, -0.012, 0)
  box(mount, teal, 0, 0.016, 0, 0.07, 0.188, 0.093)
  const wheel = group(head, 0, 0.114, 0.086)
  wheel.rotation.x = -0.072
  cyl(wheel, enamel, 0, 0, -0.106, 0.088, 0.202, 0.091, 17).rotation.x = PI / 2
  cyl(wheel, 0x40534f, 0, 0.081, -0.149, 0.013, 0.045)
  const guard = group(wheel)
  const ring = new T.TorusGeometry(0.206, 0.004, 5, 38)
  mesh(guard, ring, grille, 0, 0, 0)
  for (let k of [-1, 1]) {
    const front = 0.049 * k
    mesh(guard, ring, grille, 0, 0, front * 0.78, 0.956, 0.956, 0.956)
    for (let i = 0; i < 32; i++) {
      const a = (i * PI) / 16
      line(
        guard,
        grille,
        [0.024 * cos(a), 0.024 * sin(a), 0.072 * k],
        [0.199 * cos(a), 0.199 * sin(a), front * 0.78],
        0.0017,
        4,
      )
      line(
        guard,
        grille,
        [0.199 * cos(a), 0.199 * sin(a), front * 0.78],
        [0.206 * cos(a), 0.206 * sin(a), 0],
        0.00165,
        4,
      )
    }
  }
  cyl(guard, teal, 0, 0, 0.069, 0.041, 0.023, 0.041, 15).rotation.x = PI / 2
  cyl(guard, enamel, 0, 0, 0.083, 0.029, 0.007, 0.029, 15).rotation.x = PI / 2
  bake(head)
  const blades = group(head, 0, 0.114, 0.086)
  blades.rotation.x = -0.072
  const surf = new T.SphereGeometry(1, 14, 7)
  const pos = surf.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const dx = pos.getX(i),
      dy = pos.getY(i)
    pos.setXYZ(
      i,
      0.051 * dx + 0.041 * dy * dy,
      0.106 + 0.086 * dy,
      0.007 * pos.getZ(i) + 0.019 * dx,
    )
  }
  surf.computeVertexNormals()
  for (let j = 0; j < 4; j++)
    mesh(blades, surf, teal, 0, 0, 0).rotation.z = (j * PI) / 2
  bake(blades)
  return (t) => {
    head.visible = room.visible
    if (!head.visible) return
    head.rotation.y = -0.736 + 0.351 * sin(t * 0.416)
    blades.rotation.z = t * 9.471
  }
}
