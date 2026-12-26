// Bearings are measured from the eye height of the walking character. No
// teleportation. These are starting compositions the player can reframe.
export const scenes = [
  [
    'bell',
    '軒先の風鈴',
    '窯元通り',
    88.74,
    73.01,
    1.65,
    -0.435,
    2,
    'のれんをくぐる前に、少し上を見てみよう。白磁の風鈴が、風を待っている。',
  ],
  [
    'ridge',
    '煙突と岩峰',
    '青山窯の手前',
    102.76,
    177.14,
    -3.5076,
    -0.115,
    1,
    '石畳の坂道を南に上る。レンガの煙突の隣に、夏木立に包まれた大きな岩肌が見える。',
  ],
  [
    'brook',
    '竹の葉と川音',
    '水車小屋の脇',
    55.14,
    195.68,
    -0.703,
    -0.064,
    1,
    '水車小屋の脇の小橋から、流れを見下ろそう。夕立のあとなら、石垣の苔がひときわ鮮やかだ。',
  ],
  [
    'bridge',
    '青い絵付けの橋',
    '鍋島藩窯橋',
    72.8,
    24.3,
    0.571,
    0.109,
    0,
    '橋の欄干には、大きな飾り壺。青い絵付けの向こうに、風鈴まつりの提灯が並ぶ。',
  ],
  [
    'field',
    '青田に映る光',
    '関所跡の田んぼ',
    59.64,
    -46.54,
    0.375,
    0.253,
    0,
    '若い稲の間からのぞく水面を探そう。朝夕には細い光が伸びる。低く構えると、風に揺れる葉先が目の前に。',
  ],
  [
    'fair',
    '提灯の下で',
    'まつり広場',
    52,
    -2,
    0,
    -0.149,
    0,
    '広場の真ん中で、屋台とのれんを一枚に。夕暮れには提灯が灯り、物語の終わりには花火も上がる。',
  ],
].map(([id, title, district, x, z, yaw, pitch, zoom, note], i) => ({
  id,
  title,
  district,
  x,
  z,
  yaw,
  pitch,
  zoom,
  note,
  n: i + 1,
}))

// The close-up and the distant view share a slot. One record carries
// both the location and the picture so the caption survives a reload.
const paddy = scenes.find((item) => item.id === 'field')
export const lookout = {
  ...paddy,
  high: true,
  x: -763.5,
  z: -714.5,
  yaw: -1.4581,
  pitch: 0.1493,
  zoom: 3,
  metres: 160,
  district: '北の林道の高台',
  note: '軽トラで北へ。林道から少し登ると、田んぼの向こうに朝日が差す。高台で写真帳を開けば、晴れた朝を待って撮影できます。',
}
const prefix = 'inaka-album-v1-'
function read(scene) {
  try {
    const photo = JSON.parse(localStorage.getItem(prefix + scene.id))
    if (
      photo &&
      /^data:image\/(webp|png|jpeg);base64,[a-zA-Z0-9+/=]+$/.test(photo.src) &&
      /^\d\d:\d\d$/.test(photo.time)
    )
      return photo
  } catch {}
}
export function printPhoto(canvas, edge = 720) {
  const scale = Math.min(1, edge / Math.max(canvas.width, canvas.height))
  const img = document.createElement('canvas')
  img.width = Math.max(1, Math.round(canvas.width * scale))
  img.height = Math.max(1, Math.round(canvas.height * scale))
  const paint = img.getContext('2d')
  paint.imageSmoothingQuality = 'high'
  paint.drawImage(canvas, 0, 0, img.width, img.height)
  return img.toDataURL('image/webp', 0.86)
}
const credit =
  '<div class="album-credit">© OpenStreetMap contributors ・ 国土地理院 標高タイル加工</div>'
export function createAlbum({
  panel,
  close,
  distance,
  onSelect,
  frame,
  allowTime,
  available,
  onFoot,
}) {
  let chosen = null,
    near = false
  const el = (id) => document.getElementById(id)
  const key = (item) => prefix + item.id
  const count = () => scenes.filter(read).length
  const caption = (text) => {
    el('photoNotice').textContent = text
  }
  const here = (item) =>
    distance(item) <
    (item.id === 'bell'
      ? 2.15
      : item.id === 'bridge'
        ? 2.1
        : item.id === 'field'
          ? 1.92
          : 3.3)
  const show = (item, saved = read(item)) => {
    const image = !!saved?.high === !!item.high ? saved : null
    const active = chosen === item
    const options = []
    const take = here(item) && onFoot()
    const fixedTime = item.id === 'field' && !allowTime()
    if (available())
      options.push([
        take ? 'ここで撮影する' : active ? '案内を続ける' : '撮影場所へ案内',
        () => {
          close()
          select(item)
          if (take) frame(item)
        },
      ])
    if (item.id === 'field') {
      if (take && available() && !fixedTime)
        options.push([
          '晴れた朝に撮る',
          () => {
            close()
            select(item)
            frame(item, true)
          },
        ])
      options.push([
        item.high ? '稲のそばを見る' : '高台からの眺め',
        () => show(item.high ? paddy : lookout),
      ])
    }
    options.push(['写真帳に戻る', open])
    if (active)
      options.push([
        '案内をやめる',
        () => {
          select(null)
          close()
        },
      ])
    if (image)
      options.push([
        '取り除く',
        () =>
          panel(
            'album',
            '写真を取り除きますか？',
            '<p>「' +
              item.title +
              '」を写真帳から取り除きます。ダウンロードした写真は残ります。</p>',
            [
              ['やめる', () => show(item)],
              [
                '取り除く',
                () => {
                  try {
                    localStorage.removeItem(key(item))
                  } catch {}
                  open()
                },
              ],
            ],
          ),
      ])
    panel(
      'album single',
      item.title,
      '<div class="album-detail"><img id="snapshot" alt="' +
        item.title +
        '"></div><small class="postmark">' +
        item.district +
        '　／　' +
        (image
          ? '撮影 ' + image.time
          : '見本　・　現在地から約 ' + Math.round(distance(item)) + ' m') +
        '</small><p>' +
        item.note +
        (fixedTime ? ' 物語の夜が明けると、晴れた朝を選べます。' : '') +
        '</p>' +
        (saved
          ? '<div class="replace">撮り直すと、写真帳のこの一枚を入れ替えます。</div>'
          : '') +
        credit,
      options,
    )
    el('snapshot').src =
      image?.src || './views/' + (item.high ? 'lookout' : item.id) + '.webp'
  }
  function open() {
    const total = count()
    const slots = scenes
      .map(
        (item) =>
          '<button class="print" data-photo="' +
          item.id +
          '"><div><img alt=""><small></small></div><strong>' +
          item.title +
          '</strong><span>' +
          item.district +
          '</span></button>',
      )
      .join('')
    const msg =
      total === scenes.length
        ? '六景そろった。来年の夏も、またここで会おう。'
        : '行きたい一枚を選ぶと、撮影場所まで道案内します。'
    const options = [['里に戻る', close]]
    if (chosen)
      options.push([
        '案内をやめる',
        () => {
          select(null)
          close()
        },
      ])
    panel(
      'album',
      '夏の写真帳',
      '<div class="album-seal">大川内山　六景　<strong>' +
        total +
        ' / ' +
        scenes.length +
        '</strong></div><p>' +
        msg +
        '</p><div class="prints">' +
        slots +
        '</div>' +
        '<p class="album-hint">' +
        (available()
          ? '撮影場所でシャッターを押すと、JPEGを保存し、このブラウザの写真帳にも一枚残します。'
          : '撮影は追跡や運搬が終わってから。') +
        '</p>' +
        credit,
      options,
    )
    for (const [i, card] of el('panel').querySelectorAll('.print').entries()) {
      const item = scenes[i],
        image = read(item)
      const spot =
        chosen?.id === item.id
          ? chosen
          : item === paddy && image?.high
            ? lookout
            : item
      card.classList.toggle('collected', !!image)
      card.querySelector('span').textContent = spot.district
      card.querySelector('small').textContent =
        chosen === spot ? '案内中' : image ? image.time : '見本'
      card.querySelector('img').src =
        (!!image?.high === !!spot.high && image?.src) ||
        './views/' + (spot.high ? 'lookout' : spot.id) + '.webp'
      card.onclick = () => show(spot, image)
    }
  }
  function select(item) {
    chosen = item
    near = false
    caption('')
    onSelect(chosen)
    update()
  }
  function update() {
    if (!chosen || here(chosen) === near) return
    near = !near
    caption(
      near ? chosen.title + '　・　写真帳に記録' : '撮影場所まで戻ってください',
    )
    onSelect(chosen)
  }
  function record(canvas) {
    if (!near || !chosen || !onFoot()) return
    try {
      localStorage.setItem(
        key(chosen),
        JSON.stringify({
          time: el('time').textContent,
          high: !!chosen.high,
          src: printPhoto(canvas),
        }),
      )
    } catch {
      caption('写真帳の空き容量や保存設定をご確認ください')
      return
    }
    select(null)
    caption('写真帳に記録しました　' + count() + ' / ' + scenes.length)
  }
  return {
    open,
    update,
    record,
    select,
    get point() {
      return chosen
    },
    get near() {
      return near
    },
  }
}
