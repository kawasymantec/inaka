import { playTest } from './game-test.mjs'
import assert from 'node:assert/strict'

const views = [
  ['crossing', -158.01, 521.8, -1.81, -0.31],
  ['original', -154.65, 524.43, -1.788, -0.321],
  ['bridge', -147.14, 529.48, -1.794, -0.237],
  ['curve', -109.15, 537.1, -1.593, -0.419],
  ['road', -58.21, 516.3, -2.944, -0.399],
  ['lane', 95.37, 197.46, Math.PI - 0.287, 0.078],
  ['west', -169.95, 525.42, 1.15, -0.32],
]
await playTest(
  {
    name: 'cliffs',
    viewport: { width: 390, height: 697 },
    touch: true,
    harness: `pose(x,z,rot,tilt,rain){
   close()
   save.minute=864
   clearSky()
   if(rain) {weather.rain=.79;weather.wet=.74}
   lighting()
   player.set(x,footLevel(x,z),z);hero.motion.reset()
   yaw=hero.g.rotation.y=rot
   pitch=tilt
   testTick(.32)
   yaw=hero.g.rotation.y=rot; pitch=tilt
   render()
   return [player.x,player.y,player.z,dist(cascades),renderer.info.render.triangles]
}`,
  },
  async ({ page, shot }) => {
    for (const [label, ...view] of views) {
      const p = await page.evaluate((v) => game.pose(...v), view)
      assert.ok(Math.hypot(p[0] - view[0], p[2] - view[1]) < 1)
      console.log(label, p)
      await shot(label, false)
    }
    await page.setViewportSize({ width: 960, height: 539 })
    await page.evaluate((v) => game.pose(...v), views[2].slice(1))
    await shot('panorama', false)
    await page.evaluate((v) => game.pose(...v, true), views[0].slice(1))
    await shot('rain', false)
  },
)
