import { chime, drawBell } from './bellsStrings.js'
import { porcelain } from './bellsPorcelain.js'
import { evening } from './bellsVillage.js'
import { random, oval, line, serif, sans, sheet } from './bellsInk.js'

let art
function setup() {
  const scene = evening()
  const view = sheet(400, 320, 1)
  view.drawImage(scene, 0, 0, 400, 320)
  const reflected = view.getImageData(0, 0, 400, 320).data
  return { scene, bells: porcelain(reflected).map(chime) }
}

function exercise(rand, level, previous) {
  // Keep consecutive notes distinct for the first three rounds. A longer
  // phrase can repeat one note, with a full visual rest between the strikes.
  const notes = []
  for (let i = 0; i < level + 2; i++) {
    const candidates = [0, 1, 2, 3].filter((n) => {
      if (!i) return previous?.[0] !== n
      if (notes[i - 1] === n) return level >= 3 && i >= 2 && notes[i - 2] !== n
      if (i === 2 && level >= 1) return n !== notes[0]
      return true
    })
    notes.push(candidates[(rand() * candidates.length) | 0])
  }
  return notes
}

function point(x, y) {
  return x >= 0 && x <= 800 && y >= 0 && y <= 800
    ? Math.min(3, Math.floor(x / 200))
    : -1
}
const beat = 0.84
export function create({ ctx: g, sound, status, finish }) {
  const { scene, bells } = (art ??= setup())
  const rand = random(Math.floor(Math.random() * 4294967296))
  let state = 'idle',
    t = 0,
    elapsed = 0,
    level = 0,
    score = 0
  let song = [],
    played = 0,
    correct = false,
    hover = -1,
    wrong = -1
  const struck = [-20, -20, -20, -20]
  function say(hint) {
    status({ stock: '第' + (level + 1) + '問／5', score, hint })
  }
  say('タップか数字キーで始める')
  function phase(next) {
    state = next
    elapsed = 0
  }
  function newRound() {
    phase('prepare')
    played = 0
    wrong = -1
    song = exercise(rand, level, song)
    say('お手本の光と音を覚えよう')
  }
  function ring(id) {
    struck[id] = t
    sound('bell' + (id + 1), 0.9, 1)
  }
  function cue() {
    say('同じ順に鳴らす　' + (played + 1) + '／' + song.length + '音目')
  }
  function select(id) {
    if (state === 'idle') {
      newRound()
      return
    }
    if (state !== 'answer' || id < 0) return
    ring(id)
    correct = id === song[played]
    if (!correct) wrong = played
    played++
    if (correct && played < song.length) {
      cue()
      return
    }
    if (correct) score += 100
    phase('result')
    say(correct ? '正解　＋100点' : '惜しい！　順番を確認しよう')
  }
  function down(x, y) {
    const id = point(x, y)
    if (id !== -1) select(id)
  }
  function move(x, y) {
    hover = point(x, y)
  }
  function up() {
    hover = -1
  }
  function key(code) {
    const match = /^(?:Digit|Numpad)([1-4])$/.exec(code)
    if (!match) return false
    select(Number(match[1]) - 1)
    return true
  }
  function advance(dt) {
    t += dt
    elapsed += dt
    if (state === 'prepare' && elapsed >= 0.69) phase('example')
    if (state === 'example') {
      if (played < song.length && elapsed >= played * beat) {
        ring(song[played++])
        say('お手本　' + played + '／' + song.length + '音目')
      }
      if (elapsed >= song.length * beat + 0.13) {
        phase('answer')
        played = 0
        cue()
      }
    } else if (state === 'result') {
      if (elapsed >= 0.35 && elapsed - dt < 0.35)
        sound(correct ? 'success' : 'miss', 0.37, 1.19)
      if (elapsed >= 1.91) {
        if (level === 4) phase('done')
        else {
          level++
          newRound()
        }
      }
    }
  }

  function footer() {
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    line(g, 'M39 661 H761', '#e1bc825c', 1.2)
    if (state === 'idle') {
      g.font = 'bold 34px ' + serif
      g.fillStyle = '#ffefc5'
      g.fillText('タップして始める', 400, 708)
      g.fillStyle = '#fff8ec'
      g.font = '23px ' + sans
      g.fillText('光った順に、風鈴を鳴らそう', 400, 756)
      return
    }
    const showing = state === 'prepare' || state === 'example'
    const result = state === 'result' || state === 'done'
    const title = showing
      ? 'お手本'
      : !result
        ? 'あなたの番'
        : correct
          ? '正解  ＋100'
          : '正しい順番'
    g.fillStyle = '#f3cd92'
    g.font = 'bold 22px ' + sans
    g.fillText('第 ' + (level + 1) + ' 問　／　5', 146, 700)
    g.fillStyle = '#fffbef'
    g.font = 'bold 35px ' + serif
    g.fillText(title, 146, 748)
    const step = Math.min(90, 452 / song.length)
    const start = 507 - step * (song.length - 1) * 0.5
    for (let i = 0; i < song.length; i++) {
      const x = start + i * step,
        y = 727
      const visible = result || i < played
      const now = showing
        ? i === played - 1 && t - struck[song[i]] < 0.67
        : i === played
      const rim =
        result && i === wrong
          ? '#fd8154'
          : now && !result
            ? '#ffcd59'
            : '#bdab8d'
      oval(g, x, y, 31, 31, rim)
      oval(g, x, y, 28, 28, visible ? rim : '#17151e')
      g.fillStyle = visible ? '#241912' : rim
      if (visible) {
        g.font = 'bold 45px Georgia,serif'
        g.fillText(song[i] + 1, x, y + 2)
      } else if (now) oval(g, x, y, 5, 5, rim)
    }
  }
  function draw(dt) {
    if (state === 'done') return
    advance(dt)
    g.save()
    g.drawImage(scene, 0, 0, 800, 800)
    for (const b of bells)
      drawBell(g, b, t, struck[b.id], state === 'answer' && hover === b.id)
    footer()
    g.restore()
    if (state === 'done') finish(score)
  }
  return { draw, down, move, up, cancel: up, key }
}
