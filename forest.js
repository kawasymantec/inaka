// The original OSM-derived layout stores tree centres and heights in metres.
// Plant related species in irregular stands. The crossed, bent sections of a
// crown share a root, wind phase and colour instead of turning with the viewer.
import { leafLight } from './leafLight.js'
import { T, ground, photo, scene, rand, pi, camera } from './engine.js'
import { solar } from './vista.js'
import { blendHorizon } from './reflections.js'
import { terrainExtent } from './landscape.js'
import { bankOaks, leafGaps, underTree, prune } from './nearTrees.js'
import { fadeTreeCard } from './treeDetail.js'
import { branchLimits } from './planting.js'
import layout from './data/layout.json'
import { fallsTrees } from './fallsProfile.js'
const gaps = leafGaps()
const map = photo('canopy').map
map.anisotropy = 2
map.wrapS = map.wrapT = T.ClampToEdgeWrapping
const leaves = new T.MeshLambertMaterial({
  map,
  side: T.DoubleSide,
  alphaTest: 0.445,
  alphaToCoverage: true,
})
const depth = new T.MeshDepthMaterial({
  map,
  side: T.DoubleSide,
  alphaTest: 0.461,
  depthPacking: T.RGBADepthPacking,
})
function branch(shader, shadow = false) {
  fadeTreeCard(
    shader,
    camera.position,
    shadow,
    'vec2 treeRoot=instanceMatrix[3].xz;',
  )
  shader.uniforms.drift = solar.drift
  shader.uniforms.showers = solar.showers
  shader.uniforms.observer = { value: camera.position }
  shader.uniforms.laceMap = { value: gaps }
  shader.vertexShader =
    'attribute vec4 crown,wallGap; attribute float above; uniform float drift,showers; uniform vec3 observer; varying vec3 leafTint; varying vec2 silhouette; varying vec3 stem; varying vec4 lace;\n' +
    shader.vertexShader
  shader.fragmentShader =
    'uniform sampler2D laceMap; varying vec4 lace; varying vec2 silhouette; varying vec3 stem;\n' +
    shader.fragmentShader
  shader.vertexShader = shader.vertexShader.replace(
    '#include <uv_vertex>',
    `
    #include <uv_vertex>
    vec2 leaf=uv;silhouette=uv;
    float flank=(gl_InstanceID & 1)==0 ? sign(crown.z) : -sign(crown.z);
    if(flank<0.)leaf.x=1.-leaf.x;
    // Trunk centre, lower radius and first branch in the four atlas cells.
    float oak=step(crown.x,300.)*step(300.,crown.y);
    float pine=step(300.,crown.x)*step(300.,crown.y);
    stem=vec3((-.014*oak-.017*pine)*flank,.017+.029*oak,.131+.116*pine);
    vMapUv=(crown.xy+leaf*vec2(613.,610.))/1254.;
    vec2 stand=instanceMatrix[3].xz;
    float closeTree=1.-smoothstep(17.,31.,distance(observer.xz,stand));
    float fir=step(300.,crown.x)*(1.-pine);
    vec2 metres=vec2(length(instanceMatrix[0].xyz),instanceMatrix[1].y);
    lace=vec4(leaf*metres*.257+stand*.127,closeTree,.23+.063*pine-.045*oak-.074*fir);
    float gust=drift*298.+dot(stand,vec2(.148,.227));
    float f=gust+.51*sin(gust*.38+leaf.y);
    float sway=(.0054+.0073*showers)*(sin(f)+.47*sin(f*2.4+leaf.x));
    float light=.346+.588*smoothstep(.03,.91,leaf.y)+.073*closeTree;
    float age=crown.w;
    leafTint=light*abs(crown.z)*vec3(.862+.13*age,.97,.937-.132*age);`,
  )
  shader.vertexShader = shader.vertexShader.replace(
    '#include <begin_vertex>',
    `
    #include <begin_vertex>
    transformed.x+=sway*uv.y*uv.y;
    transformed.z+=.38*abs(position.x)*smoothstep(.18,.75,uv.y)+.36*sway*uv.y;
    vec2 freeTip=transformed.xz;
    ${prune}
    transformed.xz=mix(transformed.xz,freeTip,smoothstep(4.85,4.85+.57*metres.y,above*metres.y));
  `,
  )
}
// Cut the same high-frequency openings in both passes. Use the main
// observer for the transition even when the sun supplies the view matrix.
const gapsInCrown = `
    float y=silhouette.y;
    float axis=abs(silhouette.x-.5-stem.x*(1.-smoothstep(.075,.181,y)));
    vec2 driftUV=vec2(0.);
    vec4 tissue=vec4(.5);
    if(lace.z>.001){
      tissue=texture2D(laceMap,lace.xy);
      driftUV=(tissue.gb-.5)*.0084*lace.z*smoothstep(.087,.247,y);
    }
    vec2 leafUV=vMapUv+driftUV;
`
const thin = `
    if(lace.z>.001){
      // The near mesh supplies the actual root flare and the first fork.
      float shortStem=(1.-smoothstep(lace.w-.046,lace.w+.053,y))*
                      (1.-smoothstep(.094,.171,axis));
      float blade=smoothstep(.163,.465,tissue.r+.128*(tissue.a-.5));
      float canopy=smoothstep(.031,.158,axis+max(0.,y-lace.w)*.77);
      float coverage=mix(1.,blade,canopy);
      diffuseColor.a*=mix(1.,coverage*(1.-shortStem),lace.z);
    }
`
leaves.onBeforeCompile = (shader) => {
  branch(shader)
  // Broad canopy normals soften the seam where branch planes meet, while
  // leaving the darker undersides intact in the summer sun.
  shader.fragmentShader = 'varying vec3 leafTint;\n' + shader.fragmentShader
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <map_fragment>',
    gapsInCrown +
      `
    // A distant, oblique cutout may average a narrow tree trunk with empty
    // sky. Use a finer mip at the base and retain a subpixel core of bark.
    float lower=1.-smoothstep(stem.z*.74,stem.z+.066,y);
    float focus=1.-.51*lower*(1.-smoothstep(.043,.085,axis));
    vec4 sampleLeaf=textureGrad(map,leafUV,dFdx(vMapUv)*focus,dFdy(vMapUv)*focus);
    float pixel=min(.044,fwidth(silhouette.x));
    float core=lower*(1.-smoothstep(stem.y*.58,stem.y+pixel*.67,axis));
    vec3 bark=vec3(.088,.062,.039);
    sampleLeaf.rgb=mix(sampleLeaf.rgb,bark,core*(1.-smoothstep(.26,.68,sampleLeaf.a)));
    sampleLeaf.a=max(sampleLeaf.a,core);
    diffuseColor*=sampleLeaf;
    // Thin outer leaves should not carry the bright matte of the source
    // into the distance as the mip filter averages with transparent texels.
    // Thin out the very tips of the longest boughs before the edge
    // of the atlas tile without giving every tree a clipped silhouette.
    float edge=.5-abs(silhouette.x-.5);
    float tip=.5+.21*sin(silhouette.y*84.)+.14*sin(silhouette.y*194.)+.11*sin(silhouette.y*364.);
    diffuseColor.a*=smoothstep(.008,.036,edge-.049*tip+.017);
    float border=smoothstep(.42,.97,diffuseColor.a);
    diffuseColor.rgb*=leafTint*mix(vec3(.253,.35,.312),vec3(1.),border);
    diffuseColor.rgb/=1.+1.32*max(vec3(0.),diffuseColor.rgb-.217);
    diffuseColor.rgb*=1.+lace.z*.51*(tissue.a-.5);` +
      thin,
  )
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <fog_fragment>',
    `
    // The nearest wooded ridge is a dark layer in front of the sunlit
    // distant rock. Preserve its local contrast as the crowns recede.
    #ifdef USE_FOG
      // Roots should recede in exactly the same mist as the ground. Only
      // preserve extra contrast on the sunlit crowns in clear weather.
      float canopy=smoothstep(.061,.67,silhouette.y)*(1.-showers);
      float density=mix(fogDensity*fogDensity,.00000156,canopy);
      float falloff=1.-exp(-density*vFogDepth*vFogDepth);
      vec3 tint=mix(vec3(1.),vec3(.61,.73,.77),canopy);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*tint,falloff);
    #endif
  `,
  )
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <normal_fragment_begin>',
    `
    #include <normal_fragment_begin>
    normal=normalize(mat3(viewMatrix)*vec3(0.,1.,0.)+.287*normal);`,
  )
  leafLight(shader, '1.-lower')
  blendHorizon(shader)
}
depth.onBeforeCompile = (shader) => {
  branch(shader, true)
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <map_fragment>',
    gapsInCrown +
      'diffuseColor*=textureGrad(map,leafUV,dFdx(vMapUv),dFdy(vMapUv));\n' +
      thin,
  )
}
const species = [
  // Atlas origin, crown span as a fraction of height, lightness in linear RGB.
  [8, 633, 1.08, 1.035],
  [635, 633, 0.83, 1.09],
  [8, 8, 1.075, 0.923],
  [635, 8, 0.692, 0.96],
]
// Match the exact terrain tiles and their visibility radius. A grove
// grouped on a different grid can survive the hill it is meant to grow on.
function panel(rows) {
  const g = new T.PlaneGeometry(1, 1, 2, rows)
  const uv = g.attributes.uv
  const rise = new T.BufferAttribute(new Float32Array(uv.count), 1)
  // Only a few groves stand against the eaves. On their taller trees
  // allow the crown to spread again once the whole strip clears a roof.
  if (rows === 6)
    for (let i = 0; i < uv.count; i++)
      rise.setX(i, Math.max(0, uv.getY(i) - 1 / rows - 0.047))
  g.setAttribute('above', rise)
  return g
}
const sections = panel(3)
const distantSections = panel(1)
const byRoof = panel(6)
const capacity = new Map(),
  groves = new Map()
// The west brook drops steeply into this small stand. From upstream the
// broad faces of the distant crowns would meet the bank edge-on.
const tile = (x, z) =>
  x >= -339 && x <= -313 && z >= 36 && z <= 80
    ? 'brook'
    : Math.floor(x / 100) * 1000 + Math.floor(z / 100)
for (const [x, z] of layout.trees.concat(fallsTrees)) {
  const key = tile(x, z)
  capacity.set(key, (capacity.get(key) || 0) + 2)
}
function groveAt(x, z) {
  const key = tile(x, z)
  if (groves.has(key)) return groves.get(key)
  const count = capacity.get(key)
  // Two crossed sections share one tree's tint, atlas cell and wall
  // clearance. Advance those attributes once for each pair of transforms.
  const crown = new T.InstancedBufferAttribute(
    new Float32Array(count * 2),
    4,
    false,
    2,
  )
  const wallGap = new T.InstancedBufferAttribute(
    new Float32Array(count * 2),
    4,
    false,
    2,
  )
  const near = new T.InstancedMesh(sections.clone(), leaves, count)
  const far = new T.InstancedMesh(distantSections.clone(), leaves, 0)
  const grove = new T.LOD()
  const X = Math.floor(x / 100) * 100 + 50,
    Z = Math.floor(z / 100) * 100 + 50
  grove.position.set(X, ground(X, Z), Z)
  grove.userData.tile = terrainExtent(X, Z)
  const oaks = key === 'brook' ? bankOaks(count / 2) : null
  if (oaks) {
    oaks.position.copy(grove.position).negate()
    grove.addLevel(oaks, 0)
  }
  // The two levels share all transforms and species. Only the bend in the
  // broad branches and shadow casting are simplified out at a distance.
  far.instanceMatrix = near.instanceMatrix
  for (const part of [near, far]) {
    part.geometry.setAttribute('crown', crown)
    part.geometry.setAttribute('wallGap', wallGap)
    part.count = 0
    part.position.copy(grove.position).negate()
    part.updateMatrix()
    part.matrixAutoUpdate = false
    grove.addLevel(part, part === far ? 153 : oaks ? 114 : 0, 0.062)
  }
  near.castShadow = near.receiveShadow = true
  near.customDepthMaterial = depth
  scene.add(grove)
  const group = { near, far, crown, wallGap, oaks }
  groves.set(key, group)
  return group
}
export function woodland(trees, roll = rand) {
  const o = new T.Object3D()
  for (const [x, z, h] of trees) {
    const { near, far, crown, wallGap, oaks } = groveAt(x, z)
    const a = roll(),
      b = roll()
    const mix =
      Math.sin(0.071 * x - 0.021 * z) +
      0.82 * Math.cos(0.044 * z + 0.019 * x) +
      0.29 * Math.sin(0.094 * z + 0.193 * x)
    const conifer = 0.365 + 0.22 * mix + Math.max(-0.092, (h - 13) * 0.013)
    const lowland = z < 0 && h <= 13
    const k =
      lowland && b < 0.56
        ? 0
        : b < conifer
          ? 3
          : b < conifer + 0.109
            ? 1
            : a > 0.515
              ? 0
              : 2
    const [u, v, aspect, light] = species[k]
    const crest = T.MathUtils.smoothstep(z, 318, 491)
    const height = h * (0.884 + 0.137 * a) * (1 - 0.424 * crest)
    o.position.set(x, ground(x, z) + height * 0.453, z)
    const base = o.position.y - height * 0.453
    underTree(x, base, z, height, a * pi, oaks ? -1 : k)
    const tree = near.count / 2
    const room = branchLimits(wallGap, tree, x, z, height)
    if (oaks) {
      const width = Math.min(height * aspect, room * 1.82)
      oaks.geometry.attributes.wallGap.copyAt(oaks.count, wallGap, tree)
      o.position.y = base
      o.rotation.y = a * pi
      o.scale.set(width, height, width)
      o.updateMatrix()
      oaks.setMatrixAt(oaks.count++, o.matrix)
      o.position.y = base + height * 0.453
    }
    if (
      near.geometry !== far.geometry &&
      height > 12 &&
      Math.hypot(wallGap.getX(tree), wallGap.getY(tree)) * height > 4
    ) {
      const g = byRoof.clone()
      g.setAttribute('crown', crown)
      g.setAttribute('wallGap', wallGap)
      near.geometry = far.geometry = g
    }
    const lum = light * (0.826 + 0.322 * (0.5 + 0.5 * Math.cos(17 * b + 6 * a)))
    crown.setXYZW(tree, u, v, a < 0.5 ? lum : -lum, b)
    for (let j = 0; j < 2; j++) {
      const n = near.count++
      o.rotation.y = a * pi + j * (1.39 + 0.38 * b)
      o.scale.set(
        Math.min(height * aspect * (0.858 + 0.19 * b + j * 0.074), room * 1.84),
        height,
        Math.min(height * 0.438, room * 0.82),
      )
      o.updateMatrix()
      near.setMatrixAt(n, o.matrix)
    }
    far.count = near.count
  }
}
