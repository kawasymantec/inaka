import test, { afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { gear } from './records.js'
import { makeProp, disposeArmsProps } from './arms.js'

afterEach(disposeArmsProps)

test('The tools are balanced about their loot anchors and batch rigid sections', () => {
  const surfaces = new Set()
  for (const id of Object.keys(gear)) {
    if (id === 'hands') continue
    const model = makeProp(id)
    const bounds = new Box3().setFromObject(model, true)
    const size = bounds.getSize(new Vector3())
    assert.ok(bounds.getCenter(new Vector3()).length() < 1e-6, id)
    assert.ok(
      size.y >= Math.max(size.x, size.z) && size.y > 0.05 && size.y < 1.5,
      id,
    )
    assert.ok(Math.abs(model.userData.length - size.y) < 1e-6, id)
    let draws = 0
    model.traverse((o) => {
      if (!o.isMesh) return
      draws++
      surfaces.add(o.material)
      const { attributes, index } = o.geometry
      for (const a of Object.values(attributes))
        assert.ok(a.array.every(Number.isFinite), id)
      assert.ok(
        attributes.uv.array.every((u) => u >= 0 && u <= 1),
        id,
      )
      assert.ok(
        index.array.every((i) => i < attributes.position.count),
        id,
      )
    })
    assert.ok(draws > 0 && draws <= 3, id)
  }
  assert.equal(surfaces.size, 1)
})

test('Moving one tool leaves loot and thrown copies unchanged', () => {
  for (const [id, part] of [
    ['rifle', 'bolt'],
    ['shotgun', 'barrel'],
    ['bell', 'chime'],
    ['saw', 'teeth'],
  ]) {
    const a = makeProp(id).getObjectByName(part)
    const b = makeProp(id).getObjectByName(part)
    assert.ok(a && b)
    a.rotation.x = 0.5
    assert.ok(b.rotation.x === 0)
    assert.ok(makeProp(id).getObjectByName(part).rotation.x === 0)
  }
})

test('In the final summer the 17 potters each have a signed votive strip', () => {
  const names = new Set(),
    shells = new Set(),
    strips = new Set()
  for (let i = 0; i < 17; i++) {
    const bell = makeProp('memorialBell', i).getObjectByName('memorialBell')
    const name = bell.userData.dedication
    assert.ok(name)
    names.add(name)
    shells.add(bell.getObjectByName('body').geometry)
    strips.add(
      bell.getObjectByName('tag-' + i).getObjectByName('body').geometry,
    )
  }
  assert.equal(names.size, 17)
  assert.equal(shells.size, 1)
  assert.equal(strips.size, 17)
})

test('Chapter teardown releases shared buffers once and a replay builds fresh ones', () => {
  const a = makeProp('rifle').getObjectByName('body')
  const b = makeProp('rifle').getObjectByName('body')
  assert.equal(a.geometry, b.geometry)
  let released = 0
  for (const resource of [a.geometry, a.material])
    resource.addEventListener('dispose', () => released++)
  disposeArmsProps()
  disposeArmsProps()
  assert.equal(released, 2)
  const c = makeProp('rifle').getObjectByName('body')
  assert.notEqual(a.geometry, c.geometry)
  assert.notEqual(a.material, c.material)
})
