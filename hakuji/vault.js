import { group, rig } from './modelParts.js'
import { withStripLights } from './stripLights.js'
const PI = Math.PI

// Both the briefing about the 1966 discovery and the raid use the same radial
// clamps, pipes and catwalk. Leave the first ceiling bays open on breach.
export function vaultShell(scene, breached = false) {
  const { root, box, cylinder, rod, done } = withStripLights(
    rig(null, '白磁一号／保管庫'),
  )
  scene.add(root)
  const steel = 0x46536b,
    dark = 0x191e2d
  box(root, dark, 0, -14.7, 6, 41, 0.7, 72)
  box(root, dark, 0, 0, -6, 41, 40, 0.51)
  const jaws = []
  for (let i = 0; i < 8; i++) {
    const side = group(root)
    side.rotation.z = (i * PI) / 4
    const roof = breached && (i === 0 || i === 1 || i === 7)
    if (roof) box(side, 0x272d39, 0, 17.3, 30.4, 14, 0.53, 20.2)
    else box(side, 0x272d39, 0, 17.3, 17, 14, 0.53, 47)
    for (let j = 0; j < 7; j++) {
      if (roof && j < 5) continue
      const z = j * 5.24 - 3
      box(side, steel, 0, 16.82, z, 14, 0.87, 0.37)
      box(side, dark, 0, 16.35, z, 14, 0.14, 0.56)
      for (const k of [-1, 1]) {
        box(side, dark, k * 5.56, 16.03, z + 0.22, 1.81, 0.56, 1.34)
        box(side, -0xff8135, k * 5.56, 15.73, z + 0.25, 1.7, 0.041, 0.124)
        rod(
          side,
          0x8d6845,
          [k * 4.14, 16.14, z],
          [k * 4.14, 16.14, z + 5.26],
          0.098,
        )
      }
    }
    const jaw = group(side)
    if (roof) jaw.visible = false
    jaws.push(jaw)
    box(jaw, steel, 0, 13.44, 0, 4.83, 2.18, 2.17)
    box(jaw, dark, 0, 13.87, 1.12, 4.94, 0.82, 0.216)
    for (let j = -3; j <= 3; j++) {
      box(
        jaw,
        0xebaa4a,
        j * 0.656,
        13.87,
        1.26,
        0.29,
        0.71,
        0.071,
        [0, 0, 0.42],
      )
      box(jaw, -0x62efff, j * 0.48, 12.78, 1.15, 0.29, 0.12, 0.042)
    }
    if (roof) continue
    for (const k of [-1, 1]) {
      rod(side, steel, [k * 2.96, 16.56, 0], [k * 2.3, 14.13, 0], 0.44)
      cylinder(side, 0x866645, k * 1.61, 15.06, 0, 0.24, 3.62)
      for (let j = 0; j < 5; j++)
        box(side, steel, k * 4.4, 13.2 + j * 0.41, 0, 2.8, 0.19, 1.69)
    }
  }
  for (const k of [-1, 1]) {
    for (let j = 0; j < 14; j++) {
      box(root, dark, k * 5.11, -13.93, j * 2.5, 2, 0.51, 2.56)
      box(root, -0x84daff, k * 5.94, -13.64, j * 2.5, 0.11, 0.03, 1.96)
      box(root, steel, k * 4.34, -12.91, j * 2.5, 0.082, 1.86, 0.083)
    }
    for (const y of [-12.08, -12.64])
      rod(root, 0xecd597, [k * 4.34, y, 0], [k * 4.34, y, 34], 0.067)
  }
  done()
  return { root, jaws }
}
