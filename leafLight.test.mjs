import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { leafLight } from './leafLight.js'
import { solar } from './vista.js'
import { riceVisibility } from './riceVisibility.js'

test('leaf tint uses the Lambert shadow and sky in the existing pass', () => {
  const { vertexShader, fragmentShader } = T.ShaderLib.lambert
  const shader = { uniforms: {}, vertexShader, fragmentShader }
  leafLight(shader, 'step(.4,vMapUv.x)')
  assert.equal(shader.vertexShader, vertexShader)
  assert.equal(shader.uniforms.leafSun, solar.sunRay)
  assert.equal(shader.uniforms.leafRain, solar.showers)
  assert.equal(shader.uniforms.leafNight, solar.twilight)
  const code = shader.fragmentShader.replace(
    '#include <lights_fragment_begin>',
    T.ShaderChunk.lights_fragment_begin,
  )
  const beforeOutput = code.slice(0, code.indexOf('#include <opaque_fragment>'))
  assert.match(
    beforeOutput,
    /vec3 geometryViewDir[\s\S]*-dot\(geometryViewDir,/,
  )
  assert.match(
    beforeOutput,
    /outgoingLight\+=reflectedLight.directDiffuse[^;]+step\(\.4,vMapUv.x\)/,
  )
  assert.match(beforeOutput, /\(1.-leafRain\)\*\(1.-leafNight\)/)
})

function cameraAt(aspect) {
  const camera = new T.PerspectiveCamera(58, aspect, 0.08, 400)
  camera.position.set(0, 2.4, 0)
  camera.rotation.set(-0.48, 0, 0, 'YXZ')
  camera.updateMatrixWorld()
  return camera
}
test('moving phone guard retains every visible blade until the next rebuild', () => {
  const sun = new T.Vector3(0.4, 0.8, 0.1).normalize()
  for (const aspect of [0.47, 1.94]) {
    const camera = cameraAt(aspect)
    const { update, visible } = riceVisibility()
    assert.ok(update(camera, sun))
    assert.ok(!visible(0, 0, 6.9))
    camera.position.x += 0.36
    camera.rotation.y += 0.06
    camera.updateMatrixWorld()
    assert.ok(!update(camera, sun))
    const clip = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      ),
    )
    const blade = new T.Sphere(new T.Vector3(), 0.85)
    for (let x = -7; x <= 7; x += 0.28)
      for (let z = -7; z <= 7; z += 0.33) {
        blade.center.set(x, 0.36, z)
        if (clip.intersectsSphere(blade)) assert.ok(visible(x, 0, z))
      }
    camera.rotation.y += 0.01
    camera.updateMatrixWorld()
    assert.ok(update(camera, sun))
    camera.fov = 68
    camera.updateProjectionMatrix()
    assert.ok(update(camera, sun))
    camera.position.y -= 0.38
    camera.updateMatrixWorld()
    assert.ok(update(camera, sun))
  }
})

test('sunward rice can cast a shadow into the frame from outside the crop', () => {
  const camera = cameraAt(0.45)
  const view = riceVisibility()
  const sun = new T.Vector3(0, 1, 0)
  view.update(camera, sun)
  assert.ok(!view.visible(4.8, 0, -3))
  sun.set(1, 0.21, 0).normalize()
  assert.ok(view.update(camera, sun))
  assert.ok(view.visible(4.8, 0, -3))
  assert.ok(!view.visible(-4.8, 0, -3))
})
