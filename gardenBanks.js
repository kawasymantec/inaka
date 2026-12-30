// Close vegetation on the low paddy rims, including the little wet ribs
// between adjacent water levels. Keep the distant earthen banks intact.
import { leafLight } from './leafLight.js'
import { T, ground, scene } from './engine.js'
import { gardenAtlas, gardenModel } from './gardenModels.js'
import {
  closePlants,
  footReach,
  groundZoom,
  plantFocus,
} from './gardenFlowers.js'

export function bankFans(time, dewShader) {
  const mobile = globalThis.matchMedia?.('(pointer: coarse)').matches
  const mat = new T.MeshLambertMaterial({
    map: gardenAtlas(),
    side: T.DoubleSide,
    vertexColors: true,
    color: 0xfff9ec,
  })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.time = time
    shader.uniforms.groundZoom = groundZoom
    shader.uniforms.plantFocus = plantFocus
    shader.vertexShader =
      closePlants +
      'uniform float time,groundZoom; varying vec3 bank;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec2 site=instanceMatrix[3].xz;
        float d=distance(cameraPosition.xz,site);
        float growth=max(atFeet(site,d),1.-smoothstep(4.3,5.96,d/groundZoom));
        float gust=sin(dot(site,vec2(.538,.284))-time*1.86+.79*sin(site.y*.71-time*.694));
        float maturity=sin(dot(site,vec2(9.83,14.57)));
        bank=vec3(site,gust*.103);
        vColor.rgb*=vec3(1.27+.21*maturity,1.37+.12*maturity,1.57);
        transformed.y*=1.+.143*maturity;
        transformed.xz+=vec2(.041,.023)*gust*position.y*position.y;
        transformed*=growth;
        `,
      )
    shader.fragmentShader =
      'varying vec3 bank;\n' +
      shader.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        `
        #include <normal_fragment_begin>
        normal=normalize(normal+mat3(viewMatrix)*vec3(0.,.73,0.));`,
      )
    leafLight(shader, 'smoothstep(.12,.41,vMapUv.y)')
    dewShader(
      shader,
      `
      float exposed=smoothstep(.12,.41,vMapUv.y);
      outgoingLight+=exposed*glint(vMapUv*vec2(4.,8.)+bank.xy,bank.z,length(vViewPosition),vViewPosition,reflectedLight.directDiffuse.g);
    `,
    )
  }
  const fans = new T.InstancedMesh(gardenModel(5, mobile), mat, 1344)
  fans.name = 'Paddy verge'
  fans.instanceMatrix.setUsage(T.DynamicDrawUsage)
  fans.layers.set(1)
  fans.frustumCulled = false
  fans.receiveShadow = true
  fans.visible = false
  scene.add(fans)
  const matrix = new T.Matrix4()
  const plots = new Map()
  const cell = (v) => Math.floor(v / 12)
  let X, Z, range
  function sow(x, z, w, h, a) {
    const key = cell(x) * 1000 + cell(z)
    if (!plots.has(key)) plots.set(key, [])
    plots.get(key).push(x, z, w, h, a)
  }
  // Rebuild the same small neighbourhood as the wet-margin geometry.
  // Plant the two fans at slightly different heights and angles so the
  // edge is irregular from the lane as well as from inside the rice.
  function tuft(x, z, w, h, a, wet = false) {
    if ((x - X) ** 2 + (z - Z) ** 2 > range * range) return
    const c = Math.cos(a),
      s = Math.sin(a)
    const step = 0.166 * w
    // The lower ribs are much denser, with room for a single wet fan.
    for (let side = wet ? 0 : -1; side <= 1; side += 2) {
      if (fans.count >= fans.instanceMatrix.count) return
      const u = x + c * step * side,
        v = z + s * step * side
      const span = w * (wet ? 0.984 : side < 0 ? 0.621 : 0.688)
      const y = ground(u, v) + (wet ? -0.003 : 0.014)
      const rise = h * (side < 0 ? 0.79 : 1.07)
      const angle = a + side * 1.113
      const C = Math.cos(angle) * span,
        S = Math.sin(angle) * span
      const dx = ground(u + step, v) - ground(u - step, v)
      const dz = ground(u, v + step) - ground(u, v - step)
      const factor = 1 / Math.max(step * 2, Math.hypot(dx, dz) * 1.6)
      matrix.set(
        C,
        0,
        S,
        u,
        (C * dx - S * dz) * factor,
        rise,
        (S * dx + C * dz) * factor,
        y,
        -S,
        0,
        C,
        v,
        0,
        0,
        0,
        1,
      )
      fans.setMatrixAt(fans.count++, matrix)
    }
  }
  function begin(x, z) {
    X = x
    Z = z
    range = Math.max(footReach, 5.96 * groundZoom.value) + 1.25
    fans.count = 0
    for (let i = cell(x - range); i <= cell(x + range); i++)
      for (let j = cell(z - range); j <= cell(z + range); j++) {
        const rows = plots.get(i * 1000 + j)
        if (rows)
          for (let k = 0; k < rows.length; k += 5)
            tuft(rows[k], rows[k + 1], rows[k + 2], rows[k + 3], rows[k + 4])
      }
  }
  function finish() {
    fans.visible = fans.count > 0
    if (!fans.visible) return
    const a = fans.instanceMatrix
    a.clearUpdateRanges()
    a.addUpdateRange(0, fans.count * 16)
    a.needsUpdate = true
  }
  return { sow, begin, tuft, finish }
}
