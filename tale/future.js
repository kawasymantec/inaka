import { createApparatus } from './futureScene.js'
import { createFutureRules, distance, futureSites } from './futureRules.js'
import './future.css'
export { futureSites }
const titles = ['風のない二音', '七宝つなぎ', '麻の葉', '唐草と櫛目']
function caption() {
  const panel = document.createElement('div')
  panel.id = 'future'
  panel.hidden = true
  panel.innerHTML =
    '<div><b></b><em></em></div><span aria-live="polite"></span>'
  document.getElementById('hud').append(panel)
  const title = panel.querySelector('b'),
    record = panel.querySelector('em'),
    text = panel.querySelector('span')
  const set = (el, label) => {
    if (el.textContent !== label) el.textContent = label
  }
  return {
    hide() {
      panel.hidden = true
    },
    show(game, stage, close) {
      panel.hidden = false
      const next = stage + (game.solved ? 1 : 0)
      const name = next === 4 ? '十年後の夏' : titles[stage]
      set(title, name)
      set(
        record,
        next < 2
          ? ''
          : next === 2
            ? '203 ―'
            : stage === 3 && game.ready && !game.solved
              ? '音　' + game.count + ' / 2'
              : '2036　夏',
      )
      set(text, game.label)
      panel.classList.toggle('future-aligned', game.aligned && !game.solved)
      panel.classList.toggle('future-near', close)
    },
  }
}

export function createFuture({ sound, advance }) {
  let view,
    panel,
    voice = false
  const game = createFutureRules((next) => {
    silence()
    advance(next)
  })
  function silence() {
    if (!voice) return
    voice = false
    sound.silence?.()
    document.removeEventListener('visibilitychange', silence)
    window.removeEventListener('pagehide', silence)
  }
  function effects() {
    for (const cue of game.cues) {
      if (sound.muted) continue
      if (cue === 'whisper') {
        voice = true
        document.addEventListener('visibilitychange', silence)
        window.addEventListener('pagehide', silence)
        sound.whisper?.('ハル、先に行っとき')
      } else if (cue === 'chime')
        sound.chime(0.59, game.time % 2 > 0.9 ? 0.168 : -0.181)
      else sound.hit(875, 0.172, 0.122)
    }
    game.cues.length = 0
  }
  return {
    update(player, yaw, t, index, active) {
      const site = futureSites[index]
      const d = site ? distance(player, site) : Infinity
      const run = active && d < 34 && !document.hidden
      if (voice && (!run || sound.muted || index !== 3)) silence()
      game.update(player, yaw, t, index, run)
      if (d >= 34) {
        view?.hide()
        panel?.hide()
        return
      }
      view ??= createApparatus()
      panel ??= caption()
      view.update(game, index)
      if (run && d < 12.8) panel.show(game, index, d < 6.2)
      else panel.hide()
      if (run) effects()
    },
    get action() {
      return game.action
    },
    interact() {
      const done = game.interact()
      if (done) effects()
      return done
    },
  }
}
