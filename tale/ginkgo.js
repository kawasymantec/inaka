import { createStands } from './ginkgoStand.js'
import { createPuzzle, createRubbing, labels } from './ginkgoRules.js'
import { plaques, proof, shard, stamp } from './ginkgoInk.js'
import { random, grain } from '../fair/bellsInk.js'
import './ginkgo.css'

export { ginkgo, votive } from './ginkgoRules.js'

function desk(root, stage) {
  root.className = 'gv ' + (stage === 0 ? 'gv-rubbing' : 'gv-puzzle')
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-modal', 'true')
  root.tabIndex = -1
  root.setAttribute('aria-labelledby', 'gv-title')
  root.innerHTML = `
    <section class="gv-sheet">
      <div class="gv-header">
        <button data-do="exit"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>中断</button>
        <span>${stage ? '岳神社' : '清正公堂'}　・　夏の絵解き</span>
      </div>
      <div class="gv-title"><h2 id="gv-title">${stage ? '絵馬あわせ' : '木陰の版木'}</h2><span>伊<br>万<br>里</span></div>
      <div class="gv-scene">
        <div class="gv-art">
          <canvas class="gv-proof" width="1080" height="600"></canvas>
          <canvas class="gv-paper" width="1080" height="600"></canvas>
        </div>
        <div class="gv-rail"></div>
        <div class="gv-reward">
          <div class="gv-pouch"><span></span></div>
          <div class="gv-fragment"></div>
        </div>
      </div>
      <div class="gv-text" aria-live="polite"><b></b><span></span></div>
      <div class="gv-actions">
        <button data-do="undo"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 5v7h7M3 12a9 9 0 1 1 3 7"/></svg>戻す</button>
        <button data-do="tip">手助け</button>
        <button data-do="proof">写しを見る</button>
        <button data-do="next"></button>
      </div>
      <small class="gv-keys"></small>
    </section>
  `
  document.body.append(root)
  root.focus({ preventScroll: true })
}

function printSheet(sheet, ink) {
  const c = sheet.getContext('2d')
  c.drawImage(ink, 0, 0)
  stamp(c, '銀杏', 985, 534)
  const edge = c.createLinearGradient(0, 0, 1080, 0)
  edge.addColorStop(0, '#7646225f')
  edge.addColorStop(0.05, '#fffef300')
  edge.addColorStop(0.496, '#78574012')
  edge.addColorStop(0.501, '#5a331e22')
  edge.addColorStop(0.504, '#ffffe968')
  edge.addColorStop(0.948, '#fff9e600')
  edge.addColorStop(1, '#492c1844')
  c.fillStyle = edge
  c.fillRect(0, 0, 1080, 600)
  grain(c, 18)
}

function mountRubbing({ root, at, button, report, sound, on }, ready) {
  const area = at('.gv-art'),
    paper = at('.gv-paper')
  const c = paper.getContext('2d')
  c.fillStyle = '#f2dfb6'
  c.fillRect(0, 0, 1080, 600)
  grain(c, 21)
  c.save()
  c.globalAlpha = 0.069
  c.drawImage(proof(), 0, 0)
  c.restore()
  c.globalCompositeOperation = 'destination-out'
  const rnd = random(7734),
    progress = createRubbing()
  const radius = 106
  const pad = c.createRadialGradient(0, 0, 25, 0, 0, radius)
  pad.addColorStop(0, '#000')
  pad.addColorStop(0.72, '#000e')
  pad.addColorStop(1, '#0000')
  const ink = (x, y) => {
    c.save()
    c.translate(x, y)
    c.fillStyle = pad
    c.fillRect(-radius, -radius, radius * 2, radius * 2)
    for (let i = 0; i < 21; i++) {
      c.fillStyle = '#0007'
      c.fillRect(
        (rnd() - 0.5) * 140,
        (rnd() - 0.5) * 145,
        9 + rnd() * 33,
        1 + rnd() * 6,
      )
    }
    c.restore()
    progress.mark(x / 1080, y / 600, 0.144)
  }
  let pointer,
    last,
    sweep = 0,
    prior = -Infinity,
    complete = false
  area.setAttribute(
    'aria-label',
    '版木をこする。キーボードではスペースで少しずつ写し取る。',
  )
  const instruction = () => {
    const pct = Math.floor(progress.fraction * 100)
    report(
      '和紙をこすって、絵を写そう　' + pct + '％',
      '大銀杏の下に、祭りの版木が置いてある。',
    )
  }
  const rub = (x, y) => {
    if (complete) return
    const dx = x - (last?.x ?? x),
      dy = y - (last?.y ?? y)
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 28))
    for (let i = 0; i < n; i++) ink(x - (dx * i) / n, y - (dy * i) / n)
    last = { x, y }
    const now = performance.now()
    if (now - prior > 96) {
      sound.hit(980 + 350 * rnd(), 0.214, 0.136)
      prior = now
    }
    if (progress.fraction >= 1) {
      complete = true
      root.classList.add('gv-complete')
      sound.fairSound('paper', 0.72)
      report(
        '里の景色が浮かんだ',
        '月の左に燕、橋の向こうに石段。岳神社の祭り用の絵馬を、この写しに合わせよう。',
      )
      ready()
      return
    }
    instruction()
  }
  const trace = (e) => {
    const box = paper.getBoundingClientRect()
    rub(
      Math.max(0, Math.min(1080, ((e.clientX - box.left) * 1080) / box.width)),
      Math.max(0, Math.min(600, ((e.clientY - box.top) * 600) / box.height)),
    )
  }
  on(paper, 'pointerdown', (e) => {
    if (pointer !== undefined || complete || e.button !== 0) return
    e.preventDefault()
    last = null
    pointer = e.pointerId
    paper.setPointerCapture(e.pointerId)
    trace(e)
  })
  on(paper, 'pointermove', (e) => {
    if (pointer === e.pointerId) trace(e)
  })
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    on(paper, type, (e) => {
      if (pointer === e.pointerId) pointer = undefined
    })
  button('undo').hidden = button('tip').hidden = button('proof').hidden = true
  at('.gv-keys').textContent = 'ドラッグで写す　・　スペースで一列ずつ'
  instruction()
  return () => {
    last = null
    const y = 65 + 130 * (sweep % 5)
    for (let x = 26; x <= 1070; x += 26) rub(x, y)
    sweep++
  }
}

function mountPuzzle({ root, at, button, on, report, sound }, ready) {
  const puzzle = createPuzzle(),
    art = plaques(),
    rail = at('.gv-rail')
  const guide = button('proof'),
    tip = button('tip'),
    back = button('undo')
  const cards = []
  let reviewing = false,
    hint = false,
    drag
  const keyHelp = at('.gv-keys')
  keyHelp.textContent = '1〜6 で選択　・　C 写し　・　Z 戻す　・　H 手助け'
  for (let i = 0; i < 6; i++) {
    const tile = document.createElement('button')
    tile.type = 'button'
    tile.className = 'gv-tile'
    tile.innerHTML =
      '<span class="gv-pin"></span><canvas width="396" height="413"></canvas>'
    tile.dataset.place = i
    tile.dataset.key = i + 1
    cards.push(tile)
    rail.append(tile)
  }
  const index = (el) => Number(el?.closest('.gv-tile')?.dataset.place)
  const render = () => {
    root.classList.toggle('gv-review', reviewing)
    guide.textContent = reviewing ? '絵馬に戻る' : '写しを見る'
    guide.setAttribute('aria-pressed', String(reviewing))
    back.disabled = reviewing || !puzzle.moves
    tip.disabled = reviewing
    for (const [i, tile] of cards.entries()) {
      const c = tile.lastElementChild.getContext('2d')
      c.clearRect(0, 0, 396, 413)
      c.drawImage(art[puzzle.pieces[i]], 0, 0)
      tile.setAttribute(
        'aria-label',
        i + 1 + '番の絵馬、' + labels[puzzle.pieces[i]],
      )
      tile.setAttribute('aria-pressed', String(puzzle.selected === i))
      tile.classList.toggle(
        'gv-suggest',
        !!hint && [puzzle.hint?.a, puzzle.hint?.b].includes(i),
      )
    }
    if (puzzle.solved) {
      root.classList.add('gv-complete')
      back.hidden = tip.hidden = guide.hidden = true
      report(
        '六枚がつながった',
        '橋を渡った先に、社へ続く石段が見える。掛け台の裏に小袋があるようだ。',
      )
      sound.fairSound('success', 0.72)
      ready()
    } else if (reviewing)
      report(
        '大銀杏の下でとった写し',
        '上の段に大銀杏と月。下の段で橋と石段、窯元の屋根がつながる。',
      )
    else if (hint)
      report(
        '絵のつながりを見よう',
        puzzle.hint.text + '。縁の光る二枚を選ぶ。',
      )
    else if (puzzle.selected !== -1)
      report(
        '入れ替える相手を選ぼう',
        labels[puzzle.pieces[puzzle.selected]] +
          'の絵馬を選択中。もう一度押すと取り消せる。',
      )
    else
      report(
        '絵馬を二枚ずつ掛け替えよう',
        '二枚を順に選ぶか、別の絵馬まで引いて入れ替える。六枚で一つの景色になる。',
      )
  }
  const choose = (i) => {
    if (reviewing || puzzle.solved || !Number.isInteger(i)) return
    const previous = puzzle.selected
    const moved = puzzle.select(i)
    if (moved) {
      hint = false
      sound.fairSound('hit', 0.47, 0.81 + i * 0.06)
      for (const j of [previous, i])
        cards[j].animate(
          [
            { rotate: '-4deg', translate: '0 -4%' },
            { rotate: '3deg' },
            { rotate: '-1.5deg' },
            { rotate: '0deg' },
          ],
          { duration: 345, easing: 'ease-out' },
        )
    } else sound.hit(580, 0.163, 0.14)
    render()
  }
  on(rail, 'pointerdown', (e) => {
    const i = index(e.target)
    if (e.button !== 0 || drag || !Number.isInteger(i) || puzzle.solved) return
    e.preventDefault()
    rail.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, i, x: e.clientX, y: e.clientY, moved: false }
  })
  const simulate = (e) => {
    if (drag?.id !== e.pointerId) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (!drag.moved && Math.hypot(dx, dy) < 7) return
    drag.moved = true
    const card = cards[drag.i]
    card.classList.add('gv-drag')
    card.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'
    const dest = index(document.elementFromPoint(e.clientX, e.clientY))
    for (const [i, node] of cards.entries())
      node.classList.toggle('gv-over', i === dest && i !== drag.i)
  }
  on(rail, 'pointermove', simulate)
  const end = (e) => {
    if (drag?.id !== e.pointerId) return
    const saved = drag
    drag = undefined
    for (const card of cards) {
      card.classList.remove('gv-drag', 'gv-over')
      card.style.transform = ''
    }
    if (e.type !== 'pointerup') return
    const j = index(document.elementFromPoint(e.clientX, e.clientY))
    if (!saved.moved) choose(saved.i)
    else if (Number.isInteger(j) && j !== saved.i) {
      puzzle.cancel()
      puzzle.select(saved.i)
      choose(j)
    }
  }
  for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture'])
    on(rail, kind, end)
  on(rail, 'click', (e) => {
    if (!e.detail) choose(index(e.target))
  })
  render()
  return (name) => {
    if (puzzle.solved || drag) return
    if (name === 'proof') {
      reviewing = !reviewing
      sound.fairSound('paper', 0.6)
    } else if (!reviewing && name === 'undo') {
      puzzle.undo()
      hint = false
    } else if (!reviewing && name === 'tip') hint = !hint
    else if (!reviewing && name === 'cancel') puzzle.cancel()
    else if (!reviewing && Number.isInteger(name)) {
      choose(name)
      return
    }
    render()
  }
}

export function createEmas() {
  return { update: createStands(), open }
}
function open({ stage, close, finish, sound }) {
  const root = document.createElement('section')
  desk(root, stage)
  const events = new AbortController()
  const on = (node, type, listener) =>
    node.addEventListener(type, listener, { signal: events.signal })
  const at = (sel) => root.querySelector(sel),
    button = (name) => at('[data-do="' + name + '"]')
  const next = button('next')
  next.hidden = true
  let ready = false,
    found = false,
    disposed = false
  const report = (title, body) => {
    at('.gv-text b').textContent = title
    at('.gv-text span').textContent = body
  }
  function dispose() {
    if (disposed) return
    disposed = true
    events.abort()
    root.remove()
  }
  function leave(done) {
    if (disposed) return
    dispose()
    if (done) finish()
    else close()
  }
  const ctx = { root, on, at, button, sound, report }
  function solved() {
    ready = true
    next.hidden = false
    next.textContent = stage ? '小袋を開ける' : '写しをしまう'
    at('.gv-keys').textContent = 'Enter で進む'
    if (document.activeElement?.matches('.gv-tile'))
      next.focus({ preventScroll: true })
  }
  printSheet(at('.gv-proof'), proof())
  const work = stage ? mountPuzzle(ctx, solved) : mountRubbing(ctx, solved)
  const act = (name) => {
    if (name === 'exit') {
      if (root.classList.contains('gv-review')) work('proof')
      else leave(false)
    } else if (name === 'next' && ready) {
      if (stage && !found) {
        found = true
        root.classList.add('gv-found')
        const frag = at('.gv-fragment')
        frag.append(shard())
        sound.fairSound('ceramic', 0.37, 0.95)
        next.textContent = 'かけらを受け取る'
        report(
          '「楓」の染付のかけら',
          '白い磁肌に、藍と朱の楓。包み紙には「絵をつないだ方へ」と書かれている。',
        )
      } else leave(true)
    } else if (!ready && stage) work(name)
    else if (!ready && name === 'rub') work()
  }
  // The first synthetic click after a quick series of rubs is sometimes
  // dropped by the browser. Use the actual release, preserving keyboard
  // and assistive-technology activation on the native buttons.
  let pressed
  on(root, 'pointerdown', (e) => {
    const button = e.target.closest('[data-do]')
    if (!button || button.disabled || e.button || pressed) return
    e.preventDefault()
    button.setPointerCapture(e.pointerId)
    pressed = { id: e.pointerId, button }
  })
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    on(root, type, (e) => {
      if (pressed?.id !== e.pointerId) return
      const { button } = pressed
      pressed = undefined
      if (
        e.type === 'pointerup' &&
        button.contains(document.elementFromPoint(e.clientX, e.clientY)) &&
        !button.disabled &&
        !button.hidden
      )
        act(button.dataset.do)
    })
  on(root, 'click', (event) => {
    const b = event.target.closest('[data-do]')
    if (!event.detail && b && !b.disabled && !b.hidden) act(b.dataset.do)
  })
  on(root, 'contextmenu', (e) => e.preventDefault())
  on(window, 'keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (e.code === 'Tab') {
      const links = [...root.querySelectorAll('button:enabled')].filter(
        (el) => el.getClientRects().length,
      )
      const first = links[0],
        last = links.at(-1)
      if (e.shiftKey && (e.target === first || e.target === root)) {
        e.preventDefault()
        last.focus({ preventScroll: true })
      } else if (!e.shiftKey && e.target === last) {
        e.preventDefault()
        first.focus({ preventScroll: true })
      }
      return
    }
    if (
      (e.code === 'Enter' || e.code === 'Space') &&
      e.target.tagName === 'BUTTON'
    )
      return
    const cmd = {
      Escape: 'exit',
      Enter: 'next',
      Space: 'rub',
      KeyC: 'proof',
      KeyH: 'tip',
      KeyZ: 'undo',
      Backspace: 'cancel',
    }[e.code]
    const digit = /^Digit[1-6]$/.test(e.code)
    if (!cmd && !digit) return
    e.preventDefault()
    if (e.repeat && cmd !== 'rub') return
    act(digit ? Number(e.code.at(-1)) - 1 : cmd)
  })
  return { dispose }
}
