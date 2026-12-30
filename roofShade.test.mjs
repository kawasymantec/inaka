import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {
  shadeGround,
  canopy,
  finishGroundShade,
  registerRoofShade,
} from './groundShade.js'
import { solar } from './vista.js'
import { storeRoofs } from './roofShade.js'

test('遠景の屋根は向きと標高を保ち、樹木の遮蔽を上書きしない', () => {
  const size = 21
  const data = new Uint8Array(size * size * 2)
  const height = (x, z) => data[2 * (x + 10 + (z + 10) * size) + 1]
  for (let i = 0; i < data.length; i += 2) data[i] = (i * 43) % 255
  const before = data.filter((_, i) => i % 2 === 0)
  // Overhang volumes in collision.js use half-extents and a rotated basis.
  const roof = {
    x: -779,
    z: -1379,
    w: 7,
    d: 3,
    c: 0,
    s: 1,
    underside: 102,
    top: 105,
  }
  storeRoofs(data, size, size, [roof])
  assert.equal(height(0, 0), 104)
  assert.equal(height(0, -3), height(0, 3))
  assert.equal(height(0, 3), 104)
  assert.equal(height(4, 0), 0)
  // The final 3 m beyond the eaves fall below ground to soften filtering.
  const edge = height(3, 0)
  assert.ok(edge < 96)
  assert.ok(height(1, 0) < height(0, 0))
  storeRoofs(data, size, size, [
    { ...roof, underside: 96, top: 99 },
    { ...roof, c: 1, s: 0, underside: undefined },
    { ...roof, c: 1, s: 0, d: 0.16 },
  ])
  assert.equal(height(0, 0), 104)
  assert.equal(height(3, 0), edge)
  assert.deepEqual(
    data.filter((_, i) => i % 2 === 0),
    before,
  )
})

test('入口の敷石と独自シェーダーの土を同じ影で照らし、元の仕上げを保つ', () => {
  const floor = shadeGround(new T.MeshLambertMaterial())
  const soil = new T.MeshLambertMaterial()
  soil.customProgramCacheKey = () => 'soil'
  soil.onBeforeCompile = (shader) => {
    shader.uniforms.sunRay = solar.sunRay
    shader.fragmentShader =
      'uniform vec3 sunRay;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        'diffuseColor.rgb*=.52;',
      )
  }
  assert.equal(shadeGround(soil), soil)
  assert.notEqual(floor.customProgramCacheKey(), soil.customProgramCacheKey())
  for (const m of [soil, floor]) {
    const shader = { ...T.ShaderLib.lambert, uniforms: {} }
    m.onBeforeCompile(shader)
    assert.equal(shader.uniforms.canopy, canopy)
    assert.equal(shader.uniforms.sunRay, solar.sunRay)
    assert.equal(shader.fragmentShader.match(/uniform vec3 sunRay;/g).length, 1)
    assert.match(
      shader.vertexShader,
      /worldpos_vertex>[\s\S]*xz=worldPosition.xz;/,
    )
    assert.match(
      shader.fragmentShader,
      /texture2D\(canopy,[\s\S]*textureLod\(canopy,/,
    )
    if (m === soil)
      assert.match(shader.fragmentShader, /diffuseColor.rgb\*=.52;/)
  }
})

test('当たり判定を追加せずに祭りの庇と通常の屋根を同じ画像に記録する', () => {
  const atlas = new T.DataTexture(
    new Uint8Array(21 * 21 * 2),
    21,
    21,
    T.RGFormat,
  )
  const roofs = [
    { x: -789, z: -1379, c: 1, s: 0, w: 4, d: 3, underside: 104, top: 107 },
  ]
  registerRoofShade(-769, -1379, 4.23, 3.04, 0.18, 101, 101.26)
  finishGroundShade(atlas, roofs)
  assert.equal(roofs.length, 1)
  assert.equal(canopy.value, atlas)
  assert.equal(atlas.image.data[2 * (15 + 10 * 21) + 1], 101)
  assert.ok(atlas.image.data[2 * (5 + 10 * 21) + 1] >= 104)
})
