import * as T from 'three'
import { sequence, clamp } from './kilnStudio.js'

// Position, attenuation radius and linear bounce energy. These samples are
// baked into the shell; only three small movable lights reach every actor.
export const lights = [
  [0, 1.9, 43.54, 9.4, 14, 36, 49],
  [-1.59, 1.54, 37.66, 5.6, 11, 4.25, 1.41],
  [1.25, 2.83, 31.84, 6.9, 6.6, 13.3, 16.54],
  [-3.71, 1.61, 26.49, 5.7, 14.5, 6.2, 1.76],
  [2.58, 2.44, 24.78, 6.6, 15, 5.4, 1.6],
  [0.53, 1.88, 17.4, 5.29, 4.2, 8.66, 13.94],
  [-2.03, 1.18, 12.86, 4.25, 10.42, 4.01, 1.12],
  [0, 2.47, 7.3, 9.21, 3.37, 9.83, 16.19],
  [-6.93, 1.18, 4.45, 7.93, 14.49, 4.41, 1.3],
  [-6.91, 2.24, 0.17, 8.11, 16.83, 4.34, 0.96],
  [-6.87, 2.86, -4.74, 7.55, 12.28, 3.8, 1.22],
  [8.13, 2.4, 2.93, 7.14, 12.91, 6.42, 2.47],
  [7.07, 2.44, -4.69, 6.45, 11.47, 4.31, 1.45],
  [2.1, 4.56, -1.66, 10.34, 9.47, 15.68, 25.71],
  [-3.71, 1.51, -8.38, 6.3, 13.82, 4.16, 0.75],
  [4.43, 2.1, -7.99, 6.2, 14.82, 5.32, 1.45],
  [0, 2.21, -8.07, 5.48, 8.84, 3.21, 2.57],
  [0.24, 2.63, -13.62, 7.67, 8.36, 13.47, 17.64],
  [0.53, 1.32, -16.09, 4.79, 3.3, 5.2, 6.4],
]
export const lanterns = [
  [-1.59, 1.54, 37.66],
  [-3.71, 1.61, 26.49],
  [2.58, 2.44, 24.78],
  [-2.03, 1.18, 12.86],
  [8.13, 2.4, 2.93],
  [7.07, 2.44, -4.69],
  [-3.71, 1.51, -8.38],
  [4.43, 2.46, -8.484],
]
// Shafts of air meet the ceiling cracks. Internal points are expressed in
// world units; we can animate the motes without a per-frame buffer update.
const wells = [
  [[2.26, 4.93, 30.81], [-1.43, -0.2, 29.14], 0.21, 0.79, 0.74],
  [[0.86, 4.41, 17.43], [-0.64, -0.14, 18.49], 0.27, 0.72, 0.76],
  [[2.16, 9.16, 6.83], [-0.65, -0.1, 7.04], 0.38, 0.97, 0.57],
  [[3.33, 10.45, -1.73], [0.04, -0.16, -1.2], 0.78, 2.2, 0.86],
  [[4.98, 9.23, -4.5], [1.49, -0.18, -4.2], 0.31, 0.73, 0.66],
  [[1.25, 4.7, -14.63], [-0.22, -0.1, -16.47], 0.3, 0.94, 0.77],
]
function shafts(parent, t) {
  const geo = new T.CylinderGeometry(1, 1, 1, 20, 1, true)
  const mat = new T.ShaderMaterial({
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: { time: t },
    vertexShader: `
      varying vec3 rayPoint,rayFace,leak;
      void main(){
        vec3 obj=position;
        obj.xz*=mix(instanceColor.x,instanceColor.y,.5-obj.y);
        vec4 eye=modelViewMatrix*instanceMatrix*vec4(obj,1.);
        rayPoint=eye.xyz;
        rayFace=normalMatrix*mat3(instanceMatrix)*normal;
        leak=vec3(obj.y+.5,instanceColor.z,uv.x);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      uniform float time;
      varying vec3 rayPoint,rayFace,leak;
      void main(){
        float depth=smoothstep(.72,2.2,-rayPoint.z);
        float opacity=pow(abs(dot(normalize(rayPoint),normalize(rayFace))),1.73);
        float glow=.75+.15*sin(leak.z*64.+.43*time)+.09*cos(leak.z*37.+2.9);
        glow*=smoothstep(.01,.15,leak.x)*(.31+leak.x*leak.x);
        gl_FragColor=vec4(.42,.67,.81,glow*depth*leak.y*opacity*.17);
        #include <colorspace_fragment>
      }`,
  })
  const g = new T.InstancedMesh(geo, mat, wells.length)
  const transform = new T.Object3D()
  for (const [i, [a, b, r, s, d]] of wells.entries()) {
    const v = new T.Vector3(...a),
      u = new T.Vector3(...b)
    transform.position.copy(v).lerp(u, 0.5)
    transform.scale.set(1, u.distanceTo(v), 1)
    transform.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      v.sub(u).normalize(),
    )
    transform.updateMatrix()
    g.setMatrixAt(i, transform.matrix)
    g.setColorAt(i, new T.Color(r, s, d))
  }
  g.frustumCulled = false
  parent.add(g)
}

function specks(root, t, rest) {
  const points = [],
    extra = []
  const rng = sequence(76)
  for (const [x, y, z] of lanterns) {
    points.push(x, y, z)
    extra.push(0, rng(), 1)
    for (let i = 0; i < 9; i++) {
      points.push(x, y, z)
      extra.push(1, rng(), rng())
    }
  }
  for (const [a, b, r, s] of wells) {
    for (let i = 0; i < 85; i++) {
      const f = rng(),
        q = new T.Vector3(...a).lerp(new T.Vector3(...b), f)
      points.push(
        q.x + (rng() - 0.5) * (r + s),
        q.y,
        q.z + (rng() - 0.5) * (r + s),
      )
      extra.push(2, rng(), rng())
    }
  }
  for (let k = 0; k < 3; k++) {
    const y = 0.69 + k * 0.846,
      z = 4.56 - k * 4.133
    for (let i = 0; i < 36; i++) {
      points.push(-7.73, y, z + (rng() - 0.5) * 1.21)
      extra.push(3, rng(), rng())
    }
    points.push(-7.65, y + 0.13, z)
    extra.push(0, rng(), 1)
  }
  for (let i = 0; i < 172; i++) {
    points.push(
      4.85 * (rng() - 0.5),
      0.171 + rng() * 0.29,
      43.69 - rng() * 0.33,
    )
    extra.push(4, rng(), rng())
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('effect', new T.Float32BufferAttribute(extra, 3))
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { time: t, rest },
    vertexShader: `
      uniform float time,rest;
      attribute vec3 effect;
      varying vec3 tone;
      varying float core;
      void main(){
        vec3 p=position;
        float w=effect.x;
        float a=effect.y*6.283;
        float h=effect.z;
        float s;
        if(w>3.5) {
          core=.17;
          float splash=fract(effect.y+time*(.83+.73*h));
          p.x+=splash*.59*sin(a*14.);
          p.z-=splash*(.38+1.41*h);
          p.y+=splash*(1.59+1.12*effect.y)-3.*splash*splash;
          tone=vec3(.34,.63,.71)*(1.-splash)*(.12+.88*h);
          s=4.+28.*effect.y;
        } else if(w<.5) {
          core=1.;
          tone=vec3(1.,.421,.109)*(.71+.084*sin(time*9.2+a)+.055*cos(time*16.+a));
          s=704.;
        } else if(w<1.5||w>2.5) {
          core=.24;
          float age=fract(effect.y+time*(.29+.45*h));
          p.x+=(w>2.? .437:.143)*sin(2.*a+.67*time)*age;
          p.y+=age*(w>2.?2.4:.86);
          p.z+=cos(3.*a-.38*time)*age*.51;
          tone=vec3(.92,.298,.069)*sin(age*3.14159)*(.58+h);
          s=10.+8.*h;
        } else {
          core=.11;
          p+=vec3(sin(a+time*.44),cos(a*2.+time*.32),sin(a*8.+time*.52))*.25;
          tone=mix(vec3(.49,.69,.84),vec3(.98,.83,.62),rest)*(.5+.4*sin(a+.51*time));
          s=3.+18.*h;
        }
        vec4 eye=modelViewMatrix*vec4(p,1.);
        tone*=smoothstep(.31,1.5,-eye.z)*(1.-smoothstep(11.,32.,-eye.z));
        gl_PointSize=clamp(s/max(.4,-eye.z),1.2,core>.9?210.:4.7);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      varying float core;
      varying vec3 tone;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float r=dot(p,p);
        float peak=core>.9?exp(-53.*r)*.31+exp(-5.6*r)*.099:exp(-4.6*r)*.93;
        gl_FragColor=vec4(tone,peak);
        #include <colorspace_fragment>
      }`,
  })
  const cloud = new T.Points(geo, mat)
  cloud.frustumCulled = false
  root.add(cloud)
}

export function illuminate(root, kiln) {
  const t = { value: 0 },
    rest = { value: 0 }
  shafts(root, t)
  firelight(kiln, t)
  specks(root, t, rest)
  const sky = new T.HemisphereLight(0x9dbede, 0x967655, 0.42)
  const moon = new T.DirectionalLight(0x89b9ea, 0.51)
  moon.position.set(3.4, 9, 1.7)
  const lamp = new T.SpotLight(0xffedcc, 17, 22, 0.61, 0.68, 1.06)
  lamp.castShadow = true
  lamp.shadow.mapSize.set(512, 512)
  lamp.shadow.camera.near = 0.22
  lamp.shadow.camera.far = 24
  lamp.shadow.normalBias = 0.022
  lamp.shadow.bias = -0.0004
  lamp.shadow.autoUpdate = false
  const coal = new T.PointLight(0xff7c38, 6.4, 8.4, 1.84)
  const altar = new T.PointLight(0x993f34, 2, 8, 1.67)
  altar.position.set(0, 1.8, -8.49)
  root.add(lamp, lamp.target, sky, moon, coal, altar)
  const forward = new T.Vector3(),
    arm = new T.Vector3(),
    target = new T.Vector3()
  // Move this small flicker between fires only while its intensity is zero.
  // A player walking backwards never sees the light pop from wall to wall.
  const fires = [
    [-6.75, 1.85, -5.4, 4.8, -11, 10.7, 12.9],
    [-2.01, 1.51, 12.86, 12.86, 10.7, 18.4, 4.8],
    [-3.78, 1.51, 26.49, 26.49, 18.4, 31.9, 4.8],
    [-1.56, 1.54, 37.66, 37.66, 31.9, 44.1, 4.8],
  ]
  return {
    update(cam, time, dt, state) {
      t.value = time
      const released = state.released ? 1 : 0
      const blend = 1 - Math.exp(-dt * 0.93)
      rest.value += blend * (released - rest.value)
      const rescue = rest.value
      sky.intensity = 0.52 + 0.71 * rescue
      sky.color.setRGB(
        0.376 + 0.512 * rescue,
        0.492 + 0.255 * rescue,
        0.672 - 0.146 * rescue,
      )
      moon.intensity = 0.57 + 0.81 * rescue
      moon.color.setRGB(
        0.276 + 0.68 * rescue,
        0.51 + 0.28 * rescue,
        0.83 - 0.19 * rescue,
      )
      const flash = state.hit || 0
      if (state.sealBroken) {
        altar.color.setRGB(
          0.32 + 0.68 * rescue,
          0.52 + 0.17 * rescue,
          0.93 - 0.58 * rescue,
        )
        altar.position.set(0, 2.56, -11.15 - 4.72 * (state.open || 0))
        altar.intensity = 3.49 + rescue * 8.37
      } else {
        altar.color.setRGB(1, 0.121 + 0.32 * flash, 0.054 + 0.21 * flash)
        altar.position.set(0, 1.81, -8.49)
        altar.intensity =
          1.59 +
          (state.fight ? 2.26 : 0) +
          0.66 * Math.sin(time * 2.63) +
          flash * 12.4
      }
      const p = state.player || cam.position
      cam.getWorldDirection(forward)
      lamp.position.copy(cam.position)
      // Start the beam beyond the sight and receiver in first person.
      // Otherwise the torch shines into the stock at a few centimetres.
      if (state.aim && !state.movie)
        lamp.position.addScaledVector(forward, 0.55)
      if (
        !state.movie &&
        state.player &&
        cam.position.distanceToSquared(p) > 2.78 &&
        cam.position.distanceToSquared(p) < 42
      ) {
        arm.set(0.33, 0, 0).applyQuaternion(cam.quaternion)
        lamp.position
          .set(p.x, p.y + 1.43, p.z)
          .add(arm)
          .addScaledVector(forward, 0.28)
      }
      target.copy(cam.position).addScaledVector(forward, 11)
      lamp.target.position.copy(target)
      lamp.intensity =
        (state.movie ? 8 : state.torch === false ? 0 : 17) * (1 - 0.72 * rescue)
      lamp.shadow.needsUpdate = lamp.intensity > 0
      const [x, y, a, b, lo, hi, power] =
        p.z < 10.7
          ? fires[0]
          : p.z < 18.4
            ? fires[1]
            : p.z < 31.9
              ? fires[2]
              : fires[3]
      coal.position.set(x, y, Math.max(a, Math.min(b, p.z)))
      const near = clamp(Math.min(p.z - lo, hi - p.z) * 0.41)
      coal.intensity =
        power *
        near *
        (1 + 0.12 * Math.sin(9.79 * time) + 0.05 * Math.sin(4.83 * time))
    },
    dispose() {
      lamp.shadow.dispose()
    },
  }
}

// Single draw for the three stoking pits. Each entrained flame has an
// actual curled, tapering volume, even when seen from along the wall.
function firelight(parent, time) {
  const geometry = new T.CylinderGeometry(0.008, 0.176, 7 / 8, 8, 6, true)
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: { clock: time },
    vertexShader: `
      uniform float clock;
      varying float up,energy,softness,fade;
      void main(){
        vec3 p=position;
        float spin=instanceColor.x,heat=instanceColor.y;
        float t=clock*(2.4+spin*.14);
        float pulse=.23*sin(t*1.73+spin)+.26*cos(t*2.27-spin*.83);
        up=uv.y;
        p.xz*=.72+.43*sin(up*3.1416)+pulse*.31;
        p.y=(p.y+.448)*(1.+pulse*.52);
        p.x+=.158*up*up+.076*up*sin(t*2.71+spin-4.73*up);
        p.z+=up*.13*sin(t+spin-5.2*up);
        vec4 eye=modelViewMatrix*instanceMatrix*vec4(p,1.);
        softness=abs(dot(normalize(eye.xyz),normalize(normalMatrix*mat3(instanceMatrix)*normal)));
        energy=heat*(.67+.47*pulse+.24*sin(uv.x*17.7+spin+t*1.6-up*13.2));
        fade=1.-smoothstep(7.,23.,-eye.z);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      varying float up,energy,softness,fade;
      void main(){
        float edge=.67+.33*softness;
        vec3 color=mix(vec3(1.,.39,.052),vec3(1.,.042,.006),smoothstep(.01,.65,up));
        float strength=smoothstep(0.,.24,up)*(1.-smoothstep(.23,.98,up));
        gl_FragColor=vec4(color,edge*strength*fade*max(.0,energy));
        #include <colorspace_fragment>
      }`,
  })
  const count = 17
  const group = new T.InstancedMesh(geometry, material, 3 * count)
  const r = sequence(458)
  const pose = new T.Object3D()
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < count; j++) {
      const h = 1.11 + i * 0.846,
        z = 4.56 - i * 4.133
      pose.position.set(-8.627 + r() * 0.51, h - 0.698, z + (r() - 0.5) * 1.27)
      pose.scale.set(0.43 + 0.57 * r(), 0.27 + r() * 0.85, 0.31 + r() * 0.51)
      pose.rotation.y = r() - 0.41
      pose.updateMatrix()
      group.setMatrixAt(i * count + j, pose.matrix)
      group.setColorAt(
        i * count + j,
        new T.Color(6.28 * r(), 0.17 + 0.21 * r(), 1),
      )
    }
  }
  group.frustumCulled = false
  parent.add(group)
}
