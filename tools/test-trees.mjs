import assert from 'node:assert/strict'
import { playTest } from './game-test.mjs'
import { crownLimit, shadowLimit } from '../treeDetail.js'

// Record the submitted shadow prefix separately from the full colour pass.
// Use the real instances and shader paths, including mobile reflections.
const harness = `
  get ready(){return loading.ready},
  setup(){
    release()
    clearSky()
    driving=false
    hero.g.visible=false
    const patch=scene.getObjectByName('Tree detail 6').parent
    this.trunk=patch.children[0]
    this.crowns=patch.children.slice(6)
    const totals=this.totals={}
    for(const o of this.crowns){
      const original=o.onBeforeShadow
      o.onBeforeShadow=function(...args){
        original.apply(this,args)
        totals.shadow+=this.count
      }
      o.onBeforeRender=function(r,s,c){
        if(c===camera)totals.colour+=this.count
        else totals.mirror+=this.count
      }
    }
  },
  view(x,z,dx,dz){
    const totals=this.totals
    totals.colour=totals.shadow=totals.mirror=0
    player.set(x,ground(x,z),z)
    camera.position.copy(player)
    camera.position.y+=1.6
    camera.lookAt(x+dx,player.y+2.3,z+dz)
    sun.shadow.needsUpdate=true
    render({focus:player,minute:620,time:1})
    const m=new T.Matrix4()
    let oak
    for(let i=0;i<this.trunk.count;i++){
      this.trunk.getMatrixAt(i,m)
      if(m.elements[12]===-212&&m.elements[14]===-467)oak=m.toArray()
    }
    return {...totals,oak,counts:this.crowns.map(o=>o.count),
      error:renderer.getContext().getError()}
  },`

await playTest(
  {
    name: 'trees',
    harness,
    touch: true,
    viewport: { width: 390, height: 640 },
  },
  async ({ page }) => {
    await page.waitForFunction(() => game.ready)
    await page.evaluate(() => game.setup())
    async function view(...args) {
      const frame = await page.evaluate((a) => game.view(...a), args)
      assert.equal(frame.error, 0)
      assert.equal(frame.mirror, 0)
      assert.equal(
        frame.counts.reduce((a, b) => a + b, 0),
        frame.colour,
      )
      assert.ok(frame.colour <= crownLimit)
      assert.ok(frame.shadow <= Math.min(frame.colour, shadowLimit))
      return frame
    }
    const bank = await view(72.46, 40.88, -3.46, -5.88)
    assert.equal(bank.counts[0], 1)
    assert.equal(bank.shadow, 1)
    const park = await view(30.48, 192.84, -9.48, 3.78)
    assert.deepEqual(park.counts.slice(0, 2), [1, 1])
    const ridge = await view(165, 282, 0, -5)
    assert.equal(ridge.colour, crownLimit)
    assert.equal(ridge.shadow, shadowLimit)
    assert.deepEqual(await view(165, 282, 0, 5), ridge)
    let initial
    for (const d of [29, 24, 18, 15, 8]) {
      const frame = await view(-212, -467 - d, 0, d)
      assert.ok(frame.oak)
      initial ??= frame.oak
      assert.deepEqual(frame.oak, initial)
      if (d === 8) assert.ok(frame.counts[2] > 0)
    }
    assert.deepEqual(await view(72.46, 40.88, -3.46, -5.88), bank)
    console.log('川沿い・公園・東の尾根・田園', {
      crowns: ridge.colour,
      shadows: ridge.shadow,
    })
  },
)
