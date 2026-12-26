import { playTest } from './game-test.mjs'
import assert from 'node:assert/strict'

const harness = `
   get sellers(){ return shops.map(s=>s.item) },
   get loaded(){ return shops.filter(s=>s.actor.head).length },
   get stalls(){ return celebration.stalls.map(s=>s.id) },
   light(m){save.minute=m;clearSky();lighting()},
   approach(n,kind='shops'){
      close()
      const s=kind==='shops'?shops[n]:celebration.stalls[n]
      const v=s.visitor
      player.set(v.x,v.y,v.z)
      yaw=hero.g.rotation.y=v.yaw
      pitch=.077
      hero.motion.reset()
      testTick(.65)
      const a=s.actor
      const q=a.g.position
      return {open:crowd.canStand(v.x,v.z,.325),visible:a.g.visible,face:a.head?.children.length,action:$('action').dataset.label,
          // Stalls have one solid footprint including the seller. Shops are walk-in.
          bad:collides(q.x,q.z,.29)!==(kind==='stalls'),floor:Math.abs(footing(q.x,q.z)-q.y),name:s.item?.name||s.name}
   },
   view(n,kind='shops'){
     testTick(.81)
     frameCamera()
     camera.updateMatrixWorld()
     const entry=kind==='shops'?shops[n]:celebration.stalls[n]
     const face=entry.actor.head.localToWorld(new T.Vector3(0,32,-15)).project(camera)
     const x=(face.x+1)*.5,y=(1-face.y)*.5
     const p=$('panel'),r=p.getBoundingClientRect()
     const hidden=x*innerWidth>=r.x-8 && x*innerWidth<=r.right+8 && y*innerHeight>=r.y-10 && y*innerHeight<=r.bottom+10
     return {x,y,hidden,wide:p.scrollWidth>p.clientWidth+1,clip:p.scrollHeight>p.clientHeight+2}
   }
`
await playTest(
  {
    name: 'shops',
    harness,
    viewport: { width: 390, height: 694 },
    touch: true,
  },
  async ({ page, shot }) => {
    const check = (fn, args) => page.evaluate(fn, args)
    const choose = (name) =>
      page.getByRole('button', { name, exact: true }).tap()
    const wallet = () =>
      check(() => ({
        pots: game.save.pots,
        money: game.save.money,
        tickets: game.save.fair.tickets,
      }))
    const sellers = await check(() => game.sellers)
    assert.equal(sellers.length, 35)
    assert.ok(await check(() => game.loaded < 7))
    assert.equal(await check(() => game.stalls.length), 6)
    const sizes = [
      [390, 694],
      [844, 390],
      [320, 548],
      [568, 320],
      [1240, 720],
    ]
    const issues = []
    const enter = async (n, kind = 'shops') => {
      const near = await check((args) => game.approach(...args), [n, kind])
      assert.ok(
        near.open &&
          near.visible &&
          near.face &&
          !near.bad &&
          near.floor < 0.04,
        JSON.stringify({ n, kind, near }),
      )
      assert.ok(
        near.action.includes(near.name),
        JSON.stringify({ n, kind, near }),
      )
      await page.keyboard.press('e')
      assert.equal(await check(() => game.state.mode), 'dialogue')
    }
    await check(() => game.light(814))
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      for (const kind of ['shops', 'stalls'])
        for (let n = 0; n < (kind === 'shops' ? 35 : 6); n++) {
          await enter(n, kind)
          const info = await check((args) => game.view(...args), [n, kind])
          if (
            info.hidden ||
            info.x < 0.14 ||
            info.x > 0.86 ||
            Math.abs(info.y - 0.3) > 0.03 ||
            info.wide ||
            info.clip
          )
            issues.push({ n, kind, width, ...info })
          if (
            kind === 'shops' &&
            [390, 844].includes(width) &&
            [0, 1, 4, 28].includes(n)
          )
            await shot('shop-' + width + '-' + n)
          if (
            kind === 'stalls' &&
            [390, 844].includes(width) &&
            [1, 2].includes(n)
          )
            await shot('stall-' + width + '-' + n)
          await page.keyboard.press('Escape')
          assert.equal(await check(() => game.hero.g.visible), true)
        }
      console.log(
        'checked both sides, shallow shops and all stalls at',
        width,
        'x',
        height,
        'issues',
        issues.length,
      )
    }
    console.log('Camera or layout issues', JSON.stringify(issues.slice(0, 8)))
    await page.setViewportSize({ width: 390, height: 694 })
    const item = sellers[1]
    await enter(1)
    await choose('手に取る')
    await page.waitForSelector('#porcelain-title')
    assert.equal(
      await page.locator('#porcelain-title').innerText(),
      item.product,
    )
    await page.locator('#porcelain [data-view=top]').tap()
    await shot('porcelain', false)
    await page.locator('#porcelain [data-view=close]').tap()
    assert.deepEqual(await wallet(), { money: 3000, pots: [], tickets: 0 })
    await choose('買う')
    await choose('やめる')
    assert.equal((await wallet()).money, 3000)
    let money = 3000,
      ids = []
    for (const i of [1, 3, 6]) {
      if (i !== 1) await enter(i)
      await choose('買う')
      await choose('購入する')
      assert.equal(await page.getByText('買う', { exact: true }).count(), 0)
      money -= sellers[i].price
      ids.push(sellers[i].id)
      assert.deepEqual(await wallet(), {
        money,
        pots: ids,
        tickets: ids.length === 3 ? 2 : 0,
      })
      await choose('戻る')
    }
    await page.keyboard.press('m')
    await choose('窯元の器手帖')
    assert.equal(await page.locator('[data-visit]').count(), 35)
    await shot('pot-book', false)
    await choose('収蔵品のみ')
    assert.equal(await page.locator('[data-visit]').count(), 3)
    await choose(item.product + 'を鑑賞')
    await page.waitForSelector('#porcelain-title')
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('[data-visit]').count(), 3)
    await choose(sellers[3].shop + 'に案内')
    assert.match(
      await page.locator('#goal').textContent(),
      new RegExp(sellers[3].shop),
    )
    await page.keyboard.press('Escape')
    await page.reload({ waitUntil: 'networkidle' })
    await page.waitForFunction(() => window.game)
    assert.deepEqual(await wallet(), { money, pots: ids, tickets: 2 })
    await enter(1)
    assert.equal(await page.getByText('買う', { exact: true }).count(), 0)
    await page.keyboard.press('Escape')
    const ice = await check(() => game.stalls.indexOf('ice'))
    await enter(ice, 'stalls')
    await page.locator('#panel button.primary').tap()
    assert.equal((await wallet()).money, money - 250)
    assert.deepEqual(issues, [])
    console.log(
      'PASS 35 shops, 6 stalls, touch preview, purchase, tickets, collection and reload',
    )
  },
)
