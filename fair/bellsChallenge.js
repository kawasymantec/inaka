// A backwards question always starts and ends on different bells, so
// copying the demonstration can't accidentally solve it in forward order.
const rounds = [
  { count: 2, seconds: 5 },
  { count: 3, seconds: 5 },
  { count: 3, seconds: 5, reverse: true },
  { count: 5, seconds: 6 },
  { count: 5, seconds: 6, reverse: true },
]
const beat = 0.84
function exercise(random, { count, reverse }, previous) {
  const notes = []
  for (let i = 0; i < count; i++) {
    const options = [0, 1, 2, 3].filter((n) => {
      if (!i) return previous?.[0] !== n
      if (i === count - 1 && reverse && n === notes[0]) return false
      // Open with distinct cues. In the five-note rounds the same bell
      // can sound twice in a row, with a visible rest between strikes.
      if (i < 3) return !notes.includes(n)
      return notes[i - 1] !== n || notes[i - 2] !== n
    })
    notes.push(options[Math.floor(random() * options.length)])
  }
  return notes
}

export function challenge({
  random = Math.random,
  practice = false,
  status,
  sound,
}) {
  const game = {
    phase: 'idle',
    time: 0,
    elapsed: 0,
    index: 0,
    cursor: 0,
    streak: 0,
    score: 0,
    replay: true,
    struck: [-20, -20, -20, -20],
    get round() {
      return rounds[game.index]
    },
    get order() {
      return game.round.reverse ? '逆順' : '同じ順'
    },
    get left() {
      return Math.max(0, game.round.seconds - game.elapsed)
    },
    get quick() {
      return !game.repeated && game.elapsed <= game.round.seconds / 2
    },
    strike,
    listenAgain,
    advance,
  }
  function say(hint) {
    const progress = '第' + (game.index + 1) + '問／' + rounds.length
    const run = game.streak >= 2 ? '　' + game.streak + '連続' : ''
    status({ stock: progress + run, score: game.score, hint })
  }
  function phase(next) {
    game.phase = next
    game.elapsed = 0
  }
  function prepare(repeated = false) {
    phase('prepare')
    game.cursor = 0
    game.points = 0
    game.repeated = repeated
    if (!repeated) {
      game.notes = exercise(random, game.round, game.notes)
      game.answer = game.round.reverse ? [...game.notes].reverse() : game.notes
    }
    say(
      repeated
        ? 'もう一度、同じお手本を聞こう'
        : game.round.reverse
          ? '逆順　最後の音から答えよう'
          : '同じ順　光と音を覚えよう',
    )
  }
  function ring(id) {
    game.struck[id] = game.time
    sound('bell' + (id + 1), 0.9, 1)
  }
  function cue() {
    const rule = game.round.reverse ? '逆順で鳴らす' : '同じ順に鳴らす'
    say(rule + '　' + (game.cursor + 1) + '／' + game.round.count + '音目')
  }
  function resolve(correct, timeout = false) {
    if (correct) {
      const bonus = game.quick ? 20 : 0
      game.points = 100 + game.streak * 20 + bonus
      game.score += game.points
      game.streak++
      const run = game.streak > 1 ? game.streak + '連続正解' : '正解'
      say(run + (bonus ? '　早押し！' : '') + '　＋' + game.points + '点')
    } else {
      game.streak = 0
      const expected = game.answer[game.cursor] + 1
      const reason = timeout ? '時間切れ' : '惜しい！'
      say(reason + '　' + (game.cursor + 1) + '音目は「' + expected + '」')
    }
    phase('result')
  }
  function strike(id) {
    if (game.phase === 'idle') return prepare()
    if (game.phase !== 'answer') return
    ring(id)
    if (id !== game.answer[game.cursor]) resolve(false)
    else if (++game.cursor === game.answer.length) resolve(true)
    else cue()
  }
  function listenAgain() {
    if (game.phase !== 'answer' || !game.replay) return
    // Protect the streak in exchange for the quick-answer bonus.
    game.replay = practice
    prepare(true)
  }
  function advance(dt) {
    game.time += dt
    game.elapsed += dt
    if (game.phase === 'prepare' && game.elapsed >= 0.69) phase('example')
    if (game.phase === 'example') {
      if (
        game.cursor < game.notes.length &&
        game.elapsed >= game.cursor * beat
      ) {
        ring(game.notes[game.cursor++])
        say(
          'お手本　' +
            game.cursor +
            '／' +
            game.notes.length +
            '音目　' +
            game.order,
        )
      }
      if (game.elapsed >= game.notes.length * beat + 0.13) {
        phase('answer')
        game.cursor = 0
        cue()
      }
    } else if (game.phase === 'answer') {
      if (game.left < 1e-8) resolve(false, true)
    } else if (game.phase === 'result') {
      if (game.elapsed >= 0.35 && game.elapsed - dt < 0.35)
        sound(game.points ? 'success' : 'miss', 0.37, 1.19)
      if (game.elapsed >= 1.91) {
        if (game.index === rounds.length - 1) phase('done')
        else {
          game.index++
          prepare()
        }
      }
    }
  }
  say('タップか数字キーで始める')
  return game
}
