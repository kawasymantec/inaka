import { playTest } from './game-test.mjs'
import assert from 'node:assert/strict'

const harness = `
  async at(x,z,a,b){
    if(armed)holster()
    clearHeat(false)
    release()
    player.set(x,footLevel(x,z),z)
    hero.g.rotation.y=yaw=a
    pitch=b
    hero.motion.reset()
    testTick(.4)
    hero.g.rotation.y=yaw=a
    pitch=b
    frameCamera()
    save.tale.hunt.rewarded=true
    hud()
    interact()
    const {traceShot}=await import('./hunt/roamingTrace.js')
    const {blocks}=await import('./collision.js')
    const {detailRevision}=await import('./shatter.js')
    this.before=detailRevision
    this.trace=()=>traceShot(camera,{blocks,ground,footLevel,waterAt,crowd,cyclist,car,breakables,wildlife,fragileHit})
    return heat
  },
  restore(){updateFragile(50)},
  pane(){
    const eye=player.clone()
    eye.y+=1.35
    const direction=new T.Vector3(-sin(yaw)*cos(pitch),-sin(pitch),-cos(yaw)*cos(pitch))
    return fragileHit(eye,direction,8)?.kind
  },
  async check(){
    const {detailRevision}=await import('./shatter.js')
    const trace=this.trace()
    return {heat,kind:trace.kind,location:trace.location,revision:detailRevision-this.before}
  }
`
await playTest(
  { name: 'fragile', harness, viewport: { width: 844, height: 468 } },
  async ({ page, shot }) => {
    const at = (...p) => page.evaluate((p) => game.at(...p), p)
    const press = (s) => page.keyboard.press(s)
    const tick = (s) =>
      page.evaluate((s) => {
        game.tick(s)
        game.render()
      }, s)
    const check = () => page.evaluate(() => game.check())
    // One unbroken display directly in front of a shelf in a real shop.
    await at(90.05337, 67.83397, -0.99583, 0.03694)
    await press('h')
    await press('x')
    await tick(0.22)
    await shot('shop', false)
    const first = await check()
    console.log('Through glass', first)
    assert.equal(first.kind, 'glass')
    await press('q')
    await tick(0.12)
    await shot('shards', false)
    const glass = await check()
    console.log('Through opening', glass)
    assert.equal(glass.kind, 'pottery')
    assert.equal(glass.heat, 1)
    await press('q')
    assert.deepEqual(await check(), glass)
    await tick(1.13)
    await page.mouse.click(415, 242)
    await tick(0.08)
    await shot('porcelain', false)
    const pot = await check()
    console.log('After second hit', pot)
    assert.equal(pot.heat, 2)
    assert.ok(pot.revision > glass.revision)
    // The normal throw animation has to release and arc into the window.
    await at(84.4493, 58.5157, -1.3, -0.0074)
    await press('q')
    await tick(0.74)
    const stone = await check()
    console.log('Unarmed throw', stone)
    await shot('stone', false)
    assert.ok(stone.heat > 0)
    // Move out of sight, restore the broken props and confirm the front
    // layer once again shields the shelf.
    await at(33, -65, -0.38, 0.12)
    await page.evaluate(() => game.restore())
    await at(90.05337, 67.83397, -0.99583, 0.03694)
    await press('h')
    await press('x')
    await tick(0.18)
    assert.equal((await check()).kind, 'glass')
    // Replay the same two impacts with stones. Test the physical surface
    // and the shelf separately from any pursuit caused by nearby props.
    await at(90.05337, 67.83397, -0.99583, 0.03694)
    const pane = () => page.evaluate(() => game.pane())
    assert.equal(await pane(), 'glass')
    await press('q')
    await tick(1.01)
    assert.equal(await pane(), 'pottery')
    await press('q')
    await tick(1.01)
    assert.notEqual(await pane(), 'pottery')
    assert.ok((await check()).revision > 0)
    console.log('Glass, ceramics, reload, thrown stone and restoration passed')
  },
)
