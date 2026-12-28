// Textures in this set belong to the episode. Keep their actual GPU
// allocation across shots, including the gap between the news and launch.
const retained = new WeakSet()
export function retainTexture(texture) {
  retained.add(texture)
  return texture
}
export function isRetained(resource) {
  return retained.has(resource)
}
export function disposeLocal(resource) {
  if (!isRetained(resource)) resource?.dispose?.()
}

// Dispose local sets on their last cut. The village, actor meshes and
// their portrait atlases are owned by the main game.
export function releaseSet(root) {
  const released = new Set()
  function drop(r) {
    if (!r || released.has(r)) return
    released.add(r)
    disposeLocal(r)
  }
  root?.traverse((o) => {
    if (o.userData.crewCast) {
      // Elbow.copy duplicates the skinned sleeve. In-between finger
      // positions are private to each actor too. The wardrobe owns the rest.
      if (o.pattern?.articulated) drop(o.geometry)
      drop(o.graspTransition)
      return
    }
    if (!o.isSprite) drop(o.geometry)
    if (o.isInstancedMesh) drop(o)
    drop(o.shadow)
    for (const m of [o.material].flat()) {
      if (!m || released.has(m)) continue
      for (const v of Object.values(m))
        if (v?.isTexture && !v.isRenderTargetTexture) drop(v)
      for (const u of Object.values(m.uniforms || {}))
        if (u.value?.isTexture) drop(u.value)
      drop(m)
    }
  })
  root?.clear()
}
