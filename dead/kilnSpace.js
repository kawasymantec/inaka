// Survey of the concealed workshop, in metres. Haru walks north (−Z).
// Interaction sites are approach positions, except for the centre of the seal.
export const kilnSites = {
  entry: { x: 0, z: 39 },
  exit: { x: 0, z: 42 },
  clue: { x: -2.25, z: 27 },
  wall: { x: 0, z: -8.2 },
  keeper: { x: -5, z: -5 },
  seal: { x: 0, y: 1.68, z: -9.43 },
  winch: { x: 4.55, z: -7.55 },
  ashes: { x: 0, z: -14.3 },
}

// Knots of the lofted tunnel profile (z, clear half-span, crown height).
// Preserve the abrupt changes at the stone door for both bodies and shots.
export const northWall = -9.73
export const doorHalf = 1.75
export const gateLift = 3.88
export const sections = [
  [-18.65, 4, 4.65],
  [-11.2, 4, 4.18],
  [-11.2, doorHalf, 3.48],
  [northWall, doorHalf, 3.48],
  [northWall, 10, 8.6],
  [0, 10, 10.6],
  [9.6, 10, 8.4],
  [11.6, 2.85, 4.65],
  [17.9, 2.3, 3.96],
  [21.4, 2.65, 4.55],
  [23.3, 5.5, 5.4],
  [31.2, 5.5, 5.8],
  [33, 2.55, 4.2],
  [39, 2.35, 3.8],
  [43.65, 2.8, 4.15],
]

// Interior faces of the actual furniture and soot-blackened kiln chambers.
// Fast static collision, shared by the muzzle ray and all agents.
export const fixtures = [
  [-10, -7.63, -9.73, 9.6], // stepped kiln
  [8.75, 10, -9.73, 9.6], // work platforms
  [3.41, 5.69, -9.73, -8.16], // winch
  [-6.8, -3.72, -9.73, -8.36], // foundations
  [-10, -4.5, 6.41, 10.76], // cave-in
  [4.94, 10, 7.06, 10.76],
  [-5.5, -2.93, 25.18, 28.85], // ledger bench
  [-5.5, -3.8, 23.32, 31.1], // stacked ware
  [3.71, 5.5, 23.32, 31.1], // kiln furniture
  [2.18, 3.71, 25.3, 26.98], // treadle wheel
  [2.18, 3.71, 28.7, 30.38],
  [-2.8, -1.04, 34.4, 36.33], // slumped support
  [1.27, 3, 13.28, 16.13], // rubble
  [-10, -4.73, 5.58, 6.43],
  [6.42, 10, 6.75, 7.08],
  [-2.26, -1.713, -9.73, -9.24], // stone door jambs
  [1.713, 2.26, -9.73, -9.24],
  [-2.62, -1.808, 12.682, 13.046], // iron lamp cage
  [-2.62, -1.388, 37.492, 37.831],
  [-4, -1.94, -18.65, -11.2], // remains on both sides
  [1.94, 4, -18.65, -11.2],
  [-4, 4, -18.65, -15.95],
]
// Support timbers have a small vertical lean. Account for that at camera
// height as well as for the hero and projectiles at waist height.
for (const [z, x] of [
  [11.35, 2.27],
  [14.4, 1.94],
  [17.62, 1.72],
  [21.3, 2.02],
  [33.32, 1.87],
  [35.81, 1.89],
  [38.2, 1.71],
  [41.4, 1.84],
]) {
  fixtures.push([-3, -x, z - 0.16, z + 0.16], [x, 3, z - 0.16, z + 0.16])
}

export function kilnBlocked(x, z, r = 0, open = 0) {
  const left = z - r,
    right = z + r
  if (left <= sections[0][0] || right >= sections.at(-1)[0]) return true
  if (open < 0.83 && right >= -11.2) {
    if (left <= northWall) return true
    // The wooden cross brace stands proud of the stone, just behind the target.
    if (left < -9.477 && Math.abs(x) < doorHalf + r) return true
  }
  // A disc must clear every segment its projection touches. Test the
  // endpoints of the clipped span as the wall is linear between knots.
  const reach = Math.abs(x) + r
  for (let i = 1; i < sections.length; i++) {
    const [za, wa] = sections[i - 1]
    const [zb, wb] = sections[i]
    if (zb < left || za > right || za === zb) continue
    const t = (wa < wb ? Math.max(za, left) : Math.min(zb, right)) - za
    if (reach >= wa + ((wb - wa) * t) / (zb - za)) return true
  }
  for (let i = 0; i < fixtures.length; i++) {
    const f = fixtures[i]
    if (x + r > f[0] && x - r < f[1] && right > f[2] && left < f[3]) return true
  }
  return false
}
