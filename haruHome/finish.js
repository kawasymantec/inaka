// Timber, limewash and stone keep the same grain scale as nearby houses.
import { T, cladding, texture, mesh, bake } from '../engine.js'
import { woodwork } from '../architecture.js'
import { bindFragile } from '../shatter.js'

export const beams = woodwork(1.03, 2.43, 0xba9f85)
export const pine = woodwork(1.26, 2.68, 0xfce7bd)
export const sill = woodwork(1.18, 2.54, 0xb58253)
export const stone = cladding('m0', 1.74, 1.52, 0xc9c3b7)
export const iron = 0x3f3930
export const paper = new T.MeshLambertMaterial({
  color: 0xffe7c8,
  emissive: 0xffbe70,
})
export const linen = new T.MeshLambertMaterial({
  color: 0xf4ebd9,
  emissive: 0xffce94,
})
const square = new T.PlaneGeometry()
export function panel(g, mat, x, y, z, w, h) {
  const m = mesh(g, square, mat, x, y, z, w, h)
  m.castShadow = false
  return m
}
export function print(w, h, draw) {
  return new T.MeshLambertMaterial({ map: texture(w, h, draw) })
}
export function series(seed) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}

const contactMat = new T.MeshBasicMaterial({
  map: texture(128, 128, (ctx, w, h) => {
    for (let i = 0; i < 15; i++) {
      ctx.fillStyle = '#24160615'
      ctx.beginPath()
      const r = 28 - i
      ctx.moveTo(i + r, i)
      ctx.arcTo(w - i, i, w - i, h - i, r)
      ctx.arcTo(w - i, h - i, i, h - i, r)
      ctx.arcTo(i, h - i, i, i, r)
      ctx.arcTo(i, i, w - i, i, r)
      ctx.fill()
    }
  }),
  transparent: true,
  depthWrite: false,
})
export function contact(g, x, y, z, w, d) {
  const m = panel(g, contactMat, x, y + 0.002, z, w, d)
  m.rotation.x = -Math.PI / 2
  return m
}

// A late addition to the scene, so batch separately from the town. Preserve
// each unit box's local scale and cedar cut when assembling the instances.
export function pack(g) {
  bake(g)
  const groups = new Map()
  g.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh) return
    const id = m.geometry.id + '/' + m.material.id
    if (!groups.has(id)) groups.set(id, [])
    groups.get(id).push(m)
  })
  const inv = g.matrixWorld.clone().invert()
  const matrix = new T.Matrix4()
  for (const parts of groups.values()) {
    if (parts.length < 2) {
      bindFragile(parts)
      continue
    }
    const [m] = parts
    const draw = new T.InstancedMesh(m.geometry, m.material, parts.length)
    draw.castShadow = m.castShadow
    draw.receiveShadow = m.receiveShadow
    for (const [i, o] of parts.entries()) {
      draw.setMatrixAt(i, matrix.multiplyMatrices(inv, o.matrixWorld))
      o.removeFromParent()
    }
    bindFragile(parts, draw)
    g.add(draw)
  }
  function trim(parent) {
    for (let i = parent.children.length - 1; i >= 0; i--) {
      const child = parent.children[i]
      if (!child.isGroup) continue
      trim(child)
      if (!child.children.length) parent.remove(child)
    }
  }
  trim(g)
  g.updateMatrixWorld(true)
  g.traverse((o) => {
    o.matrixAutoUpdate = false
    o.matrixWorldAutoUpdate = false
  })
}
