import { residentTalk } from './residents.js'
import { dialogueShot } from './encounters.js'
import { overlaps, collides } from './collision.js'
import './conversations.css'

function greeting(id, save) {
  switch (id) {
    case 0:
      return save.step >= 6
        ? ['gen-last', 'ああ、よか音やねえ。']
        : ['gen', 'おう、ハルさん！　今日も暑かねえ。']
    case 1:
      return ['fumi', 'あら、ハルさん。']
    case 3:
      return ['kiyo', 'ハルさんか。']
    case 4:
      return ['chinatsu', 'ハルばあちゃん、こっち！']
  }
}
export function town({
  residents,
  cyclist,
  weather,
  save,
  hero,
  crowd,
  sound,
  leave,
  panel,
  pose,
  setPin,
  enabled,
  notify,
}) {
  const here = hero.g.position
  const alternate = document.getElementById('chat')
  const title = (i) => residentTalk(i, save, weather)
  let closeBy = []
  // Check the segment between the two faces. A few steps along the street
  // can be the other side of a wall, a parked truck, or a change of floor.
  function check(index) {
    const actor = residents[index]
    if (!actor?.g.visible) return
    const p = actor.g.position
    const dx = p.x - here.x,
      dz = p.z - here.z,
      dy = p.y - here.y
    if (Math.abs(dx) > 2.83 || Math.abs(dz) > 2.83 || Math.abs(dy) > 1.42)
      return
    const d = Math.hypot(dx, dz)
    if (d > 2.83) return
    const truck = crowd.parked()
    for (let a = 0.17; a < d - 0.1; a += 0.17) {
      const x = here.x + (dx * a) / d,
        z = here.z + (dz * a) / d
      if (
        collides(
          x,
          z,
          0.05,
          true,
          here.y + 1.22 + ((dy + (index === 2 ? -0.13 : 0.14)) * a) / d,
        ) ||
        overlaps(x, z, truck, 0.035)
      )
        return
    }
    return { index, d, actor }
  }
  function near() {
    const list = []
    if (enabled()) {
      for (let i = 0; i < residents.length; i++) {
        const candidate = check(i)
        if (candidate) list.push(candidate)
      }
    }
    closeBy = list.sort((a, b) => a.d - b.d)
    return closeBy
  }
  function speak(index, question = -1) {
    const person = check(index)
    if (!person || !enabled()) {
      leave()
      notify('もう少し近づいて声をかけよう')
      return
    }
    const { actor } = person
    if (actor === cyclist) cyclist.greet()
    const info = title(index)
    const subject = info.topics[question]
    const intro = greeting(index, save)
    const place = subject?.place
    let words = subject?.text ?? info.greeting
    const call = !subject && intro
    if (call && !hero.young) {
      if (index === 1) words = words.replace(/^あらハルさん。/, '')
      words =
        call[1] +
        (index === 3 ? words.replace(/^(ああ、)?ハルさんか。?/, '') : words)
    }
    const choices = []
    if (subject) {
      if (place)
        choices.push([
          '地図で見る',
          () => {
            leave()
            setPin(place)
          },
        ])
      choices.push(['ほかの話', () => speak(index)])
    } else {
      info.topics.forEach(({ title }, j) =>
        choices.push([title, () => speak(index, j)]),
      )
      const others = near().filter((a) => a.index !== index)
      if (others.length) choices.push(['隣の人と話す', () => choose(index)])
    }
    choices.push(['じゃあ、また', leave])
    hero.motion.act('talk', actor.g.position)
    pose(actor, dialogueShot(actor, hero, crowd))
    panel(
      'dialogue',
      info.name + (subject ? '<small>' + subject.title + '</small>' : ''),
      '<p>' +
        words +
        '</p>' +
        (place
          ? '<div class="town-site">' +
            place.name +
            '　・　' +
            Math.ceil(Math.hypot(place.x - here.x, place.z - here.z)) +
            ' m</div>'
          : ''),
      choices,
    )
    const ui = document.getElementById('panel')
    ui.classList.add('town-chat')
    ui.dataset.resident = index
    if (call && !hero.young) sound.line(call[0], actor.g)
    else if (index >= 5) sound.speak(actor.g, words, info.voice, index)
  }
  function choose(exclude = -1) {
    const others = near().filter((a) => a.index !== exclude)
    if (!others.length) return leave()
    if (others.length === 1) return speak(others[0].index)
    leave()
    panel('menu neighbours', '誰に話しかける？', '', [
      ...others.map(({ index }) => [title(index).name, () => speak(index)]),
      ['やめる', leave],
    ])
  }
  function chat() {
    if (near().length > 0) choose()
  }
  alternate.onclick = chat
  return {
    chat,
    speak,
    check,
    offer(action, guided) {
      const next = near()[0]
      alternate.hidden = !(next && action && !guided)
      if (!next) return ''
      const id = next.index
      return title(id).name + 'と話す'
    },
  }
}
