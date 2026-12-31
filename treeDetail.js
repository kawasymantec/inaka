import * as T from 'three'

// The eleventh root limits the fade of the ten closest crowns. The
// shadow has a smaller budget. Selection by distance keeps a tree's
// shadow on the road when the camera turns away from the tree itself.
export const crownLimit = 10
export const shadowLimit = 4
export const crownReach = 14
export const treeRadii = { value: new T.Vector4() }

export function selectTrees(trees, x, z) {
  for (const t of trees) t.d = Math.hypot(x - t.x, z - t.z)
  trees.sort((a, b) => a.d - b.d)
  const end = (n, extent) => Math.min(extent, (trees[n]?.d ?? Infinity) - 0.001)
  const view = end(crownLimit, crownReach)
  const shadow = Math.min(view, end(shadowLimit, 12.75))
  treeRadii.value.set(x, z, view, shadow)
}

// Let the sampled leaf silhouettes and bark ridges break up the transition.
// Per-pixel random discard looked like black static against a bright sky.
// Keep an opaque depth pass and no extra sampling or screen coordinates.
export function treeFade(shader, vertex) {
  shader.uniforms.treeRadii = treeRadii
  shader.vertexShader =
    'uniform vec4 treeRadii; varying float treeOpacity;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      `
        #include <project_vertex>
        ${vertex}
        if(treeOpacity<=0.) gl_Position=vec4(2.,2.,2.,1.);
      `,
    )
  shader.fragmentShader =
    'varying float treeOpacity;\n' +
    shader.fragmentShader.replace(
      '#include <alphatest_fragment>',
      `
        #include <alphatest_fragment>
        if(treeOpacity<1.){
          float value=dot(diffuseColor.rgb,vec3(.21,.72,.07));
          float cut=.68-.51*smoothstep(.045,.38,sqrt(value));
          if(treeOpacity<cut+.36*(.8-diffuseColor.a))discard;
        }
      `,
    )
}

// Switch the photo and its projected shadow independently. Keep the
// complete inexpensive silhouette in water and vehicle reflections.
export function fadeTreeCard(shader, eye, depth, root) {
  shader.uniforms.treeEye = { value: eye }
  shader.vertexShader = 'uniform vec3 treeEye;\n' + shader.vertexShader
  treeFade(
    shader,
    `
    ${root}
    float rangeEnd=treeRadii.${depth ? 'w' : 'z'};
    float rootDistance=distance(treeRoot,treeRadii.xy);
    treeOpacity=${depth ? '' : 'distance(cameraPosition,treeEye)>.01 ? 1. :'}
      smoothstep(rangeEnd-3.1,rangeEnd-.25,rootDistance);
  `,
  )
}
