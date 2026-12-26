// Reuse the existing positions and planter heights of the distant shrubs.
// Keep the old impostors for reflections and the sun, and overlap them with
// instanced, fully modelled flowers in a short dither band in the main view.
import { T, camera, ground, scene } from './engine.js'
import { detailBatch } from './detailBatches.js'
import { solar } from './vista.js'
import { gardenAtlas, gardenModel } from './gardenModels.js'

// A 22° view makes the flowers across the lane as prominent as those just
// across the footpath. Use the same scale for the mesh and its distant twin.
const maxZoom = 2.15
const magnification = { value: 1 }
// A shallower extension for small foreground blades and the wet paddy rims.
// Keep their instance count bounded on a phone in a dense part of the field.
export const groundZoom = { value: 1 }
// When looking down over Haru's shoulder a small plant beside her shoe
// can be more than five metres from the eye. Keep the full shape around
// her as well as around the camera. Limit the second region on long shots.
export const plantFocus = { value: new T.Vector2() }
export const footRadius = 3.65
export const footReach = 8.62
export const closePlants = `
  uniform vec2 plantFocus;
  float atFeet(vec2 root,float eyeDistance){
    float cover=1.-smoothstep(2.36,${footRadius},distance(root,plantFocus));
    return cover*(1.-smoothstep(7.64,${footReach},eyeDistance));
  }
`
const bedsByRange = []
export function focusGarden(fov) {
  const zoom = Math.tan((49 * Math.PI) / 360) / Math.tan((fov * Math.PI) / 360)
  magnification.value = Math.min(maxZoom, Math.max(1, zoom))
  groundZoom.value = Math.min(1.62, magnification.value)
  for (const [batch, span] of bedsByRange)
    batch.range = Math.max(footReach, span * magnification.value) + 0.95
}

function gardenShader(mat, near, mobile, merged = false) {
  const prepare = mat.onBeforeCompile
  mat.customProgramCacheKey = () =>
    merged ? 'garden-bank-' + mat.id : near ? 'garden-model' : 'garden-distance'
  mat.onBeforeCompile = (shader, renderer) => {
    if (merged) prepare.call(mat, shader, renderer)
    shader.uniforms.gardenEye = { value: camera.position }
    shader.uniforms.plantFocus = plantFocus
    shader.uniforms.gardenTime = solar.drift
    shader.uniforms.gardenRain = solar.showers
    shader.uniforms.gardenScale = { value: mobile ? 0.76 : 1 }
    shader.uniforms.gardenZoom = magnification
    shader.vertexShader =
      `
      ${closePlants}
      ${merged ? 'attribute vec4 gardenRoot;' : ''}
      uniform vec3 gardenEye;
      uniform float gardenTime,gardenRain,gardenScale,gardenZoom;
      varying float gardenFade;
    ` +
      shader.vertexShader
        .replace(
          '#include <begin_vertex>',
          `
      #include <begin_vertex>
      ${
        merged
          ? `
      vec3 anchor=gardenRoot.xyz;
      float span=gardenRoot.w;
      `
          : `
      mat4 gardenWorld=modelMatrix;
      #ifdef USE_INSTANCING
        gardenWorld=modelMatrix*instanceMatrix;
      #endif
      vec3 anchor=gardenWorld[3].xyz;
      float span=length(gardenWorld[0].${near ? 'xz' : 'xyz'});
      `
      }
      float range=gardenZoom*gardenScale*min(12.,4.6+span*5.);
      ${
        near
          ? `
        anchor.y+=.39*length(gardenWorld[1].xyz);
        float phase=gardenTime*403.+dot(anchor.xz,vec2(1.5,.96));
        float variation=dot(anchor.zx,vec2(.727,13.47));
        float maturity=sin(variation);
        vColor.rgb*=vec3(1.+.16*maturity,1.+.049*maturity,1.-.092*maturity);
        transformed.y*=1.+.071*sin(variation+dot(position.xz,vec2(5.,-2.)));
        float lean=.008+.022*gardenRain;
        float air=sin(phase+.54*sin(phase*1.617)+dot(position.xz,vec2(1.,3.)));
        float freeTip=1.-smoothstep(.34,.49,length(position.xz));
        transformed.xz+=vec2(1.,.57)*lean*position.y*position.y*air*freeTip;
        float dEye=distance(anchor,gardenEye);
        gardenFade=max(atFeet(anchor.xz,dEye),1.-smoothstep(range-1.,range+.5,dEye));
      `
          : `
        // Negative widths mark the shrine saplings. Their detailed trunks
        // and high forks use nearTrees' own 17–25 m horizontal range.
        float dEye=distance(anchor,gardenEye);
        gardenFade=distance(gardenEye,cameraPosition)>.01?1.:
          span<0.?smoothstep(13.,23.,distance(gardenEye.xz,anchor.xz)):
          smoothstep(range-1.82,range,dEye)*(1.-atFeet(anchor.xz,dEye));
      `
      }
    `,
        )
        .replace(
          '#include <project_vertex>',
          `
      #include <project_vertex>
      if(gardenFade<=0.)gl_Position=vec4(2.,2.,2.,1.);
    `,
        )
    shader.fragmentShader =
      'varying float gardenFade;\n' +
      (merged
        ? shader.fragmentShader.replace(
            '#include <alphatest_fragment>',
            `
      // Follow the leaf tones so the canopy opens in irregular clusters.
      if(gardenFade<1.){
        float leaf=dot(diffuseColor.rgb,vec3(.21,.72,.07));
        float cut=.12+.61*smoothstep(.015,.26,sqrt(leaf));
        diffuseColor.a*=smoothstep(cut-.12,cut+.15,gardenFade);
      }
      #include <alphatest_fragment>
    `,
          )
        : shader.fragmentShader.replace(
            '#include <clipping_planes_fragment>',
            `
      #include <clipping_planes_fragment>
      if(gardenFade<1.){
        float grit=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        if(${near ? 'grit' : '1.-grit'}>=gardenFade) discard;
      }
    `,
          ))
    if (near)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        `
      #include <normal_fragment_begin>
      float floret=step(0.,(vMapUv.x-.5)*(vMapUv.y-.5));
      normal=normalize(normal+mat3(viewMatrix)*vec3(0.,.59-.41*floret,0.));
    `,
      )
  }
}

export function gardenPlots(materials) {
  const mobile = globalThis.matchMedia?.('(pointer: coarse)').matches
  materials.forEach((mat, kind) => {
    mat.userData.garden = kind
    gardenShader(mat, false, mobile)
  })
  const beds = [[], [], [], [], [], [], []],
    roots = new Set()
  const m = new T.Matrix4()
  const size = new T.Vector3()
  function plant(kind, x, z, w, h, soilY) {
    // A clump consists of two distant planes sharing a single root.
    const key = Math.round(x * 1000) * 3000000 + Math.round(z * 1000)
    if (roots.has(key)) return
    roots.add(key)
    const y = soilY ?? ground(x, z)
    const spin = Math.sin(x * 21.88 + z * 37.23) * 43.7
    const matrixWorld = new T.Matrix4().makeRotationY(spin)
    matrixWorld.scale(size.set(w, h, w))
    matrixWorld.setPosition(x, y, z)
    if ((kind === 2 || kind === 5 || kind === 6) && soilY === undefined) {
      // The roots of a broad tussock spread over a sloping bank. Follow
      // that surface across the clump while keeping the main stems upright.
      const step = w * 0.22
      const dx = ground(x + step, z) - ground(x - step, z)
      const dz = ground(x, z + step) - ground(x, z - step)
      const scale = 1 / Math.max(step * 2, Math.hypot(dx, dz) * 1.48)
      const e = matrixWorld.elements
      e[1] = (dx * e[0] + dz * e[2]) * scale
      e[9] = (dx * e[8] + dz * e[10]) * scale
    }
    const model = kind === 2 && w < 0.79 ? 3 : kind === 0 && w < 1 ? 4 : kind
    beds[model].push({ matrixWorld })
  }

  // The historic sites have joined strips of bent foliage. Preserve
  // their distant silhouettes and wind shaders. Every vertex in one tuft
  // uses the same root so it fades as a whole, including the coping tufts.
  function bank(o) {
    const rows = o.userData.grassRows
    delete o.userData.grassRows
    if (!rows.length) return
    const count = o.geometry.attributes.position.count
    const per = count / rows.length
    const anchor = new T.BufferAttribute(new Float32Array(4 * count), 4)
    let i = 0
    for (const [x, z, w, h, soilY, kind = 5] of rows) {
      const tree = kind === 7
      const y = (soilY ?? ground(x, z)) + (tree ? 0 : h * 0.39)
      for (let j = 0; j < per; j++) anchor.setXYZW(i++, x, y, z, tree ? -h : w)
      if (!tree) plant(kind, x, z, w, h, soilY)
    }
    o.geometry.setAttribute('gardenRoot', anchor)
    gardenShader(o.material, false, mobile, true)
  }
  function capture(o) {
    if (o.userData.grassRows) return bank(o)
    const kind = o.material.userData.garden
    for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) {
      if (o.isInstancedMesh) {
        o.getMatrixAt(i, m)
        m.premultiply(o.matrixWorld)
      } else m.copy(o.matrixWorld)
      const a = m.elements
      const x = a[12],
        z = a[14]
      const w = Math.hypot(a[0], a[1], a[2]),
        h = Math.hypot(a[4], a[5], a[6])
      if (w <= 0 || h <= 0) continue
      plant(kind, x, z, w, h, o.userData.soilY)
    }
  }
  function finish(details) {
    const material = new T.MeshLambertMaterial({
      map: gardenAtlas(),
      vertexColors: true,
      side: T.DoubleSide,
      alphaTest: 0.42,
    })
    gardenShader(material, true, mobile)
    beds.forEach((list, kind) => {
      if (!list.length) return
      const geometry = gardenModel(kind, mobile)
      // detailBatch takes its shared draw information from the first item.
      Object.assign(list[0], { material, geometry, receiveShadow: true })
      const span =
        (kind === 3 ? 8.55 : kind === 4 ? 9.6 : 12) * (mobile ? 0.76 : 1)
      const batch = detailBatch(list, span + 0.95, span * maxZoom + 0.95)
      bedsByRange.push([batch, span])
      batch.object.name =
        'Garden ' +
        [
          'Hydrangea',
          'Azalea',
          'Foxtail',
          'Sedge',
          'Young hydrangea',
          'Bank',
          'Hedge',
        ][kind]
      details.push(batch)
      scene.add(batch.object)
    })
  }
  return { capture, finish }
}
