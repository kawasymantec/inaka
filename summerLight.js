// Camera-local shadows and a low resolution, sky-only lighting probe.
// Neither pass needs a second copy of the village or an external HDR file.
import * as T from 'three'
import { mobileGPU } from './quality.js'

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

  function update(camera, time) {
    const ray = solar.sunRay.value
    // Centre just ahead of the eye. Snap in the light's own XY plane to
    // prevent sub-texel crawling on roof edges as the camera tracks Haru.
    camera.getWorldDirection(eye).multiplyScalar(5).add(camera.position)
    const width = shadow.camera.right - shadow.camera.left
    if (
      !shadow.map ||
      width !== lastWidth ||
      !mobileGPU ||
      time < lastShadow ||
      time - lastShadow >= 1 / 32 ||
      center.distanceToSquared(eye) > 0.64 ||
      shadowRay.dot(ray) < 0.9998
    ) {
      const pitch = width / shadow.mapSize.x
      lastWidth = width
      shadowRay.copy(ray)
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
    lastShadow = -Infinity
    // The dome borrows the visible panorama's material and geometry.
  }
  return { update, release }
}
