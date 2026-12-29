// All operators share one deck. +Z points toward the panoramic display.
// Local coordinates on a console stay in metres relative to its operator.
import * as T from 'three'
import { group } from './modelParts.js'
import {
  blue,
  hot,
  rubber,
  silver,
  steel,
  sides,
  radarSet,
  setTools,
} from './crewProps.js'
import { canvas } from './instruments.js'
import { projection } from './bridgeProjection.js'
import { bridgeDisplay } from './bridgeDisplay.js'
import { insignia } from './insignia.js'

const { PI, sin, cos } = Math
const navy = 0x1e3247,
  white = 0xc5cfd0,
  trim = 0xe7a342
// The same cues drive the latches in the soundtrack and their telltales.
export const deckPower = [0.6, 1.15, 1.8, 2.4]
export const commCheck = [1.2, 1.47, 1.73, 2.07]
// Share the same clock between the operators, their instruments and the
// soundtrack. A skipped cut must still leave the next station ready.
export const dispatch = {
  key: 1.42,
  unlocked: 2.08,
  reply: 2.14,
  pull: 2.68,
  detent: 3.7,
  cleared: 2.93,
}
export function bridgeSpeaker(n, t) {
  if (n === 31 || n === 81 || n === 40) return 32
  if (n === 38) return 33
  if (n === 39) return t < dispatch.reply ? 32 : 35
  if (n >= 32 && n <= 35) return n
}
function launchStatus(id, n, t) {
  if (n < 38 || n > 40) return
  if (id === 33)
    return n === 38 && t < dispatch.unlocked ? 'LOCKED' : 'RELEASED'
  if (id === 35 && n === 39 && t >= dispatch.detent) return 'OPENING'
  if (id === 35 && n === 40) return 'OPEN'
  if (id === 32 && n === 40) return t < dispatch.cleared ? 'HOLD' : 'GO'
}
function checkProgress(id, n, t) {
  if (n === 31) return 0
  if (n >= 38 && n <= 40) return id === 32 ? commCheck.length : 1
  if (id === 32) return commCheck.filter((at) => t >= at).length
  return Number(t >= (id === 33 ? 1.42 : id === 34 ? 1.21 : 1.45))
}
const posts = [
  // Shot, post, deck coordinates and heading
  [32, '作戦指揮', 0, 0.88, -1.75, 0],
  [33, '機体整備', -2.22, 0.32, 0.04, -0.5],
  [34, '耐熱装甲', 2.22, 0.32, 0.04, 0.5],
  [35, '施設管制', 0, 0, 2.15, 0],
]

// Engraved telemetry repeaters in the port and starboard desks.
function telemetry(engine, detail = false) {
  return canvas(512, 384, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h)
    bg.addColorStop(0, '#133753')
    bg.addColorStop(1, '#021123')
    g.fillStyle = bg
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 20; i++) {
      g.fillStyle = '#7cdfff20'
      g.fillRect(0, i * 28, w, 1)
      g.fillRect(i * 28, 0, 1, h)
    }
    g.fillStyle = '#236084'
    g.fillRect(0, 0, w, 44)
    g.fillStyle = '#d0fbff'
    g.font = 'bold 23px monospace'
    g.fillText(
      detail
        ? engine
          ? '01B  /  HYDRAULICS'
          : '02B  /  PLASMA SYSTEM'
        : engine
          ? '01A  /  DRIVE SYSTEMS'
          : '02A  /  THERMAL CONTROL',
      19,
      30,
    )
    const names = detail
      ? engine
        ? ['L.HIP', 'R.HIP', 'L.KNEE', 'R.KNEE']
        : ['OUTPUT', 'CHARGE', 'COIL', 'COOLANT']
      : engine
        ? ['L.ARM', 'R.ARM', 'L.LEG', 'R.LEG']
        : ['CHEST', 'BACK', 'CORE', 'SHIELD']
    for (let i = 0; i < 4; i++) {
      const y = 76 + i * 75
      const value = detail
        ? (engine ? [28.6, 28.7, 31.2, 31.2] : [0, 100, 38, 24])[i]
        : (engine ? 84 : 31) + ((7 + i * 9) % 14)
      const pressure = detail && engine
      const unit = pressure ? 'MPa' : engine || (detail && i < 2) ? '%' : '°C'
      const c = engine ? '#66ffdc' : '#ffbc6a'
      g.font = 'bold 19px monospace'
      g.fillStyle = '#beeaf7'
      g.fillText(names[i], 20, y)
      g.fillStyle = c
      g.font = pressure ? 'bold 23px monospace' : 'bold 31px monospace'
      g.fillText(value + unit, 16, y + 33, 95)
      for (let j = 0; j < 26; j++) {
        g.fillStyle = (j / 26) * (pressure ? 40 : 100) < value ? c : '#23506b'
        g.fillRect(115 + 8 * j, y - 10, 6, 38)
      }
      g.strokeStyle = c
      g.lineWidth = 2
      g.beginPath()
      for (let j = 0; j < 150; j++)
        g.lineTo(
          340 + j,
          y + 9 + sin(j * 0.21 + i) * (7 + 10 * cos(j * 0.13 + i)),
        )
      g.stroke()
    }
    g.fillStyle = '#58b2d8'
    g.fillRect(18, 358, 476, 4)
  })
}

// The underground bridge uses two exterior cameras. The view of the
// valley is shared with the battle. Scan marks stay fixed to the glass.
function exterior(k, wing, terrain, side, clock, alarm) {
  const material = new T.ShaderMaterial({
    uniforms: {
      terrain: { value: terrain },
      side: { value: side },
      clock,
      alarm,
    },
    vertexShader: `
      varying vec2 v;
      void main(){
        v=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D terrain;
      uniform float side,clock,alarm;
      varying vec2 v;
      void main(){
        vec3 c=texture2D(terrain,vec2(.33-.17*side+.326*(v.x-.5),.328+.303*v.y)).rgb;
        float sky=smoothstep(.16,.43,c.b)*smoothstep(.31,.53,v.y);
        vec3 sea=mix(vec3(.043,.088,.135),vec3(.003,.014,.044),v.y);
        vec3 land=c*vec3(.45,.42,.59)+.059*vec3(.44,.89,1.0)*(1.-v.y);
        vec3 cloud=sea+vec3(.31,.21,.18)*smoothstep(.15,.8,c.r)*(.5+.5*v.y);
        vec3 col=mix(land,cloud,sky);
        col+=vec3(.33,.18,.102)*exp(-8.*abs(.57-v.y))*sky;
        col+=vec3(.07,.43,.47)*(.1+.31*sky)*exp(-38.*abs(fract(clock*.14)-v.y));
        vec2 edge=min(v,1.-v);
        col*=.48+.52*smoothstep(0.,.18,min(edge.x,edge.y));
        col+=vec3(.07,.12,.133)*exp(-24.*abs(v.x+v.y*.46-.41));
        col=mix(col,vec3(.11,.012,.027)+.34*col,alarm);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  })
  const pane = new T.Mesh(new T.PlaneGeometry(2.29, 2.13), material)
  pane.position.z = 0.106
  wing.add(pane)
  for (const s of sides) {
    for (let i = 0; i < 16; i++)
      k.box(
        wing,
        blue,
        s * 1.067,
        -0.57 + i * 0.085,
        0.11,
        i % 4 === 0 ? 0.083 : 0.032,
        0.011,
        0.005,
      )
    k.box(wing, -0xe2fffa, s * 0.163, 0, 0.112, 0.139, 0.009, 0.008)
    k.box(wing, -0xe2fffa, 0, s * 0.141, 0.112, 0.009, 0.106, 0.008)
    k.box(wing, blue, s * 0.72, -0.753, 0.112, 0.588, 0.015, 0.008)
  }
  k.label(
    wing,
    0,
    0.845,
    0.116,
    0.91,
    side < 0 ? 'CAM 01   /   WEST' : 'CAM 02   /   EAST',
  )
  k.box(wing, hot, -0.522, 0.841, 0.119, 0.068, 0.067, 0.009)
}
function hull(k, main, radar, meters, terrain, time, alarm) {
  const { root, box, rod, plane, label } = k
  // The raised rear gallery overlooks two lower side decks and a clear
  // central aisle. Keep a continuous walking surface under the steps.
  box(root, rubber, 0, -0.14, 0.5, 11.4, 0.26, 11.6)
  for (let i = -5; i <= 5; i++)
    for (let j = -4; j <= 5; j++)
      box(
        root,
        (i + j) % 2 ? 0x2c4252 : 0x293c51,
        i,
        -0.018,
        j,
        0.986,
        0.036,
        0.986,
      )
  box(root, navy, 0, 0.425, -2.79, 10.6, 0.85, 4.1)
  box(root, 0x23354c, 0, 0.847, -2.79, 10.6, 0.066, 4.1)
  box(root, navy, 0, 0.885, -2.65, 2.24, 0.012, 3.64)
  for (let i = 0; i < 5; i++) {
    const y = 0.176 * (5 - i),
      z = -0.576 + i * 0.328
    box(root, navy, 0, y / 2, z, 1.93, y, 0.328)
    box(root, silver, 0, y - 0.019, z + 0.142, 1.95, 0.038, 0.057)
    box(root, hot, 0, y - 0.073, z + 0.17, 1.6, 0.016, 0.012)
  }
  // Aft bulkhead, watertight doors and the ribbed overhead cowl
  box(root, navy, 0, 2.32, -4.75, 11.6, 5.6, 0.36)
  box(root, rubber, 0, 2.54, -4.5, 4.88, 3.54, 0.16)
  // Recessed structural panels leave the captain silhouetted against a
  // dark wall. All active displays are in front of their operators.
  for (const s of sides) {
    box(root, steel, s * 1.76, 2.68, -4.37, 0.11, 3.54, 0.18)
    box(root, -0xbce5ff, s * 1.76, 3.01, -4.268, 0.038, 2.38, 0.045)
    for (let j = 0; j < 3; j++) {
      const x = s * (0.286 + 0.553 * j)
      box(root, navy, x, 2.57, -4.376, 0.53, 3.27, 0.104)
      for (let n = 0; n < 6; n++)
        box(root, rubber, x, 1.22 + 0.055 * n, -4.308, 0.396, 0.032, 0.038)
    }
    for (const y of [1.95, 3.15])
      box(root, steel, s * 0.85, y, -4.3, 1.68, 0.038, 0.086)
  }
  box(root, rubber, 0, 3.67, -4.289, 3.29, 0.62, 0.138)
  const badge = canvas(1280, 240, (g, w, h) => {
    g.fillStyle = '#081625'
    g.fillRect(0, 0, w, h)
    insignia(g, 128, 120, 213)
    g.fillStyle = '#f7ca78'
    g.fillRect(258, 40, 4, 160)
    g.font = '900 104px sans-serif'
    g.fillStyle = '#e3f6ff'
    g.fillText('対怪獣特別防衛隊', 318, 129, 914)
    g.font = 'bold 40px monospace'
    g.fillStyle = '#f7ca78'
    g.fillText('K-SDF    /    OKAWACHIYAMA COMMAND', 325, 199)
  })
  plane(root, badge, 0, 3.67, -4.209, 3.04, 0.57).name = '特防隊・銘板'
  box(root, hot, 0, 3.32, -4.265, 1.54, 0.026, 0.042)
  box(root, navy, 0, 5.05, 0.45, 12, 0.34, 11.5)
  for (let i = 0; i < 6; i++) {
    const z = -4.12 + i * 1.79
    box(root, steel, 0, 4.76, z, 10.8, 0.2, 0.32)
    box(root, rubber, 0, 4.645, z, 9.2, 0.045, 0.17)
    for (const s of sides)
      box(root, -0xc3efff, s * 2.61, 4.613, z, 2.47, 0.025, 0.108)
  }
  box(root, navy, 0, 2.4, 6.12, 11.7, 5.3, 0.35)
  const nose = group(root, 0, 2.84, 5.72)
  nose.rotation.y = PI
  box(nose, white, 0, 0, -0.19, 6.91, 2.68, 0.35)
  box(nose, rubber, 0, 0, 0, 6.67, 2.39, 0.12)
  const glass = plane(nose, main.map, 0, 0, 0.066, 6.52, 2.14)
  box(nose, navy, 0, -1.84, -0.29, 7.02, 0.96, 0.92)
  box(nose, steel, 0, -1.43, 0.08, 7.01, 0.2, 0.38)
  label(nose, 0, -1.83, 0.182, 1.35, 'HAKUJI  /  01')
  const channels = deckPower.map((_, i) => {
    const x = (1.5 - i) * 1.465
    box(nose, rubber, x, -1.416, 0.284, 1.31, 0.104, 0.048)
    const lamp = group(nose, x, -1.416, 0.311)
    box(lamp, blue, 0, 0, 0, 1.24, 0.043, 0.014)
    return lamp
  })
  for (const [index, s] of sides.entries()) {
    box(root, navy, s * 3.19, 0.14, 1.54, 4.29, 0.28, 4.56)
    box(root, 0x253548, s * 3.19, 0.29, 1.54, 4.28, 0.06, 4.55)
    box(root, rubber, s * 2.21, 0.324, 0.13, 1.81, 0.008, 1.56)
    for (let i = 0; i < 3; i++) {
      const z = -0.327 - i * 0.146
      box(
        root,
        steel,
        s * 3.81,
        0.384 + i * 0.178,
        z,
        1.07,
        0.182,
        0.82 - i * 0.292,
      )
      box(
        root,
        hot,
        s * 3.81,
        0.431 + i * 0.178,
        z + 0.415 - i * 0.146,
        0.95,
        0.021,
        0.013,
      )
    }
    for (let j = 0; j < 4; j++) {
      const z = -0.492 + j * 1.03
      box(root, navy, s * 4.16, 0.331, z, 0.286, 0.018, 0.969)
      for (let m = 0; m < 13; m++)
        box(
          root,
          rubber,
          s * 4.16,
          0.342,
          z - 0.425 + m * 0.069,
          0.214,
          0.014,
          0.021,
        )
      box(root, 0xffb54f, s * 3.364, 0.327, z, 0.031, 0.015, 0.942)
    }
    // Close the triangular stringer below the exposed edge of each tread.
    for (let i = 0; i < 3; i++)
      box(
        root,
        navy,
        s * 3.81,
        0.352 + i * 0.089,
        -0.327 - i * 0.146,
        1.064,
        0.085 + i * 0.178,
        0.8 - i * 0.292,
      )
    box(root, trim, s * 1.06, 0.326, 1.53, 0.048, 0.024, 4.53)
    box(root, blue, s * 1.035, 0.22, 2.29, 0.025, 0.028, 2.61)
    box(root, trim, s * 0.91, 0.005, 2.5, 0.034, 0.01, 3.26)
    const rail = (x1, y1, z1, x2, y2, z2, height = 0.78) => {
      for (const [x, y, z] of [
        [x1, y1, z1],
        [x2, y2, z2],
      ]) {
        box(root, navy, s * x, y + height / 2, z, 0.079, height, 0.1)
        box(root, silver, s * x, y + height - 0.058, z, 0.094, 0.115, 0.113)
      }
      for (const h of [0.36, height])
        rod(
          root,
          h > 0.4 ? trim : silver,
          [s * x1, y1 + h, z1],
          [s * x2, y2 + h, z2],
          h > 0.4 ? 0.031 : 0.02,
        )
    }
    rail(1.36, 0.88, -0.88, 3.12, 0.88, -0.88, 1.03)
    rail(4.46, 0.88, -0.8, 5.03, 0.88, -0.8, 1.03)
    rail(1.04, 0.88, -2.95, 1.04, 0.88, -0.64)
    rail(1.04, 0.88, -0.64, 1.04, 0.06, 0.99)
    rail(1.06, 0.32, 1.11, 1.06, 0.32, 2.86)
    // Tall aft companionways and longitudinal structural ribs.
    const door = group(root, s * 3.31, 2.22, -4.34)
    box(door, white, 0, 0, -0.05, 1.78, 2.85, 0.23)
    box(door, rubber, 0, 0, 0.09, 1.46, 2.66, 0.1)
    for (const edge of sides) {
      box(door, steel, edge * 0.32, 0, 0.129, 0.62, 2.55, 0.06)
      box(door, navy, edge * 0.32, 0.43, 0.171, 0.42, 0.56, 0.05)
      box(door, trim, edge * 0.32, -0.31, 0.169, 0.62, 0.092, 0.021)
    }
    box(door, hot, 0, 1.51, 0.115, 0.79, 0.08, 0.08)
    label(door, 0, 0.01, 0.179, 0.55, s > 0 ? 'PORT  01' : 'STBD  02')
    for (let i = 0; i < 9; i++)
      box(
        root,
        i % 4 === 1 ? hot : blue,
        s * 2.062,
        1.98 + i * 0.197,
        -4.364,
        0.21,
        0.052,
        0.031,
      )
    // Alternating deep utility recesses, status lights and cable channels.
    for (let j = 0; j < 6; j++) {
      const x = s * (1.37 + j * 0.567)
      box(root, navy, x, 0.886, -1.18, 0.54, 0.012, 0.48)
      box(root, steel, x, 0.893, -1.19, 0.43, 0.009, 0.23)
      box(root, hot, x, 0.902, -1.319, 0.156, 0.009, 0.021)
    }
    box(root, navy, s * 5.42, 2.36, 0.15, 0.36, 5.1, 10.0)
    // Stop the racks before the two angled displays. The last bay would
    // otherwise cut through the outside edge of the radar glass.
    for (let i = 0; i < 4; i++) {
      const z = -3.92 + i * 1.88
      box(root, steel, s * 5.06, 1.49, z, 0.36, 3.38, 0.27)
      box(root, white, s * 4.64, 3.72, z, 0.34, 2.02, 0.29, [0, 0, s * 0.58])
      box(root, -0xc2edff, s * 4.45, 3.67, z, 0.034, 1.45, 0.181, [
        0,
        0,
        s * 0.58,
      ])
      box(root, rubber, s * 5.055, 2.21, z + 0.94, 0.394, 1.91, 1.58)
      if (i === 1 || i === 3) {
        const rack = group(root, s * 4.753, 2.17, z + 0.94)
        rack.rotation.y = -s * PI * 0.5
        plane(rack, meters[index], 0, 0, 0, 1.39, 1.04)
        for (let j = 0; j < 2; j++) {
          box(rack, steel, 0, -0.669 - j * 0.169, 0, 1.49, 0.148, 0.077)
          for (let m = 0; m < 11; m++)
            box(
              rack,
              (m + j) % 4 ? rubber : blue,
              m * 0.125 - 0.622,
              -0.669 - j * 0.169,
              0.054,
              0.094,
              0.051,
              0.034,
            )
        }
        continue
      }
      for (let j = 0; j < 5; j++) {
        box(
          root,
          steel,
          s * 4.83,
          1.45 + j * 0.322,
          z + 0.94,
          0.09,
          0.274,
          1.51,
        )
        for (let m = 0; m < 9; m++)
          box(
            root,
            (m + j) % 6 ? 0x243446 : j % 2 ? hot : blue,
            s * 4.773,
            1.46 + j * 0.322,
            z + 0.37 + m * 0.134,
            0.031,
            0.064,
            0.092,
          )
      }
    }
    // Angled outer panes on either side of the panoramic map.
    const wing = group(root, s * 4.42, 2.84, 4.74)
    wing.rotation.y = PI + s * 0.822
    box(wing, white, 0, 0, -0.142, 2.73, 2.68, 0.39)
    box(wing, rubber, 0, 0, 0.039, 2.46, 2.39, 0.12)
    const feed = group(wing, 0, 0.683, 0)
    feed.scale.y = 0.353
    if (terrain) exterior(k, feed, terrain, s, time, alarm)
    else plane(feed, meters[index], 0, 0, 0.106, 2.29, 2.13)
    box(wing, steel, 0, 0.267, 0.108, 2.29, 0.052, 0.043)
    const scope = plane(wing, radar.display, 0, -0.416, 0.106, 2.064, 1.29)
    scope.name = s < 0 ? '源側レーダー' : '清側レーダー'
    for (const end of sides) {
      box(wing, navy, end * 1.266, 0, 0.154, 0.205, 3.31, 0.364)
      box(wing, trim, end * 1.266, -0.83, 0.346, 0.206, 0.076, 0.024)
      box(wing, -0xd5faff, end * 1.266, 0.27, 0.346, 0.068, 1.56, 0.024)
    }
    box(wing, navy, 0, 1.74, -0.19, 3.02, 0.96, 1.08)
    box(wing, navy, 0, -1.95, -0.11, 2.88, 1.24, 0.96)
    box(wing, steel, 0, -1.42, 0.18, 2.91, 0.16, 0.65)
    for (let i = 0; i < 3; i++) {
      box(
        nose,
        -0xb9e9ff,
        s * (0.58 + i * 1.1),
        1.22,
        0.041,
        0.96,
        0.056,
        0.084,
      )
      box(nose, rubber, s * (1.08 + i * 0.74), -1.8, 0.18, 0.62, 0.34, 0.048)
      for (let j = 0; j < 6; j++)
        box(
          nose,
          steel,
          s * (0.85 + i * 0.74 + j * 0.094),
          -1.8,
          0.212,
          0.039,
          0.3,
          0.046,
        )
    }
  }
  return { glass, channels }
}

// Lower the desk, lights, props and local camera by the seated hip offset.
// The pelvis keeps the same relationship to the controls and hand targets.
export function seated(k, role, x = 0, z = 0, yaw = 0) {
  const a = k.character(role, x, 0, z, yaw)
  const { legs, knees } = a.parts
  const hip = 0.559
  const scale = a.pivot.scale.y
  const drop = legs[0].position.y * scale + a.pivot.position.y - hip
  k.root.position.y -= drop
  a.face.name = 'bridge-' + role
  const g = group(k.root, x, drop, z)
  g.rotation.y = yaw
  chair(k, g, role === 'fumi')
  const bend = Math.acos((hip - 98 * scale) / (-knees[0].position.y * scale))
  return {
    ...a,
    pose(t, params) {
      a.pose(t, params)
      for (const [i, s] of sides.entries()) {
        legs[i].rotation.set(bend, s * 0.097, s * 0.048)
        knees[i].rotation.x = -bend
      }
    },
  }
}

function chair(k, g, captain) {
  const { box, block, cylinder } = k
  const seat = captain ? 0xa5361d : 0x345775
  const height = captain ? 1.164 : 0.965
  cylinder(g, navy, 0, 0.059, 0, 0.293, 0.118, 0.379)
  cylinder(g, silver, 0, 0.22, 0, 0.092, 0.29)
  block(g, rubber, 0, 0.311, 0.038, 0.603, 0.122, 0.56)
  block(g, seat, 0, 0.411, 0.048, 0.539, 0.127, 0.491)
  const back = group(g, 0, 0.42, -0.241)
  back.rotation.x = -0.155
  block(back, white, 0, (height - 0.42) * 0.5, 0, 0.61, height - 0.38, 0.143)
  block(
    back,
    rubber,
    0,
    (height - 0.42) * 0.5,
    -0.061,
    0.508,
    height - 0.48,
    0.085,
  )
  for (let j = 0; j < 3; j++) {
    const h = (height - 0.42) / 3
    block(back, seat, 0, (j + 0.57) * h, 0.109, 0.563, h * 0.947, 0.124)
  }
  for (const s of sides) {
    box(g, steel, s * 0.321, 0.559, 0, 0.058, 0.321, 0.191)
    block(g, rubber, s * 0.321, 0.703, 0.03, 0.09, 0.067, 0.41)
    box(back, trim, s * 0.27, height - 0.59, -0.077, 0.025, 0.219, 0.014)
  }
  if (captain) {
    block(back, seat, 0, 0.749, 0.062, 0.499, 0.23, 0.19)
    box(back, hot, 0, 0.652, -0.11, 0.29, 0.019, 0.012)
    k.label(back, 0, 0.512, -0.109, 0.37, 'COMMAND').rotation.y = PI
  }
}

function desk(k, id, title, meter, detail) {
  const { root, box, block, plane, label } = k
  if (id === 32) return
  const split = id === 35
  const width = split ? 0.68 : 1.72
  for (const side of split ? sides : [0]) {
    const bay = group(root, side * 0.762, 0, split ? 0.522 : 0.715)
    bay.rotation.y = side * 0.29
    block(bay, navy, 0, 0.404, 0.129, width - 0.07, 0.808, 0.249)
    box(bay, steel, 0, 0.792, -0.117, width - 0.021, 0.026, 0.33)
    box(bay, white, 0, 0.86, 0, width, 0.163, 0.614)
    box(bay, steel, 0, 0.43, 0.255, width - 0.23, 0.53, 0.025)
    box(bay, navy, 0, 0.842, 0.317, width - 0.051, 0.08, 0.023)
    box(bay, blue, 0, 0.842, 0.333, width * 0.49, 0.016, 0.014)
    for (const s of sides) {
      box(
        bay,
        trim,
        s * (width * 0.5 - 0.129),
        0.842,
        0.333,
        0.116,
        0.032,
        0.013,
      )
      box(
        bay,
        steel,
        s * (width * 0.5 - 0.061),
        0.437,
        0.252,
        0.047,
        0.664,
        0.049,
      )
    }
    label(bay, 0, 0.577, 0.271, 0.388, title)
    for (let j = 0; j < 5; j++)
      box(bay, rubber, 0, 0.215 + j * 0.047, 0.273, width - 0.356, 0.021, 0.014)
    const pad = group(bay, 0, split ? 0.966 : 1.016, 0)
    pad.rotation.set(-1.2, PI, 0, 'YXZ')
    if (!split) pad.name = id === 33 ? '源の操作卓' : '清の操作卓'
    box(bay, rubber, 0, 0.994, 0.218, width - 0.077, 0.147, 0.102)
    block(pad, rubber, 0, 0, 0, width - 0.04, 0.598, 0.078)
    for (let i = 0; i < (split ? 1 : 2); i++) {
      const x = split ? 0 : (i - 0.5) * 0.786
      plane(pad, i === 1 ? detail : meter, x, 0.061, 0.041, 0.488, 0.361)
      for (let j = 0; j < 11; j++) {
        if (
          !split &&
          ((id === 33 && !i && j >= 8) || (id === 34 && i && j <= 2))
        )
          continue
        const lamp = (i + j + id) % 7
        box(
          pad,
          lamp === 1 ? hot : lamp === 2 ? blue : steel,
          x + (j - 5) * 0.044,
          -0.196,
          0.049,
          0.034,
          0.068,
          0.026,
        )
      }
      if (!split)
        for (const s of sides)
          for (let j = 0; j < 6; j++)
            box(
              pad,
              (j + i) % 4 ? steel : hot,
              x + s * 0.304,
              0.183 - j * 0.061,
              0.063,
              0.071,
              0.037,
              0.041,
            )
    }
    if (!split) return pad
  }
}

const ignore = () => {}
export function commandBridge(operators, terrain) {
  const k = setTools(),
    { root } = k
  root.name = '白磁・中央指揮所'
  const radar = radarSet(),
    main = bridgeDisplay()
  const meters = [telemetry(true), telemetry(false)]
  const time = { value: 0 },
    warningLevel = { value: 0 }
  const { glass: display, channels } = hull(
    k,
    main,
    radar,
    meters,
    terrain,
    time,
    warningLevel,
  )
  display.name = '作戦地図'

  // Only one close-up at a time. Reuse the fifth point light for that
  // practical, the light from the wall map, or the emergency beacon.
  const accent = k.light(0x57caff, 0, 2.63, 4.17, 0, 5)
  accent.name = '指揮所・操作灯'
  const halo = canvas(96, 96, (g) => {
    const falloff = g.createRadialGradient(48, 48, 0, 48, 48, 48)
    falloff.addColorStop(0, '#ffffff')
    falloff.addColorStop(0.21, '#ffffff80')
    falloff.addColorStop(0.56, '#ffffff1d')
    falloff.addColorStop(1, '#ffffff00')
    g.fillStyle = falloff
    g.fillRect(0, 0, 96, 96)
  })
  function glow(parent, x, y, z, w, h, color, opacity) {
    const material = new T.SpriteMaterial({
      color,
      map: halo,
      opacity,
      blending: T.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
    const flare = new T.Sprite(material)
    flare.scale.set(w, h, 1)
    flare.position.set(x, y, z)
    flare.raycast = ignore
    parent.add(flare)
    return material
  }
  for (const lamp of channels)
    glow(lamp, 0, 0, 0.02, 1.93, 0.39, 0x21ccff, 0.42)
  for (const s of sides) {
    glow(root, s * 1.76, 3, -4.234, 0.6, 3.4, 0x498fff, 0.32)
    glow(root, s * 3.31, 3.74, -4.156, 1.67, 0.62, 0xff9e37, 0.45)
  }
  k.done()
  // The deck receives contact shadows. The ceiling must not occlude the key.
  root.traverse((o) => {
    o.castShadow = false
    if (o.material?.userData.hallLight)
      o.material.userData.hallLight.value = 0.14
  })
  // Contact under the pedestal, footwell and console, even on devices
  // that render the reel without the directional shadow pass.
  const contact = canvas(128, 128, (g) => {
    const fade = g.createRadialGradient(64, 64, 9, 64, 64, 64)
    fade.addColorStop(0, '#020911dd')
    fade.addColorStop(0.52, '#02091190')
    fade.addColorStop(1, '#02091100')
    g.fillStyle = fade
    g.fillRect(0, 0, 128, 128)
  })
  const stations = posts.map(([id, title, x, y, z, yaw]) => {
    const kit = setTools()
    kit.glow = glow
    const base = kit.root
    base.name = title
    base.position.set(x, y, z)
    base.rotation.y = yaw
    root.add(base)
    const shadow = k.plane(
      root,
      contact,
      x,
      y + 0.014,
      z + 0.19,
      id === 32 ? 1.77 : 2.24,
      2.22,
    )
    shadow.rotation.set(-PI / 2, yaw, 0, 'YXZ')
    shadow.material.transparent = true
    shadow.material.depthWrite = false
    const pad = desk(
      kit,
      id,
      title,
      meters[id === 34 ? 1 : 0],
      id === 33 || id === 34 ? telemetry(id === 33, true) : null,
    )
    const act = operators[id](kit, id === 32 ? radar.display : pad)
    const project = projection(kit, id, time)
    kit.done()
    base.traverse((o) => {
      if (o.material?.userData.hallLight) {
        o.material.userData.hallLight.value = 0.31
        o.material.specular.setHex(0x434b57)
      }
    })
    const eye = new T.Vector3(),
      aim = new T.Vector3()
    const view = (frame) => (p, q, fov, autoFit) => {
      base.localToWorld(eye.set(...p))
      base.localToWorld(aim.set(...q))
      frame(eye, aim, fov, autoFit)
    }
    return { id, act, view, project }
  })
  let elapsed = 0
  function act(t, d, frame, n, aspect, dt, relay) {
    const alarm = n === 81,
      wide = n === 31 || alarm
    // The motion of the scan and the people off mic continues over cuts.
    elapsed = wide ? t : elapsed + dt
    const clock = relay ?? elapsed
    time.value = clock
    warningLevel.value = alarm ? 1 : 0
    main.draw(clock, alarm, n === 31)
    radar.draw(clock, alarm)
    display.material.color.setScalar(
      n === 31 ? 0.08 + 0.92 * T.MathUtils.smoothstep(t, 0.03, 0.58) : 1,
    )
    for (const [i, lamp] of channels.entries()) {
      const on = alarm ? t < 0.25 + i * 0.38 : n !== 31 || t >= deckPower[i]
      lamp.scale.x = on ? 1 : 0.015
    }
    if (wide) {
      accent.position.set(0, alarm ? 3.08 : 2.63, alarm ? 1.4 : 4.17)
      accent.color.setHex(alarm ? 0xff230b : 0x46caff)
      accent.distance = alarm ? 8 : 5
      accent.decay = 2
      accent.intensity = alarm
        ? 15 + 10 * sin(t * 8)
        : 3.8 * display.material.color.r
    }
    const speaker = bridgeSpeaker(n, t)
    const showConsole =
      relay != null ||
      (n === 38 && t >= dispatch.unlocked - 0.36) ||
      (n === 40 && t >= 2.01)
    let anchor
    for (const post of stations) {
      const talking = post.id === speaker
      // Leave completed checks and the release lever in their confirmed state.
      const answered = post.id < n || relay != null
      const participant = n === 39 && (post.id === 32 || post.id === 35)
      const local = participant || talking ? t : answered ? 4.9 : 0
      const face = post.act(
        local,
        d,
        talking && !wide && !showConsole ? post.view(frame) : ignore,
        n,
        clock,
        talking,
        talking && !wide ? accent : null,
        relay,
      )
      const progress = checkProgress(post.id, n, local)
      const on = deckPower[post.id - 32]
      const power = n === 31 ? T.MathUtils.smoothstep(t, on, on + 0.22) : 1
      post.project(progress, relay, alarm, power, launchStatus(post.id, n, t))
      if (talking) {
        anchor = face
        if (showConsole)
          consoleCloseup(post.view(frame), speaker, aspect, t / d, n === 40)
      }
    }
    if (wide) overview(frame, t / d, aspect, alarm)
    return anchor
  }
  return { root, act }
}

// Keep the operator and the floating status readout
// together. Frame in desk coordinates so the sidestations can turn outward.
function consoleCloseup(frame, id, aspect, u, clearance) {
  const side = id <= 33 ? 1 : -1
  const tall = T.MathUtils.smoothstep(1.34 - aspect, 0, 0.91)
  const reach = id === 35 ? 0.086 : 0
  const lower = clearance ? 1 - tall : 0
  // Allow for the near edge of the glass as the lens pushes past the desk.
  const fit = (2 * Math.atan((0.47 - 0.12 * tall) / aspect) * 180) / PI
  frame(
    [
      side * 0.108,
      1.54 + 0.19 * tall + 0.05 * u - 0.2 * lower,
      2.07 + 0.49 * tall - 0.126 * u,
    ],
    [-side * (0.36 + reach), 1.332 + 0.13 * tall - 0.12 * lower, 0.62],
    Math.max(34.4, fit),
    false,
  )
}

function overview(frame, u, aspect, alarm) {
  // Preserve the horizontal field of view in portrait so both wings stay
  // in view. A higher camera separates the two centreline stations.
  const tall = T.MathUtils.smoothstep(1.42 - aspect, 0, 0.93)
  const fov = (degrees, width = 0.695) =>
    Math.max(degrees, (2 * Math.atan(width / aspect) * 180) / PI)
  if (alarm) {
    const z = -2.86 + 1.61 * u
    const fit = (2 * Math.atan(3.83 / ((5.64 - z) * aspect)) * 180) / PI
    frame(
      [0.45 + 0.45 * u, 2.37 + 0.52 * u, z],
      [0, 2.75 - 0.48 * tall, 5.66],
      Math.max(46 - 7 * u, fit),
      false,
    )
  } else if (u < 0.55) {
    const w = u / 0.55
    frame(
      [
        (1.68 - 0.91 * w) * (1 - 0.85 * tall),
        3.21 + 0.32 * w + 0.92 * tall,
        -4.026 + 0.18 * w,
      ],
      [0, 1.34 - 1.12 * tall, 1.62],
      fov(57 - 2 * w, 0.697 + 0.066 * tall),
      false,
    )
  } else {
    const w = (u - 0.55) / 0.45
    frame(
      [-1.02 + 1.75 * w, 2.12 + 1.98 * tall - 0.25 * w, 5.46 - 0.21 * w],
      [0, 0.975 - 0.69 * tall, -0.16],
      fov(50 - 2 * w),
      false,
    )
  }
}
