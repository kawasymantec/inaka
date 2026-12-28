// A walk leaves uploads from many different streets in WebGL. The scene
// and original arrays/images stay in memory so Three can upload just the
// visible area on its next draw. Never clear the actual game objects.
export function releaseVillageBuffers(scene) {
  const resources = new Set()
  scene.traverse((o) => {
    if (o.geometry && !o.isSprite) resources.add(o.geometry)
    if (o.isInstancedMesh && !o.morphTexture) resources.add(o)
    const m = o.material
    if (!m) return
    if (Array.isArray(m)) m.forEach(collect)
    else collect(m)
  })
  function collect(m) {
    for (const texture of [m.map, m.emissiveMap]) {
      if (texture?.image && !texture.isRenderTargetTexture)
        resources.add(texture)
    }
  }
  for (const resource of resources) resource.dispose()
}
