import { hunter } from './hunt/site.js'
import { shrine } from './shrine.js'
import { homeSite } from './haruHome/plot.js'
import { kiyomasa } from './kiyomasa.js'
import { memorial } from './memorial.js'
import { barnDoors } from './farmyards.js'
import { falls, fallsPoint } from './fallsProfile.js'
import './sights.css'

// These positions are the places to stand, not the centres of buildings.
// Keep the barn descriptions in the same order as the equipment bays.
const barns = [
  ['関所跡の納屋', '関所跡の西、田植機のある納屋'],
  ['東の納屋', '赤茶の屋根と青いトラクター'],
  ['西の納屋', '青い屋根の下の小さな耕うん機'],
  ['北の納屋', '田植機と青いトラクターが並ぶ'],
]
export const bikeSite = {
  kind: 'bicycle',
  name: '古いママチャリ',
  note: '前かごと荷台が付いた、色あせた一台',
}
export const cascades = {
  ...fallsPoint(10, 2.39),
  kind: 'falls',
  name: '木立の二段滝',
  note: '川沿いの小径の橋から、沢を西へ',
  yaw: Math.atan2(
    falls.dx * 10 + falls.nx * 2.39,
    falls.dz * 10 + falls.nz * 2.39,
  ),
  pitch: -0.32,
  metres: 10,
  zoom: 0,
  view: '二段滝を撮る',
}
export const creek = {
  // Just behind the downstream railing, between two uprights.
  x: -331.15,
  z: 92.75,
  kind: 'creek',
  name: '西の沢の小橋',
  note: '鍋島藩窯公園の西、せせらぎの上に架かる橋',
  yaw: -0.032,
  pitch: 0.381,
  metres: 9.3,
  zoom: 2,
  view: '小川を撮る',
}
export const sights = [
  {
    ...shrine,
    yaw: Math.PI,
    name: '岳神社',
    kind: 'shrine',
    note: '杉木立の石段を上り、岩屋の拝殿へ',
  },
  {
    ...kiyomasa,
    name: '清正公堂',
    kind: 'hall',
    note: '大銀杏の木陰にたたずむお堂',
  },
  {
    ...memorial,
    name: '陶工無縁塔',
    kind: 'memorial',
    note: '陶工の墓標が幾重にも重なる丘',
  },
  cascades,
  creek,
  ...barnDoors.map((door, i) => ({
    ...door,
    name: barns[i][0],
    kind: 'barn',
    note: barns[i][1],
  })),
  { ...homeSite, note: '川沿いの小道から、畳の部屋と飾り棚のある家へ' },
  bikeSite,
  hunter,
]

// One set of small line drawings for the atlas, minimap and list.
export const sightMarks = {
  home: {
    color: '#914831',
    path: 'M2 11L12 3L22 11M5 10V20H19V10M9 20V13H15V20M12 13V20M16 6V4H18V8',
  },
  hunter: {
    color: '#75403a',
    path: 'M3 10L12 3L21 10H3M6 10V16H18V10M5 16H19M7 16L5 21M17 16L19 21M10 16V21M14 16V21M10 19H14',
  },
  bicycle: {
    color: '#24625a',
    path: 'M9 16a3.65 3.65 0 1 1-7.3 0 3.65 3.65 0 1 1 7.3 0M22 16a3.65 3.65 0 1 1-7.3 0 3.65 3.65 0 1 1 7.3 0M5.5 16l4-7h6l-4.5 7H5.5M11 16L8 6H6M8 6h2M18 16L15 5h3',
  },
  creek: {
    color: '#256487',
    path: 'M2 10Q12 2 22 10M2 14Q12 6 22 14M6 8V11M18 8V11M3 18Q5 20 8 18T13 18T18 18T22 18',
  },
  falls: {
    color: '#30587c',
    path: 'M2 4H12Q16 4 16 9V15M7 4Q10 5 10 10V14M4 9H9M20 10V14M3 18Q5 20 8 18T13 18T18 18T22 18',
  },

  shrine: {
    color: '#903c2e',
    path: 'M2 4Q12 6 22 4M4 10H20M8 5L6 21M16 5L18 21M12 6V10',
  },
  hall: {
    color: '#246058',
    path: 'M2 10Q6 9 10 4H14Q18 9 22 10ZM6 11V19M18 11V19M12 13V19M4 20H20',
  },
  memorial: {
    color: '#414d74',
    path: 'M2 20H22M4 17V14H7V10H10V6H14V10H17V14H20V17M10 14H14M12 3V5',
  },
  barn: {
    color: '#79512f',
    path: 'M2 10L12 3L22 10M5 9V20H19V9M9 20V12H15V20',
  },
}

export function openSights(panel, distance, select, back) {
  const rows = sights.map((item, i) => {
    if (item.hidden) return ''
    const { color, path } = sightMarks[item.kind]
    const d = distance(item)
    const meters =
      d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km'
    return `<button class="sight-link" data-sight="${i}" aria-label="${item.name}" aria-describedby="sight-note-${i} sight-distance-${i}">
      <svg aria-hidden="true" viewBox="0 0 24 24" style="background:${color}"><path d="${path}"/></svg>
      <strong>${item.name}</strong>
      <span class="sight-distance" id="sight-distance-${i}">${meters}</span>
      <span class="sight-note" id="sight-note-${i}">${item.note}</span>
    </button>`
  })
  panel(
    'sights',
    '散策先',
    '<span class="sight-caption">現在地からの直線距離</span>' + rows.join(''),
    [['地図に戻る', back]],
  )
  const root = document.getElementById('panel')
  for (const button of root.querySelectorAll('[data-sight]')) {
    button.onclick = () => select(sights[button.dataset.sight])
  }
}
