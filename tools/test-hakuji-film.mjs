// Exercise even the short losing branch that is skipped in the controls test.
// Use a small drawing buffer and real WebGL programs. The village shots use
// the game camera and its two actors without loading the whole OSM map.
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { mkdir, writeFile, access } from 'node:fs/promises'
import assert from 'node:assert/strict'
const shots = process.env.SHOTS
if (shots) await mkdir(shots, { recursive: true })
const vite = await createServer({
  cacheDir: 'node_modules/.vite-film',
  server: { host: '127.0.0.1', port: 0, hmr: false },
})
await vite.listen()
const errors = []
let browser
try {
  const executablePath =
    process.env.CHROMIUM ||
    (await access('/usr/bin/chromium').then(
      () => '/usr/bin/chromium',
      () => undefined,
    ))
  browser = await chromium.launch({
    executablePath,
    args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
  })
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } })
  page.on('pageerror', (e) => errors.push(e.stack))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 500))
  })
  await page.route('**/index.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><html lang="ja"><meta charset="UTF-8"></html>',
    }),
  )
  await page.goto(vite.resolvedUrls.local[0] + 'index.html')
  const count = await page.evaluate(async (save) => {
    const { prepareValley } = await import('/hakuji/arena.js')
    const valley = await prepareValley(() => null)
    const { createReel, reels, frames } = await import('/hakuji/shots.js')
    const { scene, camera, T, renderer } = await import('/engine.js')
    const host = document.createElement('section')
    document.body.append(host)
    const hero = { g: new T.Group() }
    scene.add(hero.g, new T.AmbientLight(0xffffff, 1.7))
    const before = scene.children.length
    const oldFov = camera.fov
    const fx = { ambience() {} }
    const crew = [
      '千里眼のフミ',
      '鋼の源',
      '紅蓮の清',
      '水門の番人サヨ',
      '白磁の鬼姫ハル',
    ]
    const { createCrewFilm } = await import('/hakuji/crewFilm.js')
    const { portraitsReady } = await import('/heads.js')
    const session = { crew: createCrewFilm({ name: 'team', valley }) }
    await portraitsReady()
    const { scene: deck, camera: lens } = session.crew
    const members = ['fumi', 'gen', 'kiyoshi', 'sayo']
    // Both establishing angles must show the entire crew. Test the widest
    // and narrowest screens with a real lens before the reel borrows the set.
    const aspects = [390 / 844, 1, 4 / 3, 16 / 9, 844 / 390]
    for (const aspect of aspects) {
      lens.aspect = aspect
      for (const t of [0.02, 1.96, 3.68, 3.71, 5, 6.71]) {
        session.crew.frame(31, t, frames[31][0], 0)
        lens.updateMatrixWorld()
        const faces = members.map((name) => {
          const p = deck
            .getObjectByName('bridge-' + name)
            .getWorldPosition(new T.Vector3())
            .project(lens)
          if (
            Math.abs(p.x) > 0.94 ||
            Math.abs(p.y) > 0.78 ||
            p.z > 1 ||
            p.z < -1
          )
            throw Error(
              'Cropped ' +
                name +
                ' at ' +
                aspect +
                ' / ' +
                t +
                ' ' +
                p.toArray(),
            )
          return p
        })
        for (const [i, p] of faces.entries()) {
          for (const q of faces.slice(i + 1)) {
            if (Math.hypot(aspect * (p.x - q.x), p.y - q.y) < 0.09)
              throw Error('Overlapping operators at ' + aspect + ' / ' + t)
          }
        }
      }
    }
    const bridge = deck.getObjectByName('白磁・中央指揮所')
    const map = bridge.getObjectByName('作戦地図')
    const panels = ['作戦指揮', '機体整備', '耐熱装甲', '施設管制'].map(
      (post, index) => {
        const glass = bridge.getObjectByName('空中表示・' + post)
        if (
          !glass.material.transparent ||
          glass.material.depthWrite ||
          glass.material.side !== T.DoubleSide
        )
          throw Error('Opaque projection at ' + post)
        const pos = glass.getWorldPosition(new T.Vector3())
        const actor = bridge.getObjectByName('bridge-' + members[index])
        const eye = actor.getWorldPosition(new T.Vector3())
        if (pos.z <= eye.z || pos.distanceTo(eye) > 1.4)
          throw Error('Misplaced projection at ' + post)
        return glass
      },
    )
    const projections = panels.map(
      (glass) => glass.material.uniforms.screen.value,
    )
    if (new Set(projections).size !== 4) throw Error('Missing console readouts')
    const accent = bridge.getObjectByName('指揮所・操作灯')
    const sources = panels.map((panel) =>
      panel.parent.parent.getObjectByProperty('isPointLight', true),
    )
    if (
      !bridge.getObjectByName('特防隊・銘板') ||
      !frames[32][1].includes('特防隊') ||
      bridge.getObjectsByProperty('isPointLight', true).length !== 5 ||
      new Set(sources).size !== 4
    )
      throw Error('Missing K-SDF plaque, call sign or desk lights')
    const { deckPower, dispatch } = await import('/hakuji/bridge.js')
    for (const [index, at] of deckPower.entries()) {
      const lamp = sources[index]
      const screen = panels[index].material.uniforms.power
      session.crew.frame(31, at - 0.01, frames[31][0])
      const dark = lamp.intensity
      if (screen.value) throw Error('Projection lit before switch ' + index)
      session.crew.frame(31, at + 0.25, frames[31][0])
      const face = bridge.getObjectByName('bridge-' + members[index])
      const eye = face.getWorldPosition(new T.Vector3())
      const distance = lamp.getWorldPosition(new T.Vector3()).distanceTo(eye)
      if (
        !screen.value ||
        lamp.intensity < dark * 3 ||
        distance >= lamp.distance
      )
        throw Error('No display light reaches ' + members[index])
    }
    session.crew.frame(31, 6.71, frames[31][0])
    // Check the views from the seats, independently of the movie camera.
    // A front display can still be obscured by a rack or Sayo's beacon.
    const scopes = ['源側レーダー', '清側レーダー', '指揮席レーダー'].map(
      (name) => bridge.getObjectByName(name),
    )
    bridge.updateMatrixWorld(true)
    const ray = new T.Raycaster()
    const eye = new T.Vector3(),
      target = new T.Vector3()
    for (const role of members) {
      bridge.getObjectByName('bridge-' + role).getWorldPosition(eye)
      for (const screen of [map, ...scopes]) {
        if (screen === scopes[2] && role !== 'fumi') continue
        if (screen !== map && screen.material.map !== scopes[0].material.map)
          throw Error('Independent radar feed on ' + screen.name)
        const { width, height } = screen.geometry.parameters
        for (const x of [-0.44, 0, 0.44])
          for (const y of [-0.44, 0, 0.44]) {
            screen.localToWorld(target.set(x * width, y * height, 0))
            if (target.z <= eye.z) throw Error('Display behind ' + role)
            ray.near = 0.157 // outside the actor's own head and headset
            ray.far = eye.distanceTo(target) - 0.004
            ray.set(eye, target.sub(eye).normalize())
            if (ray.intersectObject(bridge, true).length)
              throw Error(
                role + ' cannot see ' + screen.name + ' at ' + x + ', ' + y,
              )
          }
      }
    }
    for (const [name, n, t, index] of [
      ['源の操作卓', 33, 0.71, 0],
      ['清の操作卓', 34, 0.94, 1],
      ['源の操作卓', 38, dispatch.key, 0],
    ]) {
      session.crew.frame(n, t, frames[n][0], 0)
      const pad = bridge.getObjectByName(name)
      const post = pad.parent.parent
      const side = index ? 1 : -1
      const direction = post.getWorldDirection(new T.Vector3())
      if (side * direction.x < 0.4 || direction.z < 0.75)
        throw Error('Console should face outwards: ' + name)
      const finger = post.getObjectsByProperty('name', 'contact')[index]
      const key = pad.getObjectByName('点検キー')
      key.localToWorld(target.set(0, 0, 0.0245))
      if (finger.getWorldPosition(eye).distanceTo(target) > 0.003)
        throw Error('Missed console key at ' + name)
      if (accent.position.distanceTo(target) > 0.1 || accent.intensity < 0.05)
        throw Error('No key light on finger at ' + name)
    }
    session.crew.frame(34, 0.94, frames[34][0])
    const checkVersion = projections.map((texture) => texture.version)
    session.crew.frame(35, 1.6, frames[35][0], 0)
    if (
      projections[2].version === checkVersion[2] ||
      projections[3].version === checkVersion[3]
    )
      throw Error('Frozen equipment or launch projection')
    // Sayo waits with both hands on the lever through the team introduction.
    // Check the actual release in the later reel, and that jumping directly
    // to launch clearance leaves the lever engaged.
    const handle = bridge.getObjectByName('第一水田・開放レバー')
    const standby = handle.rotation.x
    if (standby < 0.43) throw Error('Hatch opened during system checks')
    for (const [n, at, index] of [
      [38, dispatch.unlocked, 1],
      [39, dispatch.detent, 3],
      [40, dispatch.cleared, 0],
    ]) {
      session.crew.frame(n, at - 0.02, frames[n][0])
      const version = projections[index].version
      session.crew.frame(n, at + 0.02, frames[n][0])
      if (projections[index].version === version)
        throw Error('Missing launch confirmation on cut ' + n)
      if (n !== 38 && handle.rotation.x > -0.4)
        throw Error('Hatch lever did not engage on cut ' + n)
    }
    session.crew.frame(39, dispatch.pull, frames[39][0])
    if (handle.rotation.x !== standby) throw Error('Early hatch release')
    session.crew.frame(40, 0, frames[40][0])
    if (handle.rotation.x > -0.4) throw Error('Hatch closed on skip')
    const opened = projections[3].version
    session.crew.frame(35, 1.01, 2, 0, 4.97)
    if (handle.rotation.x !== standby || projections[3].version === opened)
      throw Error('Hatch control still open during support fire')
    session.crew.frame(33, 1.6, 3, 0, 26)
    const ok = projections[1].version
    const green = sources[1].color.clone()
    session.crew.frame(33, 1.6, 3, 0, 29)
    if (
      ok === projections[1].version ||
      green.g <= green.r ||
      sources[1].color.r <= sources[1].color.g
    )
      throw Error('No cannon failure indication')
    // In the support cutaways keep each face and its status readout in shot
    // throughout the camera move, including the warning on Gen's console.
    for (const aspect of aspects) {
      lens.aspect = aspect
      for (const [i, panel] of panels.entries()) {
        const actor = bridge.getObjectByName('bridge-' + members[i])
        const { width, height } = panel.geometry.parameters
        for (const t of [0, 1.5, 3]) {
          session.crew.frame(32 + i, t, 3, 0, 29)
          lens.updateMatrixWorld()
          const points = [actor.getWorldPosition(new T.Vector3())]
          for (const x of [-0.45, 0.45])
            for (const y of [-0.26, 0.45])
              points.push(
                panel.localToWorld(new T.Vector3(x * width, y * height, 0)),
              )
          for (const p of points) {
            p.project(lens)
            if (
              Math.abs(p.x) > 0.98 ||
              Math.abs(p.y) > 0.98 ||
              Math.abs(p.z) > 1
            )
              throw Error(
                'Cropped support shot ' +
                  members[i] +
                  ' at ' +
                  aspect +
                  ' / ' +
                  t +
                  ' ' +
                  p.toArray(),
              )
          }
        }
      }
    }
    const live = map.material.map
    window.closeBridge = () => {
      session.crew.dispose()
      for (const image of valley.values()) image.dispose()
      if (deck.children.length) throw Error('Leaked bridge')
    }
    let set, end
    const hits = []
    const render = () => renderer.render(scene, camera)
    window.draw = (name, n) => {
      const portrait = n % 2 === 0
      // Exercise each orientation independently of the physical monitor.
      renderer.setPixelRatio(save ? 0.79 : 0.34)
      renderer.setSize(portrait ? 325 : 640, portrait ? 645 : 360)
      if (!set) {
        end = false
        set = createReel({
          host,
          valley,
          name,
          session: name === 'news' ? undefined : session,
          hero,
          camera,
          render,
          renderer,
          fx,
          sfx(key) {
            if (key === 'omen' || key === 'beasttitle') hits.push(key)
          },
          finish() {
            end = true
          },
        })
      }
      if (
        host.querySelector('img') ||
        Number(host.firstElementChild?.dataset.cut) !== n
      )
        throw Error('Wrong cut ' + n)
      let calls = 0
      let pixels
      for (const dt of [0.19, 0.97, frames[n][0] - 1.23]) {
        set.update(dt)
        const giant = host.querySelector('.hj-giant:not([hidden])')
        if (Boolean(giant) !== (n === 7 && dt <= 0.97))
          throw Error('Premiere timing on ' + n)
        if (
          giant &&
          (giant.textContent.trim().replace(/\s/g, '') !==
            '星喰らいの彗星獣ヨイバミ' ||
            giant.style.getPropertyValue('--strike') !==
              (dt === 0.19 ? '0' : '1'))
        )
          throw Error('Monster introduction')
        if (
          n === 7 &&
          hits.join() !== (dt === 0.19 ? 'omen' : 'omen,beasttitle')
        )
          throw Error('Repeated title or missing cue')
        const title = host.querySelector('.hj-id:not([hidden])')
        const onAir = name === 'team' && n >= 32 && n <= 36 && dt === 0.97
        if (Boolean(title) !== onAir) throw Error('Crew ID timing ' + n)
        if (
          title &&
          (title.querySelector('b').textContent !== crew[n - 32] ||
            !crew[n - 32].endsWith(frames[n][1].split('「')[0]) ||
            !title.querySelector('span + b') ||
            !title.querySelector('span').textContent ||
            /NaN|Infinity/.test(title.querySelector('path').getAttribute('d')))
        )
          throw Error('Crew ID ' + n)
        const lens = set.camera ?? camera
        if (set.scene) renderer.render(set.scene, lens)
        if ((n >= 31 && n <= 35) || (n >= 38 && n <= 40) || n === 81) {
          if (
            set.scene !== deck ||
            bridge.parent !== deck ||
            !bridge.visible ||
            map.material.map !== live
          )
            throw Error('Lost shared bridge at ' + n)
          if (n === 31 || n === 81) {
            const g = live.image.getContext('2d')
            // The gold star replaces a patch of blue map at the start.
            // Sample clear space for the mode and the star for the ident.
            const [r, , b] = g.getImageData(245, 105, 1, 1).data
            if (r > b !== (n === 81)) throw Error('Wrong map mode at ' + n)
            if (n === 31) {
              const [r, gStar, b] = g.getImageData(303, 105, 1, 1).data
              if ((r > 200 && gStar > b) !== dt <= 0.97)
                throw Error('Wrong timing for K-SDF crest')
            }
          }
        }
        if (n === 36 && bridge.visible) throw Error('Bridge inside cockpit')
        if (
          !lens.matrixWorld.elements.every(Number.isFinite) ||
          !lens.projectionMatrix.elements.every(Number.isFinite)
        )
          throw Error('Camera ' + n)
        calls = renderer.info.render.calls
        if (calls < 1) throw Error('Blank cut ' + n)
        if (dt === 0.97 && save)
          pixels = renderer.domElement
            .toDataURL('image/jpeg', 0.84)
            .split(',')[1]
      }
      if (Number(host.firstElementChild.dataset.cut) !== n)
        throw Error('Premature transition on cut ' + n)
      const sub = host.querySelector('.hj-sub')
      if (!sub.hidden && Number(sub.style.opacity) > 0)
        throw Error('No hold after subtitle ' + n)
      set.next()
      if (host.querySelector('.hj-id:not([hidden])'))
        throw Error('Crew ID after cut ' + n)
      if (end) {
        set.dispose()
        set = null
        if (
          !hero.g.visible ||
          host.childElementCount ||
          scene.children.length !== before ||
          camera.fov !== oldFov
        )
          throw Error('Leaked stage ' + name)
      }
      return { pixels, calls }
    }
    return reels
  }, !!shots)
  const ids = new Set()
  for (const [name, cuts] of Object.entries(count)) {
    for (const n of cuts) {
      ids.add(n)
      await page.setViewportSize(
        n % 2 === 0 ? { width: 325, height: 645 } : { width: 640, height: 360 },
      )
      const { pixels, calls } = await page.evaluate(
        ([name, n]) => window.draw(name, n),
        [name, n],
      )
      if (shots)
        await writeFile(
          shots + '/cut-' + n + '.jpg',
          Buffer.from(pixels, 'base64'),
        )
      console.log(name, n, calls)
      assert.deepEqual(errors, [])
    }
  }
  await page.evaluate(() => window.closeBridge())
  assert.equal(ids.size, 44)
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await vite.close()
}
