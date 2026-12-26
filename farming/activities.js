// The walking camera and movement stay with the village while Haru uses
// hand tools. A borrowed machine temporarily owns input and the camera.
import { createFarming } from './index.js'
import { createGardening, gardenSites } from '../gardening/index.js'
import { fee, payForField, cropPrice } from './earnings.js'
import { tools, count } from '../gardening/rules.js'
import { sights } from '../sights.js'
import './activities.css'

const barns = sights.filter((s) => s.kind === 'barn')
const yen = (n) => '¥' + n.toLocaleString('ja-JP')
const verbs = {
  sickle: '刈る',
  hoe: '耕す',
  plant: '植える',
  can: '水やり',
  pick: '摘む',
}
const $ = (id) => document.getElementById(id)
export const farmLinks = {
  '#farm': { ...barns[0], pitch: 0.106 },
  '#garden-work': gardenSites[0],
}

export function fieldActivities({
  player,
  hero,
  save,
  sound,
  enter,
  panel,
  close,
  persist,
  notify,
  guide,
  hud,
  interact,
  look,
}) {
  let home, record
  const machine = createFarming({
    player,
    hero,
    save,
    sound,
    persist,
    enter() {
      close()
      record = ''
      $('hud').classList.add('in-field')
      $('hud').inert = true
      enter()
    },
    leave() {
      $('hud').classList.remove('in-field')
      close()
      hud()
      interact()
      if (record) notify(record, 2520)
    },
    reward(report) {
      const earned = payForField(save, report)
      if (earned.record) record = '自己ベスト更新　' + report.quality + ' 点'
      return earned
    },
  })
  const garden = createGardening({
    player,
    hero,
    save,
    sound,
    persist,
    notify,
    reward({ harvests }) {
      const money = cropPrice(harvests)
      save.money += money
      hud()
      return { money }
    },
  })
  const buttonText = Object.fromEntries(
    Object.entries(tools).map(([id, tool]) => [tool.name, verbs[id]]),
  )
  for (const [i, b] of barns.entries()) {
    const second = machine.list(i)[1]
    b.note = second.name + '・トラクターと' + gardenSites[i].name
  }

  const shared = () => {
    hud()
    interact()
  }
  function finish() {
    if (!garden.end()) return false
    home = null
    shared()
    return true
  }

  function guideTo(site) {
    close()
    finish()
    guide(site)
  }
  function toolbox() {
    if (!garden.active) return
    if (garden.busy) return notify('手を止めてから道具を替えよう', 1200)
    const selection = garden.menu()
    panel(
      'toolbox',
      home.name,
      '<p>' +
        garden.status() +
        '　／　' +
        garden.tool +
        '</p>' +
        '<small>足元の輪が金色になる位置で作業します。畑を離れても、続きから手入れできます。</small>',
      [
        ['続ける', close],
        ...selection.map(({ id, label }) => [
          label,
          () => {
            if (!garden.select(id)) return
            close()
            shared()
          },
        ]),
        ['納屋に案内', () => guideTo(barns[home.barn])],
        [
          '道具を返す',
          () => {
            close()
            finish()
          },
        ],
      ],
    )
  }
  function begin(site) {
    if (!garden.begin(site)) {
      notify('株の前で足を止めてから手入れしよう', 1650)
      return
    }
    home = site
    hero.motion.carry(false)
    look(site)
    shared()
  }
  function barn(i) {
    const site = gardenSites[i]
    const { cells, harvests } = save.gardens[i]
    const cut = cells.filter((n) => n === 6).length
    const progress = cells.every((n) => n === 0)
      ? '草刈りから始める'
      : cut
        ? '収穫 ' + cut + ' / ' + count + ' 株'
        : '手入れの続き'
    const choices = machine.list(i)
    const rows = choices
      .map(({ name, kind }) => {
        const high = save.farmBest[kind]
        return (
          '<div><b>' +
          name +
          '</b><span>' +
          (high ? '最高 ' + high + ' 点' : '未挑戦') +
          '</span><strong>最高 ' +
          yen(fee(kind, 100)) +
          '</strong></div>'
        )
      })
      .join('')
    panel(
      'farmdesk',
      barns[i].name,
      '<div class="field-card"><h3>農機を借りる</h3>' +
        rows +
        '<p>作業率85％から報告できます。90点以上で謝礼に300円上乗せ。練習は報酬・記録に含まれません。</p></div>' +
        '<div class="field-card"><h3>' +
        site.name +
        '</h3><div><span>' +
        progress +
        '</span><strong>一作 ' +
        yen(cropPrice(harvests + 1)) +
        '</strong></div>' +
        '<p>鎌、鍬、苗、じょうろ、収穫かごの順に、六株の夏野菜を育てます。</p></div>',
      [
        ...choices.map((item) => [item.label, () => machine.open(item)]),
        [site.name + 'に案内', () => guideTo(site)],
        ['閉じる', close],
      ],
    )
  }
  const near = (a, d) => Math.hypot(player.x - a.x, player.z - a.z) < d
  function offer() {
    if (garden.active) return { action: toolbox, label: '道具を替える・終了' }
    const site = garden.near()
    if (site) return { action: () => begin(site), label: '畑を手入れ' }
    const nearby = machine.near()
    if (nearby)
      return { action: () => machine.open(nearby), label: nearby.label }
    const index = barns.findIndex((b) => near(b, 3.17))
    if (index >= 0)
      return { action: () => barn(index), label: '農機と菜園の案内' }
  }
  function updateHud() {
    const active = garden.active
    $('hud').classList.toggle('gardening', active)
    if (!active) return
    $('quest').textContent = home.name + '　・　' + garden.tool
    $('goal').textContent = garden.status()
    $('attack').textContent = buttonText[garden.tool]
    $('use').textContent = '道具'
    $('keys').innerHTML =
      '<span><kbd>W A S D</kbd>移動</span><span><kbd>Q</kbd>作業</span><span><kbd>E</kbd>道具・終了</span>'
  }
  const subject = {}
  return {
    machine,
    offer,
    updateHud,
    finish,
    toolbox,
    get gardening() {
      return garden.active
    },
    get busy() {
      return garden.busy
    },
    get machining() {
      return machine.active
    },
    focus(yaw) {
      if (!garden.active) return
      subject.x = player.x - Math.sin(yaw)
      subject.z = player.z - Math.cos(yaw)
      subject.y = player.y + 0.12
      return subject
    },
    update(dt, yaw, onFoot) {
      const active = garden.active
      garden.update(dt, yaw, onFoot)
      if (active && !garden.active) {
        home = null
        hud()
      }
      if (garden.active) {
        const text = garden.status()
        if ($('goal').textContent !== text) updateHud()
      }
    },
    use(yaw) {
      return garden.use(yaw)
    },
    name() {
      return gardenSites.find((site) => near(site, 4.8))?.name
    },
  }
}
