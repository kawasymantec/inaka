// Follow the #haru17 boot path with an existing save. The test only skips
// intermediate GPU draws; each animation step and every input are real.
import assert from 'node:assert/strict'
import { playTest } from './game-test.mjs'

const saved = JSON.stringify({
  step: 6,
  money: 10400,
  minute: 914,
  tale: { motifs: ['楓', '蓮', '千鳥'], endings: ['time'], hung: true },
})
const phone = { width: 390, height: 756 }
const boot = `
  history.replaceState(null, '', '#haru17')
  localStorage.setItem('inaka-summer-v1', ${JSON.stringify(saved)})
`
const probe = `
  const lens = () => {
    const {camera:box,bias,normalBias}=sun.shadow
    return [...camera.position.toArray(),...camera.quaternion.toArray(),camera.fov,
      box.left,box.right,box.top,box.bottom,bias,normalBias]
  }
  window.lens=lens
  const start=enter, draw=render
  enter=()=>{window.initialLens=lens();start()}
  render=shot=>{
    window.model=actor
    if(window.drawNow)draw(shot)
  }
`
const harness = `
  at:0,
  ready(){return loading.ready},
  view(name){
    history.replaceState(null,'','?view='+name+'#haru17')
    schoolScene.open()
  },
  original(){
    return [JSON.stringify(save),localStorage.getItem(saveKey),player.toArray(),
      car.position.toArray(),t,hero.g.visible,!!hero.young,weather.rain,weather.wet]
  },
  advance(seconds,draw){
    window.drawNow=false
    while(seconds>.12){
      schoolScene.frame(this.at+=120)
      seconds-=.12
    }
    window.drawNow=draw
    schoolScene.frame(this.at+=seconds*1000)
    camera.updateMatrixWorld()
    const {head,g,young}=window.model
    const toScreen=p=>p.project(camera).toArray()
    const angle=Math.atan2(g.position.x-camera.position.x,g.position.z-camera.position.z)
    const aim=camera.getWorldDirection(new T.Vector3())
    const hand=window.model.hands[1].children.find(o=>o.isMesh)
    hand.updateWorldMatrix(true,false)
    const {digits,thumb}=hand.geometry.userData.grip
    const tip=(i)=>toScreen(hand.getVertexPosition(i,new T.Vector3()).applyMatrix4(hand.matrixWorld))
    return {
      tips:[tip(thumb.first+(thumb.rows-1)*thumb.stride), ...digits.map(({first,joints,stride})=>tip(first+(joints.length-1)*stride))],
      young,attached:g.parent===scene,shirt:g.getObjectByName('summer-sailor-blouse')?.visible,
      lens:window.lens(),
      face:toScreen(head.localToWorld(new T.Vector3(0,60,-38))),
      feet:toScreen(g.position.clone()),p:g.position.toArray(),direction:g.rotation.y,
      bearing:g.rotation.y-Math.atan2(aim.x,aim.z),
      front:Math.cos(angle-g.rotation.y),aspect:camera.aspect,
      hidden:!hero.g.visible,gl:renderer.getContext().getError(),
    }
  },
  returned(){
    return [mode,schoolScene.active,!!window.model.g.parent,$('hud').inert,
      location.hash,JSON.stringify(window.lens())===JSON.stringify(window.initialLens),
      camera.aspect,hero.g.visible,!!hero.young]
  },
`
const onscreen = (xyz) => xyz.every((n) => Math.abs(n) < 1)
const moved = (a, b) => Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2])
await playTest(
  {
    name: 'portrait',
    harness,
    touch: true,
    viewport: phone,
    transform(code, id) {
      if (id.endsWith('/tale/portrait.js'))
        return (
          boot +
          code.replace(/function createPortrait\([^)]*\)\s*\{/, '$&' + probe)
        )
    },
  },
  async ({ page, shot }) => {
    page.setDefaultTimeout(30000)
    const element = page.locator('#portrait')
    const action = (name) => element.getByRole('button', { name, exact: true })
    const tap = async (name, next) => {
      await action(name).tap()
      if (next) await action(next).waitFor()
      else
        await element
          .getByRole('button', { name, exact: true, pressed: true })
          .waitFor()
    }
    const advance = async (seconds, name, young = true) => {
      const state = await page.evaluate(
        ([dt, draw]) => game.advance(dt, draw),
        [seconds, !!name],
      )
      assert.ok(state.attached && !state.hidden)
      assert.equal(state.young, young)
      assert.equal(state.shirt, young)
      assert.equal(state.gl, 0)
      if (
        await element.locator('[data-view=hand][aria-pressed=true]').count()
      ) {
        assert.ok(state.tips.every(onscreen), 'all five fingers in view')
        assert.ok(
          state.tips[0][1] - state.tips[4][1] > 0.28,
          'thumb visible above the fingers',
        )
        assert.ok(!onscreen(state.feet), 'close view of the hand')
      } else assert.ok(onscreen(state.face), 'face in view')
      if (name) await shot('haru17-' + name, false)
      if (name) console.log('Haru at seventeen:', name)
      return state
    }
    const original = () => page.evaluate(() => game.original())
    const returned = async () => {
      assert.deepEqual(await page.evaluate(() => game.returned()), [
        '',
        false,
        false,
        false,
        '',
        true,
        phone.width / phone.height,
        true,
        false,
      ])
      assert.deepEqual(await original(), before)
      assert.equal(await element.count(), 0)
      assert.ok(await page.isVisible('#stick'))
    }
    await page.waitForFunction(() => game.ready())
    assert.ok(page.url().endsWith('#haru17'))
    assert.equal(await page.evaluate(() => game.state.mode), 'portrait')
    assert.equal(await page.isVisible('#stick'), false)
    const before = await original()
    assert.equal(before[1], saved)
    assert.equal(JSON.parse(before[0]).money, 10400)
    const face = await advance(0, 'face')
    assert.ok(face.front > 0.8 && !onscreen(face.feet))
    await tap('全身', '顔')
    const full = await advance(0.88, 'full')
    assert.ok(onscreen(full.feet) && moved(face, full) < 0.01)
    await tap('手元')
    const hand = await advance(0.94, 'hand')
    assert.ok(moved(hand, full) < 0.01)
    for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowLeft')
    assert.ok((await advance(0.9)).front < 0)
    await tap('正面', '後ろ')
    const front = await advance(0.95)
    assert.ok(front.front > 0.87)
    await page.keyboard.press('b')
    await advance(0.92)
    await tap('全身', '顔')
    const returnedAngle = await advance(0.88)
    assert.ok(onscreen(returnedAngle.feet))
    assert.ok(
      Math.abs(returnedAngle.front - front.front) < 0.002,
      'return to the chosen angle',
    )
    await tap('顔', '全身')
    assert.ok(!onscreen((await advance(0.88)).feet))

    const cdp = await page.context().newCDPSession(page)
    const finger = (type, x) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: x ? [{ x, y: 363, id: 1 }] : [],
      })
    await finger('touchStart', 326)
    for (const x of [290, 248, 205, 164, 124, 94, 84]) {
      await finger('touchMove', x)
      await page.evaluate(() => new Promise(requestAnimationFrame))
    }
    await finger('touchEnd')
    assert.ok((await advance(0.26)).front < -0.4, 'drag around the model')
    await tap('正面', '後ろ')
    assert.ok((await advance(0.86)).front > 0.8)
    await tap('後ろ', '正面')
    assert.ok((await advance(0.86, 'back')).front < -0.8)
    await page.touchscreen.tap(204, 335)
    await element.locator('button').first().waitFor({ state: 'hidden' })
    await page.touchscreen.tap(204, 335)
    await tap('正面', '後ろ')
    await tap('手元')
    await advance(1)
    await tap('歩く')
    assert.ok(!(await action('手元').isVisible()))
    const walk = await advance(1)
    assert.ok(onscreen(walk.feet) && moved(full, walk) > 0.95)
    await tap('走る')
    const run = await advance(1, 'run')
    assert.ok(moved(walk, run) > 1.8 * moved(full, walk))
    await page.keyboard.press('y')
    const stride = await advance(0.24, null, false)
    assert.ok(moved(run, stride) > 0.51)
    await page.keyboard.press('y')
    const turned = await advance(3.16)
    assert.ok(
      Math.cos(turned.direction - run.direction) < -0.9,
      'turn at the end of the lane',
    )
    await tap('立つ')
    const stop = await advance(0.5)
    assert.ok(moved(stop, await advance(0.5)) < 0.01)
    await page.setViewportSize({ width: phone.height, height: phone.width })
    await page.waitForFunction(
      () =>
        innerWidth > innerHeight &&
        document.querySelector('body>canvas').clientWidth === innerWidth,
    )
    const wide = await advance(0.2, 'landscape')
    assert.ok(onscreen(wide.feet) && wide.aspect > 1)
    await page.setViewportSize(phone)
    await page.waitForFunction(() => innerWidth < innerHeight)
    const still = await advance(0.4)
    for (const age of [77, 17]) {
      await tap(age + '歳')
      assert.equal(await action('手元').isVisible(), age === 17)
      const pose = await advance(
        0.5,
        age === 77 ? 'older' : 'again',
        age === 17,
      )
      assert.deepEqual(pose.p, still.p)
      assert.ok(onscreen(pose.feet))
      assert.ok(
        pose.lens.every((n, i) => Math.abs(n - still.lens[i]) < 1e-4),
        'same lens and angle',
      )
    }
    await action('本編へ').tap()
    await element.waitFor({ state: 'detached' })
    await returned()
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: '十七歳のハル', exact: true }).tap()
    await element.waitFor()
    await advance(0)
    await page.keyboard.press('Escape')
    await returned()
    for (const [view, angle] of [
      ['side', Math.PI / 2],
      ['diagonal', Math.PI / 4],
    ]) {
      await page.evaluate((name) => game.view(name), view)
      const pose = await advance(0, view)
      assert.ok(onscreen(pose.feet) && Math.abs(pose.bearing - angle) < 1e-5)
      await tap('手元')
      await advance(0.93)
      await tap('全身', '顔')
      const back = await advance(1)
      assert.ok(onscreen(back.feet) && Math.abs(back.bearing - angle) < 0.002)
      await action('本編へ').tap()
      await returned()
    }
    console.log(
      'Haru at seventeen: touch, portrait, full length, turning, running and return passed',
    )
  },
)
