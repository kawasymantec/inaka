import { playTest } from './game-test.mjs'
import assert from 'node:assert/strict'
import { fee } from '../farming/earnings.js'

// Drive with the normal bindings. Stop at the headland as soon as the
// operator sees the turn prompt. Expose no test paths in the production game.
const harness = `
  point(site) {
    release()
    player.set(site.x,footLevel(site.x,site.z),site.z)
    yaw=hero.g.rotation.y=site.yaw
    pitch=site.pitch??.11
    hero.motion.reset()
    this.tick(.32)
    return this.state.action
  },
  door(i) {
    return this.point(sights.filter(s=>s.kind==='barn')[i])
  },
  link(hash){return this.point(farmLinks[hash])},
  async plot(i) {
    const { gardens } = await import('./gardening/plots.js')
    return this.point(gardens[i].site)
  },
  async lane(i) {
    const { gardens }=await import('./gardening/plots.js')
    const g=gardens[0],cell=g.cells[i]
    const goal=g.at(cell.u,cell.v+1.09)
    const x=goal.x-player.x,z=goal.z-player.z
    return [x*cos(yaw)-z*sin(yaw),x*sin(yaw)+z*cos(yaw)]
  },
  async approach(i,axis,sign){
    for(let n=0;n<190;n++){
      if((await this.lane(i))[axis]*sign<.075)return
      this.tick(.025)
    }
    throw new Error('blocked on way to vegetable '+i)
  },
  walk(seconds){
    while(seconds>1e-8){const dt=Math.min(.025,seconds); update(dt); seconds-=dt}
    return fields.machine.inspect()
  },
  runLane(){
    for(let i=0;i<750;i++) {
      const state=this.walk(.025)
      if(state.head||state.done===100)break
    }
  },
  report(){
    return {cash:save.money,best:save.farmBest,kind:save.farmPlot?.kind,crop:save.gardens[0],stored:readProgress(steps.length,[]).money,
      tool:$('attack').textContent,goal:$('goal').textContent,garden:fields.gardening,busy:fields.busy,
      hero:hero.g.visible, hud:!$('hud').classList.contains('in-field')&&!$('hud').inert, mode}
  },`
await playTest(
  {
    name: 'fields',
    viewport: { width: 390, height: 744 },
    touch: true,
    harness,
    transform(code, id) {
      if (id.endsWith('/farming/index.js'))
        return code.replace(
          /return \{\s*near,\s*list:/,
          'return {inspect(){return {turn:!!turn,done:field?progress(field):0,head:m?!!headland(m):false,down:m?.down,mode}},near,list:',
        )
    },
  },
  async ({ page, shot }) => {
    const report = () => page.evaluate(() => game.report())
    const key = (k) => page.keyboard.press(k)
    const tap = (name) =>
      page.tap('[data-farm=' + name + ']', { timeout: 12000 })
    const choice = (text) =>
      page
        .locator('#panel button')
        .filter({ hasText: text })
        .first()
        .tap({ timeout: 12000 })
    const walk = (seconds) => page.evaluate((v) => game.walk(v), seconds)
    const tick = (seconds) => page.evaluate((v) => game.tick(v), seconds)
    const link = (hash) => page.evaluate((h) => game.link(h), hash)
    const title = () => page.locator('#panel h2').textContent()
    const approach = async (i) => {
      const offset = await page.evaluate((j) => game.lane(j), i)
      for (const axis of [0, 1]) {
        const gap = offset[axis]
        if (Math.abs(gap) < 0.12) continue
        const direction = axis ? (gap > 0 ? 's' : 'w') : gap > 0 ? 'd' : 'a'
        await page.keyboard.down(direction)
        await page.evaluate(
          ([n, a, sign]) => game.approach(n, a, sign),
          [i, axis, Math.sign(gap)],
        )
        await page.keyboard.up(direction)
        await tick(0.23)
      }
    }
    const initial = (await report()).cash
    console.log('ready', initial)
    await key('m')
    await choice('散策先を選ぶ')
    for (const name of ['関所跡の納屋', '東の納屋', '西の納屋', '北の納屋']) {
      const link = page.getByRole('button', { name, exact: true })
      assert.match(await link.textContent({ timeout: 6000 }), /菜園/)
    }
    await choice('関所跡の納屋')
    await choice('里に戻る')
    assert.equal(await link('#farm'), '農機と菜園の案内')
    await shot('farm')
    await key('e')
    assert.equal(await title(), '関所跡の納屋')
    await shot('farmdesk', false)
    await choice('トラクターを借りる')
    await shot('tractor-intro')
    await tap('start')
    assert.ok(await page.locator('#credit').isVisible())
    await key('Space')
    await key('Enter')
    assert.equal((await walk(0.06)).mode, 'work')
    for (let i = 0; i < 4; i++) {
      await page.keyboard.down('w')
      if (i === 0) {
        await walk(2.5)
        await shot('tractor')
      }
      await page.evaluate(() => game.runLane())
      await page.keyboard.up('w')
      const state = await walk(0.53)
      if (i === 3) {
        assert.equal(state.done, 100)
        break
      }
      assert.ok(state.head)
      await key('e')
      const after = await walk(5.57)
      assert.ok(!after.turn && after.down)
    }
    await key('Enter')
    const worked = await report()
    console.log('tractor', worked)
    assert.equal(worked.kind, 'tractor')
    assert.ok(worked.best.tractor > 0)
    assert.equal(worked.cash, initial + fee('tractor', worked.best.tractor))
    assert.equal(worked.stored, worked.cash)
    await shot('tractor-reward')
    await tap('exit')
    assert.ok((await report()).hud && (await report()).hero)
    await key('e')
    await choice('田植機を借りる')
    await tap('practice')
    await tap('lower')
    await page.keyboard.down('w')
    await walk(2.1)
    await page.keyboard.up('w')
    await shot('planter-practice')
    await key('Escape')
    await tap('exit')
    assert.equal((await report()).cash, worked.cash)
    assert.equal((await report()).kind, 'tractor')
    assert.equal((await report()).best.planter, 0)
    for (let i = 1; i < 4; i++) {
      assert.equal(
        await page.evaluate((n) => game.door(n), i),
        '農機と菜園の案内',
      )
      await key('e')
      await choice(i === 3 ? '田植機を借りる' : '小型耕うん機を借りる')
      await tap('practice')
      await walk(0.05)
      if (i === 1) await shot('tiller-practice')
      await key('Escape')
      await tap('exit')
      assert.equal(await page.evaluate((n) => game.plot(n), i), '畑を手入れ')
    }
    await link('#farm')
    await key('e')
    await choice('ミニトマトの菜園に案内')
    assert.match((await report()).goal, /ミニトマト/)
    await choice('里に戻る')
    assert.equal(await link('#garden-work'), '畑を手入れ')
    await shot('garden')
    await page.tap('#use')
    await tick(0.52)
    assert.equal((await report()).tool, '刈る')
    await shot('sickle')
    await key('e')
    await shot('toolbox', false)
    await choice('鍬')
    assert.equal((await report()).tool, '耕す')
    await key('q')
    await tick(2)
    assert.equal((await report()).crop.cells[1], 0)
    await key('e')
    await choice('草刈り鎌')
    for (const [stage, label] of [
      '刈る',
      '耕す',
      '植える',
      '水やり',
      '摘む',
    ].entries()) {
      if (stage === 4) await tick(10)
      assert.equal((await report()).tool, label)
      for (const i of [1, 0, 2, 4, 3, 5]) {
        await approach(i)
        if (i === 1) await page.tap('#attack')
        else await key('q')
        assert.ok((await report()).busy)
        await tick(1.03)
        if (i === 1 && [1, 3, 4].includes(stage)) await shot('garden-' + stage)
        await tick(0.94)
      }
      const result = await report()
      console.log('garden', label, result.crop.cells, result.tool)
      if (stage === 0) {
        await key('Escape')
        await choice('道具を返す')
        assert.ok(!(await report()).garden)
        await key('e')
      }
    }
    const harvested = await report()
    assert.equal(harvested.crop.harvests, 1)
    assert.equal(harvested.cash, worked.cash + 1300)
    assert.equal(harvested.stored, harvested.cash)
    assert.ok(!harvested.garden)
    assert.equal(harvested.tool, '投石')
    await key('e')
    await key('e')
    await choice('納屋に案内')
    assert.match((await report()).goal, /関所跡の納屋/)
    await choice('里に戻る')
    await link('#garden-work')
    await key('e')
    await key('q')
    await key('Space')
    await tick(1.92)
    assert.equal((await report()).crop.cells[1], 0)
    await page.keyboard.down('d')
    await tick(6.43)
    await page.keyboard.up('d')
    const away = await report()
    assert.ok(!away.garden)
    assert.equal(away.tool, '投石')
    assert.equal(away.cash, harvested.cash)
    console.log('PASS', harvested)
  },
)
