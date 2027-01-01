// Run the actual game with a repeatable clock. Only the seed and the
// animation loop change. No teleportation, free items or quest flags.
import assert from 'node:assert/strict'
import { playTest } from './game-test.mjs'

const harness = `
 get ready(){return loading.ready},renderer,
 async enterNight(){release();await beginNight();survival.update(.025)},
`
function transform(code, id) {
  if (id.endsWith('/dead/episode.js'))
    return code.replace(
      /g\.update\s*=\s*update\b/,
      'g.update=update;window.night=g',
    )
  if (id.endsWith('/dead/ledger.js'))
    return code.replace('Math.random()', '0.41')
}

await playTest(
  {
    name: 'night',
    harness,
    transform,
    touch: true,
    viewport: { width: 390, height: 786 },
  },
  async ({ page, shot }) => {
    await page.waitForFunction(() => game.ready)
    const home = () =>
      page.evaluate(() => [
        game.player.x,
        game.player.z,
        game.save.money,
        game.save.step,
        game.save.minute,
      ])
    const before = await home()
    await page.evaluate(() => game.enterNight())
    const state = () =>
      page.evaluate(() => ({
        panel: night.panel,
        film: night.movieName,
        health: night.s.hp,
        zone: night.s.zone,
        flags: night.s.flags,
        wave: night.s.wave,
        saved: night.s.rescued,
        mode: night.s.mode,
        kills: night.s.kills,
        left: night.s.enemies.filter((a) => a.hp > 0).length,
        result: document.querySelector('.dn-sheet h2')?.textContent,
      }))
    const tap = async (k) => page.locator('[data-ui="' + k + '"]').tap()
    async function frame(file, seconds = 0) {
      const err = await page.evaluate((seconds) => {
        act.step(seconds)
        night.update(0.025)
        return game.renderer.getContext().getError()
      }, seconds)
      assert.equal(err, 0, file)
      await shot(file, false)
    }
    await prep(page)
    await frame('night-title')
    assert.equal((await state()).panel, 'title')
    await tap('new:story')
    assert.equal((await state()).film, 'intro')
    await frame('night-chimes', 8.6)
    await frame('night-festival', 3.86)
    await frame('night-news', 4.2)
    await tap('skip')
    await tap('close')
    await frame('night-home')
    await page.locator('[data-play="pause"].dn-pause').tap()
    await tap('fps')
    assert.match(await page.locator('[data-ui="fps"]').textContent(), /オン/)
    await tap('fps')
    await tap('close')
    await page.locator('[data-play="map"].dn-radar').tap()
    assert.equal((await state()).panel, 'map')
    await frame('night-map')
    await page.keyboard.press('Escape')
    await page.locator('.dn-controls [data-play="use"]').tap()
    assert.equal(await page.evaluate(() => night.s.weapon), 'broom')
    await page.evaluate(() => {
      act.press('KeyS', 2.25)
      act.step(0.4)
      act.press('KeyE')
      act.press('KeyB')
      act.click('board')
      act.press('KeyB')
      act.click('rest:660')
    })
    await frame('night-knock', 10.86)
    await page.evaluate(() => act.step(1.45))
    assert.equal((await state()).panel, 'trap')
    await page.evaluate(() => {
      night.save()
      night.start('title')
    })
    await tap('continue')
    assert.equal((await state()).panel, 'trap')
    await tap('trap:hide')
    assert.equal((await state()).flags.atDoor, false)
    await page.evaluate(() => {
      act.press('KeyB')
      act.click('rest:660')
      act.step(6.72)
    })
    await frame('night-window', 0.87)
    await page.evaluate(() => act.press('KeyQ', 10.48))
    assert.ok((await state()).kills >= 3)
    await page.evaluate(() => {
      act.press('KeyB')
      act.click('rest:660')
      act.step(1.47)
      act.press('KeyB')
      act.click('rest:660')
      act.step(1)
      act.press('KeyB')
      act.click('board')
      act.item('broom')
      act.key('KeyQ')
      act.press('KeyW', 1.585)
      act.key('KeyQ', false)
      act.press('KeyG')
      act.step(2.1)
    })
    await frame('night-dawn')
    assert.ok(await page.evaluate(() => night.canTravel()))
    await page.evaluate(() => {
      act.go('gate')
      act.press('KeyE')
      if (night.panel === 'meet') act.click('order:cop-evacuate')
      if (night.panel === 'note') act.click('back')
      if (!night.movieName) act.press('KeyE')
      if (night.panel === 'note') {
        act.click('back')
        act.press('KeyE')
      }
    })
    assert.equal((await state()).film, 'evac')
    await frame('night-evac', 1.62)
    await frame('night-leave', 2.15)
    await frame('night-box', 7.22)
    await frame('night-group', 5.92)
    assert.equal((await state()).panel, 'end')
    assert.deepEqual((await state()).saved, ['cop'])
    assert.equal((await state()).result, '夜明けの救出')
    await tap('again')
    await tap('close')
    await page.evaluate(() => {
      act.press('KeyE')
      act.step(3.2)
      act.goMeet('fair', 'chinatsu')
      act.place('fair')
      act.press('KeyE')
      act.click('back')
      act.fight(9)
      act.goMeet('steps', 'kiyo')
      act.goMeet('park', 'minato')
      act.goMeet('wheel', 'fumi')
      act.item('hammer')
      act.goMeet('lane', 'gen')
      act.goMeet('hut', 'shu')
      act.item('rifle')
      act.goMeet('gate', 'cop')
      act.place('gate')
      act.press('KeyE')
      act.click('back')
      act.read('memorial')
      act.read('barn')
      act.press('KeyJ')
      act.click('open:puzzle')
      act.click('match:0')
      if (!document.querySelector('.dn-warning') || night.s.flags.map)
        throw Error('A wrong skyline unlocked the falls')
      act.click('match:1')
      act.click('back')
      act.read('shrine')
    })
    assert.equal((await state()).saved.length, 7)
    assert.ok((await state()).flags.shrine)
    await frame('night-shrine')
    await page.evaluate(() => {
      if (night.s.hp < 99) act.press('KeyH')
      if (night.s.poison > 0) {
        act.press('KeyI')
        act.click('use:serum')
      }
      act.go('falls')
      act.place('falls')
      act.press('KeyE')
      act.click('enter')
      act.item('shotgun')
      act.press('KeyW', 4.4)
      act.press('KeyX')
      act.face()
      act.press('KeyQ', 0.68)
      act.press('KeyX')
      act.follow(-2.25, 27, 1.29)
      act.press('KeyE')
      act.click('back')
      act.item('rifle')
      act.follow(0.1, 26, 0.87)
      act.place('wall')
    })
    assert.equal((await state()).film, 'warden')
    await frame('night-keeper', 4.71)
    await page.evaluate(() => {
      act.step(7.48)
      act.press('Escape')
    })
    const saved = await page.evaluate(() => [
      night.s.time,
      night.s.enemies.map((a) => a.hp),
      night.p.x,
      night.p.z,
    ])
    await tap('save')
    await tap('continue')
    assert.equal((await state()).zone, 'kiln')
    assert.deepEqual(
      await page.evaluate(() => [
        night.s.time,
        night.s.enemies.map((a) => a.hp),
        night.p.x,
        night.p.z,
      ]),
      saved,
    )
    await page.evaluate(() => {
      act.follow(0, -6.25, 0.46, true)
      act.press('KeyE')
      act.press('KeyX')
      act.face('keeper')
    })
    await frame('night-seal')
    await page.evaluate(() => act.fight(4.31))
    assert.ok((await state()).flags.keeper)
    await page.evaluate(() => {
      if (night.aim) act.press('KeyX')
      act.step(0.84)
      night.look(-night.yaw, -night.pitch)
      for (let i = 0; i < 3; i++) act.press('KeyE', 0.5)
      act.step(6)
      act.click('back')
      act.press('KeyE')
      act.click('reply:3')
      act.press('KeyE')
      act.click('reply:2')
      act.follow(4.55, -7.05, 1.04)
      act.press('KeyE')
      act.follow(0.03, -7, 0.3)
      act.step(4.2)
      act.use(0, -14.3)
    })
    assert.equal((await state()).film, 'spirits')
    await page.setViewportSize({ width: 896, height: 414 })
    await frame('night-voices', 4.53)
    await frame('night-memorial', 8.2)
    await frame('night-summer', 7.82)
    assert.equal((await state()).result, '十七の風鈴')
    console.log(
      'Two survivor routes, both puzzles and boss resume passed',
      await state(),
    )

    await page.evaluate(() => {
      act.click('title')
      act.click('open:modes')
      act.click('new:custom')
      act.click('option:infection')
      act.click('option:rate')
      act.click('option:pressure')
      act.click('begin:custom')
      act.press('Enter')
      act.click('close')
    })
    assert.deepEqual(
      await page.evaluate(() => [
        night.s.infection,
        night.s.rate,
        night.s.pressure,
      ]),
      [false, 1, 1.65],
    )
    await page.evaluate(() => {
      act.go('lane')
      act.ride('truck')
    })
    assert.equal(await page.evaluate(() => night.s.riding), 'truck')
    await frame('night-truck')
    await page.evaluate(() => {
      act.out()
      act.press('Escape')
      act.click('save')
      act.click('open:modes')
      act.click('new:nightmare')
      act.click('begin:nightmare')
      act.press('Enter')
      act.click('close')
      // Observe the fall and its end card separately. Stopping at each
      // transition also ensures the game has not jumped to a menu early.
      for (let k = 0; k < 1200 && !night.movieName; k++) act.step(0.1)
    })
    assert.equal((await state()).film, 'lost')
    await frame('night-fall', 0.45)
    await frame('night-loss', 4)
    assert.equal((await state()).result, '夜に呑まれて')

    await page.evaluate(() => {
      act.click('title')
      act.click('open:modes')
      act.click('new:siege')
      act.click('close')
    })
    await defend(page)
    await frame('night-siege')
    const guarded = await state()
    console.log('Siege', guarded)
    assert.equal(guarded.result, '静かな里')
    assert.equal(guarded.wave, 8)
    assert.equal(guarded.left, 0)
    assert.ok(guarded.kills >= 97)

    await page.evaluate(() => {
      act.click('title')
      act.click('open:modes')
      act.click('new:endless')
      act.click('close')
      act.step(14.4)
    })
    await frame('night-endless')
    const endless = await state()
    assert.equal(endless.mode, 'endless')
    assert.equal(endless.wave, 1)
    assert.ok(endless.left > 0)
    await page.keyboard.press('Escape')
    await tap('save')
    await tap('continue')
    assert.deepEqual(await state(), endless)
    await page.evaluate(() => act.step(0.42))
    await page.keyboard.press('Escape')
    await tap('return')
    assert.deepEqual(await home(), before)
    assert.equal(await page.locator('#dead-night').count(), 0)
    assert.equal(await page.evaluate(() => game.state.mode), '')
    await shot('night-return')
  },
)

async function prep(page) {
  await page.evaluate(() => {
    window.act = {
      step(seconds, paint = false) {
        if (seconds === 0) {
          if (paint) night.update(0.00001)
          return
        }
        while (seconds > 0.0001) {
          night.update(Math.min(0.1, seconds), paint && seconds <= 0.1000001)
          seconds -= 0.1
        }
      },
      key(code, on = true) {
        window.dispatchEvent(
          new KeyboardEvent(on ? 'keydown' : 'keyup', {
            code,
            bubbles: true,
            cancelable: true,
          }),
        )
      },
      press(code, duration = 0.025) {
        this.key(code)
        this.step(duration)
        this.key(code, false)
      },
      click(action) {
        const b = document.querySelector('[data-ui="' + action + '"]')
        if (!b || b.disabled)
          throw Error('unavailable ' + action + ' in ' + night.panel)
        b.click()
      },
      at() {
        return {
          x: +night.p.x.toFixed(3),
          z: +night.p.z.toFixed(3),
          y: +night.p.y.toFixed(3),
          yaw: +night.yaw.toFixed(3),
          panel: night.panel,
          m: night.movieName,
          flags: Object.keys(night.s.flags),
          hp: +night.s.hp.toFixed(1),
          minute: Math.round(night.s.minute),
          p: night.s.poison,
          alive: night.s.enemies.filter((a) => a.hp > 0).length,
          k: night.s.kills,
          near: night.nearest?.d,
          opt: night.campaign.inspect().map((o) => o.text),
        }
      },
      follow(x, z, r = 0.96, run = false) {
        let n = 0,
          t = 0
        this.key('KeyW')
        if (run) this.key('ShiftLeft')
        while (
          Math.hypot(night.p.x - x, night.p.z - z) > r &&
          n++ < 190 &&
          !night.panel &&
          !night.movieName
        ) {
          night.look(Math.atan2(night.p.x - x, night.p.z - z) - night.yaw, 0)
          this.step(0.1)
          t += 0.1
        }
        this.key('KeyW', false)
        this.key('ShiftLeft', false)
        this.step(0.08)
        return n < 190
      },
      go(id) {
        if (!night.canTravel()) this.fight()
        this.press('KeyM')
        this.click('pin:' + id)
        this.click('travel:' + id)
        this.step(0.02)
      },
      goMeet(id, person) {
        this.go(id)
        const n = night.s.crew.find((a) => a.id === person)
        this.follow(n.x, n.z, 1.35)
        this.press('KeyE')
        if (night.panel === 'meet') {
          this.click('order:' + person + '-follow')
          if (night.panel === 'note') this.click('back')
        }
        return this.at()
      },
      use(x, z) {
        this.follow(x, z, 1.2)
        this.press('KeyE')
        return this.at()
      },
      item(id) {
        this.press('KeyI')
        this.click('select:' + id)
        this.click('equip:' + id)
      },
      target(x, z, h) {
        const p = night.p
        night.look(
          Math.atan2(p.x - x, p.z - z) - night.yaw,
          Math.atan2(p.y + 1.41 - h, Math.hypot(p.x - x, p.z - z)) -
            night.pitch,
        )
      },
      face(id) {
        const p = night.p,
          d = (a) => Math.hypot(p.x - a.x, p.z - a.z)
        const a = night.s.enemies
          .filter((a) => a.hp > 0 && (!id || a.type === id))
          .sort((a, b) => d(a) - d(b))[0]
        if (!a) return
        this.target(
          a.x,
          a.z,
          a.y +
            (a.type === 'keeper' ? 2.236 : a.type === 'crawler' ? 0.46 : 1.467),
        )
        return d(a)
      },
      fight(sec = 12) {
        this.key('KeyQ')
        for (let i = 0; i < sec * 10 && !night.panel && !night.movieName; i++) {
          this.face()
          this.step(0.1)
          if (night.canTravel() && night.s.zone !== 'kiln') break
        }
        this.key('KeyQ', false)
      },
      place(id) {
        const n = night.sites[id]
        return this.follow(n.x, n.z, 1.25)
      },
      read(id) {
        this.go(id)
        this.place(id)
        this.press('KeyE')
        if (night.panel === 'note') this.click('back')
        return this.at()
      },
      ride(id) {
        const v = night.s.cars.find((a) => a.id === id)
        this.follow(v.x, v.z, id === 'bike' ? 1.83 : 2.82)
        for (
          let i = 0;
          i < 8 && !night.s.riding && night.campaign.inspect().length;
          i++
        ) {
          this.press('KeyE')
          if (night.panel === 'meet') this.press('Escape')
          if (night.panel === 'note') this.press('Escape')
        }
        if (!night.s.riding) return this.at()
        this.press('KeyQ')
        this.press('KeyW', 1.06)
        return [night.s.riding, night.transport.speed, night.p.x, night.p.z]
      },
      out() {
        this.press('Space', 1.12)
        if (night.s.riding) this.press('KeyE')
        this.step(0.17)
        return night.s.riding
      },
    }
  })
}

async function defend(page) {
  await page.evaluate(async () => {
    const { unobstructed } = await import('/dead/horde.js'),
      { barrierAt } = await import('/dead/places.js')
    const { dist, mutants } = await import('/dead/records.js')
    const defend = (maxSecs = 85, maxWave = 8) => {
      const { s, p, combat } = night,
        hist = []
      let t = 0
      const log = (name = '') =>
        hist.push([
          name,
          Math.floor(s.time),
          s.wave,
          s.kills,
          s.wear.shotgun + s.pack.shells,
          s.wear.rifle + s.pack.rounds,
          Math.round(s.hp),
          s.barricades.at(-1)?.hp,
          night.panel,
          night.movieName,
        ])
      while (
        !night.panel &&
        !night.movieName &&
        t < maxSecs &&
        s.wave <= maxWave
      ) {
        if (s.hp < 61 && s.pack.kit) act.press('KeyH')
        if (s.poison > 57 && s.pack.serum) {
          act.press('KeyI')
          act.click('use:serum')
        }
        if (!s.activeWave && s.mode === 'purge') break
        if (!s.activeWave) {
          log('interval')
          for (
            let i = 0;
            i < 16 && night.campaign.inspect()[0]?.text === '物資を拾う';
            i++
          )
            act.press('KeyE')
          const wall = barrierAt(s, night.inside)
          if (night.inside && s.pack.wood && (!wall || wall.hp < 85)) {
            if (wall) {
              act.press('KeyB')
              act.click('board')
            }
            act.press('KeyB')
            act.click('board')
          }
          if (night.panel) break
          if (s.wave >= maxWave) break
          if (s.weapon !== 'shotgun' && s.pack.shells) act.item('shotgun')
          act.press('KeyR')
          act.step(Math.max(0.1, s.waveAt - s.time + 0.1))
          t += 12
          continue
        }
        const near = s.enemies
          .filter(
            (a) =>
              a.hp > 0 &&
              dist(p, a) < 22 &&
              unobstructed(s, p, a, 1.08, barrierAt(s, night.inside)),
          )
          .sort((a, b) => dist(p, a) - dist(p, b))[0]
        if (near && combat.reload < 0 && !combat.swinging) {
          if (
            (!s.wear[s.weapon] &&
              !s.pack[s.weapon === 'shotgun' ? 'shells' : 'rounds']) ||
            !['shotgun', 'rifle'].includes(s.weapon)
          ) {
            if (s.wear.rifle + s.pack.rounds > 0) act.item('rifle')
            else if (s.wear.shotgun + s.pack.shells > 0) act.item('shotgun')
            else if (s.wear.cane) act.item('cane')
          }
          if (!night.aim && ['shotgun', 'rifle'].includes(s.weapon))
            act.press('KeyX')
          act.target(
            near.x,
            near.z,
            near.y +
              (near.type === 'crawler' ? 0.46 : 1.49 * mutants[near.type][6]),
          )
          if (dist(p, near) < 7 || s.weapon === 'rifle') act.press('KeyQ')
        } else if (!near && !combat.swinging && !s.wear[s.weapon])
          act.press('KeyR')
        act.step(0.137)
        t += 0.137
      }
      log('final')
      return {
        hist,
        live: s.enemies
          .filter((a) => a.hp > 0)
          .slice(0, 9)
          .map((a) => [
            a.type,
            Math.round(dist(p, a) * 10) / 10,
            Math.round(a.x),
            Math.round(a.z),
            a.phase,
            a.wave,
          ]),
      }
    }
    const report = defend(490, 8)
    if (!night.s.flags.secure) throw Error(JSON.stringify(report))
  })
}
