// Rebuild the small buffer of individual hills only when the eye, projection
// or sun has moved far enough to invalidate its guard band.
import * as T from 'three'

export function riceVisibility() {
  const frustum = new T.Frustum(),
    clip = new T.Matrix4(),
    projection = new T.Matrix4(),
    eye = new T.Vector3(Infinity, 0, 0),
    look = new T.Quaternion(),
    sun = new T.Vector3(),
    hill = new T.Sphere(new T.Vector3(), 2.1)
  function update(camera, ray) {
    if (
      eye.distanceToSquared(camera.position) < 0.37 ** 2 &&
      Math.abs(look.dot(camera.quaternion)) > 0.9995 &&
      projection.equals(camera.projectionMatrix) &&
      sun.dot(ray) > 0.9999
    )
      return false
    eye.copy(camera.position)
    look.copy(camera.quaternion)
    projection.copy(camera.projectionMatrix)
    sun.copy(ray)
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      clip.multiplyMatrices(projection, camera.matrixWorldInverse),
    )
    // Include off-screen leaves whose shadows could fall into view, even
    // at grazing angles. Plane normals point into the camera frustum.
    const shadow = 1.1 / Math.max(0.07, sun.y)
    for (const plane of frustum.planes)
      plane.constant += shadow * Math.max(0, -plane.normal.dot(sun))
    return true
  }
  function visible(x, y, z) {
    // 1 m for a bent leaf, .37 m between updates and .73 m for camera
    // rotation and the change in shadow direction during that interval.
    hill.center.set(x, y + 0.36, z)
    return frustum.intersectsSphere(hill)
  }
  return { update, visible }
}
