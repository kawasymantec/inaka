import {
  patterns,
  ready,
  study,
  collect,
  advance,
  canSwitchAge,
  looksYoung,
  lockedHour,
  resetEvening,
  chooseRoute,
  hang,
} from './chronicle.js'
import { makeDiary, tales } from './diary.js'
import { ginkgo, votive, createEmas } from './ginkgo.js'
import { createEcho, echoSite } from './echo.js'
import { createHaunt, hauntSites } from './haunt.js'
import { createFuture, futureSites } from './future.js'
import { createFinalBell, bellSite } from './finalBell.js'
import { createTimeSlip } from './timeSlip.js'
import { setSchoolDays } from '../schoolDays.js'
import { barnDoors } from '../farmyards.js'
import { hunter, tracks, huntSite } from '../hunt/site.js'
import { huntGoal } from '../hunt/visit.js'

const huntPath = [hunter, ...tracks, huntSite]
const barn = {
  ...barnDoors[3],
  name: '北の納屋',
  note: '北の納屋で水路の門を調節する',
}
const useSite = (actor, name, note) => ({
  get x() {
    return actor.g.position.x
  },
  get z() {
    return actor.g.position.z
  },
  name,
  note,
})
const recording =
  '「二〇三六年、夏。湊です。音が残っとるのは片方だけです」　……あの子、もうこんな声変わりを。十年先から届いたと？'

// The chapter record is separate from the six original conversation anchors.
// A hunt can be completed before Kiyo gives Haru the sample book.
export function createStory({
  save,
  hero,
  car,
  sound,
  potter,
  widow,
  farmer,
  girl,
  panel,
  close,
  notify,
  persist,
  refresh,
  distance,
  look,
  beginActivity,
  opening,
  finishMovie,
  mayChange,
  dialogue,
}) {
  const s = save.tale,
    player = hero.g.position
  const kiln = useSite(potter, '登り窯の清さん', '登り窯で清と湊の図案を決める')
  const paint = useSite(potter, '清さんの仕事場', '清と湊と風鈴に絵付けをする')
  const grower = useSite(farmer, '梨畑のサヨさん', '北の梨畑で水番の話を聞く')
  const mill = useSite(
    widow,
    '水車小屋のフミさん',
    '水車小屋で対の皿の割印を読む',
  )
  const stage = useSite(girl, 'まつり広場の千夏', '広場の千夏に風鈴を渡す')
  const lastBell = createFinalBell()
  const stands = createEmas()
  const echo = createEcho({
    sound,
    finish: ({ attempts }) => {
      reward(
        '千鳥',
        '三つの音がつながると、水面に白い千鳥が浮かんだ。川底に同じ絵の小さな磁片。' +
          (attempts === 1 ? '一度で覚えられた。' : ''),
      )
    },
  })
  const night = createHaunt({ sound, advance: (n) => move('night', n) })
  const future = createFuture({
    sound,
    advance: (n) => move('time', n === 4 ? 5 : n),
  })
  const slip = createTimeSlip({ hero, car, sound, finish: afterSlip })
  let film = '',
    elapsed = 0,
    skipButton,
    title,
    visible,
    challenge = false
  syncAge()
  if (s.route === 'time' && s.stage < 5) slip.prepare()
  if (lockedHour(s)) save.minute = lockedHour(s)
  function syncAge() {
    const young = looksYoung(s)
    if (!!hero.young === young) return
    setSchoolDays(hero, car, young)
    hero.motion.reset()
  }
  function nextMotif() {
    if (s.focus && !s.motifs.includes(s.focus)) return s.focus
    if (s.motifs.length < 3) return patterns.find((m) => !s.motifs.includes(m))
    return ''
  }
  function target(name) {
    if (!name) {
      if (ready(s)) return stage
      if (s.route === 'night') return hauntSites[s.stage]
      if (s.route === 'time')
        return s.stage === 3 ? mill : futureSites[s.stage === 4 ? 3 : s.stage]
      if (s.route === 'hearth') return paint
      name = nextMotif()
    }
    if (name === '千鳥') return echoSite
    if (name === '楓') return s.east ? votive : ginkgo
    if (name === '山桜') return huntPath[s.hunt.stage]
    if (name === '蓮') return s.north ? barn : grower
    return kiln
  }
  function status() {
    if (save.step !== 5) return
    const to = target(),
      name = nextMotif()
    if (ready(s)) return ['夕暮れの風鈴まつり', stage.note]
    if (s.route) return [tales[s.route][1], to.note]
    if (!name) return ['最後の風鈴', to.note]
    const title =
      s.motifs.length === 3
        ? '四つ目の文様「' + name + '」'
        : '文様を探して　' + s.motifs.length + ' / 3'
    return [title, name === '山桜' ? huntGoal(to) : to.note]
  }
  const book = makeDiary({
    save,
    panel,
    close,
    target,
    follow,
    startOver: restart,
    change: restart,
    startRoute,
    distance,
    opening,
  })
  function notes(message) {
    book.notes(message)
  }
  function resume(clear = true) {
    close()
    refresh(clear)
    persist()
  }
  function follow(name) {
    if (save.step === 5 && name !== null && !s.route) {
      if (!name) {
        s.focus = ''
        s.legacy = false
      } else study(s, name)
    }
    if (echo.active && target() !== echoSite) echo.stop()
    resume()
    if (save.step === 5) notify('手帳に印をつけた　　' + target().name)
    else notify('物語の目的地を案内します')
  }
  function restart() {
    if (!mayChange()) {
      close()
      notify('安全な場所で、歩ける状態にしてから手帳を開こう')
      return
    }
    echo.stop()
    save.step = 5
    resetEvening(s)
    syncAge()
    save.minute = 940
    resume()
    notes(
      s.motifs.length >= 3
        ? '午後の登り窯に、清さんと湊がいる。こんどは、どんな絵を描こうかね。'
        : undefined,
    )
  }
  function begin() {
    notes(
      '「ハルさん、この古い見本帳ば見てくれんね。里のあちこちで見つけた絵たい。三つほど写しがあったら、湊もきっと好きな絵が見つかる」',
    )
  }
  function storyPage(title, body, button, fn = close, late = false) {
    panel('dialogue', title, '<p>' + body + '</p>', [
      [button, fn],
      ...(late ? [['あとで', close]] : []),
    ])
  }
  function reward(name, text) {
    if (!collect(s, name)) return
    sound.chime()
    resume()
    notes(text)
  }
  function huntComplete() {
    if (save.step !== 5 || s.route || !s.hunt.rewarded) return
    if (s.focus === '山桜') s.focus = ''
    resume()
    notes(
      '修一さんが新聞紙に包んでくれたのは、山桜の文様。山で拾った古い磁片だそうだ。',
    )
  }
  // Each activity owns its controls and removes them before returning.
  // A failed lazy import leaves the checkpoint intact.
  async function exercise(load, done, extra = {}) {
    if (challenge) return
    challenge = true
    beginActivity('story-game')
    function leave() {
      if (!challenge) return
      challenge = false
      close()
      refresh(false)
    }
    try {
      const open = await load()
      open({
        ...extra,
        sound,
        close: leave,
        finish: () => {
          if (!challenge) return
          leave()
          done()
        },
      })
    } catch (e) {
      console.error('Story activity could not start', e)
      leave()
      storyPage(
        '遊びを読み込めませんでした',
        '進み具合はそのままです。通信を確かめて、もう一度開いてください。',
        '閉じる',
      )
    }
  }
  function east() {
    look(s.east ? votive : ginkgo)
    exercise(
      () => stands.open,
      () => {
        if (!s.east) {
          s.east = 1
          study(s, '楓')
          resume()
          notify('和紙の絵を手帳に挟んだ　　次は岳神社', 3900)
        } else
          reward(
            '楓',
            '六枚の絵馬に現れた、山と川と窯元の景色。左端に小さな楓。清さんの見本帳とおんなじ絵たい。',
          )
      },
      { stage: s.east },
    )
  }
  function north() {
    if (!s.north) {
      dialogue(farmer)
      storyPage(
        '梨農家のサヨさん',
        'ここらの田は一つの流れから水を引いとる。北の端の納屋に、昔の水番が作った仕掛けがあるとよ。三枚とも水が行き渡ったら、水口ばのぞいてみてん。',
        '納屋の場所を聞く',
        () => {
          s.north = 1
          study(s, '蓮')
          resume()
          notify('北の納屋に印をつけた')
        },
        true,
      )
    } else
      exercise(
        async () => (await import('./irrigate.js')).openIrrigation,
        () =>
          reward(
            '蓮',
            '三枚の田に水を張った。水口のところで拾った蓮の絵は、いまにも花が開きそうやった。',
          ),
      )
  }
  function waterfall() {
    study(s, '千鳥')
    look(echoSite)
    echo.start()
    refresh(true)
    persist()
  }
  function paintBell() {
    exercise(
      async () => (await import('./paint.js')).openPainting,
      () => move('hearth', 1),
      { motif: s.selected, gold: s.selectedGold },
    )
  }
  function turnPlates() {
    dialogue(widow)
    storyPage(
      'フミさん',
      'まさかねえ。けど、その袖。私が縫い直したとこまで一緒。ハル、初めて絵付けした夏のこと、覚えとるね？　うちで預かっとる下絵の皿、二枚並べてみようか。',
      '皿の裏を合わせる',
      () => {
        exercise(
          async () => (await import('./pair.js')).openPair,
          () => move('time', 4),
        )
      },
      true,
    )
  }
  function startRoute(route, name) {
    if (!chooseRoute(s, route, name)) return
    syncAge()
    if (route === 'time') slip.prepare()
    echo.stop()
    if (lockedHour(s)) save.minute = lockedHour(s)
    resume()
    if (route === 'hearth') {
      dialogue(potter)
      storyPage(
        '清さん',
        'ほら、湊。筆を持ってみい。わしが下で風鈴を回すけん、ハルさんと描いてみんね。',
        '三人で絵付けを始める',
        paintBell,
        true,
      )
      sound.line('kiyo-draw', potter.g)
    } else if (route === 'night') {
      storyPage(
        '十九時五十六分　藩窯公園',
        '窯から上がった「' +
          name +
          '」の風鈴を抱えていたら、誰もおらん石畳で、ぺた、ぺた。東屋のほうから、草履の音。',
        '東屋へ向かう',
      )
    } else {
      storyPage(
        '十八時七分　鳴らない風鈴',
        '「ばあちゃん、清じいの倉から、梅の風鈴が二つ出てきた。試しに広場につるしたけど、片方は中の舌がないんだよ。これ、ばあちゃんの名前やろ？」',
        '広場で音を聴く',
      )
    }
  }
  function move(route, index) {
    if (!advance(s, route, index)) return
    persist()
    refresh(true)
    if (route === 'time') {
      if (index === 1 || index === 5) {
        film = 'slip'
        elapsed = 0
        beginActivity('story-movie')
        document.body.classList.add('tale-film')
        slip.start(index === 1)
      } else if (index === 3) {
        storyPage(
          '畦に映った日付',
          recording +
            '　あの梅を描いたフミなら、どっちの音か分かるかもしれん。',
          'フミの待つ水車小屋へ',
        )
      } else if (index === 4) {
        dialogue(widow)
        storyPage(
          'フミさん',
          '「焼いたときに、私の方の舌にひびが入った。ハル、あんたが外したやろ」　……うん。落ちて割れて、あんたが泣くのが怖かった。私のだけ鳴らして、一人で帰った。',
          'あの日の続きを話す',
          () => {
            storyPage(
              '一対の梅',
              '「六十年待たせたねえ」「待っとらんよ。ほら、こないだ清さんに焼いてもろうた。今度こそ一緒に帰ろう」　フミが、新しい白磁の舌を手に握らせてくれた。',
              '左のハル、右のフミ',
            )
          },
        )
      } else notify('七宝に残った声の続きは、田んぼの水面に', 4200)
    } else if (route === 'night' && index === 4) {
      storyPage(
        'ひと足おくれ',
        '「ハル、先に行っとき」　石畳を駆け戻ったけど、振り返ったらもう誰もおらん。足元に、私の前掛けと同じ布の鼻緒。濡れた足跡は、私のかかとで途切れとった。',
        '明かりのある広場へ',
      )
    } else if (route === 'hearth') {
      dialogue(potter)
      storyPage(
        '清さんと湊',
        '「じいちゃん、そこの線、曲がった」「ああ、風が吹いたけんね」「じゃあ、もう一本、風を描いて」　清さんが筆を取り直した。来年の窯の話をしながら。',
        '風鈴を千夏に届ける',
      )
    }
  }
  function afterSlip(young) {
    film = ''
    document.body.classList.remove('tale-film')
    resume()
    if (young) {
      storyPage(
        '十七歳の私',
        '手のしわが消えとる。これ、二年の夏の制服やないの。……橋の上に、さっき聞いた風鈴と同じ、青い輪が浮かんどる。',
        '橋の七宝を調べる',
      )
    } else {
      storyPage(
        '二〇三六年の夏',
        '「ハル、先に行っとき」　あれは十年先の、八十七歳の私の声やった。湊が復元した一音が、丙午の印で六十年前の描き手を呼び戻した。フミの音が欠けとったけん、私だけ。',
        '手のひらを確かめる',
        () => {
          storyPage(
            '二〇二六年の夏',
            '手の甲に、いつものしわが戻っとる。絵付けでついた小さな火傷の痕も。フミと二人、同じ年の夏に帰ってこられた。……よし、あの子の風鈴を飾りに行こう。',
            '千夏のところへ',
          )
        },
      )
    }
  }
  function update(p, yaw, t, active) {
    const ht = s.route === 'night' && s.stage < 4 ? s.stage : -1
    const ft =
      s.route !== 'time' || s.stage === 3 || s.stage === 5
        ? -1
        : s.stage === 4
          ? 3
          : s.stage
    night.update(p, yaw, t, ht, active)
    future.update(p, yaw, t, ft, active)
    echo.update(p, yaw, t, active)
  }
  function offer() {
    if (save.step === 6) {
      if (s.display && distance(bellSite) < 1.64)
        return ['風鈴を見上げる', () => startBell(true)]
      return
    }
    if (save.step !== 5 || ready(s)) return
    if (s.route === 'night') {
      if (night.action) return [night.action, () => night.interact()]
      return
    }
    if (s.route === 'time') {
      if (s.stage === 3) {
        if (distance(mill) < 2.8) return ['フミに割印を見せる', turnPlates]
        return
      }
      if (future.action)
        return [
          future.action,
          () => {
            // Automatic resolution may have changed since route selection.
            if (s.stage === 0 || s.stage === 4) slip.prepare()
            future.interact()
          },
        ]
      return
    }
    if (s.route === 'hearth') {
      if (distance(paint) < 2.9) return ['湊と絵付けをする', paintBell]
      return
    }
    if (s.motifs.length >= 3 && distance(kiln) < 2.9)
      return ['清と湊に図案を見せる', book.design]
    if (s.east < 2 && distance(s.east ? votive : ginkgo) < 2.48)
      return [s.east ? '絵馬を掛け替える' : '版木を写し取る', east]
    if (echo.active) return ['お手本を聴く', () => echo.replay()]
    if (!s.motifs.includes('千鳥') && distance(echoSite) < 4.72)
      return ['滝の音を聴く', waterfall]
    if (s.north === 1 && distance(barn) < 2.42) return ['水路の門を開く', north]
    if (!s.north && nextMotif() === '蓮' && distance(grower) < 2.67)
      return ['サヨに水番の話を聞く', north]
  }
  function startBell(replay = false) {
    film = replay ? 'view' : 'hang'
    elapsed = 0
    beginActivity('story-movie')
    visible = hero.g.visible
    hero.g.visible = false
    document.body.classList.add('tale-film')
    title = document.createElement('div')
    title.id = 'tale-title'
    title.innerHTML =
      '<small>清と湊の風鈴　・　' +
      (s.gold ? '金彩' : '色絵') +
      '</small>' +
      s.display +
      'の風'
    skipButton = document.createElement('button')
    skipButton.id = 'tale-skip'
    skipButton.textContent = replay ? '戻る' : 'スキップ　›'
    skipButton.onclick = skip
    document.body.append(title, skipButton)
    skipButton.focus({ preventScroll: true })
  }
  function skip() {
    if (!film) return
    if (film === 'slip') return slip.skip()
    skipButton.remove()
    title.remove()
    hero.g.visible = visible
    document.body.classList.remove('tale-film')
    const show = film === 'hang'
    film = ''
    close()
    if (show) finishMovie()
    refresh(false)
  }
  function tick(dt) {
    const prev = elapsed
    elapsed += dt
    if (film === 'slip') return
    const view = film === 'view'
    const i = patterns.indexOf(s.display)
    for (const at of view ? [0.56, 4.85] : [3.05, 6.4]) {
      if (prev < at && elapsed >= at) sound.fairSound('bell' + (1 + i), 1.34)
    }
    title.style.opacity = view
      ? 1
      : Math.min(1, elapsed * 2, Math.max(0, (3.35 - elapsed) * 1.4))
    if (elapsed >= 8.1 && !view) skip()
  }
  return {
    begin,
    notes,
    offer,
    update,
    echo,
    huntComplete,
    skip,
    tick,
    status,
    get canSwitchAge() {
      return canSwitchAge(s)
    },
    switchAge() {
      if (!canSwitchAge(s)) return
      s.freeYoung = !s.freeYoung
      syncAge()
      close()
      persist()
      sound.chime()
      notify(hero.young ? 'ハルは17歳の姿になった' : 'ハルは77歳の姿に戻った')
    },
    get ready() {
      return ready(s)
    },
    get timeLocked() {
      return !!lockedHour(s)
    },
    get movie() {
      return !!film
    },
    goal() {
      return save.step === 5 ? target() : undefined
    },
    hang() {
      const first = hang(s)
      syncAge()
      return first
    },
    finale() {
      if (s.display) startBell()
      else finishMovie()
    },
    beforeCamera(t, p, opening) {
      stands.update(p, s.east, t)
      lastBell.update(
        t,
        p,
        !opening && s.display,
        s.gold,
        film === 'hang' ? elapsed : Infinity,
      )
    },
    frame(camera) {
      if (film === 'slip') slip.frame(camera, elapsed)
      else lastBell.frame(camera, film === 'view' ? Infinity : elapsed, player)
      return player
    },
  }
}
