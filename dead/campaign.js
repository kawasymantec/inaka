import {
  gear,
  toss,
  heading,
  dist,
  vehicles,
  saved,
  solved,
  allSaved,
  villagers,
  nightStory,
  records,
  episodes,
  clues,
  dawn,
  pos,
} from './records.js'
import {
  advanceTime,
  ending,
  take,
  getSupply,
  journey,
  random,
} from './ledger.js'
import {
  shuttle,
  doorOf,
  barrierAt,
  offset,
  nearPoint,
  blocked,
  parking,
  above,
  evidence,
  currentSite,
  interior,
} from './places.js'
import { monster, phase, unobstructed } from './horde.js'
import { kilnSites } from './kilnSpace.js'
import { spot, floor } from '../haruHome/plot.js'
const { min, max, abs, PI } = Math

export function campaign(g) {
  const { s, p, sites, sound, horde, allies, transport } = g
  let watch = 0,
    tick = 0,
    lastBell = -1,
    storm = 0,
    nearby = 0,
    warning = 0
  const dark = () => s.zone === 'kiln'
  const goal = () => {
    if (s.mode === 'siege')
      return [
        '守り抜け　第' + (s.activeWave ? s.wave : s.wave + 1) + ' / 8 波',
        s.activeWave
          ? '群れの残り ' +
            s.enemies.filter((a) => a.wave && a.hp > 0).length +
            '体'
          : '補給を取り、戸口を固める　あと' +
            max(0, Math.ceil(s.waveAt - s.time)) +
            '秒',
      ]
    if (s.mode === 'endless')
      return [
        '明けない夜　第' + (s.activeWave ? s.wave : s.wave + 1) + '波',
        '生存中　' +
          Math.floor(s.time / 60) +
          '分 ' +
          Math.floor(s.time % 60) +
          '秒',
      ]
    if (s.mode === 'purge')
      return [
        '百鬼夜行　' + s.cleared.length + ' / 5',
        s.activeWave
          ? '群れの残り ' +
            s.enemies.filter((a) => a.wave && a.hp > 0).length +
            '体'
          : (sites[s.target]?.name || '次の地区') + 'へ',
      ]
    if (dark()) {
      if (s.door >= 0.83) return ['開いた石戸', '奥の十七人に会いに行く']
      if (s.flags.turning) return ['石戸を開いている', '少し離れて待つ']
      if (s.flags.answered) return ['石戸を上げる', '右手の巻き上げ機を使う']
      if (s.flags.broken) return ['壁の中の声', '最後の合図に二つ返す']
      if (s.flags.keeper)
        return ['命令を断ち切る', '石壁の封印を砕く　残り' + s.seal + '回']
      if (s.fight) return ['窯守を止める', '壁の前で二つ返し、怯んだ隙を狙う']
      if (!s.flags.desk) return ['裏窯を進む', '左手の作業台を調べる']
      return ['十七人の声', '地下の石壁に近づく']
    }
    if (s.flags.broken)
      return ['届かなかった合図', '二段滝の奥へ戻り、石戸を開ける']
    if (s.cooldowns.leave > s.time)
      return [
        '群れをかわす',
        '近道を使えるまで あと' + Math.ceil(s.cooldowns.leave - s.time) + '秒',
      ]
    if (s.minute >= dawn) return ['救援車が到着', '関所跡から 06:00 までに脱出']
    if (s.minute >= 1740) return ['夜明けまであと少し', '05:30 に関所跡へ']
    if (s.flags.shrine && s.flags.map)
      return ['秘窯の真実', '二段滝の裏を調べる']
    if (s.flags.map) return ['僧の書付', '岳神社で石壁の合図を調べる']
    if (solved(s)) return ['三本の青い線', '手帳で風鈴の下絵を重ねる']
    if (
      !s.flags.supplies &&
      s.time < 70 &&
      !s.riding &&
      dist(p, sites.home) < 16
    )
      return ['まずは身を守る', '光る箱から道具を拾う']
    return [
      '05:30　関所跡で脱出',
      '救助 ' +
        s.rescued.length +
        '/7　 手掛かり ' +
        clues.filter((k) => s.flags[k]).length +
        '/5',
    ]
  }
  function guide(force = false) {
    if (!nightStory(s)) return
    if (dark()) {
      s.target =
        s.door > 0.83
          ? 'ashes'
          : s.flags.answered
            ? 'winch'
            : s.flags.desk
              ? 'wall'
              : 'desk'
    } else {
      let target = 'gate'
      if (s.minute < 1740 || s.flags.broken) {
        if (s.flags.map) target = s.flags.shrine ? 'falls' : 'shrine'
        else if (!s.flags.chime) target = 'fair'
        else if (!s.flags.kiyo) target = 'steps'
        else target = ['memorial', 'ledger', 'barn'].find((k) => !s.flags[k])
        target = evidence[target] || target || 'gate'
      }
      if (force || s.target === 'home' || !sites[s.target]) s.target = target
    }
  }
  function read(id) {
    if (!s.read.includes(id)) s.read.push(id)
    s.flags[id] = true
    guide(true)
    if (id === 'chime') {
      s.cooldowns.leave = s.time + 7
      sound.play('bell')
      s.pack.bell += 2
      horde.noise(p, 33)
      horde.add(4, p, 'walker', 6, 10)
      if (s.hard) horde.add(1, p, 'runner', 5, 8)
      g.notice('風鈴が鳴った　音に寄ってくる！', 4.2)
    }
    if (id === 'barn') {
      horde.add(s.hard ? 3 : 2, p, 'runner', 8, 14)
      s.cooldowns.leave = s.time + 6
      sound.play('runner')
      g.notice('納屋の陰で、走る足音がする', 3.97)
    }
    if (id === 'desk') s.target = 'wall'
    g.show('note', { id, fresh: true })
    g.save()
  }
  function useKit(id) {
    const msg = take(s, id)
    if (msg) {
      g.notice(msg)
      sound.pulse(721, 0.24, 0.12, 971)
      return true
    }
    g.notice(s.pack[id] ? '今は必要ない' : '持っていない')
    return false
  }
  function pickup(d) {
    const found = []
    let weapon = ''
    for (const [id, n] of Object.entries(d.goods)) {
      const k = s.hard ? Math.max(1, Math.floor(n / 2)) : n
      const fresh = gear[id] && !(id in s.wear) && !toss.includes(id)
      found.push(getSupply(s, id, k))
      if (fresh) weapon = id
    }
    if (weapon) g.combat.equip(weapon)
    s.drops.splice(s.drops.indexOf(d), 1)
    g.notice(found.join('　'), 3.75)
    sound.play('chip', 0.59, 0, 1.24)
    if (!s.flags.supplies) {
      s.flags.supplies = true
      guide()
    }
  }
  function formWall() {
    const f = interior(p)
    if (!f || dark() || !g.canBoard(f))
      return g.notice('家か窯元の入口付近で使える')
    const wall = barrierAt(s, f)
    if (wall) {
      const recover = wall.hp > 0.45 * wall.max
      wall.hp = 0
      if (recover) s.pack.wood++
      sound.play('crush', 0.77)
      g.notice(recover ? '板を外した　板材を１枚回収' : '傷んだ板を外した')
      return
    }
    if (!s.pack.wood) return g.notice('板材がない')
    const q = nearPoint(
      { x: f.x - f.s * 1.58, z: f.z - f.c * 1.58 },
      (q) => !blocked(s, q.x, q.z, 0.317) && interior(q) === f,
      0,
      2,
    )
    if (!q) return g.notice('戸口から少し離れて試そう')
    s.pack.wood--
    Object.assign(p, q)
    s.barricades = s.barricades.filter((a) => a.hp > 0)
    const hp = saved(s, 'gen') ? 338 : 169
    s.barricades.push({ ...doorOf(f), hp, max: hp })
    sound.knocks(true)
    g.notice('戸を塞いだ　待機中も板は壊される', 3.6)
    g.yaw = Math.atan2(f.s, f.c) + PI
    g.save()
  }
  function trap() {
    const f = interior(p)
    if (!f || dark() || s.flags.knock || s.flags.broken) return false
    const pt = { x: f.x + f.s * 0.81, z: f.z + f.c * 0.81 }
    const q = nearPoint(pt, (q) => !blocked(s, q.x, q.z, 0.27), 0, 1.4) || pt
    const a = monster(s, q, 'chime', 3)
    a.yaw = Math.atan2(-f.s, -f.c)
    phase(a, 'knock', 2.61)
    g.waiting = 0
    s.flags.knock = true
    s.tapper = a.id
    // Reopening Safari while deciding must never silently pick an answer.
    s.flags.atDoor = true
    g.save()
    g.movie('trap', () => g.show('trap'))
    return true
  }
  function chooseTrap(answer) {
    s.flags.atDoor = false
    g.close()
    const a = s.enemies.find((a) => a.id === s.tapper)
    if (answer) {
      sound.knocks(true)
      horde.noise(p, 45)
      horde.add(5, p, 'runner', 7, 12)
      if (a) {
        phase(a, 'howl', 1.21)
        a.hunt = 18
        a.target = pos(p)
      }
      g.say('ハル', 'しもうた……うちが居るって、知らせてしもうた。', 4.65)
    } else {
      if (a) {
        phase(a, 'walk', 5)
        a.target = offset(a, -8)
        a.hunt = 0
        a.sees = false
        a.lured = s.time + 6.2
      }
      g.say('ハル', '足音が遠ざかりよる。……今のは、人やなか。', 4.35)
    }
    g.save()
  }
  function rest(minutes) {
    if (!nightStory(s) || dark() || s.minute >= dawn || s.flags.broken) return
    const f = interior(p)
    if (!f || !barrierAt(s, f)) {
      g.notice('先に板材で戸を塞ごう')
      return
    }
    if (s.cooldowns.leave > s.time) {
      g.close()
      g.notice('襲撃中は待機できない')
      return
    }
    g.close()
    g.waiting = min(
      minutes,
      (minutes === 660 && s.minute < dawn - 30 ? dawn - 30 : dawn) - s.minute,
    )
    g.input.release()
    if (s.minute >= 1440 && !s.flags.knock) trap()
  }
  function signals(before, now) {
    for (const [tm, title, text] of episodes)
      if (before < tm && tm <= now) {
        g.say(title, text, 5.1)
        if (tm === 1170) {
          s.torch = s.light > 1
          sound.pulse(150, 0.66, 0.49)
        }
        if (tm === 1380) {
          sound.play('thunder')
          g.lightning = 0.79
        }
        if (tm === 1440 || tm === 1680) {
          sound.play(tm === 1440 ? 'bell' : 'swarm')
          if (!dark()) {
            horde.add(
              tm === 1440 ? 6 : 10,
              p,
              tm === 1440 ? 'walker' : null,
              14,
              26,
            )
            if (tm === 1440 && interior(p)) trap()
            if (tm === 1680 && barrierAt(s, interior(p))) {
              // A short, playable incursion breaks up fast waiting. The door
              // protects Haru, but she must aim through it or break out.
              g.waiting = 0
              s.cooldowns.leave = s.time + 10
              const f = interior(p)
              const front = { x: f.x + f.s * 3.41, z: f.z + f.c * 3.41 }
              for (let i = 0; i < (s.hard ? 5 : 3); i++) {
                const q = nearPoint(
                  front,
                  (q) => horde.free(q, 0.33) && !interior(q),
                  0,
                  3.2,
                )
                if (!q) continue
                monster(s, q, i === 0 ? 'chime' : 'runner', undefined, true)
              }
              g.notice('戸の前に足音　板の隙間から銃で狙える', 4.69)
            }
          }
        }
        if (tm === 1740 || tm === 1770) {
          if (!dark()) s.target = 'gate'
          if (tm === 1740 && !dark()) {
            s.torch = false
            // The first daylight scatters distant hunters. A nearby one
            // remembers the player until they really lose it or lure it away.
            for (const a of s.enemies)
              if (dist(a, p) > 8) {
                a.hunt = 0
                a.sees = false
                a.route = null
              }
          }
          if (tm === 1740 && saved(s, 'minato') && !dark()) {
            s.spark = offset(sites.gate, -24, 1)
            horde.noise(s.spark, 67, 19)
            s.firework = s.time + 10
            sound.play('shotgun', 0.51)
          }
        }
      }
  }
  function travel(id) {
    if (!sites[id] || !g.canTravel()) return
    const dest = sites[id],
      price = journey(s, p, dest)
    if (price.reason) return
    if (s.riding) {
      const v = transport.current()
      const space = parking(
        v.id,
        offset(dest, -4.1, dest.yaw ?? 0),
        v.yaw,
        s.cars,
        s,
      )
      if (!space) return g.notice('駐車できる場所がない')
      Object.assign(v, space)
      s.pack.fuel -= price.fuel
      transport.stop()
      g.warp(v, v.yaw, 0.254)
    } else {
      // A clear ray at eye height is insufficient around fences, porches and the narrow shrine entrance.
      const clear = (q) =>
        !blocked(s, q.x, q.z, 0.32) &&
        !interior(q) &&
        abs(above(q) - above(dest)) < 1.1
      const lane = (q) => {
        if (!clear(q)) return false
        for (let t = 0.09; t < 1; t += 0.09) {
          if (
            blocked(
              s,
              dest.x + (q.x - dest.x) * t,
              dest.z + (q.z - dest.z) * t,
              0.291,
            )
          )
            return false
        }
        return true
      }
      const landing =
        nearPoint(
          dest,
          lane,
          3.23,
          5,
          id === 'shrine' ? 0 : heading(dest, p),
        ) ||
        nearPoint(dest, lane, 1.38, 3.2, heading(dest, p)) ||
        nearPoint(dest, (q) => !blocked(s, q.x, q.z, 0.35), 1.18, 4.2) ||
        dest
      g.warp(landing, heading(landing, dest), 0.159)
    }
    s.target = id
    g.close()
    s.enemies = s.enemies.filter((a) => dist(a, p) < 55)
    advanceTime(s, price.minutes, signals)
    if (nightStory(s)) horde.add(3, p, 'walker', 8.21, 12.5, false)
    g.notice(
      dest.name +
        'に到着' +
        (nightStory(s) ? '　' + price.minutes + '分経過' : ''),
      2.57,
    )
    g.input.release()
    g.save()
  }
  function goBelow() {
    g.close()
    s.surface = pos(p)
    g.changeZone('kiln')
    g.warp(kilnSites.entry, 0, 0.137)
    s.torch = s.light > 0
    if (!s.flags.keeper && !s.flags.desk)
      monster(s, { x: 0.83, z: 22.39 }, 'crawler', 0)
    guide(true)
    g.save()
    g.say('ハル', '窯の奥から……聞こえる。', 3.6)
  }
  function goBack() {
    g.changeZone('village')
    g.warp(s.surface || sites.falls, 2.1, 0.176)
    guide(true)
    g.save()
  }
  function boss() {
    g.warp({ x: 0, z: 1.3 }, 0.51, 0.089)
    s.enemies = []
    const a = monster(s, kilnSites.keeper, 'keeper', 2, true)
    s.fight = true
    s.flags.met = true
    a.again = s.time + 4.45
    phase(a, 'howl', 1.62)
    s.target = 'wall'
    g.movie('warden', () => {
      g.notice('石壁で二つ返し、窯守の隙を作れ', 4.8)
      g.save()
    })
  }
  function answer() {
    if (
      (!s.flags.broken && (s.cooldowns.wall || 0) > s.time) ||
      s.flags.answered
    )
      return
    sound.knocks(true, true)
    if (s.flags.broken) {
      g.toast = g.knocks = null
      s.flags.answered = true
      s.target = 'winch'
      g.say('壁の奥', '……聞こえとった。外に、誰か居る。', 4.67)
      g.save()
    } else if (s.fight) {
      const a = s.enemies.find((a) => a.type === 'keeper' && a.hp > 0)
      if (!a) return
      g.knocks = g.toast = null
      a.weak = true
      a.weakTime = 6.36
      a.rush = 0
      a.skill = null
      a.again = s.time + 7
      phase(a, 'stun', 6.36)
      g.invulnerable = 1
      s.cooldowns.wall = s.time + 10
      g.say('窯守', '黙れ……！　聞こえぬ、聞こえぬぞ！', 3.65)
    }
  }
  function smash() {
    if (
      s.flags.broken ||
      !s.flags.keeper ||
      s.zone !== 'kiln' ||
      (s.cooldowns.smash || 0) > s.time
    )
      return
    const q = kilnSites.seal
    s.cooldowns.smash = s.time + 0.36
    g.shake = 0.32
    g.sealFlash = 1
    g.fx.spray(q.x, q.y, q.z, 0, 1, 'ember', 18)
    sound.play('crush')
    if (--s.seal > 0) {
      g.notice('封印にひびが入った　残り' + s.seal + '回')
      return
    }
    s.flags.broken = true
    s.read.push('broken')
    s.poison = 0
    for (const a of s.enemies) {
      a.hp = 0
      phase(a, 'fall')
    }
    g.movie('seal', () => {
      g.save()
      g.show('note', { id: 'broken' })
    })
  }
  function winch() {
    if (!s.flags.answered || s.flags.turning) return
    s.flags.turning = true
    s.door = 0.001
    sound.play('creak')
    g.yaw = 0.91
    g.say('ハル', '今、開けるけん。もうちょいだけ待っとって。', 4)
  }
  function reveal() {
    s.flags.released = true
    g.movie('spirits', () => {
      if (allSaved(s)) {
        g.changeZone('village')
        g.warp(sites.shrine, PI, 0.13)
        g.movie('summer', () => g.finish(ending(s)))
      } else g.finish(ending(s))
    })
  }
  function evacuate() {
    s.flags.evacuated = true
    s.crew.forEach((n, i) => {
      if (n.order !== 'help') allies.takeShelter(n, i)
    })
    g.movie('evac', () => g.movie('parcel', () => g.finish(ending(s))))
  }
  function inspect() {
    const options = []
    function option(text, fn, kind = 'use', rank = 0) {
      options.push({ text, fn, kind, rank })
    }
    if (s.riding) {
      option('降りる', transport.leave)
    } else if (dark()) {
      if (dist(p, kilnSites.exit) < 2.73 && !s.fight)
        option('地上へ戻る', goBack)
      if (dist(p, kilnSites.clue) < 2.66 && !s.flags.desk)
        option('陶板を読む', () => read('desk'), 'read', 9)
      if (dist(p, kilnSites.wall) < 3.24) {
        if (!s.flags.desk)
          option('陶板を探す', () => {
            s.target = 'desk'
            g.notice('入口近くの作業台に陶板がある')
          })
        else if (s.flags.keeper && !s.flags.broken)
          option('封印を砕く', smash, 'break', 9)
        else if (s.flags.broken && !s.flags.answered)
          option('壁を叩く', () => g.show('answer'), 'reply', 8)
        else if (s.fight) {
          const t = Math.ceil((s.cooldowns.wall || 0) - s.time)
          option(t > 0 ? 'あと ' + t + ' 秒' : '二つ返す', answer, 'reply', 10)
        }
      }
      if (
        s.flags.answered &&
        !s.flags.turning &&
        dist(p, kilnSites.winch) < 2.55
      )
        option('巻き上げる', winch, 'lift', 10)
      if (s.door >= 0.83 && dist(p, kilnSites.ashes) < 2.45)
        option('声に応える', reveal, 'reply', 10)
    } else {
      if (nightStory(s)) {
        if (
          (dist(p, sites.gate) < 7.2 || dist(p, shuttle) < 3.52) &&
          s.minute >= dawn &&
          !s.flags.broken
        )
          option('救援車に乗る', evacuate, 'van', s.flags.ledger ? 11 : 7)
        for (const n of s.crew) {
          if (n.order !== 'help' || dist(p, n) > 2.67 || !unobstructed(s, p, n))
            continue
          const def = villagers.find((v) => v[0] === n.id)
          option(def[1] + 'を救助', () => allies.join(n.id), 'person', 11)
        }
        for (const [key, id] of Object.entries(evidence)) {
          if (
            !s.flags[key] &&
            dist(p, sites[id]) < 2.74 &&
            unobstructed(s, p, sites[id]) &&
            (key !== 'shrine' || s.flags.map)
          )
            option(
              {
                chime: '風鈴を拾う',
                barn: '日記を読む',
                ledger: '帳面を開く',
                memorial: '墓誌を読む',
                shrine: '書付を読む',
              }[key],
              () => read(key),
              'read',
              9,
            )
        }
        if (dist(p, sites.falls) < 3.77 && s.flags.map)
          option(
            s.flags.shrine ? '裏窯へ' : '滝を調べる',
            () =>
              s.flags.shrine
                ? g.show('kiln')
                : g.notice('岳神社に封印の手掛かりがある'),
            'tunnel',
            10,
          )
      }
      if (s.mode !== 'siege')
        for (const v of s.cars
          .slice()
          .sort((a, b) => dist(p, a) - dist(p, b))) {
          if (dist(p, v) < (v.id === 'bike' ? 2.21 : 3.09))
            option(
              v.hp > 0 ? vehicles[v.id][0] + 'に乗る' : '修理する',
              () => (v.hp > 0 ? transport.enter(v) : g.show('bag')),
              'ride',
              5,
            )
        }
      if (g.inside && g.canBoard(g.inside))
        option(
          barrierAt(s, g.inside) ? '戸口・待機' : '戸を塞ぐ',
          () => g.show('shelter'),
          'home',
          3,
        )
    }
    if (!s.riding) {
      const d = s.drops
        .filter(
          (v) =>
            !!v.below === dark() && dist(v, p) < 2.23 && unobstructed(s, p, v),
        )
        .sort((a, b) => dist(p, a) - dist(p, b))[0]
      if (d) option('物資を拾う', () => pickup(d), 'box', 6)
    }
    return options.sort((a, b) => b.rank - a.rank)
  }
  function action() {
    if (g.waiting > 0) {
      g.waiting = 0
      g.notice('待機をやめた')
      return
    }
    const list = inspect()
    if (!list.length) {
      g.show('map')
      return
    }
    list[0].fn()
  }
  function update(dt) {
    if (g.waiting > 0 && (!g.inside || !barrierAt(s, g.inside) || g.hit > 0.26))
      g.waiting = 0
    const jump = g.waiting > 0 ? min(g.waiting, dt * 41) : 0
    g.waiting = max(0, g.waiting - jump)
    advanceTime(s, jump || dt * s.rate, signals)
    if (g.movieName || g.panel) return
    if (s.minute >= 1380 && s.minute < 1645 && !dark() && !s.flags.broken) {
      if ((storm -= dt) < 0) {
        g.lightning = 0.83
        storm = 14 + random(s) * 27
        sound.play('thunder', 1, 0, 1, 0.92)
      }
    }
    if (dark()) {
      if (
        !s.fight &&
        !s.flags.met &&
        s.flags.desk &&
        dist(p, kilnSites.wall) < 5.88
      ) {
        boss()
        return
      }
      if (s.flags.turning && s.door < 1) {
        s.door = min(1, s.door + dt * 0.235)
        if (s.door > 0.83) s.target = 'ashes'
      }
      if (
        s.flags.desk &&
        !s.flags.answered &&
        dist(p, kilnSites.wall) < 13 &&
        (tick -= dt) <= 0
      ) {
        tick = 13.9
        sound.knocks(false, true)
        g.knock('石壁の奥', 3)
      }
    } else {
      const current = currentSite(p, sites, false)
      if (current.d < 8 && !s.visited.includes(current.site.id))
        s.visited.push(current.site.id)
      if (s.mode === 'siege' && dist(p, sites.home) > 19) {
        if ((warning -= dt) < 0) {
          warning = 2.9
          g.notice('籠城範囲を出た　ハルの家に戻ろう')
        }
        if (dist(p, sites.home) > 23) g.warp(sites.home, spot(0, 0).yaw, 0.24)
      }
      if (
        s.mode === 'story' &&
        s.time > 16 &&
        s.minute < 1170 &&
        !s.flags.hint
      ) {
        s.flags.hint = true
        g.say(
          '防災無線',
          '行き先は地図で選択できます。夜明けまで、できる限り多くの人を保護してください。',
          5,
        )
      }
      if (
        s.minute >= 1560 &&
        s.minute < 1740 &&
        nightStory(s) &&
        !s.flags.knock &&
        g.inside &&
        barrierAt(s, g.inside)
      )
        trap()
    }
    if (
      s.lure &&
      s.lure.until > s.time &&
      s.lure.radius > 40 &&
      s.time > lastBell
    ) {
      lastBell = s.time + 1.75
      sound.play('bell')
    }
    if (s.firework > s.time) {
      const dest = s.spark || offset(sites.gate, -24, 1)
      if ((watch -= dt) < 0) {
        watch = 0.63
        g.fx.spray(
          dest.x,
          above(dest) + 6 + 10 * random(s),
          dest.z,
          0,
          0,
          'fire',
          50,
        )
        sound.play('shotgun', 0.28, 0, 0.84)
      }
    }
    if (s.torch && s.light > 0 && !s.riding) {
      s.light = max(0, s.light - dt * (s.hard ? 0.59 : 0.345))
      if (!s.light) {
        s.torch = false
        g.notice('電池切れ　道具袋を確認')
      }
    }
    if (s.poison > 0 && !s.infection) s.poison = 0
    if (!nightStory(s) && s.poison > 0)
      s.poison = min(100, s.poison + 0.045 * dt)
    const outcome = ending(s)
    if (outcome) g.finish(outcome)
  }
  return {
    goal,
    guide,
    read,
    rest,
    travel,
    chooseTrap,
    useKit,
    formWall,
    goBelow,
    goBack,
    answer,
    smash,
    update,
    inspect,
    action,
    trap,
    evacuate,
  }
}
