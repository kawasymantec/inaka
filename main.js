import {
  weather,
  clearSky,
  weatherLabel,
  weatherName,
  weatherTime,
  rainfall,
  changeWeather,
} from './shower.js'
import { openWorkshop } from './workshop.js'
import { setSchoolDays } from './schoolDays.js'
import { homeSite, tvSite } from './haruHome/plot.js'
import { createStay } from './haruHome/stay.js'
import { openingScreen } from './hakuji/loading.js'
import { releaseVillageBuffers } from './hakuji/villageBuffers.js'
import { createScore } from './hakuji/score.js'
import { createPortrait } from './tale/portrait.js'
import { createPrologue } from './prologue/index.js'
import { createStory } from './tale/story.js'
import { createFieldwork, circular, mowing } from './fieldwork.js'
import { neighbourhood } from './postAndPears.js'
import { createVergeWork } from './vergeWork.js'
import { createAlbum } from './scrapbook.js'
import './album.css'
import { pictureLabel, pictureName, nextPicture, tune } from './quality.js'
import { createFpsMeter } from './fps.js'
import { fair } from './festival.js'
import { byCounter, games, snacksById, yen } from './fair/program.js'
import { setHairpin } from './fair/hairpin.js'
import { snacks } from './fair/snacks.js'
import { launch, followFireworks } from './hanabi.js'
import { fauna } from './fauna.js'
import { develop, releasePictureBuffers } from './finish.js'
import { solar } from './vista.js'
import { summerLight } from './summerLight.js'
import { wetTiles } from './architecture.js'
import { osm, nearest, footing, shopAt } from './terrain.js'
import { path, guide, dismount } from './routing.js'
import {
  T,
  renderer,
  loading,
  releasePhotoUploads,
  scene,
  camera,
  ambient,
  bounce,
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
  haruHome,
  waterLayer,
  cull,
} from './world.js'
import { meadow } from './meadow.js'
import { wind } from './plants.js'
import {
  scenic,
  toggleFinder,
  expose,
  finderInput,
  zoom,
  eyeLevel,
  adjustFinder,
  liftCamera,
} from './viewfinder.js'
import { surfaceAt } from './planting.js'
import { current, releaseTerrain } from './landscape.js'
import { driftOnStream } from './drifters.js'
import { waterAt, wetStep } from './ripples.js'
import { footLevel, riverStep, riverPace, fordDepth } from './wading.js'
import { scatterCargo, updateCargo } from './cargoImpact.js'
import { reflections, releaseReflections } from './reflections.js'
import { createCrowd } from './crowd.js'
import { countryRide } from './countryRide.js'
import { createTrail } from './hunt/trail.js'
import { createWildlife, wildSites } from './wildlife/index.js'
import { createBugHunt } from './bugs/index.js'
import { fragileHit, breakFragile, updateFragile } from './shatter.js'
import { createRoamingRifle } from './hunt/roaming.js'
import { fishingSpot } from './fishing/site.js'
import { species } from './fishing/record.js'
import { hunter, mountainDistrict } from './hunt/site.js'
import {
  huntGoal,
  hunterPlace,
  huntEntrance,
  huntVisit,
  isHuntPin,
} from './hunt/visit.js'
import {
  carBlocked,
  obstacleAt,
  vehicleBody,
  overlaps,
  roadMargin,
  riverMargin,
  intersects,
} from './collision.js'
import { pedal } from './pedal.js'
import { falls } from './fallsProfile.js'
import { waterfall } from './waterfall.js'
const cascade = waterfall()
import { getInOrOut } from './boarding.js'
import { person, truck, kindForLook } from './people.js'
import { openStreet, shopBook, counterNear } from './shops/stores.js'
import { shopView } from './shopLocations.js'
function resident(x, z, face, outfit, variant = 0) {
  const look = { face, outfit, variant }
  return person(x, z, undefined, kindForLook(look), false, look)
}
import { express, openMouth } from './heads.js'
import { town } from './conversations.js'
import { storyVoices } from './voices.js'
import { caught, dialogueShot } from './encounters.js'
const $ = (id) => document.getElementById(id)
const fps = createFpsMeter($('fps'))
let profiler
function describeFrame(r) {
  const p = pos()
  r.x = p.x
  r.z = p.z
  r.heading = yaw
  r.pitch = pitch
  r.place = $('district').textContent
  r.mode = driving ? '軽トラ' : bicycle.riding ? '自転車' : '徒歩'
  r.time = $('time').textContent
  r.weather = weatherName()
  r.quality = pictureName()
}

// Load the report, recorder and optional GPU extension only on request.
async function openProfiler(event) {
  const button = event?.currentTarget
  if (button) button.disabled = true
  try {
    if (!profiler) {
      const { createProfiler } = await import('./profiling/index.js')
      profiler = createProfiler(renderer, panel, menu, close, describeFrame)
    }
    if (!button) profiler.start()
    else if (button.isConnected && mode === 'menu pause') profiler.open()
  } catch (err) {
    console.error(err)
    notify('処理分析を開けませんでした。メニューからもう一度お試しください。')
  } finally {
    if (button) button.disabled = false
  }
}
import { walkingSpeed, runningSpeed, teaSpeed } from './motion.js'
const hero = person(84.7, 61, undefined, 'haru'),
  car = truck(),
  local = resident(85.8, 69.4, 0, 'artisan', 2)
local.g.rotation.y = 0.2
hero.g.rotation.y = car.rotation.y = -2.72
car.rig.ground()
import { drawMap, markerAt } from './map.js'
import { waypoint } from './waypoint.js'
import { sights, openSights, bikeSite, creek, cascades } from './sights.js'
import { calendars } from './farmyards.js'
import { fieldActivities, farmLinks } from './farming/activities.js'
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
for (const [x, z, range, face, outfit, variant, slope = 0] of [
  [78, 39, 5, 18, 'visitor', 0],
  [77, 2, 9, 3, 'local', 1],
  [69, -59, 5, 19, 'local', 3],
  [122, 126, 2, 12, 'visitor', 5],
  [109.56, 157, 3.91, 20, 'visitor', 4, -0.443],
  [84, 232, 3, 17, 'local', 1],
]) {
  const actor = resident(x, z, face, outfit, variant)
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
    'おう、ハルさん。ここの祭りにはね、あんたがおらんと、どうにもならんよ。水車小屋でフミさんが短冊をまとめよると。軽トラで受け取りに行ってくれんね？',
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
    'にゃあ。　煮干しと引き換えに、しわくちゃの短冊が落ちた。「じいちゃんと、もういちど、風鈴をつくれますように」これ、清さんが見たらなんて言うかね。',
    '短冊を拾う',
    200,
  ],
  [
    potter.g,
    'もう一度、ふたりで',
    '登り窯の清さんに届ける',
    '清さん',
    '湊がそんなことを……。手が震えるけん、今年で窯を閉めようと思っとった。絵付けをあの子に頼む手もあるか。ハルさん、あの子と一緒に、もう一度、やってみるよ。',
    '清さんの見本帳を開く',
    700,
  ],
  [
    girl.g,
    '夕暮れの風鈴まつり',
    '広場で最後の風鈴を飾る',
    '祭り当番の千夏',
    'これで十四個、ぜんぶ揃った！　ほら、清さんと湊くんが並んで歩いてきたよ。ハルばあちゃん、来年もこの音、一緒に聴こうね。',
    '最後の風鈴を飾る',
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
].map(([x, z, title, body, action, reward], i) => {
  const npc = resident(
    x,
    z,
    ...[
      [15, 'local', 2],
      [10, 'orchard', 0],
      [16, 'guide', 1],
    ][i],
  )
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
const treat = snacks(hero)
function wearPin(id) {
  setHairpin(hero.head, id)
  if (car.rig.driverHead) setHairpin(car.rig.driverHead, id)
}
wearPin(save.fair.pin)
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
const neighbours = people.slice()
const trail = createTrail()
const shuichi = resident(hunterPlace.x, hunterPlace.z, 9, 'hunter')
shuichi.g.rotation.y = hunterPlace.yaw
people.push(shuichi)
const shops = openStreet(people)
const counter = shopBook({
  shops,
  save,
  panel,
  pose,
  paint,
  sound: audio,
  persist() {
    persist()
    hud()
  },
  leave() {
    close()
    interact()
  },
  pin(item) {
    setPin(item)
  },
  present,
})
async function present(item, back) {
  close()
  mode = 'workshop'
  $('hud').inert = true
  const restore = () => {
    close()
    back()
  }
  try {
    const { viewPorcelain } = await import('./shops/porcelain.js')
    viewPorcelain({ item, close: restore })
  } catch (error) {
    console.error(error)
    restore()
    notify('器の準備ができませんでした。もう一度お試しください。')
  }
}
const stay = createStay({
  haruHome,
  save,
  panel,
  close,
  sound: audio,
  present,
  persist,
  notify,
  allowTime() {
    return canPlay() && !save.errand && !story.timeLocked
  },
  refresh() {
    hud()
    interact()
    if (stay.active) render()
  },
})
addEventListener('resize', () => {
  if (stay.active) render()
})
const crowd = createCrowd(people, walkers, car, (n) =>
  alertCop(n, driving || bicycle.riding ? 'collision' : 'bump'),
)
const cyclist = countryRide(crowd, (n) =>
  alertCop(n, driving || bicycle.riding ? 'collision' : 'bump'),
)
crowd.join(cyclist)
const residents = [...neighbours, cyclist, shuichi]
const chats = town({
  residents,
  cyclist,
  weather,
  save,
  hero,
  crowd,
  sound: audio,
  leave: close,
  panel,
  pose,
  setPin,
  enabled: () => canPlay() && !hero.motion.praying,
  notify,
})
const celebration = fair(crowd, kid, potter, widow, walkers)
const bicycle = pedal(hero, crowd, notify)
const onFoot = () => !driving && !bicycle.active && !transfer
const fields = fieldActivities({
  player,
  hero,
  save,
  sound: audio,
  panel,
  close,
  persist,
  notify,
  guide: setPin,
  hud,
  interact,
  enter() {
    mode = 'farming'
    treat.clear()
  },
  look(site) {
    treat.clear()
    pitch = max(site.pitch, pitch)
    if (dist(site) < 0.33) yaw = site.yaw
  },
})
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
  drag = null,
  lookTime = 0
let armed = false,
  catching = false,
  fishing = null,
  castFrom = null
const keys = new Set(),
  fingers = new Map(),
  particles = [],
  goal = () =>
    job >= 0 ? delivery[job] : story.goal() || steps[save.step]?.[0].position,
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
  boost = 0,
  boostName = '麦茶'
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
function endRun(success, silent = false) {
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
  } else if (!silent) notify('運搬中止　集荷場から再挑戦できます')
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
    } else if (job === 2 || job === 3) alertCop(2, 'cargo')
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
          boost = Math.max(60, boost)
          treat.clear()
          boostName = '麦茶'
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
function sunPosition(minute = mode === 'hunt' ? 846 : save.minute) {
  const hour = clamp((minute - 336) / 830, 0, 1)
  return {
    height: 0.081 + 1.194 * sin(hour * pi),
    azimuth: (0.5 - hour) * 3.671,
  }
}
function openCamera(
  item = album.near ? album.point : null,
  waitForSun = false,
) {
  if (!onFoot() || work.busy || heat || scenic) return
  toggleFinder()
  if (!item || !scenic) return
  if (item === creek) liftCamera()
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
  allowTime: () => !story.timeLocked,
  available: () => job < 0 && !heat && !transfer && !work.busy,
  onFoot,
  onSelect: (item) => {
    if (item) pin = null
    hud()
    interact()
  },
})
let storyLead = false
const leading = () => storyLead && !work.busy && save.step < steps.length
const destination = () =>
  job >= 0
    ? goal()
    : pin || album.point || (leading() ? goal() : work.target()) || goal()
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
  const tale = story.status()
  if (tale && job < 0) [$('quest').textContent, $('goal').textContent] = tale
  if (save.errand && job < 0 && !leading()) {
    $('quest').textContent = save.errand
    $('goal').textContent = work.description()
  }
  if (album.point) {
    $('quest').textContent = '夏の写真帳　' + album.point.title
    $('goal').textContent = album.near
      ? !onFoot()
        ? '降りて撮影しよう'
        : '撮影場所に到着　・　調べる'
      : album.point.district + 'に向かう'
  }
  if (pin) {
    $('quest').textContent = '自由散策'
    $('goal').textContent = pin.name
      ? pin.name + 'に向かう'
      : '地図に記した場所に向かう'
  }
  if (isHuntPin(pin)) {
    $('quest').textContent = '西の山の見回り'
    $('goal').textContent = huntGoal(pin)
  }
  $('hud').classList.toggle('excursion', !!pin)
  $('hud').classList.toggle('cycling', bicycle.riding)
  for (const icon of [$('task'), $('marker')])
    icon.querySelector('em').textContent = pin ? '●' : '!'
  $('money').textContent = save.money.toLocaleString('ja-JP')
  $('wanted').textContent = heat ? '★'.repeat(heat) + '☆'.repeat(3 - heat) : ''
  $('keys').innerHTML = (
    driving || bicycle.riding
      ? [
          ['W S', '前進・後退'],
          ['A D', 'ハンドル'],
          ['Space', 'ブレーキ'],
          ['F', '降りる'],
          ['Q', bicycle.riding ? 'ベル' : '警笛'],
          ['M', '地図'],
        ]
      : [
          ['W A S D', '移動'],
          ['Shift', '走る'],
          ['F', '乗車'],
          ['Q', '投石'],
          ...(save.tale.hunt.rewarded ? [['H', '猟銃']] : []),
          ['V', '写真'],
          ['G', '縁日'],
          ['M', '地図'],
        ]
  )
    .map(([k, a]) => '<span><kbd>' + k + '</kbd>' + a + '</span>')
    .join('')
  $('run').textContent = driving ? '加速' : bicycle.riding ? '立ちこぎ' : '走る'
  $('jump').textContent = driving || bicycle.riding ? '制動' : '跳ぶ'
  $('attack').textContent = driving ? '警笛' : bicycle.riding ? 'ベル' : '投石'
  fields.updateHud()
}
function release() {
  audio.bicycleDrive(0)
  keys.clear()
  fingers.clear()
  drag = null
  centerStick()
}
// One indirect key covers the open doorway or counter Haru is visiting.
// Keep its shader present in the street as well, to avoid compiling a
// second set of materials when a player walks in or talks to a vendor.
const counterLight = new T.PointLight(0xffefd1, 0, 5.8, 1.75)
scene.add(counterLight)
function counterGlow(inside) {
  const npc = speaking && people.find((a) => a.g === speaking)
  const site =
    npc?.shop ??
    (speaking && celebration.stalls.find((a) => a.actor.g === speaking)) ??
    (inside && shops.find((a) => a.floor === inside))
  if (!site) {
    counterLight.intensity = 0
    return
  }
  const { lens, x, y, z } = site
  counterLight.position.set(lens.x, y + 2.18, lens.z)
  const reach = hypot(x - lens.x, z - lens.z)
  // Bounce sunlight from the pale stone around the door. Lanterns pick
  // up the slack in the evening. Keep the glazed wares below clipping.
  counterLight.color.set(0xfff0d9).lerp(lantern, night)
  counterLight.intensity =
    Math.pow(reach, 1.75) *
    (0.67 + 0.31 * night) *
    (site.floor ? 1 : 0.74) *
    (speaking ? 1 : room * 0.78)
}
const lantern = new T.Color(0xffce94)
function pose(actor, shot) {
  if (speaking !== actor.g) exchangeTime = 0
  speaking = actor.g
  talkShot = (cam) => {
    hero.g.visible = false
    shot(cam, exchangeTime)
  }
  document.body.classList.add('in-talk')
}
let speaking = null,
  talkShot = null,
  exchangeTime = 0
function close() {
  stay.exit()
  audio.silence()
  if (talkShot) {
    hero.g.visible = true
    talkShot = null
    document.body.classList.remove('in-talk')
  }
  speaking = null
  mode = ''
  $('hud').inert = false
  $('overlay').hidden = true
  release()
}
function panel(name, title, body, actions) {
  fps.reset()
  profiler?.suspend()
  holster()
  audio.silence()
  delete $('panel').dataset.resident
  delete $('panel').dataset.track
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
  const finale = save.step === 5
  if (finale && !story.ready) return close()
  if (finale)
    ageUnlocked =
      save.tale.route === 'time' && !save.tale.endings.includes('time')
  const paid = finale ? story.hang() : true
  let step = steps[save.step++]
  hero.motion.act(save.step === 4 ? 'feed' : 'talk', step[0].position)
  if (save.step === 4) tama.feed(hero.motion)
  if (paid) save.money += step[6]
  save.minute = finale
    ? save.minute > 1130
      ? save.minute
      : 1115
    : Math.min(1090, save.minute + 58)
  close()
  hud()
  persist()
  if (finale) {
    firstFinale = paid
    story.finale()
    return
  }
  if (save.step === 5) {
    story.begin()
    return
  }
  if (save.step === 1) audio.line('haru-answer')
  else audio.chime()
  notify(
    '次の目的地を地図に記しました' + (step[6] ? '　＋¥' + step[6] : ''),
    3600,
  )
}
function talk() {
  const step = steps[save.step]
  speaking = step[0]
  exchangeTime = 0
  const npc = people.find((a) => a.g === speaking)
  if (npc) {
    talkShot = dialogueShot(npc, hero, crowd)
    document.body.classList.add('in-talk')
  }
  hero.motion.act('talk', step[0].position)
  panel('dialogue', step[3], '<p>' + step[4] + '</p>', [
    [step[5], complete],
    ['あとで', close],
    ...(npc ? [['立ち話', () => chats.speak(residents.indexOf(npc))]] : []),
  ])
  const clip = storyVoices[save.step]
  if (clip) audio.line(clip, save.step === 3 ? 'haru' : speaking)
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
  talkShot = dialogueShot(e.npc, hero, crowd)
  document.body.classList.add('in-talk')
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
        storyLead = false
        save.errand = e.title
        save.cut = 0
        persist()
        hud()
        interact()
        notify(work.description())
      },
    ],
    ['またあとで', close],
    ['立ち話', () => chats.speak(residents.indexOf(e.npc))],
  ])
  const i = side.indexOf(e)
  audio.speak(speaking, e.body, ['woman', 'olderWoman', 'man'][i], i)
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
  if (fields.gardening) return fields.toolbox()
  if (typeof region !== 'boolean')
    region =
      pos().z < -100 ||
      pos().z > 400 ||
      pos().x < -150 ||
      pos().x > 350 ||
      destination()?.z < -118 ||
      destination()?.z > 400 ||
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
      ...(canPlay() ? [['縁日で遊ぶ', () => openBooths()]] : []),
      ...(job < 0 ? [['物語手帳', () => story.notes()]] : []),
      ['夏の写真帳', album.open],
      ...(job < 0
        ? [['窯元の器手帖', () => counter.book(() => openMap(region))]]
        : []),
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
  treat.clear()
  work.stop()
  transfer = null
  bicycle.reset()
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
        ['立ち話', 'T'],
        ['物語手帳', 'J'],
        ['跳ぶ', 'Space'],
        ['投石', 'Q'],
      ]) +
      group('軽トラ・自転車', [
        ['乗る・降りる', 'F'],
        ['進む・戻る', 'W S'],
        ['ハンドル', 'A D'],
        ['加速・ブレーキ', 'Shift・Space'],
        ['警笛・ベル', 'Q'],
        ['訳ありの荷物（軽トラ）', 'R'],
      ]) +
      group('農機と菜園', [
        ['納屋の案内・道具を替える', 'E'],
        ['株を向いて手入れ', 'Q'],
        ['農機の前後・ハンドル', 'W S・A D'],
        ['作業機を上げ下げ', 'Space'],
        ['列の端で切り返す', 'E'],
        ['視点・報告・休憩', 'C・Enter・Esc'],
      ]) +
      group('川釣り・虫取り・狩猟', [
        ['虫取り網を出す・しまう', 'I'],
        ['輪が緑になったら網を振る', 'Q'],
        ['川辺で釣る・釣り場の案内', 'P'],
        ['投げる・ウキが沈んだら合わせる', 'Space'],
        ['巻く・引きが強ければ離す', 'Space 長押し'],
        ['猟銃を持つ・しまう（狩猟の本番成功後）', 'H'],
        ['構える・下ろす', 'X／右クリック'],
        ['望遠・撃つ（どちらの視点でも）', 'Z・Q'],
      ]) +
      group('写真と散策', [
        ['地図', 'M'],
        ['縁日で遊ぶ', 'G'],
        ['夏の写真帳', 'B'],
        ['写真モード', 'V'],
        ['撮影の高さ', 'C'],
        ['ズーム', 'ホイール・＋−'],
        ['写真を保存', 'Enter'],
        ['空模様の変更', 'Y'],
      ]) +
      '</div><p>出発地点の近く、川側の路肩に古い自転車があります。横から乗って、坂道では立ちこぎを試してみてください。</p><p>窯元の開いた入口から中へ進み、「調べる」を使うと絵付けができます。器物を壊したり、人を傷つけたりすると、駐在さんが追いかけてきます。</p><p>スマホでは左のスティックで移動し、画面をスワイプして見回します。清さんと話したあとは、左上の目標から物語手帳を開けます。右のボタンで調べたり、車を運転したりできます。</p>',
    [
      ['メニューに戻る', menu],
      ['続ける', close],
    ],
  )
}
function menu() {
  holster()
  if (fields.gardening) return fields.toolbox()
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
      [
        pictureLabel(),
        (e) => {
          nextPicture()
          e.currentTarget.textContent = pictureLabel()
        },
      ],
      [
        fps.label(),
        (e) => {
          e.currentTarget.textContent = fps.toggle()
        },
      ],
      [profiler?.active ? '処理分析　計測中' : '処理分析', openProfiler],
      ...(story.canSwitchAge && canEquip()
        ? [[hero.young ? '77歳の姿に戻す' : '17歳の姿にする', story.switchAge]]
        : []),
      ...(save.tale.hunt.rewarded && canEquip()
        ? [['猟銃を持つ（H）', equipRifle]]
        : []),
      ...(canPlay()
        ? [
            ['川釣り（P）', fishingMenu],
            ['虫取り（I）', equipNet],
            ['山の動物と狩猟', huntingGuide],
          ]
        : []),
      ...(onFoot() && !heat && !work.busy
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
      ...(canPlay() ? [['縁日で遊ぶ（G）', () => openBooths()]] : []),
      ...(job < 0 ? [['物語手帳（J）', () => story.notes()]] : []),
      ['夏の写真帳（B）', album.open],
      ...(job < 0 ? [['窯元の器手帖', () => counter.book(menu)]] : []),
      ...(canPlay()
        ? [
            [
              save.hakujiCleared
                ? '特別編　決戦！大川内山　✓'
                : '特別編　決戦！大川内山',
              visitTelevision,
            ],
            ['特別篇　死者の風鈴', beginNight],
          ]
        : []),
      ...(job < 0 ? [['家に帰る', () => setPin(homeSite)]] : []),
      ['里の地図', openMap],
      [
        weatherLabel(),
        (e) => {
          e.currentTarget.textContent = changeWeather()
        },
      ],
      [
        audio.voiceLabel(),
        (e) => {
          e.currentTarget.textContent = audio.nextVoice()
        },
      ],
      ['序章を見返す', () => opening.play()],
      ...(save.tale.endings.includes('time') || hero.young
        ? [['十七歳のハル', () => schoolScene.open()]]
        : []),
      ['操作方法', instructions],
      ['出発地点に戻る', resetCar],
      [
        '時間を進める',
        () => {
          if (heat) return notify('追跡中は休めません')
          if (story.timeLocked)
            return notify('この夜の物語が終わるまで時刻は変えられません')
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
            '<p>物語・所持金・器手帖・縁日の記録と景品・釣果・虫図鑑・狩猟記録と猟銃の入手状況をリセットします。</p>',
            [
              ['やめる', menu],
              [
                '初期化する',
                () => {
                  try {
                    localStorage.removeItem(saveKey)
                    if (location.hash)
                      history.replaceState(
                        null,
                        '',
                        location.pathname + location.search,
                      )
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
$('mapButton').onclick = openMap
$('task').onclick = () =>
  save.step >= 5 && job < 0 && !fields.gardening ? story.notes() : openMap()
$('sound').onclick = () => {
  audio.toggle()
  updateSoundIcon()
  if (!audio.muted) audio.chime()
}
function updateSoundIcon() {
  $('waves').setAttribute(
    'd',
    audio.muted ? 'M16 9l6 6m0-6-6 6' : 'M16 8q4 4 0 8m3-11q7 7 0 14',
  )
}
let transfer = null
function ride() {
  if (fields.gardening) return fields.toolbox()
  if (
    transfer ||
    bicycle.changing ||
    work.busy ||
    (onFoot() && hero.motion.busy)
  )
    return
  if (
    bicycle.riding ||
    (!driving && bicycle.near() && bicycle.distance() < dist(car.position))
  ) {
    if (bicycle.startRide()) {
      release()
      treat.clear()
      speed = 0
      lookTime = 0
      interact()
    }
    return
  }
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
const wildlife = createWildlife()
const net = createBugHunt({
  player,
  hero,
  save,
  sound: audio,
  persist() {
    persist()
    hud()
  },
  release,
  exit: holster,
})
const rifle = createRoamingRifle({
  player,
  hero,
  car,
  crowd,
  cyclist,
  breakables,
  smash,
  splash,
  alertCop,
  sound: audio,
  exit: holster,
  wildlife,
  award({ id, name, yen }) {
    save.quarry[id]++
    save.money += yen
    persist()
    hud()
    notify(
      name +
        '　駆除の謝礼 ＋' +
        yen +
        '円　通算 ' +
        save.quarry[id] +
        (id === 'hare' ? ' 羽' : ' 頭'),
    )
  },
})

function huntingGuide() {
  const unlocked = save.tale.hunt.rewarded
  panel(
    'menu',
    '山の動物と狩猟',
    (unlocked
      ? '<p>メニューの「猟銃を持つ」で持ち替えます。「撃つ」で画面の中央に発砲。「構える」で一人称になり、「望遠」で遠くの獲物を狙えます。</p>'
      : '<p>西の山道で修一さんと話し、橙の目印を三つたどります。見晴台で狩猟の本番に成功すると、猟銃が手に入ります。</p>') +
      '<p>田んぼや山の草地で、草を食べる動物を探そう。近づきすぎたり銃声がしたりすると逃げ、しばらくすると戻ります。人家や住民の近くで発砲すると、駐在さんに追われます。</p>' +
      '<p>' +
      wildSites
        .map(
          ({ id, animal, yen }) =>
            animal +
            '　' +
            save.quarry[id] +
            (id === 'hare' ? ' 羽' : ' 頭') +
            '　謝礼 ' +
            yen +
            '円',
        )
        .join('<br>') +
      '</p>',
    [
      unlocked
        ? ['猟銃を持つ', equipRifle]
        : ['猟師の見張り場へ案内', () => setPin(hunter)],
      ...wildSites.map((site) => [
        site.animal + '　' + site.name + 'へ案内',
        () => setPin(site),
      ]),
      ['戻る', menu],
    ],
  )
}
function canEquip() {
  return (
    onFoot() &&
    !stopScene &&
    !scenic &&
    !work.busy &&
    !fields.gardening &&
    !fields.machining &&
    !hero.motion.busy &&
    !hero.motion.praying
  )
}
function equipRifle() {
  if (!save.tale.hunt.rewarded)
    return notify('西の見晴台で狩猟の本番に成功すると猟銃が手に入ります')
  if (!canEquip()) return notify('徒歩で手が空いたら構えられます')
  close()
  treat.clear()
  armed = true
  document.body.classList.add('roaming-rifle')
  rifle.equip()
}
function equipNet() {
  if (!canPlay() || !canEquip())
    return notify('徒歩で手が空いたら虫取りができます')
  close()
  treat.clear()
  catching = true
  document.body.classList.add('catch-bugs')
  net.equip()
}
function holster() {
  if (!armed && !catching) return
  if (armed) rifle.holster()
  if (catching) net.holster()
  armed = catching = false
  document.body.classList.remove('roaming-rifle', 'catch-bugs')
  pitch = clamp(pitch, -0.38, 0.84)
  release()
  hud()
  interact()
}

const fishingBank = {
  name: '鍋島藩窯橋の浅瀬',
  x: 68.71,
  z: 19.66,
  yaw: -2.885,
  pitch: 0.58,
}
function riverOffer() {
  // Only rescan the channel after a step or a change of view. Check
  // again on entry, in case a bridge or the bank cuts off the cast.
  if (
    !castFrom ||
    hypot(player.x - castFrom.x, player.z - castFrom.z) > 0.24 ||
    abs(yaw - castFrom.yaw) > 0.18
  )
    castFrom = { x: player.x, z: player.z, yaw, spot: fishingSpot(player, yaw) }
  return castFrom.spot
}
function fishingMenu() {
  const book = save.fishing
  const best = species
    .map(
      ({ name, id }) =>
        name +
        '　' +
        (book.best[id] ? (book.best[id] / 10).toFixed(1) + ' cm' : '未記録'),
    )
    .join('<br>')
  const here = fishingSpot(player, yaw)
  panel(
    'menu',
    '川釣り',
    (here
      ? '<p>ここから竿を出せます。</p>'
      : '<p>川岸か浅瀬で「釣る」が出るところまで近づいてください。</p>') +
      '<p>ウキが沈んだら合わせます。魚が強く引いたら指を離し、糸の張りを緑の範囲に保って巻きます。</p>' +
      '<p>これまでの釣果　' +
      book.count +
      ' 匹<br>' +
      best +
      '</p>',
    [
      ...(here ? [['ここで釣る', startFishing]] : []),
      ['鍋島藩窯橋の浅瀬へ案内', () => setPin(fishingBank)],
      ['戻る', menu],
    ],
  )
}
async function startFishing() {
  if (!canPlay() || mode === 'fishing') return
  if (hero.motion.praying || hero.motion.busy)
    return notify('手が空いたら釣りができます')
  const spot = fishingSpot(player, yaw)
  if (!spot) return fishingMenu()
  close()
  mode = 'fishing'
  $('hud').inert = true
  $('toast').textContent = ''
  treat.clear()
  if (pin === fishingBank) pin = null
  try {
    const { openFishing } = await import('./fishing/index.js')
    if (mode !== 'fishing') return
    fishing = openFishing({
      spot,
      player,
      hero,
      save,
      sound: audio,
      persist,
      exit: stopFishing,
    })
    document.body.classList.add('river-fishing')
    audio.environment(t, 0, night, 0, false, weather.rain)
  } catch (error) {
    console.error(error)
    stopFishing()
    notify('川釣りを読み込めませんでした。もう一度お試しください')
  }
}
function stopFishing() {
  fishing?.dispose()
  fishing = null
  document.body.classList.remove('river-fishing')
  close()
  hud()
  interact()
  audio.environment(t, waterDistance, night, room, false, weather.rain)
}

// Preserve the village while the separate evacuation zone is destructible.
// The one pre-event save is never replaced by an intermediate battle state.
let episode = null
// One copy of the village. The survival story owns its runtime and local
// save, and borrows the original actors only until the player leaves.
let survival = null
async function beginNight() {
  if (mode === 'survival' || !canPlay()) return
  close()
  mode = 'survival'
  $('hud').inert = true
  $('toast').textContent = ''
  const young = hero.young
  document.body.classList.add('at-night')
  audio.environment(t, 1000, 1, 1)
  audio.rev(-1)
  audio.cascade(Infinity, 0)
  audio.fairAmbience()
  const curtain = document.createElement('div')
  curtain.id = 'night-curtain'
  curtain.style.cssText =
    'position:fixed;inset:0;z-index:99;display:grid;place-content:center;background:#061012;color:#e2d7bc;letter-spacing:.2em;font-family:var(--serif)'
  curtain.textContent = '死者の風鈴　／　夜の里を準備中'
  document.body.append(curtain)
  function leave() {
    survival = null
    curtain.remove()
    document.body.classList.remove('at-night')
    if (young && !hero.young) setSchoolDays(hero, car, true)
    hero.motion.reset()
    hero.motion.update(0.024, 0)
    previous = -1
    close()
    updateSoundIcon()
    hud()
    interact()
    lighting()
    render()
    audio.environment(t, waterDistance, night, room, false, weather.rain)
    then = performance.now()
  }
  try {
    const { createEpisode } = await import('./dead/episode.js')
    if (young) setSchoolDays(hero, car, false)
    survival = createEpisode({
      fps,
      scene,
      camera,
      hero,
      car,
      bicycle,
      outdoor,
      counterLight,
      cascade,
      leave,
      actors: [local, widow, potter, kid, girl, shuichi, police],
      hidden: [
        ...people.map((n) => n.g),
        ...celebration.stalls.map((n) => n.actor.g),
        police.g,
        cyclist.g,
        wildlife.root,
        tama.a,
        ...plumes,
      ],
    })
    await survival.ready
    // Paint the festival before exposing its controls. On a cold load the
    // last daytime frame can otherwise show through the title for a frame.
    survival.update(0.001)
    curtain.remove()
    then = performance.now()
  } catch (e) {
    console.error(e)
    survival?.dispose()
    leave()
    notify('特別篇を読み込めませんでした。通信を確認してください。', 4500)
  }
}

function televisionMenu() {
  if (!canPlay()) return
  const start = save.hakujiCleared ? 'もう一度始める' : '特別編を始める'
  panel(
    'television',
    '決戦！大川内山',
    '<p>特別編　／　ハルの家のテレビ</p><p>風鈴まつりの夕暮れ。六十年ぶりに、あの彗星が帰ってくる。</p>' +
      '<p>夕方のニュースから始まります。開始前に自動保存します。中断・敗北したら元の状態に戻ります。</p>',
    [
      [start, beginEpisode],
      ['別の放送　死者の風鈴', beginNight],
      ['テレビを消す', close],
    ],
  )
}
function positionAtTelevision() {
  yaw = hero.g.rotation.y = tvSite.yaw
  pitch = tvSite.pitch
  room = 1
  homeTilt = shoulder = catView = 0
  armLength = 1.12
  player.set(tvSite.x, footLevel(tvSite.x, tvSite.z), tvSite.z)
}
function visitTelevision() {
  close()
  if (!canPlay()) return
  if (album.point) album.select(null)
  pin = null
  positionAtTelevision()
  hero.motion.reset()
  hero.motion.update(0.025, 0)
  hud()
  interact()
  render()
  televisionMenu()
}
async function beginEpisode() {
  if (mode !== 'television' || !canPlay()) return
  audio.unlock()
  persist()
  const before = {
    point: player.clone(),
    heading: hero.g.rotation.y,
    young: hero.young,
    visible: hero.g.visible,
  }
  close()
  mode = 'hakuji'
  $('hud').inert = true
  $('toast').textContent = ''
  audio.environment(t, 1000, 1, 1)
  audio.fairAmbience()
  audio.cascade(Infinity, 0)
  const token = new AbortController()
  const score = audio.machinery(createScore)
  const screen = openingScreen(() => {
    token.abort()
    score.dispose()
    screen.remove()
    restore('quit')
  })
  function restore(result) {
    token.abort()
    episode = null
    if (before.young && !hero.young) setSchoolDays(hero, car, true)
    hero.g.visible = before.visible
    if (result === 'win') {
      positionAtTelevision()
      save.hakujiCleared = true
      if (!story.timeLocked && !save.errand) save.minute = 390
      persist()
    } else {
      player.copy(before.point)
      hero.g.rotation.y = before.heading
    }
    hero.motion.reset()
    hero.motion.update(0.024, 0)
    close()
    updateSoundIcon()
    hud()
    interact()
    lighting()
    render()
    audio.environment(t, waterDistance, night, room, false, weather.rain)
    then = performance.now()
    notify(
      result === 'win'
        ? '特別編「決戦！大川内山」クリア'
        : result === 'lost'
          ? 'イベント発生前に戻りました'
          : result === 'error'
            ? '特別編を読み込めませんでした。テレビの前に戻りました'
            : '特別編を中断しました',
      3300,
    )
  }
  try {
    // Fetch both music banks alongside the chapter, only on demand.
    score.preload()
    const { prepareEpisode, playEpisode } = await import('./hakuji/episode.js')
    if (token.signal.aborted) return
    if (before.young) setSchoolDays(hero, car, false)
    const args = {
      hero,
      score,
      camera,
      renderer,
      render,
      sound: audio,
      exit: restore,
      signal: token.signal,
      progress: screen.update,
      compact:
        matchMedia('(pointer: coarse)').matches ||
        navigator.maxTouchPoints > 0 ||
        navigator.deviceMemory <= 4,
      releaseVillage: releaseOutdoors,
    }
    const session = await prepareEpisode(args)
    if (token.signal.aborted) return
    episode = playEpisode({ ...args, session })
    screen.remove()
    then = performance.now()
  } catch (error) {
    if (token.signal.aborted) return
    token.abort()
    score.dispose()
    screen.remove()
    console.error(error)
    restore('error')
  }
}

function canPlay() {
  return (
    !armed &&
    !catching &&
    onFoot() &&
    !work.busy &&
    !heat &&
    job < 0 &&
    !stopScene &&
    !scenic &&
    !fields.gardening &&
    !fields.machining
  )
}
function fieldAudio(playing = false) {
  const p = pos()
  audio.fairAmbience(playing ? 0 : hypot(p.x - 52, p.z + 12), playing)
}
function visit(item) {
  // The central corridor belongs to the story. Use each counter's own
  // approach, and walk around other guests or the player's parked truck.
  const c = cos(item.yaw),
    s = sin(item.yaw)
  for (const out of [0, 0.36, -0.32, 0.92, 1.27]) {
    for (const across of [0, 0.67, -0.67, 1.29, -1.29]) {
      const x = item.x + c * across + s * out,
        z = item.z - s * across + c * out
      if (!crowd.canStand(x, z, 0.34) || byCounter({ x, z })?.id !== item.id)
        continue
      if (album.point) album.select(null)
      pin = null
      yaw = hero.g.rotation.y = Math.atan2(x - item.origin, z + 14)
      pitch = 0.054
      armLength = 3.61
      room = shoulder = catView = 0
      player.set(x, footing(x, z), z)
      hero.motion.reset()
      hero.g.visible = true
      hud()
      interact()
      notify(item.name + 'の屋台に着きました')
      return
    }
  }
  notify('屋台の前が混み合っています。地図で広場にご案内します。')
  setPin(item)
}
async function openBooths(index = -1) {
  if (!canPlay()) {
    notify(
      !onFoot()
        ? '乗り物を降りてから遊ぼう'
        : 'ひと段落したら、縁日をのぞいてみよう',
    )
    return
  }
  close()
  $('toast').textContent = ''
  $('hud').inert = true
  mode = 'fair'
  audio.rev(-1)
  fieldAudio(true)
  function exit() {
    close()
    fieldAudio()
    hud()
    interact()
  }
  try {
    const { openFair } = await import('./fair/fairground.js')
    openFair({
      hero,
      save,
      index,
      persist() {
        persist()
        hud()
      },
      equip: wearPin,
      exit,
      arrive(item) {
        exit()
        visit(item)
      },
      guide(item) {
        exit()
        setPin(item)
      },
      sound: () => $('sound').onclick(),
    })
  } catch (error) {
    console.error(error)
    document.querySelector('.fairground')?.remove()
    exit()
    notify('縁日の準備ができませんでした。もう一度お試しください。')
  }
}
function greetStall(stall, tip = false) {
  stall.actor.g.visible = true
  pose(stall.actor, (cam) => shopView(cam, stall, stall.actor))
  const title = stall.seller + ' <small>' + stall.name + '</small>'
  const i = games.findIndex((item) => item.id === stall.id)
  if (i >= 0) {
    panel(
      'dialogue',
      title,
      '<p>' + (tip ? stall.tip : stall.welcome) + '</p>',
      [
        ['遊び方・参加', () => openBooths(i)],
        [tip ? '店主と話す' : 'コツを聞く', () => greetStall(stall, !tip)],
        ['またあとで', close],
      ],
    )
  } else buySnack(snacksById[stall.id], title, stall.welcome)
  $('panel').classList.add('shop-chat', 'stall-chat')
  audio.speak(
    speaking,
    tip ? stall.tip : stall.welcome,
    ['youngWoman', 'olderMan', 'man', 'woman', 'woman', 'olderMan'][stall.kind],
    stall.kind,
  )
}
function buySnack(item, title, welcome) {
  const available = save.money >= item.fee
  panel(
    'dialogue',
    title,
    '<p>' +
      welcome +
      '<br>' +
      item.boost +
      '秒間、走る速さが上がります。</p><p>所持金　' +
      yen(save.money) +
      (available ? '' : '　お金が足りません') +
      '</p>',
    [
      ...(available
        ? [
            [
              yen(item.fee) + ' で買う',
              () => {
                save.money -= item.fee
                boost += item.boost
                boostName = item.name
                treat.hold(item.id)
                persist()
                close()
                hud()
                audio.fairSound('coin', 0.85)
                notify(item.name + 'でひと息　走力アップ')
              },
            ],
          ]
        : []),
      ['やめる', close],
    ],
  )
}
const watch = huntVisit({
  save,
  meet: () => chats.check(15),
  chat: () => chats.speak(15),
  panel,
  close,
  start: startHunt,
  checkpoint: persist,
  speak: (words) => audio.speak(shuichi.g, words, 'man', 15),
  examine(i) {
    $('panel').classList.add('hunt-detail')
    $('panel').dataset.track = i
    examineTrail(i)
  },
  dialogue(words, choices) {
    hero.motion.act('talk', shuichi.g.position)
    pose(shuichi, dialogueShot(shuichi, hero, crowd))
    panel('dialogue', '猟師の修一', '<p>' + words + '</p>', choices)
    audio.speak(shuichi.g, words, 'man', 15)
  },
  guide(target, fresh = false) {
    close()
    if (fresh && save.step === 5 && !save.tale.route)
      return story.huntComplete()
    if (target && album.point) album.select(null)
    if (target || isHuntPin(pin)) pin = target
    if (target) {
      yaw = Math.atan2(player.x - target.x, player.z - target.z)
      pitch = target.pitch
      lookTime = 1.2
    }
    hud()
    interact()
  },
})

// Render a still of the actual clue while the village clock is stopped.
// Remove the framing override before the player resumes walking.
function examineTrail(i) {
  trail.update(player, save.tale.hunt.stage - 1, t)
  trail.inspect(i, camera, hero.g, develop)
}
addEventListener('resize', () => {
  const p = $('panel')
  if (mode === 'hunt-note' && p.classList.contains('hunt-detail'))
    examineTrail(Number(p.dataset.track))
})

// The lookout owns one camera and its own animation loop. The village
// clock, weather, missions, pedestrians and player stay where they were.
async function startHunt(practice) {
  if (!canPlay() || mode === 'hunt') return
  close()
  mode = 'hunt'
  wildlife.root.visible = false
  $('hud').inert = true
  $('toast').textContent = ''
  if (isHuntPin(pin)) pin = null
  const restore = () => {
    wildlife.root.visible = true
    solar.showers.value = weather.rain
    updateSoundIcon()
    close()
    lighting()
    solar.twilight.value = night
    solar.drift.value = t * 0.004
    hud()
    interact()
    audio.environment(t, waterDistance, night, room, false, weather.rain)
  }
  try {
    const { openHunt } = await import('./hunt/hunt.js')
    solar.showers.value = 0
    lighting()
    audio.environment(t, waterDistance, 0)
    fieldAudio()
    openHunt({
      practice,
      hero: hero.g,
      sound: audio,
      exit: restore,
      finish(round) {
        restore()
        watch.result(round)
      },
      draw(elapsed) {
        panorama.position.copy(camera.position)
        const { height, azimuth } = sunPosition()
        solar.sunRay.value.set(
          cos(height) * sin(azimuth),
          sin(height),
          cos(height) * cos(azimuth),
        )
        solar.twilight.value = 0
        solar.drift.value = (t + elapsed) * 0.004
        outdoor.update(camera, t + elapsed)
        cull(player.x, player.z)
        wind(t + elapsed, null, crowd.parked())
        meadow(t + elapsed, null, crowd.parked(), bicycle.body)
        develop()
      },
    })
  } catch (error) {
    console.error(error)
    restore()
    notify('見晴台の準備ができませんでした。もう一度お試しください。')
  }
}

let firstFinale = false,
  ageUnlocked = false
const story = createStory({
  save,
  hero,
  car,
  sound: audio,
  potter,
  widow,
  farmer: side[1].npc,
  girl,
  panel,
  close,
  notify,
  persist,
  distance: dist,
  look(site) {
    yaw = hero.g.rotation.y = site.yaw
    pitch = site.pitch
    lookTime = 1.2
  },
  refresh(clear) {
    // On a replay the family may still be standing by the festival gate.
    celebration.act(t, pos(), save.step === steps.length, save.minute)
    if (clear) {
      pin = null
      if (album.point) album.select(null)
      storyLead = true
    }
    hud()
    interact()
  },
  dialogue(actor) {
    hero.motion.act('talk', actor.g.position)
    pose(actor, dialogueShot(actor, hero, crowd))
  },
  beginActivity(name) {
    if (name === 'story-movie') {
      treat.update(0, false)
      hero.motion.carry(false)
    }
    close()
    mode = name
    $('hud').inert = true
    audio.rev(-1)
  },
  opening: () => steps[save.step]?.[1] + '　／　' + steps[save.step]?.[2],
  mayChange: () => canPlay() && !hero.motion.praying,
  finishMovie() {
    startShow()
    hud()
    interact()
    notify(
      '物語完結　「ばあちゃんの夏休み」' +
        (firstFinale ? '　＋¥1500' : '') +
        (ageUnlocked
          ? '　徒歩のときにメニューからハルの姿を切り替えられます'
          : ''),
      ageUnlocked ? 6500 : 4300,
    )
  },
})
function interact() {
  action = null
  if (armed || catching) return
  let label = '',
    k = 'E'
  const floor = onFoot() && shopAt(player.x, player.z)
  const fieldOffer =
    (fields.gardening || (canPlay() && !hero.motion.praying)) && fields.offer()
  const storyOffer = canPlay() && !hero.motion.praying && story.offer()
  if (storyOffer) {
    ;[label, action] = storyOffer
  } else if (fieldOffer) {
    label = fieldOffer.label
    action = fieldOffer.action
  }
  if (floor?.home) {
    if (!save.visitedHome && !heat && !mode && !scenic) {
      save.visitedHome = true
      audio.line('haru-home')
      persist()
    }
    const place = haruHome.near(player)
    if (
      place &&
      (place !== 'tv' || canPlay()) &&
      !hero.motion.busy &&
      !work.busy &&
      job < 0 &&
      !heat &&
      !scenic
    ) {
      label =
        place === 'tv'
          ? 'テレビをつける'
          : place === 'rest'
            ? '座卓でひと休み'
            : '飾り棚を見る'
      action = place === 'tv' ? televisionMenu : () => stay.open(place)
    }
  }
  if (!action && onFoot() && job < 0 && !work.busy && work.range() < 2.35) {
    label = work.label()
    action = work.begin
  }
  if (!action && onFoot() && job < 0 && !work.busy && !hero.motion.praying) {
    const site = sights.find(
      (a) =>
        (wishes[a.kind] || a.view) &&
        (a.kind !== 'shrine' || floor?.shrine) &&
        dist(a) < 1.69,
    )
    if (site?.view) {
      label = site.view
      action = () => openCamera(site)
    } else if (site) {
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
  if (!action && canPlay()) {
    const shop = counterNear(shops, floor, player)
    if (shop) {
      label = shop.item.name + 'と話す'
      action = () => counter.show(shop)
    }
  }
  if (!action && floor && !floor.shrine && !floor.home) {
    label = '器の絵付け体験'
    action = () => paint(floor)
  }
  if (!action && onFoot() && album.near) {
    label = '写真帳の一枚を撮る'
    action = () => openCamera()
  }
  if (
    !action &&
    job < 0 &&
    onFoot() &&
    (save.step < 5 || story.ready) &&
    goal() &&
    dist(goal()) < 2.95
  ) {
    label =
      save.step === 3 ? 'タマに煮干しをあげる' : steps[save.step][3] + 'と話す'
    action = talk
  }
  let extra = extras().find((e) => dist(e) < 2.7)
  if (!action && extra && onFoot()) {
    label = extra.title
    action = () => help(extra)
  }
  if (!action && canPlay()) {
    const counter = byCounter(player)
    if (counter) {
      label = counter.name + '　' + yen(counter.fee)
      const stall = celebration.stalls.find((a) => a.id === counter.id)
      action = () => greetStall(stall)
    }
  }
  if (!action && onFoot() && vendors.some((v) => dist(v) < 2.35)) {
    label = '麦茶を買う'
    action = buy
  }
  const walk =
    !action && canPlay() && !hero.motion.praying && watch.offer(player)
  if (walk) [label, action] = walk
  const offer = chats.offer(
    action,
    action === talk || (extra && label === extra.title),
  )
  if (
    !action &&
    offer &&
    !(save.step >= steps.length && dist(girl.g.position) < 3)
  ) {
    action = chats.chat
    label = offer
  }
  if (
    !action &&
    (bicycle.riding ||
      (onFoot() && bicycle.near() && bicycle.distance() < dist(car.position)))
  ) {
    k = 'F'
    label = bicycle.riding ? '自転車を降りる' : '古いママチャリに乗る'
    action = ride
  }
  if (!action && (driving || dist(car.position) < 3.45)) {
    k = 'F'
    label = driving ? '軽トラを降りる' : '軽トラに乗る'
    action = ride
  }
  if (onFoot() && !action && !goal() && dist(girl.g.position) < 3) {
    if (offer) $('chat').hidden = false
    label = '打ち上げ花火を見る'
    action = () => {
      startShow()
      save.minute = 1120
      persist()
    }
  }
  if (!action && canPlay() && !hero.motion.praying && riverOffer()) {
    label = '川釣りをする'
    action = startFishing
  }
  if (
    transfer ||
    bicycle.changing ||
    work.busy ||
    scenic ||
    (heat && action !== ride)
  ) {
    label = ''
    action = null
  }
  // The yellow button keeps its story or shop action. Leave a second
  // way to remount if a bicycle was parked at that same counter.
  $('remount').hidden = !(
    onFoot() &&
    action &&
    action !== ride &&
    bicycle.near() &&
    bicycle.distance() < dist(car.position)
  )
  if ($('action').dataset.label !== label) {
    $('action').dataset.label = label
    $('action').innerHTML =
      label && onFoot() ? '<kbd>' + k + '</kbd>' + label : ''
    $('use').textContent = fields.gardening
      ? '道具'
      : action === ride
        ? driving || bicycle.riding
          ? '降りる'
          : '乗る'
        : action === chats.chat
          ? '話す'
          : action === startFishing
            ? '釣る'
            : action
              ? '調べる'
              : '地図'
  }
}
function use() {
  if (work.busy || transfer || bicycle.changing) return
  if (action) action()
  else openMap()
}
$('use').onclick = $('action').onclick = use
$('remount').onclick = ride
let stopScene = null,
  reason = 'damage'
function alertCop(n, why = 'damage') {
  reason = why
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
function releaseStop() {
  if (!stopScene) return
  stopScene.close()
  stopScene = null
  $('hud').inert = false
  police.g.visible = false
  release()
  hud()
  interact()
}
function clearHeat(stopped) {
  if (stopped && heat) {
    holster()
    const fine = min(save.money, heat * 300)
    const delivery = job >= 0
    endRun(false, true)
    save.money -= fine
    persist()
    speed = 0
    if (bicycle.active) bicycle.stop()
    release()
    audio.rev(-1)
    $('hud').inert = true
    $('toast').textContent = ''
    for (const u of particles) scene.remove(u.o)
    particles.length = 0
    treat.clear()
    stopScene = caught({
      hero,
      police,
      crowd,
      car,
      driving,
      cause: reason,
      fine,
      money: save.money,
      stars: heat,
      delivery,
      skip: releaseStop,
    })
  } else {
    police.g.visible = false
    notify('駐在さんをまいた！')
  }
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
  if (
    !transfer &&
    !bicycle.changing &&
    d < (driving ? 2.15 : bicycle.riding ? 1.52 : 1.26) &&
    abs(bicycle.riding ? bicycle.speed : speed) < 4
  ) {
    let clear = true
    for (let i = 0.14; i < d - 0.14; i += 0.125) {
      const x = c.x + ((p.x - c.x) * i) / d,
        z = c.z + ((p.z - c.z) * i) / d
      if (
        collides(x, z, 0.115, true, c.y + 1.16) ||
        (!driving && overlaps(x, z, crowd.parked(), 0.075))
      ) {
        clear = false
        break
      }
    }
    if (clear) return clearHeat(true)
  }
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
function splash(p, level, step = 0) {
  if (!step) {
    wetStep(p, t, 1.75)
    audio.wade(0.89)
  }
  const scale = step ? Math.min(1, 0.53 * step) : 1
  // A crown of small drops falls back onto the same patch of water.
  for (let i = 0; i < (step ? 6 : 10); i++) {
    const a = 2.39996 * i + 0.36 * Math.random()
    const h = 0.096 + 0.29 * Math.random(),
      v = 0.39 + 0.83 * Math.random()
    const vy = Math.sqrt(20 * h) * scale
    const o = ball(
      scene,
      i % 2 ? 0xd9eff1 : 0xb4cac6,
      p.x,
      level + 0.012,
      p.z,
      0.011 * scale,
      0.021 * scale,
      0.011 * scale,
    )
    o.castShadow = false
    particles.push({
      o,
      vx: v * cos(a) * scale,
      vy,
      vz: v * sin(a) * scale,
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
  if (fields.gardening) return fields.use(yaw)
  if (transfer || bicycle.changing) return
  if (bicycle.riding) return bicycle.ring()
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
  const echoAim = story.echo.aim(p, aim)
  if (echoAim) ({ a, d } = echoAim)
  const origin = hero.motion.stoneOrigin()
  // A small assist in the direction Haru is facing lets a short throw
  // reach a window or a display shelf, without stealing story casts or
  // sending the rock through the first solid wall on the way.
  let pane
  if (!echoAim && best === 0.24) {
    const dir = new T.Vector3(-sin(aim), 0, -cos(aim))
    for (const lift of [0, 0.11, -0.115, 0.24, -0.23]) {
      dir.y = lift
      const hit = fragileHit(origin, dir.clone().normalize(), 10)
      if (!hit || hit.distance < 0.36) continue
      pane = hit.point
      d = hit.distance
      break
    }
  }
  const endX = pane?.x ?? p.x - sin(a) * d,
    endZ = pane?.z ?? p.z - cos(a) * d
  const flight = echoAim?.flight ?? clamp(d / 13.4, 0.18, 0.9)
  const level = pane?.y ?? waterAt(endX, endZ) ?? footing(endX, endZ) + 0.217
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
const stoneLast = new T.Vector3(),
  stoneVelocity = new T.Vector3(),
  stoneRay = new T.Vector3()
function effects(dt) {
  updateCargo(dt)
  updateFragile(dt)
  for (let b of breakables)
    if (!b.g.visible && b.back < t && dist(b) > 7) b.g.visible = true
  let damage = 0,
    hitPerson = false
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
    if (u.kind === 'stone') stoneLast.copy(p)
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
        hitPerson = true
        damage++
        u.life = 0
      } else {
        const wall = obstacleAt(p.x, p.z, 0.06, true, p.y)
        const length = stoneLast.distanceTo(p)
        stoneVelocity.set(u.vx, u.vy + dt * 10, u.vz)
        const fragile = fragileHit(
          stoneLast,
          stoneRay.copy(stoneVelocity).normalize(),
          length + (wall?.display ? 1.15 : 0),
        )
        if (fragile && breakFragile(fragile, stoneVelocity)) {
          damage++
          u.life = 0
        } else if (
          wall ||
          (overlaps(p.x, p.z, crowd.parked(), 0.06) &&
            p.y < car.position.y + 1.77)
        )
          u.life = 0
      }
      if (u.life > 0) {
        const level = waterAt(p.x, p.z)
        if (level !== undefined) {
          if (p.y <= level + 0.02) {
            splash(p, level)
            story.echo.splash(p, t)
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
  if (damage) alertCop(damage > 2 ? 2 : 1, hitPerson ? 'stone' : 'damage')
  followFireworks(dt, pos())
}
function jump() {
  if (onFoot()) hero.motion.jump()
}
function input(code) {
  if (!mode && (armed || catching)) {
    if (code === 'KeyQ') return armed ? rifle.fire() : net.swing()
    if (armed && code === 'KeyZ') return rifle.zoom()
    if (armed && code === 'KeyX') return rifle.aim()
    if (code === 'Escape' || code === (armed ? 'KeyH' : 'KeyI'))
      return holster()
    if (
      ![
        'KeyG',
        'KeyM',
        'KeyJ',
        'KeyV',
        'KeyB',
        'KeyF',
        'KeyT',
        'KeyE',
        'KeyP',
        'KeyI',
        'KeyH',
      ].includes(code)
    )
      return
    holster()
  }
  if (!mode && !scenic && code === 'KeyH') return equipRifle()
  if (!mode && !scenic && code === 'KeyI') return equipNet()
  if (!mode && code === 'KeyP' && canPlay()) return fishingMenu()
  if (fields.gardening && !mode && ['KeyV', 'KeyB', 'KeyG'].includes(code))
    return fields.toolbox()
  if (code === 'KeyY' && !mode) {
    const title = changeWeather()
    if (!scenic) notify(title)
    return
  }
  if (scenic) {
    finderInput(code)
    return
  }
  if (code === 'KeyG' && (!mode || mode === 'map' || mode === 'menu pause')) {
    openBooths()
    return
  }
  if (
    code === 'KeyJ' &&
    !mode &&
    !transfer &&
    !work.busy &&
    job < 0 &&
    !fields.gardening
  )
    return story.notes()
  if (code === 'KeyB' && !mode && !transfer && !work.busy) {
    album.open()
    return
  }
  if (code === 'KeyV' && !mode && onFoot() && !heat) {
    openCamera()
    return
  }
  if (code === 'Escape') {
    if (mode === 'sights') $('panel').querySelector('.primary').click()
    else if (mode === 'instructions' || mode === 'profile') menu()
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
    if (
      (mode === 'dialogue' || mode === 'hunt-note' || mode === 'television') &&
      (code === 'KeyE' || code === 'Enter')
    )
      $('panel').querySelector('button').click()
    return
  }
  if (transfer || bicycle.changing || work.busy) return
  if (code === 'KeyT' && canPlay()) chats.chat()
  if (code === 'KeyE') use()
  if (code === 'KeyF') ride()
  if (code === 'KeyR' && driving && job < 0) requestRun()
  if (code === 'Space') jump()
  if (code === 'KeyQ') throwRock()
}
addEventListener('keydown', (e) => {
  if (mode === 'survival') return
  if (
    mode === 'hakuji' ||
    mode === 'portrait' ||
    !$('loading').hidden ||
    opening.active ||
    mode === 'story-game'
  )
    return
  if (story.movie) {
    if (!e.repeat && ['KeyE', 'Enter', 'Space', 'Escape'].includes(e.code)) {
      e.preventDefault()
      story.skip()
    }
    return
  }
  if (stopScene) {
    if (!e.repeat && ['KeyE', 'Enter', 'Space', 'Escape'].includes(e.code)) {
      e.preventDefault()
      releaseStop()
    }
    return
  }
  if (
    fields.machining ||
    mode === 'fishing' ||
    mode === 'hunt' ||
    mode === 'fair' ||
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
  if (!audio.soundControl(e)) audio.unlock()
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
addEventListener(
  'pointerdown',
  (e) => {
    if (!opening.active && mode !== 'portrait' && !audio.soundControl(e))
      audio.unlock()
  },
  { capture: true },
)
// Each control keeps its first pointer. A second thumb can operate a
// different control without taking over a drag or releasing the first one.
function holdControl(element, down, up, move) {
  // Safari can act on the second touchend before sending a dblclick.
  // Only these pointer-driven controls have no native click to preserve.
  element.addEventListener(
    'touchend',
    (e) => {
      if (e.cancelable) e.preventDefault()
    },
    { passive: false },
  )
  element.onpointerdown = (e) => {
    if (mode || stopScene || fingers.has(element)) return
    element.setPointerCapture(e.pointerId)
    fingers.set(element, e.pointerId)
    down(e)
  }
  if (move)
    element.onpointermove = (e) => {
      if (fingers.get(element) === e.pointerId) move(e)
    }
  function end(e) {
    if (fingers.get(element) !== e.pointerId) return
    fingers.delete(element)
    up(e)
  }
  element.onpointerup = end
  element.onpointercancel = end
  element.onlostpointercapture = end
}
function lookScale() {
  return armed && rifle.zoomed ? 0.31 : zoom()
}
function tilt(value) {
  return clamp(
    value,
    armed || catching ? -1.28 : scenic ? -0.96 : driving ? -0.18 : -0.38,
    armed || catching || scenic ? 1.32 : 0.84,
  )
}
canvas.addEventListener('contextmenu', (e) => {
  if (armed) e.preventDefault()
})
holdControl(
  canvas,
  (e) =>
    (drag = {
      x: e.clientX,
      y: e.clientY,
      tap: (armed || catching) && e.pointerType === 'mouse',
      button: e.button,
    }),
  (e) => {
    if (drag?.tap && e.type === 'pointerup') {
      if (armed && drag.button === 2) rifle.aim()
      if (drag.button === 0) {
        if (armed) rifle.fire()
        if (catching) net.swing()
      }
    }
    drag = null
  },
  (e) => {
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (dx || dy) drag.tap = false
    yaw -= dx * 0.005 * lookScale()
    pitch = tilt(pitch + dy * 0.004 * lookScale())
    drag.x = e.clientX
    drag.y = e.clientY
    lookTime = 1.2
  },
)
const stick = $('stick')
function steer(e) {
  let b = stick.getBoundingClientRect(),
    x = e.clientX - b.left - b.width / 2,
    y = e.clientY - b.top - b.height / 2,
    s = max(39, hypot(x, y))
  joystick = [x / s, y / s]
  stick.firstElementChild.style.transform =
    'translate(' + (x / s) * 39 + 'px,' + (y / s) * 39 + 'px)'
}
function centerStick() {
  joystick = [0, 0]
  $('stick').firstElementChild.style.transform = ''
}
holdControl(stick, steer, centerStick, steer)
for (let [id, k] of [
  ['jump', 'Space'],
  ['run', 'ShiftLeft'],
  ['attack', 'KeyQ'],
]) {
  holdControl(
    $(id),
    () => {
      keys.add(k)
      input(k)
    },
    () => keys.delete(k),
  )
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
    intersects(proposed, bicycle.body) ||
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
const belowDeck = {}
let brookView = 0,
  bikeView = 0
let shoulder = 0,
  catView = 0,
  room = 0,
  homeTilt = 0,
  armLength = 3.61
function compose(dt) {
  const subject =
    fields.focus(yaw) ?? (onFoot() && (work.busy ? work.target() : attention()))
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
  // A low table is below the field of view at eye height. Follow the
  // furniture gently on approach, yielding as the player tilts the camera.
  const place = inside?.home && haruHome.near(player)
  const lower = place === 'rest' ? 0.463 : place === 'shelf' ? 0.163 : 0
  homeTilt += (lower * max(0, 1 - 2.2 * abs(pitch)) - homeTilt) * touch
  shoulder += ((inside ? 0 : frame) - shoulder) * touch
  catView +=
    ((frame && subject.y < player.y + 0.72 ? frame : 0) - catView) * touch
  room +=
    ((inside?.shrine ? 0.33 : inside ? 1 : 0) - room) *
    (1 - Math.exp(-dt * 14.5))
  // Looking down from the truck in portrait can crop both banks and
  // the entire stream. Ease back only while slowing to look at the water.
  const { x, z } = car.position
  let widen = 0
  if (
    driving &&
    !transfer &&
    camera.aspect < 0.87 &&
    pitch > 0.32 &&
    Math.abs(speed) < 4 &&
    roadMargin(x, z, true) > 0.01 &&
    riverMargin(x, z, belowDeck) > -4.8 &&
    belowDeck.r < 1
  ) {
    widen =
      clamp((0.87 - camera.aspect) / 0.32, 0, 1) *
      clamp((pitch - 0.32) / 0.33, 0, 1) *
      clamp(1.25 - Math.abs(speed) * 0.32, 0, 1)
  }
  brookView += (widen - brookView) * (1 - Math.exp(-dt * 4.2))
  bikeView += (Number(bicycle.riding) - bikeView) * touch
  armLength = min(7 + 3.85 * brookView, armLength + dt * 7.4)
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
  treat.update(dt, false)
  const focus = speaking.position
  const aim = Math.atan2(player.x - focus.x, player.z - focus.z)
  yaw += angle(aim - yaw) * (1 - Math.exp(-dt * 4.4))
  const stall = celebration.stalls.find((s) => s.actor.g === speaking)
  const npc = people.find((a) => a.g === speaking) || stall?.actor
  if (npc) {
    npc.g.rotation.y +=
      angle((npc.shop?.yaw ?? stall?.yaw ?? aim + pi) - npc.g.rotation.y) *
      (1 - Math.exp(-dt * 4.4))
    const gesture = 0.31 + 0.137 * sin(exchangeTime * 3.14)
    npc.animate(t + exchangeTime, 0, 0, 0, 0, gesture)
    npc.trunk.rotation.y = 0.064 * sin(exchangeTime * 1.61)
    express(npc.head, t + exchangeTime, true)
    const shape = audio.mouth(speaking)
    if (shape !== undefined) openMouth(npc.head, shape)
    if (npc.shop || stall) {
      const site = npc.shop || stall
      const toward = Math.atan2(focus.x - site.lens.x, focus.z - site.lens.z)
      const sway = sin(exchangeTime * 2.08)
      npc.head.rotation.y =
        0.62 * angle(toward - npc.g.rotation.y) + 0.043 * sway
      npc.arms[1].rotation.x += 0.32 + 0.12 * sway
      npc.arms[0].rotation.x += 0.23
      npc.elbows[1].rotation.x += 0.38 + 0.21 * sin(exchangeTime * 1.28)
    }
    npc.head.rotation.x += 0.046 * sin(exchangeTime * 4.84) - 0.061
  } else if (speaking === cyclist.g) {
    // Risa keeps her hands on the brakes. Turn her gaze towards Haru
    // without twisting her neck all the way around when spoken to from behind.
    const head = cyclist.head
    const glance = clamp(angle(aim + pi - cyclist.g.rotation.y), -0.84, 0.84)
    const easing = 1 - Math.exp(-dt * 6.8)
    head.rotation.y +=
      (glance + 0.024 * sin(exchangeTime * 1.7) - head.rotation.y) * easing
    const nod =
      0.065 * Math.sin(exchangeTime * 5.3) * Math.exp(-exchangeTime * 0.9)
    head.rotation.x +=
      (0.094 + nod + 0.017 * sin(exchangeTime * 2.3) - head.rotation.x) * easing
    express(head, t + exchangeTime, true)
    const shape = audio.mouth(speaking)
    if (shape !== undefined) openMouth(cyclist.head, shape)
  } else tama.update(t + exchangeTime, dt, player, false)
  hero.motion.move(dt, 0, 0, 0, () => {})
  express(hero.head, t + exchangeTime)
  openMouth(hero.head, audio.mouth('haru') ?? 0)
  hero.motion.update(dt, 0, attention(), false)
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
    if (fordDepth(x, z) > 0.03) splash(foot, waterAt(x, z), force)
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
function canStep(p, x, z) {
  return !bicycle.blocks(x, z, 0.252) && riverStep(p, x, z, hero.motion.lift)
}
function update(dt, trace) {
  t += dt
  if (fishing) return fishing.step(dt, t)
  if (fields.machining) return fields.machine.step(dt)
  if (stopScene) {
    if (stopScene.update(dt, t)) releaseStop()
    return
  }
  express(hero.head, t)
  openMouth(hero.head, audio.mouth('haru') ?? 0)
  weatherTime(dt)
  adjustFinder(dt)
  if (!story.timeLocked) save.minute += dt * 0.43
  if (save.minute >= 1210) save.minute = 370
  let x = clamp(key('KeyD') - key('KeyA') + joystick[0], -1, 1),
    z = clamp(key('KeyS') - key('KeyW') + joystick[1], -1, 1),
    fast = key('ShiftLeft') || key('ShiftRight')
  yaw += (key('ArrowLeft') - key('ArrowRight')) * dt * 2.2 * lookScale()
  pitch = tilt(pitch + (key('ArrowDown') - key('ArrowUp')) * dt * lookScale())
  lookTime -= dt
  if (heat && scenic) toggleFinder()
  if (transfer) yaw = transfer.update(dt, yaw, soundStep)
  else if (bicycle.active) {
    if (bicycle.step(dt, x, z, fast, key('Space'))) {
      if (pin === bikeSite) pin = null
      release()
      lookTime = 0
      hud()
    }
    if (bicycle.riding && lookTime <= 0)
      yaw += angle(bicycle.yaw - yaw) * (1 - Math.exp(-dt * 4.7))
    $('speed').textContent = bicycle.riding
      ? round(abs(bicycle.speed) * 3.6) + ' km/h'
      : ''
  } else if (driving) drive(dt, x, z, fast)
  else {
    audio.rev(-1)
    $('speed').textContent = ''
    const v =
      (fast ? (boost > 0 ? teaSpeed : runningSpeed) : walkingSpeed) /
      max(hypot(x, z), 1)
    const vx = (x * cos(yaw) + z * sin(yaw)) * v,
      vz = (-x * sin(yaw) + z * cos(yaw)) * v
    const guided = fields.gardening ? null : work.pace(dt)
    const pace = riverPace(player, vx, vz, fast)
    hero.motion.move(
      dt,
      guided ? guided[0] : vx * pace,
      guided ? guided[1] : vz * pace,
      crowd.stumble,
      (dx, dz) =>
        crowd.walk(player, dx, dz, !guided && fast, guided ? null : canStep),
      armed ? yaw : null,
    )
    const events = hero.motion.update(
      dt,
      crowd.stumble,
      armed ? null : work.busy ? work.target() : attention(),
      !armed &&
        !catching &&
        !fields.gardening &&
        !work.busy &&
        !treat.active &&
        save.errand !== circular,
    )
    if (events.landing) soundStep(player, fast, true)
    else if (events.step) soundStep(events.step, fast)
    if (events.takeoff) audio.hit(556, 0.091, 0.133)
    if (events.stone) releaseStone()
  }
  if (armed) rifle.step(dt, t)
  if (catching) net.step(dt, t)
  trace?.part('actors')
  wildlife.update(dt, t, pos())
  fields.update(dt, yaw, onFoot() && !heat && !scenic && !armed && !catching)
  treat.update(
    dt,
    onFoot() &&
      !fields.gardening &&
      !work.busy &&
      save.errand !== circular &&
      !hero.motion.busy &&
      !hero.motion.praying &&
      !hero.motion.casting &&
      crowd.stumble < 0.05,
  )
  celebration.act(t, pos(), save.step === steps.length, save.minute)
  crowd.update(dt, pos(), driving, speed, bicycle.body, bicycle.riding)
  cyclist.update(dt, pos(), driving, weather.rain)
  compose(dt)
  tama.update(t, dt, pos(), save.step > 3)
  trace?.part('events')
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
        ...osm.water.map(
          (b) => nearest(pos().x, pos().z, b[1]) * (b[2] < 2 ? 2.35 : 1),
        ),
      )
    fieldAudio()
    const r = dist(falls)
    const pan =
      ((falls.x - pos().x) * cos(yaw) - (falls.z - pos().z) * sin(yaw)) /
      max(4, r)
    audio.cascade(r, pan, driving)
    audio.environment(t, waterDistance, night, room, driving, weather.rain)
  }
  effects(dt)
  pursue(dt)
  if (stopScene) return
  shipment(dt)
  story.update(pos(), yaw, t, canPlay() && !mode && !hero.motion.praying)
  if (mode) return
  album.update()
  if (
    pin &&
    !isHuntPin(pin) &&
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
        ? boostName + ' ' + Math.ceil(boost) + ' 秒'
        : ''
}
const outdoor = summerLight(renderer, scene, sun, panorama, solar)
function releaseOutdoors(final = false) {
  releasePictureBuffers()
  releaseReflections()
  outdoor.release()
  const resources = new Set()
  releaseTerrain(resources, final)
  releaseVillageBuffers(scene, { final, resources })
  releasePhotoUploads(resources)
}
const day = new T.Color(0xfff3de),
  highSun = new T.Color(0xfffaf0),
  highSky = new T.Color(0x87ceeb),
  reflectedStone = new T.Color(0x807a70),
  dusk = new T.Color(0xff9160),
  morning = new T.Color(0xffba76),
  skyLight = new T.Color(0xdeeefe),
  skyShade = new T.Color(0xaabeda),
  warmGround = new T.Color(0xf4d8ba),
  coolGround = new T.Color(0xd2c8bc),
  dayFog = new T.Color(0xdce8f2),
  dawnFog = new T.Color(0xe2c299),
  eveFog = new T.Color(0xb5848a)
let previous = -1,
  night = -1,
  previousWet = -1,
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
function breeze(focus = pos(), time = t) {
  plumes.forEach((plume, j) => {
    plume.visible = dist(plume.position, focus) < 95
    if (!plume.visible) return
    plume.children.forEach((p, i) => {
      const v = (i / 6 + time * 0.12 + j * 0.17) % 1
      p.position.set(
        2.2 * v * v + 0.25 * sin(v * 6 + time),
        v * 6.7,
        0.4 * cos(6 * v + time + j),
      )
      p.scale.setScalar(1.72 + v * 3.3)
      p.material.opacity = (1 - v) * 0.23
    })
  })
}
function lighting(minute = save.minute) {
  const m = mode === 'hunt' ? 846 : Math.floor(minute)
  const rain = mode === 'hunt' ? 0 : weather.rain
  const wet = mode === 'hunt' ? 0 : weather.wet
  if (previous === m && previousRain === rain && previousWet === wet) return
  previousWet = wet
  wetTiles(wet)
  previousRain = rain
  previous = m
  $('time').textContent =
    String(Math.floor(m / 60)).padStart(2, '0') +
    ':' +
    String(m % 60).padStart(2, '0')
  night = clamp((m - 994) / 140, 0, 1)
  const dawn = (solar.dawn.value = 1 - T.MathUtils.smoothstep(m, 350, 502))
  const warm = T.MathUtils.smoothstep(m, 916, 1134)
  // Build the direct-to-sky ratio with solar elevation. Thin clouds
  // gradually soften the summer light before the shower takes over.
  const clear = (1 - rain) ** 2
  const high =
    clear *
    T.MathUtils.smoothstep(Math.sin(sunPosition(minute).height), 0.32, 0.88)
  sun.intensity =
    (3.55 - night * 2.89 - dawn * 0.62) * (1 - 0.94 * rain) + 0.85 * high
  sun.color
    .copy(day)
    .lerp(highSun, high)
    .lerp(morning, dawn * 0.83)
    .lerp(dusk, warm)
  ambient.intensity =
    (1.81 - night * 0.99 - dawn * 0.32) * (1 - 0.19 * rain) - 0.25 * high
  bounce.intensity = (0.66 - 0.19 * rain) * (1 - 0.64 * night - 0.4 * dawn)
  ambient.color
    .copy(skyLight)
    .lerp(highSky, high)
    .lerp(skyShade, Math.max(night, 0.43 * dawn))
  ambient.groundColor
    .copy(warmGround)
    .lerp(reflectedStone, high)
    .lerp(coolGround, Math.max(rain, 0.6 * dawn))
  scene.fog.color
    .copy(dayFog)
    .lerp(eveFog, night)
    .lerp(dawnFog, dawn * 0.45)
    .lerp(cloud, rain * 0.74)
  scene.fog.density =
    0.0025 + 0.003 * rain + (0.00061 * dawn + 0.00048 * wet) * (1 - rain)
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
const placeMarker = waypoint($('marker'))
function marker() {
  let target = destination(),
    m = $('marker')
  m.hidden =
    fields.gardening ||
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
  const label = Math.ceil(dist(target)) + ' m'
  if (m.lastElementChild.textContent !== label)
    m.lastElementChild.textContent = label
  placeMarker(x, y)
}
const boardingCenter = new T.Vector3()
function frameCamera() {
  if (story.movie) return story.frame(camera)
  if (fields.machining) return fields.machine.frame(camera)
  if (stay.active) {
    hero.g.visible = false
    stay.frame(camera)
    return player
  }
  if (stopScene) {
    stopScene.frame(camera)
    return pos()
  }
  if (armed) return rifle.frame(yaw, pitch)
  if (catching) return net.frame(yaw, pitch)
  if (fishing) {
    fishing.frame(camera)
    return player
  }
  if (talkShot) {
    talkShot(camera, exchangeTime)
    return pos()
  }
  const seated = transfer ? transfer.weight : Number(driving)
  const p = transfer
    ? boardingCenter.copy(player).lerp(car.position, seated)
    : pos()
  const inside = !driving && shopAt(p.x, p.z)
  // Ease over Haru's shoulder through release and impact so her body
  // never obscures the splash, the tumbling pail or a bystander's reaction.
  const throwing = driving || transfer ? 0 : hero.motion.casting * (1 - room)
  const offset = max(shoulder * (1 - room), 0.83 * throwing)
  let l =
    3.61 +
    0.97 * bikeView +
    (2.81 + 3.59 * brookView) * seated -
    3.33 * room -
    0.84 * offset -
    0.61 * catView
  let h =
    1.12 +
    0.243 * bikeView +
    (0.42 + 0.21 * brookView) * seated +
    0.297 * room -
    0.166 * offset -
    0.175 * catView +
    0.39 * throwing
  const dx = sin(yaw) * cos(pitch) + cos(yaw) * offset * 0.497
  const dz = cos(yaw) * cos(pitch) - sin(yaw) * offset * 0.497
  const up =
    sin(pitch) + (driving ? 0.2 : 0.111) + 0.149 * offset + 0.222 * catView
  const base = p.y - (onFoot() ? hero.motion.lift * 0.54 : 0)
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
      footLevel(x, z) > eye + raise - 0.26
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
    footLevel(camera.position.x, camera.position.z) + 0.42,
  )
  const side = (0.233 * offset + 0.441 * throwing) * min(1, l)
  camera.lookAt(
    p.x + cos(yaw) * side,
    base +
      h +
      ((driving ? 0.04 : 0.12) - homeTilt) * l -
      0.22 * offset -
      0.356 * catView -
      bikeView * (0.24 + 0.088 * (1 - T.MathUtils.smoothstep(l, 1.4, 3.16))),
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
function render(shot = null, trace) {
  trace?.part('camera')
  story.beforeCamera(shot?.time ?? t, shot?.focus ?? pos(), !!shot)
  const p = shot?.focus ?? frameCamera()
  const time = shot?.time ?? t
  const inside = !driving && shopAt(p.x, p.z)
  fields.machine.onCamera(camera.position)
  if (!shot)
    work.update(
      t,
      pos(),
      onFoot() && !fields.gardening && !fields.machining && !story.movie,
    )
  trail.update(p, save.tale.hunt.stage - 1, t)
  bicycle.onCamera(p)
  camera.updateMatrixWorld()
  panorama.position.copy(camera.position)
  trace?.part('lighting')
  // High midsummer noon and long afternoon shadows across the valley.
  const { height, azimuth } = sunPosition(shot?.minute)
  solar.sunRay.value.set(
    cos(height) * sin(azimuth),
    sin(height),
    cos(height) * cos(azimuth),
  )
  lighting(shot?.minute)
  // The comet trips the festival lighting. The next normal draw restores
  // the exact brightness for its time of day, even after a skip or a quit.
  if (shot?.blackout) {
    glow.opacity *= 1 - shot.blackout
    lights.forEach((m) => (m.emissiveIntensity *= 1 - shot.blackout))
    previous = -1
  }
  counterGlow(inside)
  haruHome.update(time, p, night, counterLight, shot?.minute ?? save.minute)
  solar.twilight.value = night
  solar.drift.value = time * 0.004
  outdoor.update(camera, time, driving ? car : null)
  breeze(p, time)
  trace?.part('cull')
  if (!shot) marker()
  crowd.draw(camera, mode)
  cull(p.x, p.z)
  trace?.part('map')
  if (!shot && !scenic && !fields.machining) drawMap(mapState())
  const end = driving && job < 0 && dismount(destination())
  const park = end && dist(end) < 6.2 && !heat
  const prompt = park
    ? abs(speed) > 1.49
      ? 'ここで停車しよう'
      : 'ここからは歩いて行こう　・　降りる'
    : ''
  if ($('hint').textContent !== prompt) $('hint').textContent = prompt
  const sight = sights.find(
    (a) => a !== bikeSite && dist(a, p) < (a.kind === 'barn' ? 9.4 : 12.7),
  )
  $('district').textContent =
    fields.name() ??
    (inside?.home ? homeSite.name : sight?.name) ??
    mountainDistrict(p) ??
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
  trace?.part('weather')
  current(time, weather.rain, weather.wet)
  rainfall(time)
  cascade(time, p)
  trace?.part('plants')
  wind(time, driving || shot ? null : player, crowd.parked())
  meadow(
    time,
    !shot && onFoot() && hero.motion.lift < 0.121 ? hero.motion.contacts : null,
    crowd.parked(),
    bicycle.body,
  )
  driftOnStream(time)
  fauna(time, Math.max(night, weather.rain), p)
  trace?.part('motion')
  if (!shot)
    car.rig.occupant?.(
      hero,
      driving,
      night,
      speed,
      key('Space'),
      t,
      stopScene?.look,
    )
  trace?.draw()
  const reflected = reflections(p, time, night, hero.g, car, waterLayer, scenic)
  if (trace) trace.reflection = reflected
  trace?.part('scene')
  develop(shot?.portrait, mode === 'hakuji' && !episode, trace)
  if (!shot) expose(album.record)
}
// Shared links open at the indicated viewpoint. Story, clock and wallet
// are restored normally. The menu's starting point is always the village.
const landing = {
  ...farmLinks,
  '#home': homeSite,
  '#hakuji': tvSite,
  '#hunt': huntEntrance,
  '#talk': { x: 77.47, z: 0.32, yaw: -2.937, pitch: 0.132 },
  '#cliff': { x: -158.01, z: 521.8, yaw: -1.81, pitch: -0.31 },
  '#shops': { ...shops[1].visitor, pitch: 0.12 },
  '#summer': { x: 95.37, z: 197.46, yaw: pi - 0.287, pitch: 0.078 },
  '#falls': cascades,
  '#creek': creek,
  // Gravel bar by Nabeshima Bridge, facing the walkable shallows.
  '#shallows': fishingBank,
  '#fishing': fishingBank,
  '#bugs': { ...fishingBank, pitch: 0.15 },
  '#wildlife': wildSites[0],
  '#rice': { x: 60, z: -49, yaw: 0, pitch: 0.61 },
  '#paddies': { x: -325, z: -986.5, yaw: pi / 2, pitch: 0.45 },
  '#river': { x: 39.01, z: 261.23, yaw: 3.05, pitch: 0.347 },
  '#trees': { x: 72.6, z: 40.68, yaw: 0.6, pitch: -0.11 },
  '#riverbank': { x: 64.94, z: 21.05, yaw: 2.086, pitch: 0.253 },
  '#garden': { x: 83.3657, z: 65.9796, yaw: 1.82527, pitch: 0.609825 },
  '#bloom':
    innerWidth < innerHeight
      ? { x: 82.87, z: 63.57, yaw: Math.atan2(1.09, -1.43), pitch: 0.151 }
      : { x: 82.68, z: 64.07, yaw: Math.atan2(0.9, -0.93), pitch: 0.073 },
  '#bend': { x: -147.4, z: 528.16, yaw: -2.068, pitch: 0.194 },
}[location.hash]
if (landing) {
  player.set(landing.x, footLevel(landing.x, landing.z), landing.z)
  hero.g.rotation.y = yaw = landing.yaw
  pitch = landing.pitch
  hero.motion.reset()
}
// The two driving views share the same approach. Keep saved time and errands.
if (location.hash === '#windows' || location.hash === '#truck') {
  const windows = location.hash === '#windows'
  driving = true
  hero.g.visible = false
  car.position.set(-81.97, ground(-81.97, -244.24), -244.24)
  car.rotation.y = yaw = -2.485
  car.rig.ground()
  pitch = windows ? -0.075 : 0.34
  armLength = 6.42
  try {
    if (!localStorage.getItem(saveKey)) save.minute = windows ? 1147 : 575
  } catch {}
}
if (location.hash === '#risa') {
  const park = cyclist.p,
    angle = cyclist.g.rotation.y
  const x = park.x - 1.44 * sin(angle) - 0.96 * cos(angle),
    z = park.z - 1.44 * cos(angle) + 0.96 * sin(angle)
  player.set(x, footLevel(x, z), z)
  yaw = hero.g.rotation.y = Math.atan2(x - park.x, z - park.z)
  pitch = 0.096
  hero.motion.reset()
  cyclist.greet(10)
}
if (location.hash === '#bloom') {
  toggleFinder()
  finderInput('KeyC')
  // Use the phone's wider vertical frame to include the near leaves.
  if (innerWidth > innerHeight) finderInput('Equal')
}
if (location.hash === '#hunt') pin = hunter
if (location.hash === '#bike') {
  yaw = hero.g.rotation.y = Math.atan2(
    player.x - bikeSite.x,
    player.z - bikeSite.z,
  )
  pitch = 0.21
  pin = bikeSite
}
$('runJob').onclick = requestRun
hud()
lighting()
interact()
const opening = createPrologue({
  hero,
  car,
  cargo,
  local,
  wheel,
  sound: audio,
  render,
  key: saveKey,
  enter() {
    close()
    mode = 'prologue'
    $('hud').inert = true
  },
  leave(first) {
    close()
    if (first) {
      hero.motion.update(0.023, 0)
      persist()
    }
    hud()
    interact()
    render()
    then = performance.now()
  },
})
const schoolScene = createPortrait({
  hero,
  render,
  enter() {
    close()
    mode = 'portrait'
    $('hud').inert = true
  },
  leave() {
    close()
    hud()
    interact()
    then = performance.now()
  },
})
if (location.hash === '#haru17') schoolScene.open()
addEventListener('pagehide', (event) => {
  profiler?.suspend()
  survival?.save()
  if (event.persisted) return
  profiler?.stop()
  releaseOutdoors(true)
  renderer.dispose()
})
document.addEventListener('visibilitychange', () => {
  fps.reset()
  profiler?.suspend()
  opening.visibility()
  if (document.hidden) {
    fishing?.blur()
    release()
    audio.suspend(opening.active)
  }
})
function gameplay(dt, trace) {
  const change = tune(renderer, dt)
  if (trace) trace.change = change
  while (dt > 1e-7) {
    let s = min(0.025, dt)
    trace?.part('motion')
    if (mode === 'dialogue') converse(s)
    else update(s, trace)
    if (mode && mode !== 'dialogue' && !fishing && !fields.machining) break
    dt -= s
  }
  render(null, trace)
}
if (new URLSearchParams(location.search).get('profile') === '1')
  await openProfiler()
let then = performance.now()
renderer.setAnimationLoop((now) => {
  let dt = min(0.14, (now - then) / 1000)
  then = now
  if (!loading.ready || document.hidden) return
  const profileFrame =
    profiler?.active &&
    $('loading').hidden &&
    !mode &&
    !story.movie &&
    !scenic &&
    !stopScene &&
    !fields.machining &&
    !fishing
  if (!profileFrame) profiler?.suspend()
  if (mode === 'survival') {
    if (survival) {
      if (!survival.paused) tune(renderer, dt)
      survival.update(Math.max(0, dt))
      if (!survival?.paused) fps.frame()
      else fps.reset()
    }
    return
  }
  if (mode === 'hakuji') {
    if (episode) {
      episode.update(Math.max(0, dt))
      fps.frame()
    }
    return
  }
  if (schoolScene.active) {
    $('loading').hidden = true
    tune(renderer, dt)
    schoolScene.frame(now)
    return
  }
  if (opening.auto() || opening.active) {
    $('loading').hidden = true
    opening.frame(now)
    return
  }
  if (story.movie) {
    t += dt
    story.tick(dt)
    render()
    fps.frame()
    return
  }
  if (
    mode &&
    !fishing &&
    !fields.machining &&
    !(mode === 'dialogue' && speaking)
  ) {
    fps.reset()
    return
  }
  if (profileFrame) profiler.frame(gameplay, dt)
  else gameplay(dt)
  fps.frame()
  if (!$('loading').hidden) {
    $('loading').hidden = true
    if (['#zombie', '#dead'].includes(location.hash)) beginNight()
    if (location.hash === '#hakuji') televisionMenu()
    if (location.hash === '#fishing') startFishing()
    if (location.hash === '#bugs') equipNet()
    if (location.hash === '#wildlife') {
      if (save.tale.hunt.rewarded) equipRifle()
      else
        notify(
          'この田んぼにはイノシシが出ます。メニューの「山の動物と狩猟」から猟師の見張り場へ。',
          5800,
        )
    }
    if (location.hash === '#yomise') openBooths()
    if (location.hash === '#nabeshima') counter.gallery()
    if (location.hash === '#tale') story.notes()
  }
})
