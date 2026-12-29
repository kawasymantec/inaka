// The displays are projected from the leading edges of the four desks.
// +Z in station space faces the wall map. Each readout is legible from
// either side of the projection, including the reverse shot of the team.
import * as T from 'three'
import { canvas } from './instruments.js'
import { group } from './modelParts.js'
import { chargePercent, support } from './support.js'

const panels = {
  // Centre of the optical strip, heading relative to the operator, width
  32: [-0.5, 1.036, 0.904, -0.38, 0.57, 'COMMAND', '#76eaff'],
  33: [-0.41, 1.161, 0.969, -0.121, 0.77, 'HYDRAULICS', '#6dffdb'],
  34: [0.41, 1.161, 0.969, 0.121, 0.77, 'THERMAL', '#ffbf69'],
  35: [0.628, 1.086, 0.763, 0.38, 0.59, 'LAUNCH BAY', '#7feaff'],
}

function readout(id, progress, relay, alarm, status) {
  if (status) {
    const active = status !== 'LOCKED' && status !== 'HOLD'
    const label =
      id === 32 ? 'LAUNCH  01' : id === 33 ? 'HANGAR LOCK' : 'HATCH  01'
    return [status, label, active ? 1 : 0, active]
  }
  if (alarm) return ['ALERT', 'GATE DETECTED', 1, 1]
  if (relay != null) {
    if (id === 32) {
      const charge = chargePercent(relay)
      return [charge + '%', 'CANNON CHARGE', charge / 100, 1]
    }
    if (id === 33)
      return relay >= support.disabled
        ? ['FAULT', 'BARREL OFFLINE', 0, 1]
        : ['ONLINE', 'TWIN CANNON', 1, 1]
    if (id === 35) return ['SEALED', 'HATCH  01', 0, 1]
  }
  if (id === 32) return ['0' + progress + ' / 04', 'TEAM LINK', progress / 4, 1]
  if (id === 33) return ['31.2 MPa', 'KNEE   L + R', 0.78, progress]
  if (id === 34)
    return [
      '38 °C',
      'PLASMA   ' + (relay == null ? '0%' : '100%'),
      relay == null ? 0.38 : 1,
      relay != null || progress,
    ]
  return [progress === 1 ? 'READY' : 'LOCK', 'HATCH  01', progress, progress]
}

// Rasterize only on a change in the displayed data. The line of light and
// moving scan bands use the existing clock, with no per-frame pixel uploads.
function paint(map, id, title, tint, progress, relay, alarm, status) {
  const g = map.image.getContext('2d')
  const [value, caption, level, active] = readout(
    id,
    progress,
    relay,
    alarm,
    status,
  )
  const warning = alarm || value === 'FAULT'
  const color = warning ? '#ff6045' : tint
  g.clearRect(0, 0, 512, 224)
  g.save()
  g.beginPath()
  g.moveTo(4, 39)
  g.lineTo(38, 5)
  g.lineTo(315, 5)
  g.lineTo(333, 23)
  g.lineTo(482, 23)
  g.lineTo(508, 49)
  g.lineTo(508, 192)
  g.lineTo(481, 219)
  g.lineTo(105, 219)
  g.lineTo(88, 202)
  g.lineTo(4, 202)
  g.closePath()
  const wash = g.createLinearGradient(0, 0, 0, 220)
  wash.addColorStop(0, color + '79')
  wash.addColorStop(0.31, '#01334c80')
  wash.addColorStop(0.78, '#04253868')
  wash.addColorStop(1, color + '80')
  g.fillStyle = wash
  g.fill()
  g.lineWidth = 5
  g.strokeStyle = color
  g.stroke()
  g.clip()
  g.fillStyle = color + '32'
  for (let i = 0; i < 24; i++) {
    g.fillRect(i * 24, 0, 1, 224)
    g.fillRect(0, i * 24, 512, 1)
  }
  g.fillStyle = color
  g.font = 'bold 27px monospace'
  g.fillText('0' + (id - 31) + '   ' + title, 40, 44)
  g.fillRect(26, 54, 448, 3)
  g.shadowColor = color
  g.shadowBlur = 9
  g.font = 'bold 64px monospace'
  g.fillStyle = '#ebffff'
  g.fillText(value, 30, 130, 304)
  g.shadowBlur = 0
  g.font = 'bold 29px monospace'
  g.fillStyle = color
  g.fillText(caption, 31, 177, 294)
  for (let i = 0; i < 3; i++) {
    g.fillStyle = i === 2 && !active ? '#eefbfe60' : color
    g.fillRect(407 + i * 25, 30, 17, 11)
  }
  const arc = (r, f, opacity) => {
    g.beginPath()
    g.arc(412, 128, r, 2.3, 2.3 + 4.83 * f)
    g.strokeStyle = color + opacity
    g.lineWidth = r === 51 ? 10 : 3
    g.stroke()
  }
  arc(63, 1, 'be')
  arc(51, 1, '56')
  arc(51, level, 'ff')
  g.fillStyle = '#efffff'
  g.fillRect(390, 124, 44, 6)
  if (active) g.fillRect(409, 105, 6, 44)
  for (let i = 0; i < 28; i++) {
    g.fillStyle = i < 28 * level ? color : color + '40'
    g.fillRect(119 + 12.7 * i, 195, 9, 9)
  }
  g.restore()
  map.needsUpdate = true
}

export function projection(k, id, clock) {
  const [x, y, z, yaw, width, title, tint] = panels[id]
  const emitter = group(k.root, x, y, z)
  emitter.rotation.y = Math.PI + yaw
  const foot = id === 32 ? 0.075 : 0.092
  k.block(emitter, 0x16212e, 0, -foot / 2, 0, width * 0.77, foot, 0.058)
  k.box(emitter, -0x9afaff, 0, 0.003, 0, width * 0.64, 0.008, 0.016)
  const map = canvas(512, 224)
  const height = width * 0.456
  const beam = new T.Color(tint)
  const power = { value: 1 }
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: {
      screen: { value: map },
      clock,
      phase: { value: id - 32 },
      beam: { value: beam },
      power,
    },
    vertexShader: `
      varying vec2 v;
      void main() {
        v=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 v;
      uniform sampler2D screen;
      uniform float clock,phase,power;
      uniform vec3 beam;
      void main() {
        float h=(v.y-.214)/.786;
        float d=abs(v.x-.5);
        if(h<0.) {
          float t=v.y/.214;
          float rim=.306+.17*t;
          float shine=.33*exp(-100.*abs(rim-d));
          float opacity=(.12+.19*(1.-t)+shine)*(1.-smoothstep(rim,rim+.018,d));
          gl_FragColor=vec4(beam,opacity);
        } else {
          vec4 ink=texture2D(screen,vec2(gl_FrontFacing?v.x:1.-v.x,h));
          float sweep=exp(-32.*abs(h-fract(clock*.44+phase*.26)));
          float pulse=.92+.08*sin(182.*h-clock*3.);
          gl_FragColor=vec4(ink.rgb*(pulse+.14)+beam*.65*sweep,ink.a*.96);
        }
        gl_FragColor.a*=power;
        #include <colorspace_fragment>
      }`,
  })
  material.forceSinglePass = true
  const glass = new T.Mesh(new T.PlaneGeometry(width, height), material)
  glass.position.y = height * 0.5
  glass.name = '空中表示・' + k.root.name
  emitter.add(glass)
  // Represent the glass and the inclined panel with one broad light per
  // desk. A softer falloff keeps nearby cuffs and chrome from clipping.
  const light = k.light(tint, x * 1.02, y + height * 0.78, z * 0.84, 0, 1.78)
  light.name = '表示光・' + k.root.name
  light.decay = 1.25
  const glow = k.glow(
    emitter,
    0,
    0.023,
    0,
    width * 1.54,
    height * 0.98,
    tint,
    0,
  )
  const normal = new T.Color(tint)
  // White numerals and the blue of the backlit LCD contribute to the
  // reflected light along with the coloured borders of the projection.
  const spill = normal
    .clone()
    .lerp(new T.Color(0xffffff), id === 33 ? 0.31 : 0.14)
  if (id !== 34) spill.multiply(new T.Color(1, 0.87, 1.27))
  const red = new T.Color(0xff482b)
  const wait = new T.Color(0xffaa48)
  const go = new T.Color(0x61ffbc)
  let last
  return (progress, relay, alarm, level, status) => {
    const warning =
      alarm || (id === 33 && relay != null && relay >= support.disabled)
    const t = clock.value
    const scan = Math.sin(2 * Math.PI * (t * 0.44 + (id - 32) * 0.26))
    const active =
      id === 32
        ? relay == null
          ? progress / 4
          : chargePercent(relay) / 100
        : progress
    power.value = level
    const hold = status === 'HOLD' || status === 'LOCKED'
    const signal = status ? (hold ? wait : go) : null
    beam.copy(signal ?? (warning ? red : normal))
    glow.color.copy(beam)
    glow.opacity = level * (0.49 + 0.09 * scan)
    light.color.copy(warning ? red : spill)
    if (signal) light.color.lerp(signal, 0.48)
    light.position.y = y + height * (0.78 + 0.11 * scan)
    light.intensity =
      (0.18 + 0.82 * level) *
      (warning
        ? 2.4 + 0.8 * Math.sin(8 * t)
        : 1.68 + 0.48 * active + 0.095 * scan)
    const state =
      status ??
      (alarm
        ? -2
        : relay != null
          ? 10 +
            (id === 32
              ? chargePercent(relay)
              : Number(relay >= support.disabled))
          : progress)
    if (state === last) return
    last = state
    const color = signal ? '#' + signal.getHexString() : tint
    paint(map, id, title, color, progress, relay, alarm, status)
  }
}
