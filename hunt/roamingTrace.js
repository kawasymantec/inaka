// Match the centre of the last rendered frame. Only query scene geometry
// when firing, and skip the thousands of decorative meshes in the valley.
import * as T from 'three'

const limit = 108
const ray = new T.Raycaster()
const local = new T.Ray()
const bounds = new T.Box3()
const point = new T.Vector3()
const probe = new T.Vector3()

// Use the same rotated footprints and roof heights as the chase camera.
// Testing the continuous ray also catches thin poles between terrain samples.
function obstruction(b, ground) {
  if (b.breakable || (!b.height && b.top === undefined)) return
  const { x, y, z } = ray.ray.origin
  const d = ray.ray.direction
  const dx = x - b.x,
    dz = z - b.z
  local.origin.set(dx * b.c - dz * b.s, y, dx * b.s + dz * b.c)
  local.direction.set(d.x * b.c - d.z * b.s, d.y, d.x * b.s + d.z * b.c)
  if (
    Math.abs(local.origin.x) > b.w + Math.abs(local.direction.x) * ray.far ||
    Math.abs(local.origin.z) > b.d + Math.abs(local.direction.z) * ray.far
  )
    return
  const base = b.underside ?? ground(b.x, b.z)
  bounds.min.set(-b.w, base, -b.d)
  bounds.max.set(b.w, b.top ?? base + b.height, b.d)
  if (!local.intersectBox(bounds, point)) return
  return point.distanceTo(local.origin)
}

export function traceShot(
  camera,
  {
    blocks,
    ground,
    footLevel,
    waterAt,
    crowd,
    cyclist,
    car,
    breakables,
    wildlife,
    fragileHit,
  },
  observer = camera.position,
) {
  ray.ray.origin.copy(camera.position)
  camera.getWorldDirection(ray.ray.direction)
  // A shoulder camera is behind the character. Geometry behind her
  // shoulders must not intercept the centre of the image.
  ray.near = Math.max(
    camera.near,
    point.subVectors(observer, camera.position).dot(ray.ray.direction) - 0.22,
  )
  ray.far = limit
  let kind = 'air',
    target,
    near = false
  const hits = []
  function test(o, radius, type, item) {
    if (!o.visible || ray.ray.distanceSqToPoint(o.position) > radius * radius)
      return
    o.traverseVisible((piece) => {
      if (!piece.isMesh || !piece.material.depthWrite) return
      hits.length = 0
      ray.intersectObject(piece, false, hits)
      if (hits.length && hits[0].distance < ray.far) {
        ray.far = hits[0].distance
        kind = type
        target = item
      }
    })
  }
  for (const b of breakables) test(b.g, 1, 'cargo', b)
  test(car, 2.8, 'truck')
  for (const a of crowd.cast) {
    if (a.p.distanceToSquared(observer) < 26 * 26) near = true
    test(a.actor.g, 2.2, 'person', a.p)
  }
  if (cyclist.p.distanceToSquared(observer) < 26 * 26) near = true
  test(cyclist.g, 2.2, 'person', cyclist.p)
  // Limit the ray before the architectural proxies. Display cases have
  // a small walking buffer in front of their real pane and cups.
  let solidLimit = ray.far
  for (const b of blocks) {
    if (b.house && (observer.x - b.x) ** 2 + (observer.z - b.z) ** 2 < 18 ** 2)
      near = true
    const distance = obstruction(b, ground)
    if (!b.display && distance >= ray.near && distance < solidLimit)
      solidLimit = distance
    if (distance >= ray.near && distance < ray.far) {
      ray.far = distance
      kind = 'wall'
      target = b
    }
  }

  const origin = ray.ray.at(ray.near, new T.Vector3())
  const glassLimit = Math.min(
    solidLimit,
    ray.far + (kind === 'wall' && target.display ? 1.15 : 0),
  )
  const item = fragileHit?.(origin, ray.ray.direction, glassLimit - ray.near)
  if (item && item.distance + ray.near <= glassLimit) {
    kind = item.kind
    target = item
    ray.far = item.distance + ray.near
  }
  const animal = wildlife?.hit(origin, ray.ray.direction, ray.far - ray.near)
  if (animal && animal.distance + ray.near < ray.far) {
    kind = 'wildlife'
    target = animal
    ray.far = animal.distance + ray.near
  }
  // A stream has a lowered river bed. Testing the raw DEM here would stop
  // shots in midair over the channel and suppress the splash entirely.
  function surface(t) {
    const { x, y, z } = ray.ray.at(t, probe)
    const level = waterAt(x, z)
    if (level !== undefined && y <= level) return 'water'
    if (y <= footLevel(x, z)) return 'earth'
  }
  for (let d = ray.near; d <= ray.far; d += 0.16) {
    const end = Math.min(d + 0.16, ray.far)
    if (!surface(end)) continue
    let lo = d,
      hi = end
    for (let i = 0; i < 6; i++) {
      const mid = (lo + hi) * 0.5
      if (surface(mid)) hi = mid
      else lo = mid
    }
    ray.far = hi
    kind = surface(hi)
    target = undefined
    break
  }
  const location = ray.ray.at(ray.far, new T.Vector3())
  const severity =
    kind === 'person'
      ? 2
      : Number(
          near ||
            kind === 'truck' ||
            kind === 'cargo' ||
            kind === 'glass' ||
            kind === 'pottery' ||
            !!target?.house,
        )
  return {
    kind,
    target,
    location,
    direction: ray.ray.direction.clone(),
    severity,
  }
}
