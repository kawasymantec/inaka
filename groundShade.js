// Terrain, paths and floors all sample the same RG texture. The sun and
// camera can move freely without regenerating it or rendering another pass.
import { solar } from './vista.js'
import { roofLighting, storeRoofs } from './roofShade.js'

export const canopy = { value: null }
const extraRoofs = []

// Use the same dimensions as overhang() for roofs which need a different
// silhouette from their camera and pedestrian collision volumes.
export function registerRoofShade(x, z, width, depth, angle, underside, top) {
  extraRoofs.push({
    x,
    z,
    w: width / 2,
    d: depth / 2,
    c: Math.cos(angle),
    s: Math.sin(angle),
    underside,
    top,
  })
}

export function finishGroundShade(texture, blocks) {
  const { data, width, height } = texture.image
  storeRoofs(data, width, height, blocks)
  storeRoofs(data, width, height, extraRoofs)
  extraRoofs.length = 0
  texture.needsUpdate = true
  canopy.value = texture
}

export const treeShade = `
    float shade=texture2D(canopy,(xz+vec2(800.,1400.))/vec2(1400.,2000.)).r;
    vec3 under=mix(vec3(.31,.37,.38),vec3(.52,.49,.36),fine);
    diffuseColor.rgb*=mix(vec3(1.),under,shade);
`

// The terrain already computes the fine-grained canopy tint and distance.
// Separate floor meshes can have a parent transform, instance matrices,
// or (on tilled soil) vertex displacements. Use Three's final coordinates.
export function groundLighting(shader, terrain = false) {
  const varying = 'varying vec2 xz; varying float altitude;\n'
  shader.uniforms.canopy = canopy
  if (!shader.uniforms.sunRay) {
    shader.uniforms.sunRay = solar.sunRay
    shader.fragmentShader = 'uniform vec3 sunRay;\n' + shader.fragmentShader
  }
  shader.vertexShader =
    varying +
    shader.vertexShader.replace(
      '#include <worldpos_vertex>',
      `#include <worldpos_vertex>
      #ifdef USE_SHADOWMAP
        xz=worldPosition.xz;
        altitude=worldPosition.y;
      #else
        vec3 groundPoint=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        xz=groundPoint.xz;
        altitude=groundPoint.y;
      #endif`,
    )
  // Some finishes completely replace map_fragment. Tint after the scan,
  // procedural wear and vertex colours have been applied.
  if (!terrain) {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      float rangeM=length(vViewPosition);
      {
        float fine=.5;
        ${treeShade}
      }`,
    )
  }
  shader.fragmentShader =
    varying +
    'uniform sampler2D canopy;\n' +
    shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      '#include <lights_fragment_end>\n' + roofLighting,
    )
}

// Preserve the original program key before wrapping: by default Three
// derives it from onBeforeCompile.toString(), which would now be identical
// for stone, cedar, wet soil and concrete.
export function shadeGround(material) {
  const original = material.onBeforeCompile
  const key = material.customProgramCacheKey() + '-ground-shade'
  material.customProgramCacheKey = () => key
  material.onBeforeCompile = function (shader, renderer) {
    original.call(this, shader, renderer)
    groundLighting(shader)
  }
  return material
}
