// A walk leaves uploads from many different streets in WebGL. The scene
// and original arrays/images stay in memory so Three can upload just the
// visible area on its next draw. Never clear the actual game objects.
export function releaseVillageBuffers(
  scene,
  { final = false, resources = new Set() } = {},
) {
  const materials = new Set()
  scene.traverse((o) => {
    if (o.geometry && !o.isSprite) resources.add(o.geometry)
    if (o.isInstancedMesh && !o.morphTexture) resources.add(o)
    if (final && o.customDepthMaterial) collect(o.customDepthMaterial)
    if (final && o.customDistanceMaterial) collect(o.customDistanceMaterial)
    const m = o.material
    if (!m) return
    if (Array.isArray(m)) m.forEach(collect)
    else collect(m)
  })
  function collect(m) {
    if (materials.has(m)) return
    materials.add(m)
    // A return to the village uses the same shader programs. Only release
    // those on teardown, otherwise the first playable frame has to recompile.
    if (final) resources.add(m)
    for (const value of Object.values(m)) collectMap(value)
    if (m.uniforms)
      for (const uniform of Object.values(m.uniforms))
        collectMap(uniform?.value)
  }
  function collectMap(texture) {
    if (Array.isArray(texture)) {
      for (const t of texture)
        if (t?.isTexture && !t.isRenderTargetTexture) resources.add(t)
      return
    }
    if (texture?.isTexture && !texture.isRenderTargetTexture)
      resources.add(texture)
  }
  for (const resource of resources) resource.dispose()
}
