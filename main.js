import {
  weather,
  clearSky,
  weatherLabel,
  weatherTime,
  rainfall,
  changeWeather,
} from './shower.js'
import { openWorkshop } from './workshop.js'
import { createFieldwork, circular, mowing } from './fieldwork.js'
import { neighbourhood } from './postAndPears.js'
import { createVergeWork } from './vergeWork.js'
import { createAlbum } from './scrapbook.js'
import './album.css'
import { pictureLabel, nextPicture, tune } from './quality.js'
import { fair } from './festival.js'
import { launch, followFireworks } from './hanabi.js'
import { fauna } from './fauna.js'
import { develop } from './finish.js'
import { solar } from './vista.js'
import { osm, nearest, footing, shopAt } from './terrain.js'
import { path, guide, dismount } from './routing.js'
import {
  T,
  renderer,
  loading,
  scene,
  camera,
  ambient,
  sun,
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
  bellLocations,
  breakables,
  wheel,
  smoke,
  vendors,
  glow,
  waterLayer,
  cull,
} from './world.js'
import { wind } from './plants.js'
import {
  scenic,
  toggleFinder,
  expose,
  finderInput,
  zoom,
  eyeLevel,
  adjustFinder,
} from './viewfinder.js'
import { surfaceAt } from './planting.js'
import { current } from './landscape.js'
import { driftOnStream } from './drifters.js'
import { waterAt, wetStep } from './ripples.js'
import { scatterCargo, updateCargo } from './cargoImpact.js'
import { reflections } from './reflections.js'
import { createCrowd } from './crowd.js'
import { countryRide } from './countryRide.js'
import { carBlocked, vehicleBody, overlaps, roadMargin } from './collision.js'
import { getInOrOut } from './boarding.js'
import { person, truck } from './people.js'
const $ = (id) => document.getElementById(id)
import { walkingSpeed, runningSpeed, teaSpeed } from './motion.js'
const hero = person(84.7, 61, undefined, 'haru'),
  car = truck(),
  local = person(85.8, 69.4, 0x827057, 'man')
local.g.rotation.y = 0.2
hero.g.rotation.y = car.rotation.y = -2.72
car.rig.ground()
import { drawMap, markerAt } from './map.js'
import { sights, openSights } from './sights.js'
import { calendars } from './farmyards.js'
import * as audio from './sound.js'
const { sin, cos, min, max, hypot, abs, round } = Math

const clamp = (v, a, b) => max(a, min(v, b)),
  angle = (x) => Math.atan2(sin(x), cos(x))
const player = hero.g.position,
  vec = new T.Vector3(),
  canvas = renderer.domElement
import { key as saveKey, readProgress, storeProgress } from './progress.js'
let saveUnavailable = false
function persist() {
  const unavailable = !storeProgress(save)
  if (unavailable && !saveUnavailable) {
    setTimeout(
      () =>
        notify(
          '保存できません。ブラウザの保存設定や空き容量を確認してください。',
          5300,
        ),
      120,
    )
  }
  saveUnavailable = unavailable
}
const widow = person(46.3, 192.9, 0x984443),
  kid = person(90.12, 207.3, 0x338991, 'kid'),
  potter = person(6, 234, 0x414d66, 'potter'),
  girl = person(54, -9, 0xe35843, 'woman')
kid.g.scale.setScalar(0.79)
widow.g.rotation.y = 1.1
potter.g.rotation.y = pi
girl.g.rotation.y = pi
const police = person(0, 35, 0x4174a4, 'cop')
police.g.visible = false
const people = [local, widow, kid, potter, girl],
  walkers = []
for (let [x, z, range, c, slope = 0] of [
  [78, 39, 5, 0xb44e44],
  [77, 2, 9, 0x345789],
  [69, -59, 5, 0xe6aa32],
  [122, 126, 2, 0x657a43],
  [109.56, 157, 3.91, 0x78988f, -0.443],
  [84, 232, 3, 0x924467],
]) {
  let actor = person(x, z, c, 'man')
  walkers.push({ actor, z, range, slope })
  people.push(actor)
}
import { cat } from './tama.js'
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
    circular,
    '祭りの当番表ば回しよると。橋の向こうにある二組の赤い回覧受けに入れてくれんね？',
    '回覧板を預かる',
    250,
  ],
  [
    -211,
    -550,
    '梨のおすそ分け',
    '今朝もいだ伊万里梨。傷のある分は今夜のコンポートにするけん、選り分けてくれんね？',
    '梨を選り分ける',
    400,
  ],
  [
    150,
    85,
    mowing,
    '道ばたの草が伸びて、通学路のカーブミラーが見えん。日が落ちる前に、ひと仕事しよう。',
    '草刈りを引き受ける',
    600,
  ],
].map(([x, z, title, body, action, reward]) => {
  let npc = person(x, z, 0x656d46, 'man')
  people.push(npc)
  npc.g.rotation.y = pi
  return {
    get x() {
      return npc.g.position.x
    },
    get z() {
      return npc.g.position.z
    },
    title,
    body,
    action,
    reward,
    npc,
  }
})
const save = readProgress(
  steps.length,
  side.map((item) => item.title),
)
const work = createFieldwork({
  hero,
  save,
  neighbourhood: neighbourhood(),
  verge: createVergeWork(),
  notify,
  finish() {
    const item = side.find((e) => e.title === save.errand)
    save.errand = ''
    save.cut = 0
    award(item)
  },
  checkpoint() {
    persist()
    hud()
  },
})
const crowd = createCrowd(people, walkers, car, alertCop)
const cyclist = countryRide(crowd, alertCop)
crowd.join(cyclist)
const celebration = fair(crowd, kid, potter, widow, walkers)
let driving = false,
  yaw = -2.72,
  pitch = 0.111,
  speed = 0,
  t = 0,
  heat = 0,
  chase = 0,
  action = null,
  mode = '',
  toastTimer,
  joystick = [0, 0],
  stickId = null,
  drag = null,
  lookTime = 0
const keys = new Set(),
  particles = [],
  goal = () => (job >= 0 ? delivery[job] : steps[save.step]?.[0].position),
  extras = () =>
    side.filter(
      (e) => !save.extras.includes(e.title) && e.title !== save.errand,
    )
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
const cargo = group(car, 0, 0.77, 0.56)
cargo.scale.set(0.897, 1, 0.95)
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
          pin = null
          album.select(null)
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
          hero.motion.act('tea')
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
function sunPosition() {
  const hour = clamp((save.minute - 336) / 830, 0, 1)
  return {
    height: 0.081 + 1.194 * sin(hour * pi),
    azimuth: (0.5 - hour) * 3.671,
  }
}
function openCamera(
  item = album.near ? album.point : null,
  waitForSun = false,
) {
  if (driving || transfer || work.busy || heat || scenic) return
  toggleFinder()
  if (!item || !scenic) return
  if (waitForSun && item.id === 'field') {
    save.minute = item.high ? 376 : 487
    clearSky()
    lighting()
    persist()
  }
  // Frame the reflection of the actual moving sun just below the centre
  // of the picture. In overcast weather look along the rows instead.
  if (
    item.id === 'field' &&
    !item.high &&
    weather.rain < 0.28 &&
    save.minute < 1100
  ) {
    const light = sunPosition()
    yaw = angle(light.azimuth - pi)
    pitch = clamp(light.height - 0.139, 0.226, 1.04)
    return
  }
  // The traveller can be a step to the left of the indicated spot.
  // Aim at the subject of the composition, keeping free camera control.
  const metres =
    item.metres ??
    { bell: 2.86, bridge: 1.91, ridge: 78, field: 16, fair: 12, brook: 13 }[
      item.id
    ]
  const dx = player.x - item.x + sin(item.yaw) * metres
  const dz = player.z - item.z + cos(item.yaw) * metres
  yaw = Math.atan2(dx, dz)
  pitch = clamp(
    Math.atan2(
      player.y - ground(item.x, item.z) + Math.tan(item.pitch) * metres,
      Math.max(0.64, hypot(dx, dz)),
    ),
    -0.88,
    1.25,
  )
  for (let i = 0; i < item.zoom; i++) finderInput('Equal')
}
let pin = null
const album = createAlbum({
  panel,
  close,
  distance: dist,
  frame: openCamera,
  available: () => job < 0 && !heat && !transfer && !work.busy,
  onFoot: () => !driving && !transfer,
  onSelect: (item) => {
    if (item) pin = null
    hud()
    interact()
  },
})
const destination = () =>
  job >= 0 ? goal() : pin || album.point || work.target() || goal()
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
  if (save.errand && job < 0) {
    $('quest').textContent = save.errand
    $('goal').textContent = work.description()
  }
  if (album.point) {
    $('quest').textContent = '夏の写真帳　' + album.point.title
    $('goal').textContent = album.near
      ? driving
        ? '車を降りて撮影しよう'
        : '撮影場所に到着　・　調べる'
      : album.point.district + 'に向かう'
  }
  if (pin) {
    $('quest').textContent = '自由散策'
    $('goal').textContent = pin.name
      ? pin.name + 'に向かう'
      : '地図に記した場所に向かう'
  }
  $('hud').classList.toggle('excursion', !!pin)
  for (const icon of [$('task'), $('marker')])
    icon.querySelector('em').textContent = pin ? '●' : '!'
  $('money').textContent = save.money.toLocaleString('ja-JP')
  $('wanted').textContent = heat ? '★'.repeat(heat) + '☆'.repeat(3 - heat) : ''
  $('keys').innerHTML = (
    driving
      ? [
          ['W S', '前進・後退'],
          ['A D', 'ハンドル'],
          ['Space', 'ブレーキ'],
          ['F', '降りる'],
          ['Q', '警笛'],
          ['M', '地図'],
        ]
      : [
          ['W A S D', '移動'],
          ['Shift', '走る'],
          ['F', '乗車'],
          ['Q', '投石'],
          ['V', '写真'],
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
let speaking = null,
  exchangeTime = 0
function close() {
  speaking = null
  mode = ''
  $('hud').inert = false
  $('overlay').hidden = true
  release()
}
function panel(name, title, body, actions) {
  release()
  audio.rev(-1)
  mode = name
  $('hud').inert = true
  $('overlay').hidden = false
  const p = $('panel')
  p.className = name
  p.innerHTML = '<h2 id="panel-title">' + title + '</h2>' + body
  p.setAttribute('role', 'dialog')
  p.setAttribute('aria-modal', 'true')
  p.setAttribute('aria-labelledby', 'panel-title')
  p.tabIndex = -1
  actions.forEach(([label, fn], i) => {
    let b = document.createElement('button')
    b.textContent = label
    b.onclick = fn
    if (!i) b.className = 'primary'
    p.append(b)
  })
  p.scrollTop = 0
  p.focus({ preventScroll: true })
}
function startShow() {
  celebration.gather(true)
  launch()
  yaw = 0
  pitch = -0.145
  player.set(52, ground(52, -2), -2)
  hero.g.rotation.y = 0
  hero.motion.reset()
}
function complete() {
  pin = null
  if (album.point) album.select(null)
  let step = steps[save.step++]
  hero.motion.act(save.step === 4 ? 'feed' : 'talk', step[0].position)
  if (save.step === 4) tama.feed(hero.motion)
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
  speaking = step[0]
  exchangeTime = 0
  hero.motion.act('talk', step[0].position)
  panel('dialogue', step[3], '<p>' + step[4] + '</p>', [
    [step[5], complete],
    ['あとで', close],
  ])
}
function award(e) {
  if (!e || save.extras.includes(e.title)) return
  save.extras.push(e.title)
  save.money += e.reward
  persist()
  close()
  hud()
  interact()
  audio.chime()
  notify('お礼をもらった　＋¥' + e.reward)
}
function cancelErrand() {
  work.stop()
  save.errand = ''
  save.cut = 0
  persist()
  hud()
  close()
  interact()
}
function help(e) {
  speaking = e.npc.g
  exchangeTime = 0
  hero.motion.act('talk', speaking.position)
  const outside = e.title === circular || e.title === mowing
  const warning =
    outside && save.errand
      ? '<p>今の「' +
        save.errand +
        '」は中断します。再び声をかけると最初から手伝えます。</p>'
      : ''
  panel('dialogue', e.title, '<p>' + e.body + '</p>' + warning, [
    [
      e.action,
      () => {
        close()
        if (!outside) {
          mode = 'pears'
          $('hud').inert = true
          import('./pears.js')
            .then(({ openPears }) => openPears(close, () => award(e)))
            .catch((error) => {
              console.error(error)
              close()
              notify('梨の選別を始められませんでした。もう一度お試しください。')
            })
          return
        }
        pin = null
        album.select(null)
        save.errand = e.title
        save.cut = 0
        persist()
        hud()
        interact()
        notify(work.description())
      },
    ],
    ['またあとで', close],
  ])
}
function mapState() {
  return {
    p: pos(),
    line: guide(pos(), destination(), job, driving ? null : crowd.parked()),
    yaw,
    goal: destination(),
    pin: !!pin,
    car: car.position,
    cop: heat ? police.g.position : null,
    driving,
    extras: extras(),
    vendors,
    depot: delivery[0],
  }
}
function setPin(item, region = null) {
  if (album.point) album.select(null)
  pin = item
  hud()
  mode = ''
  openMap(region)
}
function openMap(region = null) {
  if (typeof region !== 'boolean')
    region =
      pos().z < -100 ||
      pos().z > 400 ||
      pos().x < -150 ||
      pos().x > 350 ||
      destination()?.z < -118 ||
      destination()?.x > 350 ||
      destination()?.x < -147
  if (mode === 'map') return close()
  panel(
    'map',
    '大川内山　散策図',
    '<canvas id="atlas" width="720" height="720" aria-label="大川内山の地図"></canvas>' +
      '<div class="map-key"><span>▲ 現在地</span><span style="color:' +
      (pin ? '#95f5e5' : '#ffd165') +
      '">◆ 目的地</span><span style="color:#8df5fb">？ 頼まれごと</span><span>▰ 軽トラ</span><span>箱 集荷場</span><span style="color:#f57f6b">■ 自販機</span></div>' +
      '<div class="map-caption"><strong>' +
      $('goal').textContent +
      '</strong>' +
      (destination() ? '　約 ' + round(dist(destination())) + ' m' : '') +
      '<small id="plan">' +
      (job < 0
        ? '地図を押すと、好きな場所を目的地にできます。'
        : '荷物の運搬中は配達ルートを表示します。') +
      '</small></div>',
    [
      ['里に戻る', close],
      ...(job < 0
        ? [
            [
              '散策先を選ぶ',
              () => openSights(panel, dist, setPin, () => openMap(region)),
            ],
          ]
        : []),
      ['夏の写真帳', album.open],
      ...(album.point
        ? [
            [
              '案内をやめる',
              () => {
                album.select(null)
                close()
              },
            ],
          ]
        : []),
      ...(save.errand && !pin && !album.point && job < 0 && !work.busy
        ? [
            [
              '手伝いを中断',
              () =>
                panel(
                  'menu',
                  '手伝いを中断しますか？',
                  '<p>「' +
                    save.errand +
                    '」は、声をかけると最初から手伝えます。</p>',
                  [
                    ['続ける', close],
                    ['中断する', cancelErrand],
                  ],
                ),
            ],
          ]
        : []),
      ...(pin
        ? [
            [
              '印を消す',
              () => {
                pin = null
                hud()
                close()
              },
            ],
          ]
        : []),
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
  if (job < 0) {
    $('atlas').className = 'selectable'
    $('atlas').onclick = (e) => {
      const item = markerAt(e, region)
      if (!item) {
        $('plan').textContent = '里の中で足を下ろせる場所を選んでください。'
        return
      }
      setPin(item, region)
    }
  }
}
function resetCar() {
  if (heat) return notify('追跡中は移動できません')
  endRun(false)
  work.stop()
  transfer = null
  car.rig.open(1, 0)
  driving = false
  speed = 0
  yaw = -2.72
  pitch = 0.111
  hero.g.visible = true
  hero.g.rotation.y = yaw
  player.set(84.7, ground(84.7, 61), 61)
  car.position.set(88.4, ground(88.4, 64.1), 64.1)
  car.rotation.y = yaw
  car.rig.ground()
  hero.motion.reset()
  close()
  hud()
}
function instructions() {
  const group = (title, items) =>
    '<section><h3>' +
    title +
    '</h3>' +
    items
      .map(([name, key]) => '<div>' + name + '<kbd>' + key + '</kbd></div>')
      .join('') +
    '</section>'
  panel(
    'instructions',
    '操作方法',
    '<div class="control-guide">' +
      group('里を歩く', [
        ['移動', 'W A S D'],
        ['走る', 'Shift'],
        ['見回す', 'ドラッグ・矢印'],
        ['話す・調べる', 'E'],
        ['跳ぶ', 'Space'],
        ['投石', 'Q'],
      ]) +
      group('軽トラ', [
        ['乗る・降りる', 'F'],
        ['進む・戻る', 'W S'],
        ['ハンドル', 'A D'],
        ['加速・ブレーキ', 'Shift・Space'],
        ['警笛', 'Q'],
        ['訳ありの荷物', 'R'],
      ]) +
      group('写真と散策', [
        ['地図', 'M'],
        ['夏の写真帳', 'B'],
        ['写真モード', 'V'],
        ['撮影の高さ', 'C'],
        ['ズーム', 'ホイール・＋−'],
        ['写真を保存', 'Enter'],
        ['空模様の変更', 'Y'],
      ]) +
      '</div><p>窯元の開いた入口から中へ進み、「調べる」を使うと絵付けができます。器物を壊したり、人を傷つけたりすると、駐在さんが追いかけてきます。</p><p>スマホでは左のスティックで移動し、画面をスワイプして見回します。右のボタンで調べたり、車を運転したりできます。</p>',
    [
      ['メニューに戻る', menu],
      ['続ける', close],
    ],
  )
}
function menu() {
  const tally = (label, current, total) =>
    '<div><span>' +
    label +
    '</span><b>' +
    current +
    ' <small>/ ' +
    total +
    '</small></b><i style="--done:' +
    (100 * current) / total +
    '%"></i></div>'
  panel(
    'menu pause',
    'ばあちゃんの夏休み',
    '<div class="pause-place">佐賀県　伊万里市　大川内山<span>風鈴まつり</span></div>' +
      (saveUnavailable
        ? '<span class="unsaved">この端末では進行を保存できません</span>'
        : '') +
      '<div class="completion">' +
      tally('物語', save.step, steps.length) +
      tally('頼まれごと', save.extras.length, side.length) +
      '</div>' +
      '<div class="pause-goal"><small>◆　' +
      $('quest').textContent +
      '</small>' +
      $('goal').textContent +
      '</div>',
    [
      ['続ける', close],
      ...(!driving && !transfer && !heat && !work.busy
        ? [
            [
              '写真モード（V）',
              () => {
                close()
                openCamera()
              },
            ],
          ]
        : []),
      ['夏の写真帳（B）', album.open],
      ['里の地図', openMap],
      [
        weatherLabel(),
        (e) => {
          e.currentTarget.textContent = changeWeather()
        },
      ],
      [
        pictureLabel(),
        (e) => {
          nextPicture()
          e.currentTarget.textContent = pictureLabel()
        },
      ],
      ['操作方法', instructions],
      ['出発地点に戻る', resetCar],
      [
        '時間を進める',
        () => {
          if (heat) return notify('追跡中は休めません')
          save.minute =
            save.minute < 520
              ? 570
              : save.minute < 900
                ? 1040
                : save.minute < 1100
                  ? 1140
                  : 389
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
let transfer = null
function ride() {
  if (transfer || work.busy || (!driving && hero.motion.busy)) return
  if (!driving && dist(car.position) >= 3.45) {
    notify(
      '軽トラまで ' +
        Math.ceil(dist(car.position)) +
        ' m　・　地図の車マークへ',
    )
    return
  }
  if (driving && abs(speed) > 1.55) {
    notify('ブレーキで軽トラを停めてから降りよう')
    return
  }
  transfer = getInOrOut(
    hero,
    car,
    crowd,
    !driving,
    yaw,
    (entered, cancelled) => {
      transfer = null
      if (cancelled) {
        notify('ドアのそばに移動しよう')
        return
      }
      driving = entered
      hero.g.visible = !entered
      lookTime = 0
      if (entered) audio.tone(93, 0.34, 0.23, 47)
      hud()
    },
  )
  if (!transfer) {
    notify('ドアを開けられる場所に移動しよう')
    return
  }
  speed = 0
  if (driving) endRun(false)
}
function paint(floor) {
  release()
  audio.rev(-1)
  mode = 'workshop'
  $('hud').inert = true
  openWorkshop(floor, () => {
    close()
    interact()
  })
}
const wishes = {
  shrine: 'ハル「どうか、まつりの晩まで晴れてくんしゃい」',
  hall: 'ハル「今年も、みんなで風鈴の音を聞けますように」',
  memorial: 'ハル「今年も、こがんきれいな器が焼けましたよ」',
}
function pray(site) {
  if (hero.motion.busy || hero.motion.praying) return
  const shrine = site.kind === 'shrine'
  // Look at the box, doorway or stone offering table, even from the side.
  const distance = shrine ? 0.87 : 1.54
  hero.motion.act(shrine ? 'bow' : 'pray', {
    x: site.x - sin(site.yaw) * distance,
    z: site.z - cos(site.yaw) * distance,
  })
  notify(wishes[site.kind], 3700)
}
const calendarNotes = [
  '八日、朝六時。水路の泥上げ。長靴とスコップを持って集合。終わったら橋の下でスイカを冷やすこと。',
  '十三日、孫を駅まで迎えに。畑のキュウリ、もう一本もぎっておく。馬の足にする割り箸も忘れんごと。',
  '十八日、夕方から公民館の草刈り。カーブミラーの下も伸びとる。軽トラに麦茶を二本、多めに積む。',
  '二十四日、朝のうちに梨の箱詰め。傷ものはハルさんへ。去年のジャムの空き瓶も一緒に返すこと。',
]
function readCalendar(i) {
  panel('dialogue', '八月のカレンダー', '<p>' + calendarNotes[i] + '</p>', [
    ['読み終える', close],
  ])
}
function interact() {
  action = null
  let label = '',
    k = 'E'
  const floor = !driving && shopAt(player.x, player.z)
  if (!driving && job < 0 && !work.busy && work.range() < 2.35) {
    label = work.label()
    action = work.begin
  }
  if (!action && !driving && job < 0 && !work.busy && !hero.motion.praying) {
    const site = sights.find(
      (a) =>
        a.kind !== 'barn' &&
        (a.kind !== 'shrine' || floor?.shrine) &&
        dist(a) < 1.69,
    )
    if (site) {
      label = site.kind === 'shrine' ? 'お参りする' : '手を合わせる'
      action = () => pray(site)
    } else if (surfaceAt(player.x, player.z) === 'stone') {
      const i = calendars.findIndex((a) => dist(a) < 2.55)
      if (i >= 0) {
        label = 'カレンダーを読む'
        action = () => readCalendar(i)
      }
    }
  }
  if (!action && floor && !floor.shrine) {
    label = '器の絵付け体験'
    action = () => paint(floor)
  }
  if (!action && !driving && album.near) {
    label = '写真帳の一枚を撮る'
    action = () => openCamera()
  }
  if (!action && job < 0 && !driving && goal() && dist(goal()) < 2.95) {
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
  if (transfer || work.busy || scenic || (heat && action !== ride)) {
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
  if (work.busy || transfer) return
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
      if (crowd.canStand(x, z, 0.29) && score < best) {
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
  if (crowd.canStand(p.x + x, p.z, r)) {
    p.x += x
    moved = true
  }
  if (crowd.canStand(p.x, p.z + z, r)) {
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
function splash(p, level) {
  wetStep(p, t, 1.75)
  audio.wade(0.89)
  // A crown of small drops falls back onto the same patch of water.
  for (let i = 0; i < 10; i++) {
    const a = 2.39996 * i + 0.36 * Math.random()
    const h = 0.096 + 0.29 * Math.random(),
      v = 0.39 + 0.83 * Math.random()
    const vy = Math.sqrt(20 * h)
    const o = ball(
      scene,
      i % 2 ? 0xd9eff1 : 0xb4cac6,
      p.x,
      level + 0.012,
      p.z,
      0.011,
      0.021,
      0.011,
    )
    o.castShadow = false
    particles.push({
      o,
      vx: v * cos(a),
      vy,
      vz: v * sin(a),
      life: 0.2 * vy,
      kind: 'drop',
    })
  }
}
function smash(b, vx, vz) {
  b.g.visible = false
  b.back = t + 48
  scatterCargo(b, vx, vz)
  audio.hit(1450, 0.3, 0.7)
  if (b.can) audio.tone(1020, 0.48, 0.21, 300)
}
function throwRock() {
  if (transfer) return
  if (driving) {
    crowd.horn()
    audio.tone(390, 0.49, 0.32)
    audio.tone(316, 0.48, 0.22)
    return
  }
  hero.motion.cast(yaw)
}
function releaseStone() {
  const aim = hero.motion.angle
  let p = player,
    a = aim,
    d = 8,
    best = 0.24
  for (let b of breakables) {
    let offset = abs(angle(Math.atan2(p.x - b.x, p.z - b.z) - aim)),
      r = dist(b)
    if (b.g.visible && r < 12 && offset < best) {
      d = r
      best = offset
      a = Math.atan2(p.x - b.x, p.z - b.z)
    }
  }
  const origin = hero.motion.stoneOrigin()
  const endX = p.x - sin(a) * d,
    endZ = p.z - cos(a) * d
  const flight = clamp(d / 13.4, 0.18, 0.9)
  const level = waterAt(endX, endZ) ?? footing(endX, endZ) + 0.217
  particles.push({
    o: ball(scene, 0x555057, origin.x, origin.y, origin.z, 0.062, 0.043, 0.054),
    vx: (endX - origin.x) / flight,
    vy: 5 * flight + (level - origin.y) / flight,
    vz: (endZ - origin.z) / flight,
    life: 1.7,
    kind: 'stone',
  })
  audio.hit(2000, 0.15, 0.12)
}
function effects(dt) {
  updateCargo(dt)
  for (let b of breakables)
    if (!b.g.visible && b.back < t && dist(b) > 7) b.g.visible = true
  let damage = 0
  const vehicle = driving ? crowd.parked() : null
  if (driving && abs(speed) > 0.68)
    for (let b of breakables)
      if (b.g.visible && overlaps(b.x, b.z, vehicle, b.can ? 0.13 : 0.29)) {
        smash(b, -sin(car.rotation.y) * speed, -cos(car.rotation.y) * speed)
        damage++
      }
  for (let i = particles.length - 1; i >= 0; i--) {
    let u = particles[i],
      p = u.o.position
    p.x += u.vx * dt
    p.y += u.vy * dt
    p.z += u.vz * dt
    u.vy -= dt * 10
    u.life -= dt
    if (u.kind === 'stone') {
      u.o.rotation.x += dt * 13.8
      u.o.rotation.z += dt * 6.4
      let b = breakables.find(
        (b) =>
          b.g.visible && dist(b, p) < 0.48 && p.y - ground(p.x, p.z) < 0.86,
      )
      if (b) {
        smash(b, u.vx, u.vz)
        damage++
        u.life = 0
      } else if (crowd.stone(p, u.vx, u.vz)) {
        damage++
        u.life = 0
      } else if (
        collides(p.x, p.z, 0.06, true, p.y) ||
        (overlaps(p.x, p.z, crowd.parked(), 0.06) &&
          p.y < car.position.y + 1.77)
      )
        u.life = 0
      if (u.life > 0) {
        const level = waterAt(p.x, p.z)
        if (level !== undefined) {
          if (p.y <= level + 0.02) {
            splash(p, level)
            u.life = 0
          }
        } else if (p.y < footing(p.x, p.z)) u.life = 0
      }
    }
    if (u.life <= 0) {
      scene.remove(u.o)
      particles.splice(i, 1)
    }
  }
  if (damage) alertCop(damage > 2 ? 2 : 1)
  followFireworks(dt, pos())
}
function jump() {
  if (!driving && !transfer) hero.motion.jump()
}
function input(code) {
  if (code === 'KeyY' && !mode) {
    const title = changeWeather()
    if (!scenic) notify(title)
    return
  }
  if (scenic) {
    finderInput(code)
    return
  }
  if (code === 'KeyB' && !mode && !transfer && !work.busy) {
    album.open()
    return
  }
  if (code === 'KeyV' && !mode && !driving && !transfer && !heat) {
    openCamera()
    return
  }
  if (code === 'Escape') {
    if (mode === 'sights') $('panel').querySelector('.primary').click()
    else if (mode === 'instructions') menu()
    else if (mode) close()
    else menu()
    return
  }
  if (
    code === 'KeyM' &&
    (!mode || mode === 'map' || mode === 'sights' || mode === 'menu pause')
  ) {
    openMap()
    return
  }
  if (mode) {
    if (mode === 'dialogue' && (code === 'KeyE' || code === 'Enter'))
      $('panel').querySelector('button').click()
    return
  }
  if (transfer || work.busy) return
  if (code === 'KeyE') use()
  if (code === 'KeyF') ride()
  if (code === 'KeyR' && driving && job < 0) requestRun()
  if (code === 'Space') jump()
  if (code === 'KeyQ') throwRock()
}
addEventListener('keydown', (e) => {
  if (!$('loading').hidden) return
  if (
    mode === 'workshop' ||
    mode === 'pears' ||
    e.metaKey ||
    e.ctrlKey ||
    e.altKey
  )
    return
  if (
    (mode || scenic) &&
    (e.code === 'Space' || e.code === 'Enter') &&
    e.target.tagName === 'BUTTON'
  )
    return
  audio.unlock()
  if (
    (scenic && e.code === 'Enter') ||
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
  if (mode) return
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
  canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove = (e) => {
  if (e.pointerId === drag?.id && !mode) {
    yaw -= (e.clientX - drag.x) * 0.005 * zoom()
    pitch = clamp(
      pitch + (e.clientY - drag.y) * 0.004 * zoom(),
      scenic ? -0.96 : -0.18,
      scenic ? 1.32 : 0.84,
    )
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
// Leave two short wakes behind the trailing axle. Reuse the same water
// test and ripple budget as a footstep, including when backing out.
let lastWake = -1
function tyreWakes(body, speed) {
  const pace = abs(speed)
  if (pace < 0.54 || t - lastWake < max(0.123, 0.46 / pace)) return
  lastWake = t
  const axle = speed > 0 ? 1.017 : -0.905
  const force = min(1.6, 0.69 + pace * 0.13)
  for (const side of [-0.648, 0.648]) {
    const x = body.x + body.c * side + body.s * axle
    const z = body.z - body.s * side + body.c * axle
    if (!surfaceAt(x, z)) wetStep({ x, z }, t, force)
  }
}
function drive(dt, x, z, fast) {
  let a = car.rotation.y,
    p = car.position
  // Lifting off the accelerator lets the truck coast. The cruising speed
  // caps positive torque, never the truck's momentum.
  const limit = fast ? 17 : 11
  if (abs(z) < 0.1 || key('Space'))
    speed = Math.sign(speed) * max(0, abs(speed) - dt * (key('Space') ? 24 : 4))
  else if (z < 0 && speed > limit) speed = max(limit, speed - 2.72 * dt)
  else speed = clamp(speed - z * dt * 9, -6, Math.max(limit, speed))
  a -=
    x * dt * (1.16 + min(abs(speed) * 0.08, 0.71)) * clamp(speed / 1.78, -1, 1)
  let dx = -sin(a) * speed * dt,
    dz = -cos(a) * speed * dt
  const proposed = vehicleBody(p.x + dx, p.z + dz, a)
  if (
    carBlocked(proposed) ||
    crowd.hitCar(proposed, speed) ||
    abs(ground(p.x + dx, p.z + dz) - ground(p.x, p.z)) >
      0.47 * hypot(dx, dz) + 0.015
  ) {
    if (abs(speed) > 3) audio.hit(330, 0.3, 0.6)
    speed *= -0.23
  } else {
    car.rotation.y = a
    car.rig.roll(speed * dt, -x * 0.398)
    p.x += dx
    p.z += dz
    tyreWakes(proposed, speed)
  }
  car.rig.ground()
  if (lookTime <= 0) yaw += angle(car.rotation.y - yaw) * min(1, dt * 5)
  audio.rev(abs(speed))
  $('speed').textContent = round(abs(speed) * 3.6) + ' km/h'
}
const eyeTarget = new T.Vector3()
let shoulder = 0,
  catView = 0,
  room = 0,
  armLength = 3.61
function compose(dt) {
  const subject =
    !driving && !transfer && (work.busy ? work.target() : attention())
  const distance = subject ? dist(subject) : 100
  let frame = 0
  if (subject && distance < 3.6) {
    const dot =
      ((player.x - subject.x) * sin(yaw) + (player.z - subject.z) * cos(yaw)) /
      max(0.001, distance)
    frame =
      clamp((3.6 - distance) / 1.41, 0, 1) * clamp((dot - 0.18) / 0.54, 0, 1)
  }
  const touch = 1 - Math.exp(-dt * 7.6)
  const inside = !driving && shopAt(player.x, player.z)
  shoulder += ((inside ? 0 : frame) - shoulder) * touch
  catView +=
    ((frame && subject.y < player.y + 0.72 ? frame : 0) - catView) * touch
  room +=
    ((inside?.shrine ? 0.33 : inside ? 1 : 0) - room) *
    (1 - Math.exp(-dt * 14.5))
  armLength = min(7, armLength + dt * 7.4)
}
function attention() {
  let closest = 3.66,
    focus
  for (const a of crowd.cast) {
    const d = dist(a.p, player)
    if (d < closest) {
      closest = d
      focus = eyeTarget.copy(a.p)
      focus.y +=
        a.actor.kind === 'kid' ? 1.21 : a.actor.kind === 'elder' ? 1.38 : 1.56
    }
  }
  if (dist(tama.a.position, player) < closest) {
    focus = eyeTarget.copy(tama.a.position)
    focus.y += 0.317
  }
  return focus
}
// Dialogue pauses the simulation clock and pursuit. Keep the two people
// responding to one another during the conversation.
function converse(dt) {
  exchangeTime += dt
  const focus = speaking.position
  const aim = Math.atan2(player.x - focus.x, player.z - focus.z)
  yaw += angle(aim - yaw) * (1 - Math.exp(-dt * 4.4))
  const npc = people.find((a) => a.g === speaking)
  if (npc) {
    npc.g.rotation.y +=
      angle(aim + pi - npc.g.rotation.y) * (1 - Math.exp(-dt * 4.4))
    const gesture = 0.31 + 0.137 * sin(exchangeTime * 3.14)
    npc.animate(t + exchangeTime, 0, 0, 0, 0, gesture)
    npc.trunk.rotation.y = 0.064 * sin(exchangeTime * 1.61)
    npc.head.rotation.x += 0.046 * sin(exchangeTime * 4.84) - 0.061
  } else tama.update(t + exchangeTime, dt, player, false)
  hero.motion.move(dt, 0, 0, 0, () => {})
  hero.motion.update(dt, 0, attention())
  compose(dt)
}
let nextBell = 1.7
// Use the planted foot, including on the walk around the truck. The
// shoes can be on opposite sides of a threshold, grass verge or paddy.
function soundStep(foot, fast, landing = false) {
  const { x, z, side } = foot
  const floor = surfaceAt(x, z)
  const force = landing ? 1.71 : fast ? 1.29 : 1
  if (!floor && wetStep(foot, t, force)) {
    audio.wade(force, side)
    return
  }
  audio.footfall(
    fast,
    !floor && roadMargin(x, z) < -0.04,
    floor === 'wood',
    side,
    landing,
  )
}
function update(dt) {
  t += dt
  weatherTime(dt)
  adjustFinder(dt)
  save.minute += dt * 0.43
  if (save.minute >= 1210) save.minute = 370
  let x = clamp(key('KeyD') - key('KeyA') + joystick[0], -1, 1),
    z = clamp(key('KeyS') - key('KeyW') + joystick[1], -1, 1),
    fast = key('ShiftLeft') || key('ShiftRight')
  yaw += (key('ArrowLeft') - key('ArrowRight')) * dt * 2.2 * zoom()
  pitch = clamp(
    pitch + (key('ArrowDown') - key('ArrowUp')) * dt * zoom(),
    scenic ? -0.96 : -0.18,
    scenic ? 1.32 : 0.84,
  )
  lookTime -= dt
  if (heat && scenic) toggleFinder()
  if (transfer) yaw = transfer.update(dt, yaw, soundStep)
  else if (driving) drive(dt, x, z, fast)
  else {
    audio.rev(-1)
    $('speed').textContent = ''
    const v =
      (fast ? (boost > 0 ? teaSpeed : runningSpeed) : walkingSpeed) /
      max(hypot(x, z), 1)
    const vx = (x * cos(yaw) + z * sin(yaw)) * v,
      vz = (-x * sin(yaw) + z * cos(yaw)) * v
    const guided = work.pace(dt)
    hero.motion.move(
      dt,
      guided ? guided[0] : vx,
      guided ? guided[1] : vz,
      crowd.stumble,
      (dx, dz) => crowd.walk(player, dx, dz, !guided && fast),
    )
    const events = hero.motion.update(
      dt,
      crowd.stumble,
      work.busy ? work.target() : attention(),
    )
    if (events.landing) soundStep(player, fast, true)
    else if (events.step) soundStep(events.step, fast)
    if (events.takeoff) audio.hit(556, 0.091, 0.133)
    if (events.stone) releaseStone()
  }
  celebration.act(t, pos(), save.step === steps.length, save.minute)
  crowd.update(dt, pos(), driving, speed)
  cyclist.update(dt, pos(), driving, weather.rain)
  compose(dt)
  tama.update(t, dt, pos(), save.step > 3)
  wheel.rotation.x += dt * wheel.userData.omega
  if (t >= nextBell) {
    const listener = pos()
    let nearest = 14,
      chime
    for (const source of bellLocations) {
      const d = dist(source, listener)
      if (d < nearest) {
        nearest = d
        chime = source
      }
    }
    if (chime) {
      const side =
        ((chime.x - listener.x) * cos(yaw) -
          (chime.z - listener.z) * sin(yaw)) /
        max(1, nearest)
      audio.chime(
        (0.86 - 0.054 * nearest) * (driving ? 0.36 : 1 - room * 0.53),
        side * 0.78,
      )
      nextBell = t + (1.48 + 3.75 * Math.random()) * (1 - 0.35 * weather.rain)
    } else nextBell = t + 0.68
  }
  if (Math.floor(t * 10) !== Math.floor((t - dt) * 10)) {
    if (Math.floor(t * 2) !== Math.floor((t - dt) * 2))
      waterDistance = Math.min(
        ...osm.water
          .filter((b) => b[2] > 2)
          .map((b) => nearest(pos().x, pos().z, b[1])),
      )
    audio.environment(t, waterDistance, night, room, driving, weather.rain)
  }
  effects(dt)
  pursue(dt)
  shipment(dt)
  album.update()
  if (
    pin &&
    dist(pin) < (pin.name ? (driving ? 3.25 : 1.48) : driving ? 4.1 : 2.52)
  ) {
    const arrival = pin.name || '印の場所'
    pin = null
    hud()
    notify(arrival + 'に着きました')
  }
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
const day = new T.Color(0xfff3de),
  dusk = new T.Color(0xff9160),
  morning = new T.Color(0xffba76),
  skyLight = new T.Color(0xdeeefe),
  skyShade = new T.Color(0xaabeda),
  warmGround = new T.Color(0xf4d8ba),
  coolGround = new T.Color(0xd2c8bc),
  dayFog = new T.Color(0x90adc0),
  dawnFog = new T.Color(0xe2c299),
  eveFog = new T.Color(0xb5848a)
let previous = -1,
  night = -1,
  previousRain = -1
const cloud = new T.Color(0x869fac)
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
  const rain = weather.rain
  if (previous === m && previousRain === rain) return
  previousRain = rain
  previous = m
  $('time').textContent =
    String(Math.floor(m / 60)).padStart(2, '0') +
    ':' +
    String(m % 60).padStart(2, '0')
  night = clamp((m - 994) / 140, 0, 1)
  const dawn = (solar.dawn.value = 1 - T.MathUtils.smoothstep(m, 350, 502))
  const warm = T.MathUtils.smoothstep(m, 916, 1134)
  sun.intensity = (3.81 - night * 3.17 - dawn * 0.62) * (1 - 0.966 * rain)
  sun.color
    .copy(day)
    .lerp(morning, dawn * 0.83)
    .lerp(dusk, warm)
  ambient.intensity =
    (1.866 - night * 1.041 - dawn * 0.345) * (1 + 0.076 * rain)
  ambient.color.copy(skyLight).lerp(skyShade, Math.max(night, 0.43 * dawn))
  ambient.groundColor
    .copy(warmGround)
    .lerp(coolGround, Math.max(rain, 0.6 * dawn))
  scene.fog.color
    .copy(dayFog)
    .lerp(eveFog, night)
    .lerp(dawnFog, dawn * 0.45)
    .lerp(cloud, rain * 0.74)
  scene.fog.density = 0.00213 + 0.00331 * rain + 0.00061 * dawn * (1 - rain)
  panorama.material.color.setRGB(
    1 - night * 0.37 - dawn * 0.124,
    1 - night * 0.67 - dawn * 0.25,
    1 - night * 0.69 - dawn * 0.24,
  )
  glow.opacity = night * 0.49
  glow.visible = night > 0.05
  lights.forEach((m) => (m.emissiveIntensity = 0.054 + night * 1.83))
  const overcast = rain > 0.5
  $('sun').style.color = overcast
    ? '#adcce3'
    : night > 0.55
      ? '#f99a6f'
      : '#ffd165'
  $('sun').classList.toggle('rain', overcast)
}
function marker() {
  let target = destination(),
    m = $('marker')
  m.hidden =
    !target ||
    album.near ||
    (!album.point &&
      (target === work.target() ? work.range() < 2.35 : dist(target) < 2.95) &&
      job < 0) ||
    !!mode
  if (m.hidden) return
  vec.set(target.x, target.y ?? ground(target.x, target.z), target.z)
  vec.y +=
    target === work.target() ||
    (!pin && !album.point && save.step === 3 && job < 0)
      ? 0.91
      : 2.18 + sin(t * 2.5) * 0.071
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
const boardingCenter = new T.Vector3()
function frameCamera() {
  const seated = transfer ? transfer.weight : Number(driving)
  const p = transfer
    ? boardingCenter.copy(player).lerp(car.position, seated)
    : pos()
  const inside = !driving && shopAt(p.x, p.z)
  // Ease over Haru's shoulder through release and impact so her body
  // never obscures the splash, the tumbling pail or a bystander's reaction.
  const throwing = driving || transfer ? 0 : hero.motion.casting * (1 - room)
  const offset = max(shoulder * (1 - room), 0.83 * throwing)
  let l = 3.61 + 2.81 * seated - 3.33 * room - 0.84 * offset - 0.61 * catView
  let h =
    1.12 +
    0.42 * seated +
    0.297 * room -
    0.166 * offset -
    0.175 * catView +
    0.39 * throwing
  const dx = sin(yaw) * cos(pitch) + cos(yaw) * offset * 0.497
  const dz = cos(yaw) * cos(pitch) - sin(yaw) * offset * 0.497
  const up =
    sin(pitch) + (driving ? 0.2 : 0.111) + 0.149 * offset + 0.222 * catView
  const base = p.y - (driving ? 0 : hero.motion.lift * 0.54)
  const body = crowd.parked()
  let raise = 0
  for (let i = 0.12; i <= l + 0.15; i += 0.118) {
    const x = p.x + dx * i,
      z = p.z + dz * i,
      eye = base + h + up * i
    if (!driving && !transfer && overlaps(x, z, body, 0.217)) {
      const front = (x - body.x) * body.s + (z - body.z) * body.c < -0.31
      raise = max(raise, car.position.y + (front ? 2.14 : 1.415) - eye)
    }
    if (!crowd.free(x, z, 0.23)) raise = max(raise, ground(x, z) + 2.093 - eye)
    if (
      collides(x, z, 0.208, true, eye + raise) ||
      footing(x, z) > eye + raise - 0.26
    ) {
      armLength = max(0.09, i - 0.19)
      break
    }
  }
  l = min(l, armLength)
  if (!driving && !inside && l < 1.65) h += 0.44 * (1 - l / 1.65)
  if (driving && l < 2.7) h += 0.69 * (1 - l / 2.7)
  camera.position.set(p.x + dx * l, base + h + up * l + raise, p.z + dz * l)
  camera.position.y = max(
    camera.position.y,
    footing(camera.position.x, camera.position.z) + 0.42,
  )
  const side = (0.233 * offset + 0.441 * throwing) * min(1, l)
  camera.lookAt(
    p.x + cos(yaw) * side,
    base + h + (driving ? 0.04 : 0.12) * l - 0.22 * offset - 0.356 * catView,
    p.z - sin(yaw) * side,
  )
  if (!driving && !transfer) hero.g.visible = l > 0.938
  if (scenic) {
    hero.g.visible = false
    camera.position.set(player.x, player.y + eyeLevel, player.z)
    camera.rotation.set(-pitch, yaw, 0, 'YXZ')
  }
  return p
}
function render() {
  const p = frameCamera()
  const inside = !driving && shopAt(p.x, p.z)
  work.update(t, pos(), !driving && !transfer)
  camera.updateMatrixWorld()
  panorama.position.copy(camera.position)
  sun.target.position.copy(p)
  // High midsummer noon and long afternoon shadows across the valley.
  const { height, azimuth } = sunPosition()
  sun.position
    .copy(p)
    .add(
      vec.set(
        66 * cos(height) * sin(azimuth),
        66 * sin(height),
        66 * cos(height) * cos(azimuth),
      ),
    )
  lighting()
  solar.sunRay.value.subVectors(sun.position, sun.target.position).normalize()
  solar.twilight.value = night
  solar.drift.value = t * 0.004
  breeze()
  marker()
  crowd.draw(camera, mode)
  cull(p.x, p.z)
  if (!scenic) drawMap(mapState())
  const end = driving && job < 0 && dismount(destination())
  const park = end && dist(end) < 6.2 && !heat
  const prompt = park
    ? abs(speed) > 1.49
      ? 'ここで停車しよう'
      : 'ここからは歩いて行こう　・　降りる'
    : ''
  if ($('hint').textContent !== prompt) $('hint').textContent = prompt
  const sight = sights.find(
    (a) => dist(a, p) < (a.kind === 'barn' ? 9.4 : 12.7),
  )
  $('district').textContent =
    sight?.name ??
    (inside
      ? '窯元の店内'
      : hypot(p.x - 47.5, p.z - 187) < 10
        ? '水車小屋'
        : p.x > 40 && p.x < 67 && p.z < -29 && p.z > -68
          ? '関所跡の田んぼ'
          : hypot(p.x + 763.5, p.z + 714.5) < 18
            ? '北の林道の高台'
            : p.z < -330
              ? '大川内の田園'
              : p.z < -44
                ? '関所跡'
                : p.z < 10 && p.x > 29 && p.x < 75
                  ? 'まつり広場'
                  : p.z < 13 && p.x >= 75
                    ? '藩窯橋北詰'
                    : p.z < 32 && p.x > 68 && p.x < 90
                      ? '鍋島藩窯橋'
                      : p.x < 44 && p.z > 65 && p.z < 288
                        ? '鍋島藩窯公園'
                        : p.x < 61
                          ? '川沿いの小径'
                          : p.x > 145
                            ? '陶祖通り坂'
                            : '窯元通り')
  current(t, weather.rain, weather.wet)
  rainfall(t)
  wind(t, driving ? null : player, crowd.parked())
  driftOnStream(t)
  fauna(t, Math.max(night, weather.rain), p)
  car.rig.occupant?.(hero, driving, night, speed, key('Space'), t)
  reflections(p, t, night, hero.g, car, waterLayer, scenic)
  develop()
  expose(album.record)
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
renderer.setAnimationLoop((now) => {
  let dt = min(0.14, (now - then) / 1000)
  then = now
  if (!loading.ready || (mode && !(mode === 'dialogue' && speaking))) return
  tune(renderer, dt)
  while (dt > 0) {
    let s = min(0.025, dt)
    if (mode === 'dialogue') converse(s)
    else update(s)
    dt -= s
  }
  render()
  $('loading').hidden = true
})
