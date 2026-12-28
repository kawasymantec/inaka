import * as T from 'three'
import { rig, group } from './modelParts.js'
import { houseCrush, impact } from './houseCrush.js'

const { sin, cos, PI } = Math
const { smoothstep, lerp } = T.MathUtils
const iron = 0x495064,
  chrome = 0x8794a1,
  tire = 0x212333,
  orange = 0xd7470f,
  chalk = 0xdcd8c8
function equipment(scene) {
  const { root, rod, box, ball, cylinder, done } = rig(
    null,
    '防災無線と小型トラクター',
  )
  scene.add(root)
  const pole = group(root, -2.1, 0, 7)
  cylinder(pole, 0x717379, -0.059, 4.832, 0, 0.14, 9.79, 0.243)
  for (let i = 0; i < 3; i++)
    cylinder(pole, iron, -0.059, 7.235 + i * 0.865, 0, 0.19, 0.123, 0.192)
  box(pole, chrome, 0, 7.999, 0, 2.99, 0.122, 0.132)
  for (const k of [-1, 1]) {
    const horn = group(pole, k * 0.979, 8.27, 0)
    horn.rotation.y = k * 0.379
    horn.rotation.x = 0.246
    for (const [c, y, r, b, h] of [
      [iron, -0.251, 0.203, 0.15, 0.402],
      [chrome, 0.051, 0.531, 0.146, 0.493],
      [chalk, 0.056, 0.456, 0.118, 0.505],
      [chrome, 0.313, 0.542, 0.539, 0.062],
    ]) {
      cylinder(horn, c, 0, 0, y, r, h, b, [PI / 2, 0, 0], 26)
    }
    // Recessed cone and dust cap.
    cylinder(
      horn,
      0x252a36,
      0,
      0,
      0.353,
      0.492,
      0.019,
      0.498,
      [PI / 2, 0, 0],
      26,
    )
    cylinder(
      horn,
      0x595b65,
      0,
      0,
      0.369,
      0.408,
      0.012,
      0.39,
      [PI / 2, 0, 0],
      26,
    )
    cylinder(horn, tire, 0, 0, 0.382, 0.288, 0.017, 0.31, [PI / 2, 0, 0], 24)
    cylinder(horn, chalk, 0, 0, 0.442, 0.099, 0.14, 0.158, [PI / 2, 0, 0], 24)
    ball(horn, chrome, 0, 0, 0.502, 0.101, 0.097, 0.099)
    rod(pole, iron, [0, 7.26, 0], [k * 1.18, 7.97, 0], 0.041)
    for (let i = 0; i < 12; i++) {
      const h = (t) => 9.07 - 1.77 * sin(PI * t)
      for (const dy of [0, 0.128])
        rod(
          pole,
          tire,
          [k * i * 2, h(i / 12) + dy, 0.1],
          [k * (i + 1) * 2, h((i + 1) / 12) + dy, 0.1],
          0.0125,
        )
    }
  }
  const lamp = group(pole, -0.061, 9.58, 0.205)
  cylinder(lamp, tire, 0, 0, 0, 0.191, 0.132, 0.223)
  cylinder(lamp, -0xff4f19, 0, 0.119, 0, 0.126, 0.155, 0.148)
  box(lamp, iron, 0, 0.14, 0, 0.044, 0.26, 0.303)
  const cart = group(root, 13, 0, -1.36)
  box(cart, iron, 0, 0.489, 0, 0.875, 0.35, 2.283)
  box(cart, orange, 0, 0.823, 0.529, 0.82, 0.611, 1.27)
  box(cart, tire, 0, 0.856, 1.17, 0.699, 0.442, 0.074)
  for (let i = 0; i < 10; i++)
    box(cart, chrome, -0.322 + i * 0.071, 0.841, 1.213, 0.017, 0.385, 0.011)
  box(cart, tire, 0, 0.893, -0.51, 0.634, 0.137, 0.435)
  box(cart, tire, 0, 1.119, -0.729, 0.634, 0.46, 0.089)
  box(cart, chalk, 0, 1.997, -0.427, 1.393, 0.091, 1.42)
  rod(cart, iron, [0.36, 1, 0.21], [0.35, 1.65, 0.21], 0.048)
  rod(cart, tire, [0, 0.79, -0.05], [0, 1.177, -0.147], 0.036)
  cylinder(cart, tire, 0, 1.177, -0.15, 0.192, 0.04, 0.192, [0.376, 0, 0])
  for (const k of [-1, 1]) {
    box(cart, chrome, k * 0.54, 1.397, -0.872, 0.071, 1.269, 0.052)
    box(cart, orange, k * 0.58, 1.09, -0.6, 0.451, 0.057, 1.082)
    box(cart, -0xffe3b6, k * 0.294, 1.021, 1.218, 0.144, 0.09, 0.057)
    for (const [z, r] of [
      [-0.631, 0.491],
      [0.835, 0.317],
    ]) {
      const x = k * 0.621
      cylinder(cart, tire, x, r, z, r, 0.31, r, [0, 0, PI / 2], 19)
      cylinder(
        cart,
        chalk,
        k * 0.789,
        r,
        z,
        r * 0.63,
        0.067,
        r * 0.63,
        [0, 0, PI / 2],
        16,
      )
      cylinder(
        cart,
        iron,
        k * 0.843,
        r,
        z,
        r * 0.337,
        0.087,
        r * 0.337,
        [0, 0, PI / 2],
        10,
      )
      for (let i = 0; i < 18; i++) {
        const a = (i * PI) / 9
        box(
          cart,
          0x2c2a30,
          x,
          r + r * cos(a),
          z + r * sin(a),
          0.331,
          0.044,
          0.065,
          [a, 0.321 * k, 0],
        )
      }
    }
  }
  done()
  return { cart, lamp, pole }
}
// The low tracking camera only sees part of the rice. Split the very large
// single batch by paddy section so Three can discard plants outside the shot.
// Share the original blade geometry, gust shader, poses and per-plant colours.
function sectionRice(scene, crops) {
  const sections = new Map()
  const matrix = new T.Matrix4(),
    color = new T.Color()
  for (let i = 0; i < crops.count; i++) {
    crops.getMatrixAt(i, matrix)
    const x = Math.floor(matrix.elements[12] / 8)
    const z = Math.floor(matrix.elements[14] / 8)
    const key = x + '/' + z
    if (!sections.has(key)) sections.set(key, [])
    sections.get(key).push(i)
  }
  for (const indices of sections.values()) {
    const patch = new T.InstancedMesh(
      crops.geometry,
      crops.material,
      indices.length,
    )
    indices.forEach((index, offset) => {
      crops.getMatrixAt(index, matrix)
      crops.getColorAt(index, color)
      patch.setMatrixAt(offset, matrix)
      patch.setColorAt(offset, color)
    })
    patch.receiveShadow = true
    patch.computeBoundingSphere()
    // Keep bent tips in view when the pressure wave sweeps through.
    patch.boundingSphere.radius += 1.4
    scene.add(patch)
  }
  scene.remove(crops)
  crops.dispose()
}

export function arrival(context) {
  const { scene, arena, monster, bloom, fx, look, shake, tmp } = context
  const { cart, lamp, pole } = equipment(scene)
  const house = arena.homes.find((h) => h.x === 10 && h.z === -5)
  const crush = houseCrush(context, house, cart)
  const gust = { value: 0 }
  sectionRice(scene, arena.crops)
  const material = arena.crops.material
  const shade = material.onBeforeCompile
  material.customProgramCacheKey = () => 'hakuji-field-gust'
  material.onBeforeCompile = (shader) => {
    shade(shader)
    shader.uniforms.gust = gust
    shader.vertexShader =
      'uniform float gust;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
  #include <project_vertex>
  float gustBehind=1.-smoothstep(gust,gust+4.,row.x);
  float wave=gustBehind*smoothstep(gust-23.,gust-4.,row.x);
  mvPosition.xyz+=(modelViewMatrix*vec4(wave*position.y*vec3(.93,-.74,.16),0.)).xyz;
  gl_Position=projectionMatrix*mvPosition;`,
      )
  }
  return (n, t, u, dt) => {
    const { root, anchors, update } = monster
    // The directional light and buildings are still until impact. Refresh
    // the shadow map once after the preview and resume motion with debris.
    const moving = n > 6 || (n === 6 && t >= 0.47)
    const shadow = arena.shadow
    if (!moving && (shadow.autoUpdate || !shadow.map)) shadow.needsUpdate = true
    shadow.autoUpdate = moving
    root.visible = n >= 7
    cart.visible = n === 8
    pole.visible = n === 9
    gust.value = n === 5 ? lerp(-38, 36, u) : -36
    root.position.set(8, 0, -1.85)
    if (n !== 8) {
      monster.rig.body.rotation.z = 0
      for (const { calf, digits, thumb } of monster.rig.limbs) {
        calf.rotation.set(0, 0, 0)
        for (const digit of digits) digit.rotation.set(0, 0, 0)
        thumb.rotation.set(0, 0, 0)
      }
      // Advancing the news by hand can skip any part of the collapse.
      if (n >= 9) arena.debris(house, 1, impact.rubble)
    }
    switch (n) {
      case 5: {
        const x = lerp(-18, 18, u),
          y = 9.33 - 6.14 * u
        fx.meteor(t, x, y, -8)
        bloom(tmp.set(x, y, -7), 13, 0xffb050, 2330, 1.6)
        look(
          -6.6 + 13 * u,
          0.94 + 0.234 * sin(u * PI),
          19 - 7 * u,
          x * 0.96,
          y * 0.72,
          -8,
          38 + 8 * u,
        )
        break
      }
      case 6: {
        const age = t - 0.47
        const x = 8,
          z = -23
        look(-4 + 2 * u, 2.3, 32 - 4 * u, x, 8 + 7 * u, z, 28)
        if (age >= 0) {
          fx.plume(age, x, 0, z, 4, true)
          fx.burst(age, x, 4, z, 3.74, [iron, orange, chrome])
          bloom(
            tmp.set(x, 8 + age * 6, z + 5),
            91,
            0xffc379,
            4680 / (1 + age),
            4 / (1 + 8 * age),
          )
        }
        shake(t - 0.89, 0.38)
        break
      }
      case 7: {
        const stop = smoothstep(t, 0.65, 2.55)
        const step = 1 - (1 - u) ** 1.37
        root.position.set(-0.63 + 2.13 * stop, 0, -8.1 + 5.178 * step)
        update(dt, {
          action: 'roar',
          progress: smoothstep(t, 0.71, 2.93),
          speed: 0.54 * (1 - stop),
        })
        for (const { s, arm, fore } of monster.rig.limbs) {
          arm.rotation.z += s * 0.062
          if (s > 0) {
            arm.rotation.x -= 0.566
            fore.rotation.x -= 0.561
          }
        }
        monster.rig.torso.rotation.y += 0.01 * stop
        monster.rig.neck.rotation.y += 0.142 * stop
        monster.rig.skull.rotation.x += 0.26 * stop
        fx.plume(t + 1, 3, 0, -12, 3, true)
        fx.plume(t, 3, 0, -7, 1.83, false, true)
        bloom(tmp.set(4, 5, -11), 13, 0xff5937, 903, 0.74)
        // Leave the sky above the raised claws. The narrow lens places
        // the full silhouette above the lower title, clear of the subtitles.
        const aspect = context.camera.aspect
        const wide = aspect >= 1.24
        const pull = smoothstep(t, 0.61, 1.69)
        const follow = smoothstep(t, 2.4, 3.56)
        const aim = wide ? Math.min(4.4, aspect * 2.3) : 0
        const span = wide
          ? Math.max(1, 1.76 / aspect)
          : Math.max(1.22, 1.1 / aspect)
        look(
          1.7 - 1.5 * u,
          1.11 + 0.77 * u,
          19 - u * 4.3,
          aim + (wide ? 0.22 - 0.54 * follow : -0.27 + 0.68 * follow) + 1.86 * stop,
          (wide ? 4.03 : 1.48) + 1.53 * u + 0.68 * pull,
          -5,
          2 * T.MathUtils.radToDeg(
            Math.atan((0.331 + 0.072 * pull) * span),
          ),
          0,
        )
        shake(t - 0.96, 0.17)
        break
      }
      case 8:
        // The red glow of the comet fades behind the shoulder as it rises.
        if (t < 1)
          bloom(tmp.set(4, 5, -11), 13, 0xff5937, 903 * (1 - t), 0.74 * (1 - t))
        crush(t, dt)
        break
      case 9: {
        const sweep = smoothstep(t, 0.09, 0.65)
        root.position.set(5, 0, -5)
        update(dt, { action: 'charge', progress: 0.3 * u })
        lamp.rotation.y = t * 9
        bloom(
          tmp.set(-2.12, 9.713, 7.39),
          2.03,
          0xff2508,
          2 + 2 * sin(9 * t),
          0.8 + 0.7 * sin(9 * t),
        )
        look(-1.74 + 1.2 * u, 5.3 + sweep, 18 - 7 * sweep, -2.1, 8.253, 7, 35)
        shake(t - 0.35, 0.076)
        break
      }
      case 10: {
        root.position.set(5, 0, -5)
        update(dt, { action: 'charge', progress: u })
        const jaw = anchors.jaw.getWorldPosition(tmp)
        bloom(jaw, 3.1 + u * 6, 0x329cff, 13 + u * u * 108, 0.12 + u * 0.32)
        look(
          1.018 + 4.42 * u,
          1.35 + 2.69 * u,
          9.5 - 5.42 * u,
          5.07,
          6.68,
          -3.33,
          45 - 8 * u,
        )
        break
      }
    }
  }
}
