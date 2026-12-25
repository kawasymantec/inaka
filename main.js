import { osm, nearest } from './terrain.js'
import { path, guide } from './routing.js'
import {
  T,
  renderer,
  scene,
  camera,
  ambient,
  sun,
  sky,
  panorama,
  pi,
  ground,
  group,
  place,
  ball,
  box,
  cyl,
  shadow,
  texture,
  bake,
} from './engine.js'
import {
  collides,
  lights,
  bells,
  breakables,
  wheel,
  smoke,
  vendors,
  glow,
  cull,
} from './world.js'
import { person, truck } from './people.js'
const $ = (id) => document.getElementById(id)
const hero = person(84.7, 61),
  car = truck(),
  local = person(85.8, 69.4, 0x827057, 'man')
local.g.rotation.y = 0.2
hero.g.rotation.y = car.rotation.y = -2.72
import { drawMap } from './map.js'
import * as audio from './sound.js'
const { sin, cos, min, max, hypot, abs, round } = Math
const clamp = (v, a, b) => max(a, min(v, b)),
  angle = (x) => Math.atan2(sin(x), cos(x))
const player = hero.g.position,
  vec = new T.Vector3(),
  canvas = renderer.domElement
const saveKey = 'inaka-summer-v1'
let save = { step: 0, money: 3000, minute: 570, extras: [], visited: 0 }
try {
  Object.assign(save, JSON.parse(localStorage.getItem(saveKey)))
} catch {}
function persist() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(save))
  } catch {}
}
const widow = person(30, 197, 0x984443),
  kid = person(89, 207, 0x338991, 'kid'),
  potter = person(6, 234, 0x414d66, 'man'),
  girl = person(54, -9, 0xe35843, 'woman')
kid.g.scale.setScalar(0.79)
widow.g.rotation.y = 1.1
potter.g.rotation.y = pi
girl.g.rotation.y = pi
const police = person(0, 35, 0x4174a4, 'cop')
police.g.visible = false
const people = [local, widow, kid, potter, girl],
  walkers = []
for (let [x, z, range, c] of [
  [78, 39, 5, 0xb44e44],
  [77, 2, 9, 0x345789],
  [69, -59, 5, 0xe6aa32],
  [122, 126, 2, 0x657a43],
  [108, 157, 3, 0x78988f],
  [84, 232, 3, 0x924467],
]) {
  let actor = person(x, z, c, 'man')
  walkers.push({ actor, z, range })
  people.push(actor)
}
function cat(x, z) {
  let a = place(x, z, 2.19)
  shadow(a, 0.98, 0.55)
  ball(a, 0xffefd2, 0, 0.27, 0, 0.21, 0.19, 0.346, true)
  ball(a, 0xc47b36, 0, 0.38, 0.08, 0.188, 0.114, 0.199)
  ball(a, 0xffedc7, 0, 0.434, -0.27, 0.19, 0.18, 0.162, true)
  for (let s of [-1, 1]) {
    cyl(
      a,
      s === 1 ? 0x292729 : 0xc17837,
      0.12 * s,
      0.591,
      -0.27,
      0,
      0.18,
      0.085,
      5,
    )
    ball(a, 0x211f1c, 0.076 * s, 0.454, -0.41, 0.021)
    for (let k of [-1, 1])
      cyl(a, 0xfff4db, 0.101 * s, 0.13, 0.19 * k, 0.059, 0.26)
  }
  cyl(a, 0xc33a1e, 0, 0.316, -0.231, 0.153, 0.061)
  bake(a)
  let tail = group(a, 0, 0.3, 0.21)
  cyl(tail, 0xa35626, 0, 0.211, 0, 0.038, 0.45, 0.049)
  return { a, tail }
}
const tama = cat(13, 258)
const steps = [
  [
    local.g,
    '風鈴まつりの支度',
    '窯元の源さんに話しかける',
    '源さん',
    'ハルさん、今年も世話になるねえ。水車小屋のフミさんが、子どもらの願いごとば短冊にしよると。軽トラで受け取りに行ってくれんね？',
    '任せときんしゃい',
    0,
  ],
  [
    widow.g,
    '川風にのせて',
    '水車小屋で短冊を受け取る',
    'フミさん',
    '短冊はここにあるよ。……あら、１枚足りん。さっき黄色い紙をくわえたタマが橋ば渡っていったとよ。あの子の飼い主、湊くんなら窯元通りにおるよ。',
    '湊くんを探す',
    300,
  ],
  [
    kid.g,
    '夏休みの迷子',
    '窯元通りの湊くんに聞く',
    '湊くん',
    'タマ、風でひらひらするもんが好きやけん。藩窯公園で鈴の音がしたよ。ばあちゃん、この煮干し使って！',
    '煮干しをもらう',
    0,
  ],
  [
    tama.a,
    '猫と黄色い短冊',
    '藩窯公園でタマを見つける',
    '三毛猫のタマ',
    'にゃあ。　煮干しと引き換えに、しわくちゃの短冊が落ちた。「じいちゃんと、もういちど風鈴をつくれますように」……登り窯の清さん、これを見たら何て言うかね。',
    '短冊を拾う',
    200,
  ],
  [
    potter.g,
    'もう一度、ふたりで',
    '登り窯の清さんに届ける',
    '清さん',
    '湊がそんなことを……。手が震えるけん、今年で窯を閉めようと思っとった。絵付けをあの子に頼む手もあるか。ハルさん、この風鈴に短冊ば結んでくれんね。',
    '風鈴を預かる',
    700,
  ],
  [
    girl.g,
    '夕暮れの風鈴まつり',
    '広場で最後の風鈴を飾る',
    '祭り当番の千夏',
    'これで十四個、ぜんぶ揃った！　ほら、清さんと湊くんが並んで歩いてきたよ。ハルばあちゃん、来年もこの音、一緒に聴こうね。',
    '夕暮れまで祭りを楽しむ',
    1500,
  ],
]
const side = [
  [
    72,
    2,
    '回覧板の行方',
    '公民館の回覧板がベンチに置きっぱなし。隣組のポストへ入れておこう。',
    '回覧板を回す',
    250,
  ],
  [
    -211,
    -550,
    '梨のおすそ分け',
    '袋いっぱいの伊万里梨。傷のある分は今夜のコンポートにするけん、選り分けてくれんね？',
    '梨を選り分ける',
    400,
  ],
  [
    150,
    85,
    '夏の草刈り',
    '道ばたの草が伸びて、通学路のカーブミラーが見えん。日が落ちる前に、ひと仕事しよう。',
    '鎌で草を刈る',
    600,
  ],
].map(([x, z, title, body, action, reward]) => {
  let npc = person(x, z, 0x656d46, 'man')
  people.push(npc)
  npc.g.rotation.y = pi
  return { x, z, title, body, action, reward, npc }
})
let driving = false,
  yaw = -2.72,
  pitch = 0.111,
  phase = 0,
  speed = 0,
  lift = 0,
  vertical = 0,
  t = 0,
  heat = 0,
  chase = 0,
  thrown = 0,
  action = null,
  mode = '',
  toastTimer,
  joystick = [0, 0],
  stickId = null,
  drag = null,
  lookTime = 0,
  fireworks = 0
const keys = new Set(),
  particles = [],
  goal = () => (job >= 0 ? delivery[job] : steps[save.step]?.[0].position),
  extras = () => side.filter((e) => !save.extras.includes(e.title))
// Optional hot cargo run. Players choose to take it from the parked truck.
const delivery = [
  { x: 73, z: 8, name: '集荷場', info: '荷物を積む' },
  { x: 62, z: -90, name: '関所前', info: '関所前を通過する' },
  { x: -31, z: -193, name: '北の橋', info: '北の橋を渡る' },
  { x: -168, z: -365, name: '県道の分岐', info: '県道の分岐へ急ぐ' },
  { x: -219, z: -581, name: '田んぼ脇', info: '田んぼ脇へ荷物を運ぶ' },
]
let job = -1,
  limit = 0,
  boost = 0
const cargo = group(car, 0, 0.77, 0.59)
for (let i of [-1, 1]) {
  box(cargo, 0x804926, 0.353 * i, 0.23, 0, 0.672, 0.45, 1.13)
  for (let j of [-1, 1])
    box(cargo, 0x352a1f, 0.353 * i, 0.245, 0.39 * j, 0.68, 0.482, 0.047)
}
bake(cargo)
cargo.visible = false
function requestRun() {
  if (!driving) return notify('軽トラで集荷場へ行こう')
  if (heat) return notify('追跡中は引き受けられません')
  panel(
    'dialogue',
    '裏稼業　｜　訳ありの荷物',
    '<p>「この箱、中身は聞かんでよか。北の橋を渡って田んぼの脇まで、駐在さんに見つかる前に運んでくれ」</p><p>制限時間 85 秒　／　報酬 ¥2,500<br>黄色の目印を順に通過。降車・時間切れ・捕まると失敗。</p>',
    [
      [
        dist(delivery[0]) < 5 ? '箱を積んで出発' : '集荷場を地図に表示',
        () => {
          close()
          job = 0
          hud()
          shipment(0)
        },
      ],
      ['断る', close],
    ],
  )
}
function endRun(success) {
  if (job < 0) return
  cargo.visible = false
  job = -1
  if (success) {
    save.money += 2500
    save.runs = (save.runs || 0) + 1
    persist()
    if (heat) clearHeat(false)
    audio.chime()
    notify('運搬完了　＋¥2,500')
  } else notify('運搬中止　集荷場から再挑戦できます')
  hud()
}
function shipment(dt) {
  if (job < 0) return
  if (job > 0 && (limit -= dt) <= 0) return endRun(false)
  if (dist(delivery[job]) < (job === 0 ? 5 : 10)) {
    if (job === delivery.length - 1) return endRun(true)
    job++
    if (job === 1) {
      cargo.visible = true
      limit = 85
      notify('積み込み完了　北へ向かおう')
    } else if (job === 2 || job === 3) alertCop(2)
    audio.tone(640)
    hud()
  }
}
function buy() {
  if (save.money < 140) return notify('所持金が足りません')
  panel(
    'dialogue',
    '自動販売機',
    '<p>よく冷えた麦茶。60秒間、走る速さが上がります。</p>',
    [
      [
        '¥140 で買う',
        () => {
          save.money -= 140
          boost = 60
          persist()
          hud()
          close()
          audio.hit(2100, 0.32, 0.32)
          notify('麦茶でひと息　走力アップ')
        },
      ],
      ['やめる', close],
    ],
  )
}
const pos = () => (driving ? car.position : player),
  dist = (a, b = pos()) => hypot(a.x - b.x, a.z - b.z)
function notify(s, d = 2800) {
  $('toast').textContent = s
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => ($('toast').textContent = ''), d)
}
function hud() {
  let step =
    job >= 0 ? [null, '訳ありの荷物', delivery[job].info] : steps[save.step]
  $('quest').textContent = step?.[1] || '風鈴まつりの夜'
  $('goal').textContent =
    step?.[2] || '里の頼まれごと　' + save.extras.length + ' / 3　・　自由散策'
  $('money').textContent = save.money.toLocaleString('ja-JP')
  $('wanted').textContent = heat ? '★'.repeat(heat) + '☆'.repeat(3 - heat) : ''
  $('keys').innerHTML = (
    driving
      ? [
          ['W S', '前進・後退'],
          ['A D', 'ハンドル'],
          ['Space', 'ブレーキ'],
          ['F', '降りる'],
          ['M', '地図'],
        ]
      : [
          ['W A S D', '移動'],
          ['Shift', '走る'],
          ['F', '乗車'],
          ['Q', '投石'],
          ['M', '地図'],
        ]
  )
    .map(([k, a]) => '<span><kbd>' + k + '</kbd>' + a + '</span>')
    .join('')
  $('run').textContent = driving ? '加速' : '走る'
  $('jump').textContent = driving ? '制動' : '跳ぶ'
  $('attack').textContent = driving ? '警笛' : '投石'
}
function release() {
  keys.clear()
  drag = null
  stickId = null
  joystick = [0, 0]
  $('stick').firstElementChild.style.transform = ''
}
function close() {
  mode = ''
  $('overlay').hidden = true
  release()
}
function panel(name, title, body, actions) {
  release()
  audio.rev(-1)
  mode = name
  $('overlay').hidden = false
  const p = $('panel')
  p.className = name
  p.innerHTML = '<h2>' + title + '</h2>' + body
  actions.forEach(([label, fn], i) => {
    let b = document.createElement('button')
    b.textContent = label
    b.onclick = fn
    if (!i) b.className = 'primary'
    p.append(b)
  })
  p.scrollTop = 0
}
function startShow() {
  fireworks = 13
  yaw = 0
  pitch = -0.095
  player.set(52, ground(52, -2), -2)
  hero.g.rotation.y = 0
}
function complete() {
  let step = steps[save.step++]
  save.money += step[6]
  save.minute = Math.min(1090, save.minute + 58)
  if (!goal()) {
    save.minute = 1115
    startShow()
  }
  close()
  hud()
  persist()
  audio.chime()
  notify(
    (goal()
      ? '次の目的地を地図に記しました'
      : '物語完結　「ばあちゃんの夏休み」') +
      (step[6] ? '　＋¥' + step[6] : ''),
    3600,
  )
}
function talk() {
  const step = steps[save.step]
  panel('dialogue', step[3], '<p>' + step[4] + '</p>', [
    [step[5], complete],
    ['あとで', close],
  ])
}
function help(e) {
  panel('dialogue', e.title, '<p>' + e.body + '</p>', [
    [
      e.action,
      () => {
        save.extras.push(e.title)
        save.money += e.reward
        persist()
        hud()
        close()
        audio.chime()
        notify('お礼をもらった　＋¥' + e.reward)
      },
    ],
    ['またあとで', close],
  ])
}
function mapState() {
  return {
    p: pos(),
    line: guide(pos(), goal(), job),
    yaw,
    goal: goal(),
    car: car.position,
    cop: heat ? police.g.position : null,
    driving,
    extras: extras(),
    vendors,
    depot: delivery[0],
  }
}
function openMap(region = null) {
  if (typeof region !== 'boolean')
    region =
      pos().z < -100 ||
      pos().z > 400 ||
      pos().x < -150 ||
      pos().x > 350 ||
      goal()?.z < -118
  if (mode === 'map') return close()
  panel(
    'map',
    '大川内山　散策図',
    '<canvas id="atlas" width="720" height="720"></canvas><div>▲ 現在地　<span style="color:#ffd165">◆ 目的地</span>　<span style="color:#8df5fb">？ 頼まれごと</span>　▰ 軽トラ　箱 集荷場　<span style="color:#f57f6b">■ 自販機</span></div><p>' +
      $('goal').textContent +
      (goal() ? '　約 ' + round(dist(goal())) + ' m' : '') +
      '</p>',
    [
      ['里に戻る', close],
      [
        region ? '集落を拡大' : '広域地図',
        () => {
          mode = ''
          openMap(!region)
        },
      ],
      ['メニュー', menu],
    ],
  )
  drawMap(mapState(), $('atlas'), region)
}
function resetCar() {
  if (heat) return notify('追跡中は移動できません')
  endRun(false)
  driving = false
  speed = 0
  yaw = -2.72
  pitch = 0.111
  hero.g.visible = true
  hero.g.rotation.y = yaw
  player.set(84.7, ground(84.7, 61), 61)
  car.position.set(88.4, ground(88.4, 64.1), 64.1)
  car.rotation.y = yaw
  close()
  hud()
}
function menu() {
  panel(
    'menu',
    'ばあちゃんの夏休み',
    '<p>佐賀県 伊万里市・大川内山　／　八月の風鈴まつり<br>物語 ' +
      save.step +
      ' / 6　　頼まれごと ' +
      save.extras.length +
      ' / 3　　自動保存</p><p>WASD で移動、ドラッグか矢印キーで見回す。Shift で走り、Space でジャンプ。E で話す・調べる。F で軽トラに乗り降り。運転中は Space でブレーキ、R で運搬ミッション。<br>Q で正面に投石。木箱や空き缶を壊すと駐在さんに追われます。捕まると修理代がかかります。<br>スマホでは左スティックで移動、画面をスワイプして視点を操作します。</p>',
    [
      ['続ける', close],
      ['里の地図', openMap],
      ['出発地点に戻る', resetCar],
      [
        '時間を進める',
        () => {
          if (heat) return notify('追跡中は休めません')
          save.minute =
            save.minute < 900 ? 1040 : save.minute < 1100 ? 1140 : 570
          persist()
          close()
        },
      ],
      [
        '最初から',
        () =>
          panel(
            'menu',
            '最初から遊びますか？',
            '<p>保存した物語と所持金をリセットします。</p>',
            [
              ['やめる', menu],
              [
                '初期化する',
                () => {
                  try {
                    localStorage.removeItem(saveKey)
                  } catch {}
                  location.reload()
                },
              ],
            ],
          ),
      ],
    ],
  )
}
$('pause').onclick = menu
$('task').onclick = $('mapButton').onclick = openMap
$('sound').onclick = () => {
  audio.toggle()
  $('waves').setAttribute(
    'd',
    audio.muted ? 'M16 9l6 6m0-6-6 6' : 'M16 8q4 4 0 8m3-11q7 7 0 14',
  )
  if (!audio.muted) audio.chime()
}
function ride() {
  if (driving) {
    let c = car.position
    for (let off of [1.62, -1.62, 2.15, -2.15]) {
      let x = c.x + cos(car.rotation.y) * off,
        z = c.z - sin(car.rotation.y) * off
      if (collides(x, z)) continue
      endRun(false)
      player.set(x, ground(x, z), z)
      hero.g.visible = true
      driving = false
      speed = 0
      hero.g.rotation.y = car.rotation.y
      hud()
      return
    }
    notify('少し広いところに停めよう')
  } else if (dist(car.position) < 3.45) {
    driving = true
    speed = lift = vertical = 0
    hero.g.visible = false
    yaw = car.rotation.y
    lookTime = 0
    hud()
    audio.tone(93, 0.34, 0.23, 47)
  } else
    notify(
      '軽トラまで ' +
        Math.ceil(dist(car.position)) +
        ' m　・　地図の車マークへ',
    )
}
function interact() {
  action = null
  let label = '',
    k = 'E'
  if (job < 0 && !driving && goal() && dist(goal()) < 2.95) {
    label =
      save.step === 3 ? 'タマに煮干しをあげる' : steps[save.step][3] + 'と話す'
    action = talk
  }
  let extra = extras().find((e) => dist(e) < 2.7)
  if (!action && extra && !driving) {
    label = extra.title
    action = () => help(extra)
  }
  if (!action && !driving && vendors.some((v) => dist(v) < 2.35)) {
    label = '麦茶を買う'
    action = buy
  }
  if (!action && (driving || dist(car.position) < 3.45)) {
    k = 'F'
    label = driving ? '軽トラを降りる' : '軽トラに乗る'
    action = ride
  }
  if (!action && !goal() && dist(girl.g.position) < 3) {
    label = '打ち上げ花火を見る'
    action = () => {
      startShow()
      save.minute = 1120
      persist()
    }
  }
  if (heat && action !== ride) {
    label = ''
    action = null
  }
  if ($('action').dataset.label !== label) {
    $('action').dataset.label = label
    $('action').innerHTML =
      label && !driving ? '<kbd>' + k + '</kbd>' + label : ''
    $('use').textContent =
      action === ride
        ? driving
          ? '降りる'
          : '乗る'
        : action
          ? '調べる'
          : '地図'
  }
}
function use() {
  if (action) action()
  else openMap()
}
$('use').onclick = $('action').onclick = use
function alertCop(n) {
  if (!heat) {
    let p = pos(),
      c = police.g.position
    let best = Infinity
    for (let i = 0; i < 28; i++) {
      let x = p.x + sin(i) * 12,
        z = p.z + cos(i) * 12
      let score = abs(sin(i) - sin(yaw)) + 0.2 * abs(cos(i) - cos(yaw))
      if (!collides(x, z) && score < best) {
        best = score
        c.set(x, ground(x, z), z)
      }
    }
    police.g.visible = true
  }
  heat = min(3, heat + n)
  chase = 10 + heat * 5
  hud()
  audio.tone(590, 0.45, 0.19, 980)
  notify('駐在さんが追跡中！　距離を取って逃げよう')
}
function clearHeat(caught) {
  if (caught) {
    endRun(false)
    let fine = min(save.money, heat * 300)
    save.money -= fine
    persist()
    speed = 0
    notify('駐在さんに捕まった！　修理代 −¥' + fine, 3400)
  } else notify('駐在さんをまいた！')
  police.g.visible = false
  heat = 0
  hud()
}
function move(p, x, z, r) {
  let moved = false
  if (!collides(p.x + x, p.z, r)) {
    p.x += x
    moved = true
  }
  if (!collides(p.x, p.z + z, r)) {
    p.z += z
    moved = true
  }
  p.y = ground(p.x, p.z)
  return moved
}
let route = [],
  lastPath = -1
function pursue(dt) {
  if (!heat) return
  let p = pos(),
    c = police.g.position,
    d = dist(c)
  if (d < (driving ? 2.15 : 1.26) && abs(speed) < 4) return clearHeat(true)
  if ((chase -= dt) <= 0 || d > 43) return clearHeat(false)
  let target = p
  for (let i = 1; i < d; i += 0.63)
    if (
      collides(c.x + ((p.x - c.x) * i) / d, c.z + ((p.z - c.z) * i) / d, 0.24)
    ) {
      if (t - lastPath > 0.6) {
        route = path(c, p, 2900)
        lastPath = t
      }
      while (route.length && dist(route[0], c) < 0.38) route.shift()
      target = route[0] || p
      break
    }
  let a = Math.atan2(c.x - target.x, c.z - target.z),
    v = dt * (3.1 + heat * 0.41)
  move(c, -sin(a) * v, -cos(a) * v, 0.21)
  police.g.rotation.y = a
  police.animate(t, 1, t * 12)
}
function particle(x, y, z, col, r, vx, vy, vz, life, kind = 'chip') {
  let o = ball(scene, col, x, y, z, r)
  particles.push({ o, vx, vy, vz, life, kind })
  if (kind === 'spark') {
    o.material = new T.MeshBasicMaterial({ color: col })
    o.castShadow = false
  }
}
function smash(b) {
  b.g.visible = false
  b.back = t + 48
  for (let i = 0; i < 11; i++)
    particle(
      b.x,
      ground(b.x, b.z) + 0.3,
      b.z,
      b.can ? 0xc5c6c2 : 0xb77a45,
      0.04 + Math.random() * 0.085,
      Math.random() * 6 - 3,
      Math.random() * 5,
      Math.random() * 6 - 3,
      1.3,
    )
  audio.hit(1450, 0.3, 0.7)
  if (b.can) audio.tone(1020, 0.48, 0.21, 300)
}
function throwRock() {
  if (driving) {
    audio.tone(390, 0.49, 0.32)
    audio.tone(316, 0.48, 0.22)
    return
  }
  if (thrown > 0) return
  thrown = 0.54
  hero.g.rotation.y = yaw
  let p = player,
    a = yaw,
    d = 8,
    best = 0.24
  for (let b of breakables) {
    let offset = abs(angle(Math.atan2(p.x - b.x, p.z - b.z) - yaw)),
      r = dist(b)
    if (b.g.visible && r < 12 && offset < best) {
      d = r
      best = offset
      a = Math.atan2(p.x - b.x, p.z - b.z)
    }
  }
  let flight = clamp(d / 13, 0.18, 0.9)
  particle(
    p.x,
    p.y + 1.31,
    p.z,
    0x555057,
    0.093,
    (-sin(a) * d) / flight,
    5 * flight + (0.055 * cos(a) * d - 1.05) / flight,
    (-cos(a) * d) / flight,
    1.7,
    'stone',
  )
  audio.hit(2000, 0.15, 0.12)
}
function effects(dt) {
  for (let b of breakables)
    if (!b.g.visible && b.back < t && dist(b) > 7) b.g.visible = true
  let damage = 0
  if (driving && abs(speed) > 1.1)
    for (let b of breakables)
      if (b.g.visible && dist(b) < 1.72) {
        smash(b)
        damage++
      }
  for (let i = particles.length - 1; i >= 0; i--) {
    let u = particles[i],
      p = u.o.position
    p.x += u.vx * dt
    p.y += u.vy * dt
    p.z += u.vz * dt
    u.vy -= dt * (u.kind === 'spark' ? 3 : 10)
    u.life -= dt
    if (u.kind === 'stone') {
      let b = breakables.find(
        (b) =>
          b.g.visible && dist(b, p) < 0.48 && p.y - ground(p.x, p.z) < 0.86,
      )
      if (b) {
        smash(b)
        damage++
        u.life = 0
      } else if (collides(p.x, p.z, 0.06, true)) u.life = 0
    }
    if (u.life <= 0 || p.y < ground(p.x, p.z)) {
      scene.remove(u.o)
      if (u.kind === 'spark') u.o.material.dispose()
      particles.splice(i, 1)
    }
  }
  if (damage) alertCop(damage > 2 ? 2 : 1)
  if (fireworks > 0) {
    if (Math.floor(fireworks * 1.4) !== Math.floor((fireworks - dt) * 1.4)) {
      let x = Math.random() * 28 - 14,
        c = [0xff8f45, 0xffdf75, 0xff6d92, 0x7bdfff][
          Math.floor(Math.random() * 4)
        ]
      for (let i = 0; i < 55; i++) {
        let a = 2 * pi * Math.random(),
          b = Math.random() * 2 - 1,
          h = Math.sqrt(1 - b * b) * 5
        particle(
          56 + x,
          ground(56, -42) + 15 + Math.random(),
          -42,
          c,
          0.117,
          sin(a) * h,
          5 * b,
          cos(a) * h,
          1.3 + Math.random() * 0.34,
          'spark',
        )
      }
      audio.hit(210, 0.84, 1)
    }
    fireworks -= dt
  }
}
function jump() {
  if (!driving && lift === 0) {
    vertical = 4.73
    audio.hit()
  }
}
function input(code) {
  if (code === 'Escape') {
    if (mode) close()
    else menu()
    return
  }
  if (code === 'KeyM') {
    openMap()
    return
  }
  if (mode) {
    if (mode === 'dialogue' && (code === 'KeyE' || code === 'Enter'))
      $('panel').querySelector('button').click()
    return
  }
  if (code === 'KeyE') use()
  if (code === 'KeyF') ride()
  if (code === 'KeyR' && driving && job < 0) requestRun()
  if (code === 'Space') jump()
  if (code === 'KeyQ') throwRock()
}
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return
  audio.unlock()
  if (
    ['Space', 'ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].includes(
      e.code,
    )
  )
    e.preventDefault()
  if (!e.repeat) {
    keys.add(e.code)
    input(e.code)
  }
})
addEventListener('keyup', (e) => keys.delete(e.code))
addEventListener('blur', () => {
  release()
  audio.rev(-1)
})
addEventListener('pointerdown', audio.unlock, { capture: true })
canvas.onpointerdown = (e) => {
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
  canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove = (e) => {
  if (e.pointerId === drag?.id && !mode) {
    yaw -= (e.clientX - drag.x) * 0.005
    pitch = clamp(pitch + (e.clientY - drag.y) * 0.004, -0.18, 0.84)
    drag.x = e.clientX
    drag.y = e.clientY
    lookTime = 1.2
  }
}
canvas.onlostpointercapture = () => (drag = null)
const stick = $('stick')
stick.onpointerdown = (e) => {
  stickId = e.pointerId
  stick.setPointerCapture(stickId)
  stick.onpointermove(e)
}
stick.onpointermove = (e) => {
  if (stickId !== e.pointerId) return
  let b = stick.getBoundingClientRect(),
    x = e.clientX - b.left - b.width / 2,
    y = e.clientY - b.top - b.height / 2,
    s = max(39, hypot(x, y))
  joystick = [x / s, y / s]
  stick.firstElementChild.style.transform =
    'translate(' + (x / s) * 39 + 'px,' + (y / s) * 39 + 'px)'
}
stick.onlostpointercapture = () => {
  stickId = null
  joystick = [0, 0]
  stick.firstElementChild.style.transform = ''
}
for (let [id, k] of [
  ['jump', 'Space'],
  ['run', 'ShiftLeft'],
  ['attack', 'KeyQ'],
]) {
  let b = $(id)
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId)
    keys.add(k)
    input(k)
  }
  b.onlostpointercapture = () => keys.delete(k)
}
const key = (k) => (keys.has(k) ? 1 : 0)
function drive(dt, x, z, fast) {
  let a = car.rotation.y,
    p = car.position
  speed = clamp(speed - z * dt * 9, -6, fast ? 17 : 11)
  if (abs(z) < 0.1 || key('Space'))
    speed = Math.sign(speed) * max(0, abs(speed) - dt * (key('Space') ? 27 : 4))
  a -= x * dt * (1.16 + min(abs(speed) * 0.08, 0.71)) * Math.sign(speed || 1)
  car.rotation.y = a
  car.rotation.order = 'YXZ'
  car.rotation.x = -Math.atan(
    (ground(p.x + sin(a), p.z + cos(a)) - ground(p.x - sin(a), p.z - cos(a))) *
      0.5,
  )
  car.rotation.z = Math.atan(
    (ground(p.x + cos(a), p.z - sin(a)) - ground(p.x - cos(a), p.z + sin(a))) *
      0.5,
  )
  let dx = -sin(a) * speed * dt,
    dz = -cos(a) * speed * dt
  if (
    collides(p.x + dx, p.z + dz, 1.06) ||
    abs(ground(p.x + dx, p.z + dz) - ground(p.x, p.z)) >
      0.47 * hypot(dx, dz) + 0.015
  ) {
    if (abs(speed) > 3) audio.hit(330, 0.3, 0.6)
    speed *= -0.23
  } else {
    p.x += dx
    p.z += dz
  }
  p.y = ground(p.x, p.z) + 0.018
  if (lookTime <= 0) yaw += angle(a - yaw) * min(1, dt * 5)
  audio.rev(abs(speed))
  $('speed').textContent = round(abs(speed) * 3.6) + ' km/h'
}
function update(dt) {
  t += dt
  save.minute += dt * 0.43
  if (save.minute >= 1210) save.minute = 370
  let x = clamp(key('KeyD') - key('KeyA') + joystick[0], -1, 1),
    z = clamp(key('KeyS') - key('KeyW') + joystick[1], -1, 1),
    fast = key('ShiftLeft') || key('ShiftRight')
  yaw += (key('ArrowLeft') - key('ArrowRight')) * dt * 2.2
  pitch = clamp(pitch + (key('ArrowDown') - key('ArrowUp')) * dt, -0.18, 0.84)
  lookTime -= dt
  thrown = max(0, thrown - dt)
  if (driving) drive(dt, x, z, fast)
  else {
    audio.rev(-1)
    $('speed').textContent = ''
    let n = hypot(x, z),
      v = ((fast ? (boost > 0 ? 8.75 : 6.7) : 3.14) * dt) / max(n, 1)
    if (n > 0.04) {
      let dx = (x * cos(yaw) + z * sin(yaw)) * v,
        dz = (-x * sin(yaw) + z * cos(yaw)) * v
      move(player, dx, dz, 0.33)
      let a = Math.atan2(-dx, -dz)
      hero.g.rotation.y += angle(a - hero.g.rotation.y) * min(1, dt * 14)
      let before = phase
      phase += dt * (fast ? 13 : 8) * min(1, n)
      if (Math.floor(before / pi) !== Math.floor(phase / pi) && !lift)
        audio.hit(640, 0.112, 0.19)
    }
    vertical -= dt * 12
    lift = max(0, lift + vertical * dt)
    player.y = ground(player.x, player.z) + lift
    hero.animate(
      t,
      min(1, n) * (fast ? 1 : 0.73),
      phase,
      sin((pi * thrown) / 0.54),
    )
  }
  for (let [i, w] of walkers.entries()) {
    let a = t / w.range + i * 3
    w.actor.g.position.z = w.z + sin(a) * w.range
    w.actor.g.position.y = ground(w.actor.g.position.x, w.actor.g.position.z)
    w.actor.g.rotation.y = cos(a) > 0 ? pi : 0
    w.actor.animate(t, 0.45, t * 5)
  }
  for (let a of people.slice(0, 5)) {
    if (dist(a.g.position) < 4)
      a.g.rotation.y = Math.atan2(
        a.g.position.x - pos().x,
        a.g.position.z - pos().z,
      )
    a.animate(t, 0, 0)
  }
  tama.tail.rotation.x = sin(t * 3) * 0.4
  wheel.rotation.x += dt * 0.32
  bells.forEach((b, i) => (b.rotation.x = sin(t * 2 + i) * 0.24 + 0.19))
  if (
    Math.floor(t / 3.75) !== Math.floor((t - dt) / 3.75) &&
    bells.some((b) => dist(b.getWorldPosition(vec)) < 10)
  )
    audio.chime(0.56)
  if (Math.floor(t * 10) !== Math.floor((t - dt) * 10)) {
    if (Math.floor(t * 2) !== Math.floor((t - dt) * 2))
      waterDistance = Math.min(
        ...osm.water
          .filter((b) => b[2] > 2)
          .map((b) => nearest(pos().x, pos().z, b[1])),
      )
    audio.environment(t, waterDistance, night)
  }
  effects(dt)
  pursue(dt)
  shipment(dt)
  interact()
  boost = max(0, boost - dt)
  $('runJob').hidden = !driving || job >= 0
  $('timer').textContent =
    job > 0
      ? '残り ' + Math.ceil(limit) + ' 秒'
      : boost > 0
        ? '麦茶 ' + Math.ceil(boost) + ' 秒'
        : ''
}
const day = new T.Color(0xfff0d4),
  dusk = new T.Color(0xff9874),
  dayFog = new T.Color(0x9ebace),
  eveFog = new T.Color(0xb5848a)
let previous = -1,
  night = -1
let waterDistance = 99
// Thin smoke above the brick kiln stacks follows the same breeze as the wind bells.
const hazeMap = texture(64, 64, (a) => {
  const grad = a.createRadialGradient(32, 32, 0, 32, 32, 31)
  grad.addColorStop(0, 'rgba(222,222,212,0.8)')
  grad.addColorStop(1, 'rgba(222,221,215,0)')
  a.fillStyle = grad
  a.fillRect(0, 0, 64, 64)
})
const plumes = smoke.map((p, index) => {
  const plume = group(scene, p.x, p.y, p.z)
  for (let i = 0; i < 6; i++)
    plume.add(
      new T.Sprite(
        new T.SpriteMaterial({
          map: hazeMap,
          depthWrite: false,
          transparent: true,
        }),
      ),
    )
  return plume
})
function breeze() {
  plumes.forEach((plume, j) => {
    plume.visible = dist(plume.position) < 95
    if (!plume.visible) return
    plume.children.forEach((p, i) => {
      const v = (i / 6 + t * 0.12 + j * 0.17) % 1
      p.position.set(
        2.2 * v * v + 0.25 * sin(v * 6 + t),
        v * 6.7,
        0.4 * cos(6 * v + t + j),
      )
      p.scale.setScalar(1.72 + v * 3.3)
      p.material.opacity = (1 - v) * 0.23
    })
  })
}
function lighting() {
  let m = Math.floor(save.minute)
  if (previous === m) return
  previous = m
  $('time').textContent =
    String(Math.floor(m / 60)).padStart(2, '0') +
    ':' +
    String(m % 60).padStart(2, '0')
  night = clamp((m - 970) / 170, 0, 1)
  sun.intensity = 2.59 - night * 2
  sun.color.copy(day).lerp(dusk, night)
  ambient.intensity = 1.51 - night * 0.77
  scene.fog.color.copy(dayFog).lerp(eveFog, night)
  panorama.material.color.setRGB(
    1 - night * 0.37,
    1 - night * 0.67,
    1 - night * 0.69,
  )
  glow.opacity = night * 0.82
  glow.visible = night > 0.05
  lights.forEach((m) => (m.emissiveIntensity = 0.12 + night * 2.8))
  $('sun').style.color = night > 0.55 ? '#f99a6f' : '#ffd165'
}
function marker() {
  let target = goal(),
    m = $('marker')
  m.hidden = !target || (dist(target) < 2.95 && job < 0) || !!mode
  if (m.hidden) return
  vec.set(target.x, target.y ?? ground(target.x, target.z), target.z)
  vec.y += save.step === 3 ? 0.91 : 2.18 + sin(t * 2.5) * 0.071
  vec.project(camera)
  let x = vec.x,
    y = vec.y
  if (vec.z > 1) {
    x = x >= 0 ? -1 : 1
    y = 0
  }
  m.style.left = clamp(50 + x * 50, 5, 95) + '%'
  m.style.top = clamp(50 - y * 50, 26, 82) + '%'
  m.lastElementChild.textContent = Math.ceil(dist(target)) + ' m'
}
function render() {
  let p = pos(),
    l = driving ? 6.65 : 3.78,
    h = driving ? 1.54 : 1.12
  let dx = sin(yaw) * cos(pitch),
    dz = cos(yaw) * cos(pitch)
  for (let i = 0.36; i <= l; i += 0.2)
    if (collides(p.x + dx * i, p.z + dz * i, 0.18, true)) {
      l = i - 0.21
      break
    }
  camera.position.set(
    p.x + dx * l,
    p.y + h + (sin(pitch) + (driving ? 0.2 : 0.111)) * l,
    p.z + dz * l,
  )
  camera.position.y = Math.max(
    camera.position.y,
    ground(camera.position.x, camera.position.z) + 0.5,
  )
  camera.lookAt(p.x, p.y + h + (driving ? 0.04 : 0.12) * l, p.z)
  if (!driving) hero.g.visible = l > 1
  camera.updateMatrixWorld()
  sky.position.copy(camera.position)
  panorama.position.copy(camera.position)
  panorama.position.y += 48
  sun.target.position.copy(p)
  sun.position.copy(p).add(vec.set(25, 48 - night * 25, -21))
  lighting()
  breeze()
  marker()
  cull(p.x, p.z)
  drawMap(mapState())
  $('district').textContent =
    p.z < -330
      ? '大川内の田園'
      : p.z < -62
        ? '関所跡'
        : p.z < 10
          ? 'まつり広場'
          : p.z < 32
            ? '鍋島藩窯橋'
            : p.x < 43
              ? '鍋島藩窯公園'
              : p.x > 145
                ? '陶祖通り坂'
                : '窯元通り'
  renderer.render(scene, camera)
}
$('runJob').onclick = requestRun
hud()
lighting()
interact()
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    release()
    audio.suspend()
  }
})
let then = performance.now()
let slow = 0,
  fastFrames = 0
function tune(dt) {
  if (dt > 0.045) {
    slow++
    fastFrames = 0
  } else if (dt < 0.024) {
    fastFrames++
    slow = 0
  }
  const ratio = renderer.getPixelRatio(),
    limit = Math.min(
      devicePixelRatio,
      1.6,
      Math.sqrt(2900000 / (innerWidth * innerHeight)),
    )
  let next = ratio
  if (slow >= 24) {
    next = Math.max(0.68, ratio * 0.8)
    slow = 0
  }
  if (fastFrames > 360) {
    next = Math.min(limit, ratio * 1.1)
    fastFrames = 0
  }
  if (Math.abs(next - ratio) > 0.02) renderer.setPixelRatio(next)
}
renderer.setAnimationLoop((now) => {
  let dt = min(0.14, (now - then) / 1000)
  then = now
  if (mode) return
  tune(dt)
  while (dt > 0) {
    let s = min(0.025, dt)
    update(s)
    dt -= s
  }
  render()
  $('loading').hidden = true
})
