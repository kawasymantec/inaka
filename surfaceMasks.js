// The PNG carries independent linear masks, not a colour or a material ID.
// Keep the field and asphalt channels everywhere and crop only the stones.
import * as T from 'three'

const width = 2800,
  height = 4000,
  patchWidth = 512,
  patchHeight = 1024
const patchOffset = width * height * 2
const distantOffset = patchOffset + patchWidth * patchHeight
const byteLength = distantOffset + (width * height) / 16

function mask(data, w, h, format = T.RedFormat) {
  const tex = new T.DataTexture(data, w, h, format)
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

// Stream directly into the final allocation. Building an intermediate RGBA
// canvas or concatenating decompressed chunks would double startup memory.
export async function decodeSurface(response) {
  if (!response.ok) throw new Error('Surface map unavailable')
  const input = response.body
    .pipeThrough(new DecompressionStream('gzip'))
    .getReader()
  const bytes = new Uint8Array(byteLength)
  let offset = 0
  while (true) {
    const { value, done } = await input.read()
    if (done) break
    if (offset + value.length > byteLength) {
      await input.cancel()
      throw new Error('Unexpected surface map size')
    }
    bytes.set(value, offset)
    offset += value.length
  }
  if (offset !== byteLength) throw new Error('Truncated surface map')
  return {
    surf: mask(bytes.subarray(0, patchOffset), width, height, T.RGFormat),
    stonePatch: mask(
      bytes.subarray(patchOffset, distantOffset),
      patchWidth,
      patchHeight,
    ),
    distantStone: mask(bytes.subarray(distantOffset), width / 4, height / 4),
  }
}

// Read the same fractional edge as the terrain shader for near-ground
// vegetation. The OSM width alone misses the border stones and aprons.
// Fall back to geometric clearance on devices using the PNG version.
let coverage
export function pavementAt(x, z) {
  if (!coverage) return undefined
  const X = 2 * (x + 800) - 0.5,
    Z = 2 * (600 - z) - 0.5
  const i = Math.floor(X),
    j = Math.floor(Z),
    u = X - i,
    v = Z - j
  if (i < 0 || j < 0 || i >= width - 1 || j >= height - 1) return 1
  const { road, stone } = coverage
  const pixel = (a, b) => {
    const k = a + b * width
    const t = a - 1408,
      h = b - 256
    return (
      road[2 * k] +
      (t >= 0 && h >= 0 && t < patchWidth && h < patchHeight
        ? stone[t + h * patchWidth]
        : 0)
    )
  }
  return (
    ((pixel(i, j) * (1 - u) + pixel(i + 1, j) * u) * (1 - v) +
      (pixel(i, j + 1) * (1 - u) + pixel(i + 1, j + 1) * u) * v) /
    255
  )
}

export function loadSurface(maxTextureSize = Infinity) {
  const uniforms = {
    surf: { value: null },
    stonePatch: { value: null },
    distantStone: { value: null },
    splitSurface: { value: false },
  }
  function fallback() {
    const png = new T.TextureLoader().load('./surface.png')
    png.anisotropy = 4
    uniforms.surf.value = png
  }
  // Three can resize a PNG automatically for a device with a smaller limit.
  // Uploading an oversized DataTexture would instead leave the map blank.
  if (!globalThis.DecompressionStream || maxTextureSize < height) {
    fallback()
    return uniforms
  }
  const manager = T.DefaultLoadingManager
  const url = manager.resolveURL('./surface.bin')
  manager.itemStart(url)
  fetch(url)
    .then(decodeSurface)
    .then((textures) => {
      for (const name in textures) uniforms[name].value = textures[name]
      uniforms.splitSurface.value = true
      coverage = {
        road: textures.surf.image.data,
        stone: textures.stonePatch.image.data,
      }
    })
    // Start the PNG before closing the pending request. Loading remains
    // active until the fallback texture is ready on older mobile browsers.
    .catch(fallback)
    .finally(() => manager.itemEnd(url))
  return uniforms
}

export const surfaceShader = `
    vec2 surfaceUV=vec2((xz.x+800.)/1400.,(600.-xz.y)/2000.);
    vec3 types=texture2D(surf,surfaceUV).rgb;
    if(splitSurface){
      // The crop shares the full-resolution mip grid through level 4.
      // At 16 texels/pixel even 4x anisotropy uses level 2 or coarser.
      // Sample only one stone mask and differentiate before branching.
      vec2 dx=dFdx(surfaceUV),dy=dFdy(surfaceUV);
      vec2 size=vec2(2800.,4000.), patchSize=vec2(512.,1024.);
      vec2 px=dx*size,py=dy*size;
      float cobbles;
      if(max(dot(px,px),dot(py,py))>=256.)
        cobbles=textureGrad(distantStone,surfaceUV,dx,dy).r;
      else
        cobbles=textureGrad(stonePatch,(surfaceUV*size-vec2(1408.,256.))/patchSize,
                            px/patchSize,py/patchSize).r;
      types=vec3(cobbles,types.rg);
    }
`
