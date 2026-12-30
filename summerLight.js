// Camera-local shadows and a low resolution, sky-only lighting probe.
// Neither pass needs a second copy of the village or an external HDR file.
import * as T from 'three'
import { mobileGPU } from './quality.js'

// Cull only the shadow draw. A wall outside the shot can shade the water
// in view. Sweep its box away from the sun down to the bed. Include another
// 1.5 m below the lowest stone for sloping reaches and a soft shadow edge.
const sweep = new T.Box3()
export function castsOnBank(bounds, ray, frustum) {
  sweep.copy(bounds)
  const { min, max } = sweep
  min.y -= 1.5
  const depth = (max.y - min.y) / Math.max(0.07, ray.y)
  min.x -= depth * Math.max(0, ray.x)
  max.x -= depth * Math.min(0, ray.x)
  min.z -= depth * Math.max(0, ray.z)
  max.z -= depth * Math.min(0, ray.z)
  // Guard camera motion between updates of the detail frustum.
  return frustum.intersectsBox(sweep.expandByScalar(1.35))
}

export function summerLight(renderer, scene, sun, panorama, solar) {
  const sky = new T.Scene()
  const shell = panorama.clone()
  shell.position.set(0, 0, 0)
  shell.scale.setScalar(0.02)
  sky.add(shell)
  const supported =
    renderer.extensions.has('EXT_color_buffer_float') ||
    renderer.extensions.has('EXT_color_buffer_half_float')
  let generator,
    probe,
    lastSky = -Infinity,
    lastShadow = -Infinity
  const lastRay = new T.Vector3()
  const shadowRay = new T.Vector3()
  const casterPosition = new T.Vector3()
  const casterRotation = new T.Quaternion()
  let tracked = null
  const center = new T.Vector3()
  const right = new T.Vector3(),
    up = new T.Vector3()
  const eye = new T.Vector3()
  const shadow = sun.shadow
  let lastWidth = 0
  shadow.autoUpdate = false
  let clouds = -1,
    evening = -1,
    dawn = -1

  function update(camera, time, vehicle = null) {
    const ray = solar.sunRay.value
    // Centre just ahead of the eye. Snap in the light's own XY plane to
    // prevent sub-texel crawling on roof edges as the camera tracks Haru.
    camera.getWorldDirection(eye).multiplyScalar(5).add(camera.position)
    const width = shadow.camera.right - shadow.camera.left
    // A cached depth map leaves the cab's shadow behind on both the moving
    // cargo bed and the road. Compare the pose with the last shadow draw,
    // including the final braking frame, even if the speed has reached zero.
    const moved =
      vehicle &&
      (vehicle !== tracked ||
        !casterPosition.equals(vehicle.position) ||
        !casterRotation.equals(vehicle.quaternion))
    if (
      !shadow.map ||
      width !== lastWidth ||
      !mobileGPU ||
      moved ||
      time < lastShadow ||
      time - lastShadow >= 1 / 32 ||
      center.distanceToSquared(eye) > 0.64 ||
      shadowRay.dot(ray) < 0.9998
    ) {
      const pitch = width / shadow.mapSize.x
      lastWidth = width
      shadowRay.copy(ray)
      tracked = vehicle
      if (vehicle) {
        casterPosition.copy(vehicle.position)
        casterRotation.copy(vehicle.quaternion)
      }
      center.copy(eye)
      right.set(ray.z, 0, -ray.x).normalize()
      up.crossVectors(ray, right)
      for (const axis of [right, up]) {
        const pos = center.dot(axis)
        center.addScaledVector(axis, Math.round(pos / pitch) * pitch - pos)
      }
      shadow.needsUpdate = true
      lastShadow = time
    }
    sun.target.position.copy(center)
    sun.position.copy(center).addScaledVector(ray, 66)
    if (!supported) return
    const wet = solar.showers.value,
      dusk = solar.twilight.value,
      early = solar.dawn.value
    scene.environmentIntensity = (0.37 + 0.16 * wet) * (1 - 0.55 * dusk)
    // Refresh only at meaningful changes of sun angle or cloud cover.
    // A clock jump or a visit to a different scene must not stall the cache.
    if (
      probe &&
      lastRay.dot(ray) > 0.98 &&
      Math.abs(dusk - evening) < 0.16 &&
      Math.abs(early - dawn) < 0.16 &&
      Math.abs(wet - clouds) < 0.22
    )
      return
    if (
      probe &&
      time >= lastSky &&
      time - lastSky < 3 &&
      lastRay.dot(ray) > 0.9 &&
      Math.abs(wet - clouds) < 0.8
    )
      return
    generator ??= new T.PMREMGenerator(renderer)
    const next = generator.fromScene(sky, 0, 0.1, 12, {
      size: mobileGPU ? 32 : 64,
    })
    scene.environment = next.texture
    probe?.dispose()
    probe = next
    lastRay.copy(ray)
    lastSky = time
    clouds = wet
    evening = dusk
    dawn = early
  }

  function release() {
    scene.environment = null
    probe?.dispose()
    generator?.dispose()
    probe = generator = null
    shadow.dispose()
    shadow.map = null
    tracked = null
    lastShadow = -Infinity
    // The dome borrows the visible panorama's material and geometry.
  }
  return { update, release }
}
