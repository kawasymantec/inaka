import { shrine } from './shrine.js'
import { kiyomasa } from './kiyomasa.js'
import { memorial } from './memorial.js'
import { barnDoors } from './farmyards.js'
import './sights.css'

// These positions are the places to stand, not the centres of buildings.
// Keep the barn descriptions in the same order as the equipment bays.
const barns = [
  ['関所跡の納屋', '関所跡の西、田植機のある納屋'],
  ['東の納屋', '赤茶の屋根と青いトラクター'],
  ['西の納屋', '青い屋根の下の小さな耕うん機'],
  ['北の納屋', '田植機と青いトラクターが並ぶ'],
]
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
  ...barnDoors.map((door, i) => ({
    ...door,
    name: barns[i][0],
    kind: 'barn',
    note: barns[i][1],
  })),
]

// One set of small line drawings for the atlas, minimap and list.
export const sightMarks = {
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
