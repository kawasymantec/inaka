import { createHauntRules, distance, hauntSites } from './hauntRules.js'
import { createScene } from './hauntScene.js'
import './haunt.css'
export { hauntSites }
const line = 'ハル、先に行っとき'
const hints = ['東屋の灯', '誰の足音？', '三つの提灯', '青い風鈴']

function caption() {
  const panel = document.createElement('div')
  panel.id = 'haunt'
  panel.innerHTML = '<b></b><span aria-live="polite"></span>'
  panel.hidden = true
  document.getElementById('hud').append(panel)
  return panel
}

export function createHaunt({ sound, advance }) {
  const game = createHauntRules(advance)
  let world,
    subtitle,
    playing = false,
    stage = -1
  function silent() {
    if (!playing) return
    playing = false
    document.removeEventListener('visibilitychange', silent)
    window.removeEventListener('pagehide', silent)
    sound.silence?.()
  }
  function speak() {
    if (sound.muted) return
    playing = true
    document.addEventListener('visibilitychange', silent)
    window.addEventListener('pagehide', silent)
    sound.hit(538, 0.68, 0.076)
    sound.whisper?.(line)
  }
  function hide() {
    world?.hide()
    if (subtitle) subtitle.hidden = true
    silent()
  }
  return {
    update(player, yaw, t, index, active) {
      const site = hauntSites[index]
      const near = site && distance(site, player) < 28
      const run = near && active && !document.hidden
      if (
        playing &&
        (!run ||
          sound.muted ||
          index !== stage ||
          (game.time > 4.44 && index === 1))
      )
        silent()
      stage = index
      game.update(player, yaw, t, index, run)
      if (!near) {
        hide()
        return
      }
      world ??= createScene()
      world.update(game, player, index)
      subtitle ??= caption()
      subtitle.hidden = !run || distance(player, site) > 15
      if (!run) return
      for (const cue of game.cue) {
        const p = cue.point
        const pan =
          ((p.x - player.x) * Math.cos(yaw) -
            (p.z - player.z) * Math.sin(yaw)) /
          Math.max(0.5, distance(player, p))
        if (cue.name === 'step') sound.footfall(false, false, false, pan)
        else sound.chime(0.594, pan)
      }
      const name = hints[index]
      if (subtitle.firstChild.textContent !== name)
        subtitle.firstChild.textContent = name
      if (subtitle.lastChild.textContent !== game.message)
        subtitle.lastChild.textContent = game.message
    },
    get action() {
      return game.action
    },
    interact() {
      const done = game.interact()
      if (done && (stage === 0 || (stage === 3 && game.phase === 4))) {
        // Start inside the user's gesture so Safari can speak on the
        // first visit. Passing 0→1 must not cut the sentence off.
        if (stage === 0) stage = 1
        speak()
      }
      return done
    },
  }
}
