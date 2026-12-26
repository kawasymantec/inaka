// One instanced school, two clear faces. The water uses the same local
// environment probe and clock as the shop windows, not another camera.
import { T, mesh, pi } from '../engine.js'
import { solar } from '../vista.js'
import { bindReflection, glass } from '../reflections.js'
import { random } from './shootingPaint.js'
import { pool } from './stallsGoods.js'

const water = new T.MeshPhongMaterial({ transparent: true, depthWrite: false })
water.onBeforeCompile = (shader) => {
  bindReflection(shader)
  shader.uniforms.drift = solar.drift
  shader.fragmentShader =
    'uniform float drift;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    vec3 point=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
    vec3 eye=normalize(point-cameraPosition);
    float t=drift*250.;
    vec2 q=point.xz;
    float a=sin(q.x*36.+q.y*22.-t*2.7)+.35*sin(q.x*61.+q.y*16.-t*5.);
    float b=sin(q.y*48.-q.x*13.+t*2.)+.34*cos(q.y*94.+q.x*47.-t*5.);
    vec3 N=normalize(vec3(a*.057,1.,b*.074));
    vec3 R=reflect(eye,N);
    vec3 shine=landscape(R,distance(point,cameraPosition));
    float side=1.-clamp(abs(dot(N,eye)),0.,1.);
    float glint=pow(max(0.,dot(R,sunRay)),186.);
    float ripple=pow(max(0.,1.-abs(a*.58+b*.61)),28.);
    outgoingLight=mix(vec3(.015,.235,.294),shine,.69)
      +vec3(.55,.85,1.)*(.085+ripple*.21)+vec3(1.,.83,.44)*glint;
    diffuseColor.a=.236+.38*pow(side,2.)+.29*ripple;
    #include <opaque_fragment>
    `,
    )
}
function fishForm() {
  // Body in mm, tapered at the tail. The fin lobes curve away from one
  // another, so the tail fans out when seen from above as well as head on.
  const pos = [],
    ink = []
  const ruby = 0xe02c0d,
    cream = 0xffd78c,
    orange = 0xff6818
  function point(p, c) {
    pos.push(...p)
    ink.push(...new T.Color(c).toArray())
  }
  function triangle(a, b, c, tint) {
    for (const p of [a, b, c]) point(p, tint)
  }
  const shape = [
    [43, 0, 0],
    [38, 11, 10],
    [27, 17, 15],
    [8, 20, 16],
    [-9, 14, 12],
    [-31, 5, 4],
  ]
  const body = (i, j) => {
    const [x, y, z] = shape[i],
      a = (pi * j) / 4
    return [x, y * Math.cos(a), z * Math.sin(a)]
  }
  for (let i = 0; i < shape.length - 1; i++)
    for (let j = 0; j < 8; j++) {
      const a = body(i, j),
        b = body(i + 1, j),
        c = body(i + 1, j + 1),
        d = body(i, j + 1)
      const tint =
        j === 3 || j === 4 ? cream : j === 0 || j === 7 ? ruby : orange
      triangle(a, b, c, tint)
      if (i) triangle(a, c, d, tint)
    }
  const skinCount = pos.length / 3
  for (const s of [-1, 1]) {
    const mid = [-51, 3, 7 * s],
      tip = [-67, 21 * s, 13 * s]
    triangle([-26, 6, 0], mid, tip, orange)
    triangle([-26, -5, 0], [-54, -17 * s, 18 * s], mid, ruby)
    triangle([-27, 1, 0], [-53, 7 * s, 21 * s], tip, cream)
    triangle([13, 2, s * 15], [-12, -9, s * 28], [5, -6, s * 14], ruby)
    const a = [31, 9, 14 * s],
      b = [24, 7, 17 * s],
      c = [28, 1, 16 * s]
    triangle(a, b, c, 0x141011)
    triangle([25, 6, 17.2 * s], [28, 6, 16.8 * s], [27, 4, 17.2 * s], 0xfffece)
  }
  triangle([14, 18, 0], [-21, 27, 0], [-17, 9, 0], ruby)
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geom.setAttribute('color', new T.Float32BufferAttribute(ink, 3))
  geom.computeVertexNormals()
  // Preserve the ridges on the fins, but use continuous normals and
  // a pale belly around each ring of the body.
  const n = new T.Vector3(),
    color = new T.Color(),
    pale = new T.Color(cream)
  const { position, normal, color: colors } = geom.attributes
  for (let i = 0; i < skinCount; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i)
    const j = shape.findIndex((v) => v[0] === x)
    n.set(
      [1, 0.77, 0.303, -0.12, -0.32, -0.28][j],
      y / (shape[j][1] || 1),
      z / (shape[j][2] || 1),
    ).normalize()
    normal.setXYZ(i, n.x, n.y, n.z)
    color
      .set(x > 25 || x < -8 ? ruby : orange)
      .lerp(pale, Math.max(0, -n.y - 0.21))
    colors.setXYZ(i, color.r, color.g, color.b)
  }
  geom.scale(0.001, 0.001, 0.001)
  return geom
}

const scales = new T.MeshPhongMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  specular: 0xe4b583,
  shininess: 23,
})
scales.onBeforeCompile = (shader) => {
  shader.uniforms.drift = solar.drift
  shader.vertexShader =
    'uniform float drift;\nattribute vec4 poolPath;\n' +
    shader.vertexShader
      .replace(
        '#include <beginnormal_vertex>',
        `
      #include <beginnormal_vertex>
      float fishTime=drift*250.;
      float t=poolPath.x+fishTime*poolPath.y;
      vec2 path=poolPath.zw*vec2(cos(t),sin(t));
      vec2 forward=normalize(poolPath.zw*vec2(-sin(t),cos(t)));
      mat2 turn=mat2(forward,vec2(-forward.y,forward.x));
      objectNormal.xz=turn*objectNormal.xz;
      float pattern=fract(poolPath.x*8.4);
      if(pattern<.143)vColor.rgb*=vec3(.035,.073,.115);
      else if(pattern<.52&&position.x<.017&&position.x>-.019)
        vColor.rgb=mix(vColor.rgb,vec3(.93,.84,.65),.86);
      else if(pattern>.78)vColor.rgb*=vec3(1.,.49,.4);
    `,
      )
      .replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float flick=sin(fishTime*14.+position.x*32.+poolPath.x);
      transformed.z+=.014*flick*(1.-smoothstep(-.066,.015,position.x));
      transformed.xz=turn*transformed.xz+path;
      transformed.y+=.006*sin(t*4.+poolPath.x);
    `,
      )
}

export function tankEffects(parent) {
  const { x, y, z, w, h, d } = pool
  const count = 29,
    geom = fishForm(),
    rand = random(1143)
  const shoal = new T.InstancedMesh(geom, scales, count)
  const motion = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4)
  geom.setAttribute('poolPath', motion)
  const m = new T.Matrix4()
  for (let i = 0; i < count; i++) {
    const scale = 0.77 + rand() * 0.59,
      rx = 0.085 + 0.303 * rand(),
      rz = 0.049 + 0.105 * rand()
    const xx = ((i + 0.5) / count - 0.5) * (w - 2 * rx - 0.206),
      zz = (rand() - 0.5) * (d - 2 * rz - 0.199)
    motion.setXYZW(
      i,
      2 * pi * rand(),
      0.47 + rand() * 0.57,
      rx / scale,
      rz / scale,
    )
    m.makeScale(scale, scale, scale)
    m.setPosition(x + xx, y + 0.046 + rand() * (h - 0.109), z + zz)
    shoal.setMatrixAt(i, m)
  }
  shoal.layers.set(1)
  shoal.boundingSphere = new T.Sphere(new T.Vector3(x, y, z), 1.41)
  parent.add(shoal)
  const plane = new T.PlaneGeometry()
  const top = mesh(parent, plane, water, x, y + h, z, w, d)
  top.rotation.x = -pi * 0.5
  const front = mesh(parent, plane, glass, x, y + h * 0.5, z + d * 0.5, w, h)
  for (const surface of [top, front]) {
    surface.castShadow = surface.receiveShadow = false
    surface.layers.set(1)
  }
}
