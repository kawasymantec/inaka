import * as T from 'three'
import {
  ambient,
  sun,
  bounce,
  scene,
  camera,
  renderer,
  panorama,
} from '../engine.js'
import { nightLens, torchOrigin, torchRay, develop } from '../finish.js'
import { weather, rainfall } from '../shower.js'
import { current } from '../landscape.js'
import { wetTiles } from '../architecture.js'
import { wind } from '../plants.js'
import { meadow } from '../meadow.js'
import { solar } from '../vista.js'
import { cull, glow, lights, haruHome } from '../world.js'
import { vehicleBox } from './places.js'
import { clamp, dist } from './records.js'
import { footLevel } from '../wading.js'
import { collides } from '../collision.js'
import { kilnBlocked } from './kilnSpace.js'
import * as audio from '../sound.js'
const { cos, sin, min, max } = Math
const { lerp, smoothstep } = T.MathUtils
const c = new T.Color(),
  tmp = new T.Vector3()
const tint = (color, a, b, d) => color.setHex(a).lerp(c.setHex(b), d)
export function nightView(g) {
  const {
    s,
    hero,
    car,
    outdoor,
    p,
    arms,
    sound,
    fx,
    counterLight,
    cascade,
    art,
  } = g
  const original = {
    fov: camera.fov,
    far: camera.far,
    near: camera.near,
    weather: { ...weather },
    lamp: counterLight.color.clone(),
    distance: counterLight.distance,
    decay: counterLight.decay,
    env: scene.environmentIntensity,
    mapping: renderer.toneMapping,
    exposure: renderer.toneMappingExposure,
  }
  let reach = 3.21,
    wasIndoor = false,
    place = 0
  camera.near = 0.048
  function follow(dt) {
    const driver = !!s.riding,
      under = s.zone === 'kiln'
    const zoom = g.aim && !driver
    const aimY = zoom
      ? 1.41
      : driver
        ? s.riding === 'combine'
          ? 1.75
          : 1.26
        : 1.272
    const yaw = g.yaw,
      pitch = g.pitch - g.kick
    const u = sin(yaw),
      v = cos(yaw),
      t = sin(pitch),
      h = cos(pitch)
    const desired = zoom
      ? 0
      : driver
        ? s.riding === 'bike'
          ? 4.06
          : s.riding === 'combine'
            ? 7.15
            : 6.241
        : g.inside
          ? 1.89
          : under
            ? 2.64
            : 3.36
    const side = zoom || driver ? 0 : g.inside ? 0.269 : 0.41
    const vx = u * h * desired + v * side,
      vz = v * h * desired - u * side,
      vy = t * desired + (zoom ? 0 : driver ? 0.67 : 0.224)
    let span = 1
    if (!zoom)
      for (let q = 0.17; q < desired + 0.19; q += 0.124) {
        const f = q / desired
        const x = p.x + vx * f,
          y = p.y + aimY + vy * f,
          z = p.z + vz * f
        if (
          under
            ? kilnBlocked(x, z, 0.119, s.door) ||
              y < 0.18 ||
              (y > 3.46 && p.z > 11)
            : collides(x, z, 0.139, true, y) || footLevel(x, z) + 0.21 > y
        ) {
          span = clamp((q - 0.17) / desired)
          break
        }
      }
    const next = desired * span
    reach =
      zoom || wasIndoor !== !!g.inside ? next : min(next, reach + dt * 5.34)
    wasIndoor = !!g.inside
    const near = reach < 0.75
    const frac = desired > 0 ? reach / desired : 0
    const shake = g.shake * 0.085
    camera.position.set(
      p.x + vx * frac + shake * sin(g.clock * 67),
      p.y +
        aimY +
        vy * frac +
        (near && !zoom ? 0.112 : 0) +
        shake * sin(g.clock * 79),
      p.z + vz * frac,
    )
    camera.rotation.set(
      -pitch + shake * 0.23 * cos(g.clock * 49),
      yaw,
      shake * 0.54 * sin(g.clock * 42),
      'YXZ',
    )
    const f = zoom ? 49 : (driver ? 59 : 57) + (camera.aspect < 0.81 ? 6 : 0)
    if (camera.fov !== f) {
      camera.fov = f
      camera.updateProjectionMatrix()
    }
    camera.updateMatrixWorld()
    hero.g.visible = !zoom && ((!driver && !near) || s.riding === 'bike')
    g.hideHands = near && !zoom
    return p
  }
  function terrain(time, focus, m, flash, id, dt) {
    const early = m >= 1660
    const bright = id === 'summer' || id === 'parcel'
    const dark = bright
      ? 0
      : early
        ? 1 - smoothstep(m, 1691, 1818)
        : smoothstep(m, 1101, 1192)
    const rain =
      bright || id === 'title'
        ? 0
        : smoothstep(m, 1374, 1406) * (1 - smoothstep(m, 1615, 1653)) * 0.82
    const wet = bright
      ? 0
      : smoothstep(m, 1374, 1395) * (1 - smoothstep(m, 1690, 1806))
    const power = bright ? 1 : 1 - smoothstep(m, 1169.87, 1170.03)
    const lightning = max(flash, g.lightning)
    const showTorch =
      s.torch && s.light > 0 && (!g.flicker || sin(time * 45) > 0.3) && !id
    const light = showTorch || (s.riding && s.riding !== 'bike') ? 1 : 0
    const evening = bright ? 0 : early ? dark : 0.77 + dark * 0.23
    solar.twilight.value = evening
    solar.drift.value = time * 0.008
    solar.dawn.value = early ? 1 - dark : 0
    solar.showers.value = rain
    solar.sunRay.value
      .set(
        early ? 0.793 : -0.728,
        bright ? 0.86 : lerp(0.24, 0.53, dark),
        -0.449,
      )
      .normalize()
    nightLens.set(dark, light, power, bright ? 0.33 : 1)
    const pitch = g.pitch - (g.aim ? 0 : 0.037)
    torchOrigin.set(p.x, p.y + 1.32, p.z)
    torchRay.set(
      -sin(g.yaw) * cos(pitch),
      -sin(pitch),
      -cos(g.yaw) * cos(pitch),
    )
    sun.intensity =
      (bright ? 3.54 : 1.557 - 0.89 * dark) * (1 - rain * 0.4) + lightning * 3.2
    tint(sun.color, early ? 0xffd4a1 : 0xffb268, 0x9bcdfa, dark)
    ambient.intensity = (bright ? 1.66 : 1.34 - 0.57 * dark) + lightning * 2
    tint(ambient.color, 0x95c1ed, 0x87b3d4, dark)
    tint(ambient.groundColor, 0xb69683, 0x574458, dark)
    bounce.intensity = (bright ? 0.59 : 0.348 - 0.218 * dark) + lightning
    tint(
      scene.fog.color,
      bright ? 0xe3edf6 : early ? 0xffd9a5 : 0xf3a884,
      0x344759,
      dark,
    ).lerp(c.setHex(0xbfe1ff), lightning)
    scene.fog.density = bright ? 0.0031 : 0.0069 + dark * 0.0147 + rain * 0.0074
    panorama.material.color.setRGB(
      1 - 0.81 * dark,
      1 - 0.75 * dark,
      1 - 0.64 * dark,
    )
    panorama.position.copy(camera.position)
    glow.visible = power > 0.3
    glow.opacity = power * evening * 0.454
    lights.forEach((mat) => {
      mat.emissiveIntensity = 0.028 + power * evening * 1.95
    })
    counterLight.intensity = 0
    haruHome.update(
      time,
      focus,
      evening * power,
      power ? counterLight : null,
      m % 1440,
    )
    if (
      id === 'tv' ||
      id === 'trap' ||
      id === 'turned' ||
      id === 'title' ||
      g.flash > 0.01 ||
      showTorch
    ) {
      const opening = id === 'title'
      if (opening) counterLight.position.set(51.42, focus.y + 1.477, -8.83)
      else if (id === 'trap' || id === 'turned')
        counterLight.position.copy(camera.position)
      else if (id === 'tv') counterLight.position.copy(focus).y += 0.21
      else
        counterLight.position.copy(torchOrigin).addScaledVector(torchRay, 0.84)
      counterLight.color.setHex(
        id === 'tv'
          ? 0x92c5ff
          : g.flash > 0.01
            ? 0xff9a47
            : opening
              ? 0xffbea0
              : 0xffedc2,
      )
      counterLight.intensity =
        id === 'tv'
          ? 0.569
          : opening
            ? 4.24
            : id === 'trap' || id === 'turned'
              ? 3.12
              : g.flash * 97 + 0.473
      counterLight.distance = 5.8
    }
    weather.rain = rain
    weather.wet = wet
    wetTiles(wet)
    outdoor.update(camera, time, s.riding === 'truck' ? car : null)
    if (scene.environment) scene.environmentIntensity *= 1 - 0.55 * dark
    cull(focus.x, focus.z)
    current(time, rain, wet)
    rainfall(time)
    cascade(time, focus)
    const a = s.cars.find((v) => v.id === 'truck'),
      b = s.cars.find((v) => v.id === 'bike')
    const truck = vehicleBox(a),
      bike = vehicleBox(b)
    wind(time, !id && !s.riding ? p : null, truck)
    meadow(time, !id && !s.riding ? hero.motion.contacts : null, truck, bike)
    develop()
    if ((place -= dt) < 0) {
      audio.environment(time, 1000, 1, 1, false, rain * 0.7)
      audio.cascade(id ? Infinity : dist(g.sites.falls, p), 0)
      place = 0.63
    }
  }
  function draw(dt, title = false) {
    const under = s.zone === 'kiln',
      time = g.clock
    const shot = title || g.movieName ? g.film.frame(title ? time : -1) : null
    const focus = shot?.focus || follow(dt)
    const id = shot?.id
    if (g.parcel) g.parcel.visible = id === 'parcel' && g.film.elapsed < 6.16
    if (!id) g.transport.place(dt)
    else {
      car.visible = false
      g.bicycle.model.g.visible = false
    }
    g.allies.draw(id)
    art.update(shot?.enemies || s.enemies, camera, time, dt)
    const weapon = s.weapon
    arms.update({
      weapon,
      time,
      dt,
      aim: g.aim,
      pitch: g.pitch - g.kick,
      attack: g.combat.attack,
      reload: g.combat.reload,
      loadCount: g.combat.loadCount,
      hurt: g.hit,
      moving: g.walking,
      visible: !id && !s.riding && !g.hideHands,
      torch: s.torch && s.light > 0,
    })
    fx.draw(dt, time, id)
    if (under) {
      g.kiln.update(camera, time, dt, {
        torch: s.torch && s.light > 0 && (!g.flicker || sin(time * 45) > 0.4),
        player: p,
        aim: g.aim,
        seal: s.seal,
        movie: id,
        elapsed: g.film.elapsed,
        sealBroken: s.flags.broken,
        open: s.door,
        fight: s.fight,
        hit: g.sealFlash,
        released: s.flags.released,
      })
      renderer.render(g.kiln.scene, camera)
      audio.cascade(Infinity, 0)
    } else
      terrain(time, focus, shot?.minute ?? s.minute, shot?.flash || 0, id, dt)
  }
  function dispose() {
    nightLens.set(0, 0, 1, 0)
    Object.assign(weather, original.weather)
    camera.fov = original.fov
    camera.near = original.near
    camera.far = original.far
    camera.updateProjectionMatrix()
    counterLight.color.copy(original.lamp)
    counterLight.distance = original.distance
    counterLight.decay = original.decay
    counterLight.intensity = 0
    scene.environmentIntensity = original.env
    renderer.toneMapping = original.mapping
    renderer.toneMappingExposure = original.exposure
  }
  return {
    draw,
    dispose,
    reset() {
      reach = 3.36
    },
  }
}
