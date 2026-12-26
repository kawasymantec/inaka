import { chime, drawBell } from './bellsStrings.js'
import { porcelain } from './bellsPorcelain.js'
import { evening } from './bellsVillage.js'
import { oval, line, serif, sans, sheet } from './bellsInk.js'
import { challenge } from './bellsChallenge.js'

let art
function setup() {
  const scene = evening()
  const view = sheet(400, 320, 1)
  view.drawImage(scene, 0, 0, 400, 320)
  const reflected = view.getImageData(0, 0, 400, 320).data
  return { scene, bells: porcelain(reflected).map(chime) }
}

const replayX = 574
const footerY = 650
const ink = '#181621'
const gold = '#ffda83'
const pale = '#fffaed'
function footer(g, game, practice) {
  const { phase, round, cursor, points } = game
  g.textBaseline = 'middle'
  g.textAlign = 'center'
  function label(text, x, y, size, color = pale, font = sans) {
    g.fillStyle = color
    g.font = 'bold ' + size + 'px ' + font
    g.fillText(text, x, y)
  }
  if (phase === 'idle') {
    line(g, 'M39 661 H761', '#e1bc825c', 1.2)
    label('タップして始める', 400, 704, 36, '#ffefc5', serif)
    label('第３問・第５問は最後の音から', 400, 757, 28)
    return
  }
  const watching = phase === 'example' || phase === 'prepare'
  const answering = phase === 'answer'
  const result = !watching && !answering
  const notes = watching ? game.notes : game.answer
  const color = round.reverse ? '#fca576' : gold
  if (answering) {
    // The halfway notch is the edge of the quick-answer window.
    const fraction = game.left / round.seconds
    g.fillStyle = '#332f3c'
    g.fillRect(28, 654, 744, 10)
    g.fillStyle = game.quick ? gold : fraction < 0.2 ? '#fd8062' : '#b6c9ca'
    g.fillRect(28, 654, 744 * fraction, 10)
    if (!game.repeated) line(g, 'M400 650 V669', '#fffbeb', 4)
    label(game.order, 98, 704, 40, color, serif)
    label((Math.ceil(game.left * 10) / 10).toFixed(1) + '秒', 98, 755, 32)
  } else {
    line(g, 'M28 659 H772', '#e7ca925c', 2)
    label(game.order, 98, 704, 36, color, serif)
    label(result ? '正しい順' : 'お手本', 98, 755, 29)
  }

  // When answering, the first slot is always the first tap. On a reverse
  // round the reveal at the end also reads in the required input order.
  const step = Math.min(89, 385 / notes.length)
  for (let i = 0; i < notes.length; i++) {
    const x = 375 + step * (i - (notes.length - 1) * 0.5),
      y = 728
    const lit =
      watching && i === cursor - 1 && game.time - game.struck[notes[i]] < 0.68
    const seen = result || lit || (i < cursor && (answering || practice))
    const next = answering && i === cursor
    const missed = result && i === cursor
    const rim = missed
      ? '#ff9068'
      : lit || next
        ? gold
        : i < cursor
          ? '#a6dfd0'
          : '#c5b697'
    oval(g, x, y, 33, 33, rim)
    oval(g, x, y, 29, 29, seen ? rim : ink)
    if (seen) label(notes[i] + 1, x, y + 2, 47, ink, 'Georgia,serif')
    else if (next || i < cursor) oval(g, x, y, 6, 6, rim)
  }
  if (watching) {
    label(round.count + '音', 678, 704, 33, gold)
    label(round.reverse ? '最後から' : '最初から', 678, 755, 29)
  } else if (result) {
    label(
      points ? '正解' : 'おさらい',
      678,
      704,
      35,
      points ? gold : '#ff9d7e',
      serif,
    )
    label(points ? '＋' + points + '点' : '０点', 678, 755, 31)
  } else {
    g.beginPath()
    g.roundRect(585, 682, 184, 95, 14)
    g.fillStyle = game.replay ? '#fff0c9' : '#2e2c37'
    g.fill()
    const text = game.replay ? '#392116' : '#beb6b4'
    label('聞き直す', 677, 711, 33, text)
    label(
      practice ? '何度でも' : game.replay ? '残り１回' : '使用済み',
      677,
      752,
      25,
      text,
    )
  }
}

export function create(options) {
  const { ctx: g, finish, practice } = options
  const { scene, bells } = (art ??= setup())
  const game = challenge(options)
  let hover = -1
  function point(x, y) {
    return x >= 0 && x <= 800 && y >= 0 && y < footerY
      ? Math.min(3, Math.floor(x / 200))
      : -1
  }
  function down(x, y) {
    if (x < 0 || x > 800 || y < 0 || y > 800) return
    if (game.phase === 'idle') return game.strike(0)
    if (y >= footerY) {
      if (x >= replayX) game.listenAgain()
    } else game.strike(point(x, y))
  }
  function move(x, y) {
    hover = point(x, y)
  }
  function up() {
    hover = -1
  }
  function key(code) {
    if (code === 'KeyR') {
      game.listenAgain()
      return true
    }
    const match = /^(?:Digit|Numpad)([1-4])$/.exec(code)
    if (!match) return false
    game.strike(Number(match[1]) - 1)
    return true
  }
  function draw(dt) {
    if (game.phase === 'done') return
    game.advance(dt)
    g.save()
    g.drawImage(scene, 0, 0, 800, 800)
    for (const b of bells)
      drawBell(
        g,
        b,
        game.time,
        game.struck[b.id],
        game.phase === 'answer' && hover === b.id,
      )
    footer(g, game, practice)
    g.restore()
    if (game.phase === 'done') finish(game.score)
  }
  return { draw, down, move, up, cancel: up, key }
}
