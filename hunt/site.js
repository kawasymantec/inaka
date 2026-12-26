// The ridge follows OSM path 1219538282. The watch post and signs of an
// animal are fictional. All positions refer to the walkable centreline.
const bearing = Math.atan2(69, 19.9)
export const hunter = {
  kind: 'hunter',
  name: '猟師の見張り場',
  note: '西の山道で修一に会い、イノシシの跡を追う',
  x: -580.43,
  z: 227.037,
  yaw: bearing,
  pitch: 0.12,
}
export const tracks = [
  { name: 'ぬかるみの足跡', x: -588.02, z: 224.848 },
  { name: '掘り返された土', x: -599.75, z: 221.465 },
  { name: '泥のついた木', x: -611.48, z: 218.082 },
].map((p) => ({ ...p, kind: 'track', yaw: bearing, pitch: 0.35 }))
export const huntSite = {
  kind: 'hunt',
  name: '西の見晴台',
  note: '夏の山あいの、雑木林を見下ろす見晴台',
  x: -620.45,
  z: 215.495,
  yaw: (-Math.PI * 2) / 9,
  pitch: 0.13,
}

// The path borders a hollow backed by a rising bank, with no intervening
// road or mapped house. Local coordinates are metres to the right and out.
const dx = -Math.sin(huntSite.yaw),
  dz = -Math.cos(huntSite.yaw)
export const clearing = (side, depth) => ({
  x: huntSite.x + dx * depth - dz * side,
  z: huntSite.z + dz * depth + dx * side,
})

// The steps face the path. Keep the observation point inside the railing.
export const deck = clearing(-0.45, 2.4)
// The adjacent public park is far below this stretch of mountain path.
export function mountainDistrict(p) {
  if (Math.abs(p.x - hunter.x) > 115 || Math.abs(p.z - hunter.z) > 65) return
  if (Math.hypot(p.x - huntSite.x, p.z - huntSite.z) < 7) return huntSite.name
  return '西の山道'
}
export const eyeHeight = 2.47
