import { T } from './engine.js'

// A single continuous tube runs from inside the sleeve to the wrist.
// Store it in the elbow's local space. The upper rings unrotate with the
// elbow, the lower rings remain fixed to the forearm, and only the few
// rows spanning the bend need intermediate rotations. Spherical rotation
// leaves a round outer elbow even when the hand folds back to the mouth.
const inverse = new T.Quaternion(),
  rest = new T.Quaternion()
const q = new T.Quaternion(),
  v = new T.Vector3()
class Elbow extends T.Mesh {
  last = new T.Quaternion()
  wrist = new T.Quaternion()
  wristWidth = 1
  wristLength = 1
  refit = false
  fitWrist(width, length) {
    if (width === this.wristWidth && length === this.wristLength) return
    this.wristWidth = width
    this.wristLength = length
    this.refit = true
  }
  copy(source, recursive) {
    super.copy(source, recursive)
    // A seated driver can have a different elbow angle from the walking
    // character. Share only the undeformed pattern across those two poses.
    this.pattern = source.pattern
    this.geometry = source.geometry.clone()
    this.last.copy(source.last)
    this.wrist.copy(source.wrist)
    this.wristWidth = source.wristWidth
    this.wristLength = source.wristLength
    this.refit = source.refit
    return this
  }
  updateMatrixWorld(force) {
    const hand =
      this.pattern.articulated && this.parent?.children.find((o) => o.isGroup)
    if (
      this.parent &&
      (this.refit ||
        !this.last.equals(this.parent.quaternion) ||
        (hand && !this.wrist.equals(hand.quaternion)))
    ) {
      this.refit = false
      this.last.copy(this.parent.quaternion)
      if (hand) this.wrist.copy(hand.quaternion)
      inverse.copy(this.last).invert()
      const { position, normal } = this.geometry.attributes
      const { pos, norm, rings, reach } = this.pattern
      for (const [first, end, t, atWrist] of rings) {
        if (atWrist) q.slerpQuaternions(rest, this.wrist, t)
        else q.slerpQuaternions(inverse, rest, t)
        // A tapered forearm scales after bending but the hand scales in
        // its own frame. Match that order near their common ring and
        // use the inverse transpose for the corresponding normals.
        const fit = atWrist && (this.wristWidth !== 1 || this.wristLength !== 1)
        // The tendons draw in above the wrist and widen again at the
        // heel of the hand. Leave the final ring coincident with the palm.
        const width =
          this.wristWidth *
          (fit ? 1 - (1 - this.wristWidth) * 0.53 * 4 * t * (1 - t) : 1)
        const forearm = this.wristWidth
        const length = 1 + (this.wristLength - 1) * t
        for (let i = first; i < end; i++) {
          v.fromArray(pos, 3 * i)
          if (atWrist) v.y += reach
          if (fit) v.set(v.x * width, v.y * length, v.z * width)
          v.applyQuaternion(q)
          if (fit) v.set(v.x / forearm, v.y, v.z / forearm)
          if (atWrist) v.y -= reach
          position.setXYZ(i, v.x, v.y, v.z)
          v.fromArray(norm, 3 * i)
          if (fit) v.set(v.x / width, v.y / length, v.z / width)
          v.applyQuaternion(q)
          if (fit) v.set(v.x * forearm, v.y, v.z * forearm).normalize()
          normal.setXYZ(i, v.x, v.y, v.z)
        }
      }
      for (const a of [position, normal]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, 3 * rings.at(-1)[1])
        a.needsUpdate = true
      }
    }
    super.updateMatrixWorld(force)
  }
}
export function elbowSkin(parent, pattern, rows, half, length, attached) {
  const geo = pattern.pattern(),
    rings = []
  const { position, normal } = geo.attributes
  for (let side = 0; side < 2; side++)
    for (let i = 0; i < rows.length; i++) {
      const d = rows[i][0] / length
      const atWrist = !attached && d > 0.762
      const t = atWrist
        ? T.MathUtils.smoothstep(d, 0.762, 0.993)
        : T.MathUtils.smoothstep(d, -0.16, 0.23)
      if (t === 1 && !atWrist) continue
      const first = (side * rows.length + i) * (half + 1)
      rings.push([first, first + half + 1, t, atWrist])
    }
  position.setUsage(T.DynamicDrawUsage)
  normal.setUsage(T.DynamicDrawUsage)
  geo.boundingSphere = new T.Sphere(
    new T.Vector3(),
    attached ? length + 42 : 1.13 * length,
  )
  const skin = new Elbow(geo, pattern.material)
  // The fixed hands share the draw call but never deform. Only retain
  // the rest positions of the section actually updated at each bend.
  const end = 3 * rings.at(-1)[1]
  skin.pattern = {
    rings,
    pos: position.array.slice(0, end),
    norm: normal.array.slice(0, end),
    reach: length,
    articulated: !attached,
  }
  skin.castShadow = skin.receiveShadow = true
  parent.add(skin)
}
