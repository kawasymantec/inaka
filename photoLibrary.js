import * as T from 'three'

// Only the large scenic, wood and clothing atlases. Keep shop lettering,
// faces, Haru, vehicle markings and the road/field masks at native resolution.
const mobileEdge = {
  yama: 1536,
  peak: 1536,
  summer: 1536,
  people: 1536,
  canopy: 1024,
  boards: 896,
  escarpment: 896,
  andesite: 896,
}

function reducePhoto(image, limit) {
  const w = image.naturalWidth || image.width
  const h = image.naturalHeight || image.height
  const scale = limit / Math.max(w, h)
  if (scale >= 1) return image
  const canvas = document.createElement('canvas')
  try {
    canvas.width = Math.max(1, Math.round(w * scale))
    canvas.height = Math.max(1, Math.round(h * scale))
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return image
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    // ImageData uploads directly to WebGL, including after a context restore.
    // Do not retain a second GPU-backed canvas per photo on iOS.
    return ctx.getImageData(0, 0, canvas.width, canvas.height)
  } catch {
    // WebKit can deny drawing or readback under memory pressure.
    return image
  } finally {
    canvas.width = canvas.height = 0
  }
}

// Optional KTX2 path. Supply a dedicated KTX2Loader.setTranscoderPath(...)
// and a manifest such as { peak: './peak.ktx2' }. Bake the vertical flip
// and mip chain at authoring time. No decoder ships with a WebP-only build.
export async function loadBasisPhotos(renderer, loader, manifest) {
  const compressed = new Map()
  try {
    loader.setWorkerLimit(1).detectSupport(renderer)
    for (const [name, url] of Object.entries(manifest)) {
      try {
        compressed.set(name, await loader.loadAsync(url))
      } catch {
        // Absent entries fall back to the corresponding WebP on first use.
      }
    }
    return compressed
  } finally {
    loader.dispose()
  }
}

export function createPhotoLibrary({
  mobile = false,
  loader = new T.TextureLoader(),
  compressed,
} = {}) {
  const images = new Map()
  function texture(name, u = 1, v = 1, space = T.SRGBColorSpace) {
    let views = images.get(name)
    if (!views) {
      views = new Map()
      images.set(name, views)
      const base =
        compressed?.get(name) ??
        loader.load('./' + name + '.webp', (src) => {
          if (mobile && mobileEdge[name])
            src.image = reducePhoto(src.image, mobileEdge[name])
          // Clones made before decode share Source but track their own version.
          for (const view of views.values()) view.needsUpdate = true
        })
      base.colorSpace = space
      base.wrapS = base.wrapT = T.RepeatWrapping
      base.anisotropy = mobile ? 4 : 8
      views.set('1/1', base)
    }
    const key = u + '/' + v
    if (!views.has(key)) {
      const view = views.get('1/1').clone()
      view.repeat.set(u, v)
      views.set(key, view)
    }
    return views.get(key)
  }

  function photo(name, u, v, color = 0xffffff) {
    return new T.MeshLambertMaterial({ map: texture(name, u, v), color })
  }
  // MeshStandardMaterial uses R/G/B respectively. One linear name.orm.webp
  // or name.orm.ktx2 supplies all three channels with a single GPU upload.
  function orm(name, u, v) {
    const map = texture(name + '.orm', u, v, T.NoColorSpace)
    return { aoMap: map, roughnessMap: map, metalnessMap: map }
  }
  function releasePhotoUploads(released) {
    // Include maps used only via shader uniforms. Retain Sources for the
    // return to town, where Three will upload visible textures on demand.
    for (const views of images.values())
      for (const view of views.values()) if (!released?.has(view)) view.dispose()
  }
  const cachedPhoto = (name) => images.get(name)?.get('1/1')
  return { photo, cachedPhoto, orm, releasePhotoUploads }
}
