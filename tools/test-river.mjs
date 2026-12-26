// Walking, step contacts, splashes and the return to dry land use game input.
// A new independent run starts at each bank. No re-positioning on the ford.
import { fallsPoint } from '../fallsProfile.js'
import { playTest } from './game-test.mjs'
import assert from 'node:assert/strict'
const harness = `
  prepare(start,end) {
    release()
    clearSky()
    save.minute=839.4
    const [x,z]=start
    player.set(x,footLevel(x,z),z)
    yaw=hero.g.rotation.y=Math.atan2(x-end[0],z-end[1])
    pitch=.372
    hero.motion.reset()
    armLength=3.61
    testTick(.64);hud()
    this.start={x,z}
    return this.status()
  },
  status(){
    const {x,y,z}=player
    return {x,z,y,depth:fordDepth(x,z),height:footLevel(x,z),distance:hypot(x-this.start.x,z-this.start.z)}
  },
  stride(target,back=false){
    let max=0,drops=0,stuck=0,n=0,last=this.status(),dy=0
    while((back?last.distance>target:last.distance<target)&& ++n<1600){
      update(.02)
      const p=this.status()
      max=Math.max(max,p.depth)
      drops=Math.max(drops,particles.filter(o=>o.kind==='drop').length)
      dy=Math.max(dy,Math.abs(p.y-last.y))
      stuck=Math.hypot(p.x-last.x,p.z-last.z)<.0002 ? stuck+1 : 0
      last=p
      if(stuck>35)break
    }
    return {...last,max,drops,dy}
  },
  face(a,p=.315){yaw+=a;pitch=p;testTick(.22)}
`
const point = (d, u) => {
  const { x, z } = fallsPoint(d, u)
  return [x, z]
}
const points = [
  ['falls', point(5.91, 3.424), point(5.91, 0.714)],
  ['north', [81.71, -83.53], [85.4, -83.28]],
  ['nabeshima', [68.71, 19.66], [69.65, 23.24]],
  ['east', [145.6, 81.08], [149.3, 81.08]],
  ['mill', [58.4, 203.84], [54.85, 202.81]],
  ['village', [41.2, 72.55], [38.61, 75.19]],
  ['bend', [53.57, 178.63], [57.23, 179.17]],
  ['creek', [-329.63, 72.03], [-331.39, 72.14]],
]
await playTest(
  { name: 'river', harness, touch: true },
  async ({ page, shot }) => {
    const failed = []
    for (const [name, a, b] of points) {
      const len = Math.hypot(a[0] - b[0], a[1] - b[1])
      const start = await page.evaluate(([a, b]) => game.prepare(a, b), [a, b])
      await page.keyboard.down('w')
      const swim = await page.evaluate((d) => game.stride(d), len)
      await shot(name + '-ford')
      await page.keyboard.up('w')
      await page.evaluate(() => game.tick(0.44))
      await page.keyboard.down('s')
      const back = await page.evaluate(() => game.stride(0.17, true))
      await page.keyboard.up('s')
      await shot(name + '-out')
      console.log(
        name,
        'distance',
        swim.distance.toFixed(2),
        'depth',
        swim.max.toFixed(2),
        'drops',
        swim.drops,
        'height step',
        Math.max(swim.dy, back.dy).toFixed(3),
        'return',
        back.distance.toFixed(2),
        'dry',
        back.depth.toFixed(2),
      )
      if (
        start.depth > 0.02 ||
        swim.distance < len - 0.12 ||
        swim.max < 0.14 ||
        swim.drops < 1 ||
        !Number.isFinite(swim.y) ||
        back.depth > 0.025 ||
        back.distance > 0.48
      )
        failed.push({ name, start, swim, back })
    }
    assert.deepEqual(failed, [])
  },
)
