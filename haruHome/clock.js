// The pendulum swings in real seconds. Both hands read the village clock.
import { T, mesh, box, cyl, group, ball, bake } from '../engine.js'
import { print, beams, sill, pine, iron } from './finish.js'
const { PI, cos, sin } = Math
export function wallClock(g, room) {
  const casework = group(room, 3.567, 1.797, -7.466)
  box(casework, beams, 0, -0.116, 0.01, 0.381, 0.708, 0.161)
  box(casework, sill, 0, -0.435, 0.021, 0.421, 0.068, 0.216)
  box(casework, pine, 0, -0.187, 0.088, 0.334, 0.38, 0.021)
  box(casework, iron, 0, -0.204, 0.094, 0.259, 0.333, 0.018)
  cyl(casework, 0x49352b, 0, 0.027, 0.026, 0.256, 0.212, 0.256, 8).rotation.x =
    PI / 2
  cyl(casework, 0xba9566, 0, 0.026, 0.132, 0.207, 0.015, 0.205, 32).rotation.x =
    PI / 2
  const face = print(384, 384, (a, w, h) => {
    a.translate(w / 2, h / 2)
    a.fillStyle = '#ede4c9'
    a.fillRect(-192, -192, 384, 384)
    a.fillStyle = '#34271d'
    for (let i = 0; i < 60; i++) {
      a.save()
      a.rotate((i * PI) / 30)
      const bold = i % 5 === 0
      a.fillRect(bold ? -2 : -1, -184, bold ? 4 : 2, bold ? 11 : 6)
      a.restore()
    }
    a.textAlign = 'center'
    a.textBaseline = 'middle'
    a.font = 'bold 49px serif'
    for (let i = 1; i <= 12; i++)
      a.fillText(String(i), 141 * sin((i * PI) / 6), -141 * cos((i * PI) / 6))
    a.font = '21px serif'
    a.fillText('伊 万 里', 0, 64)
  })
  mesh(casework, new T.CircleGeometry(0.196, 32), face, 0, 0.026, 0.14)
  ball(casework, 0x4b321d, 0, 0.026, 0.162, 0.014, 0.014, 0.009, true)
  const motion = group(g, 3.567, 1.823, -7.466)
  const hour = group(motion, 0, 0, 0.149),
    minute = group(motion, 0, 0, 0.158)
  box(hour, iron, 0, 0.041, 0, 0.013, 0.127, 0.005)
  box(minute, iron, 0, 0.062, 0, 0.008, 0.183, 0.005)
  const pendulum = group(motion, 0, 0, 0.126)
  box(pendulum, 0xc5a274, 0, -0.218, 0, 0.012, 0.215, 0.016)
  cyl(pendulum, 0xc49b5a, 0, -0.322, 0, 0.059, 0.023, 0.059, 18).rotation.x =
    PI / 2
  bake(pendulum)
  return (t, minutes) => {
    motion.visible = room.visible
    if (!motion.visible) return
    hour.rotation.z = (-minutes * PI) / 360
    minute.rotation.z = (-minutes * PI) / 30
    pendulum.rotation.z = 0.116 * sin(t * PI)
  }
}
