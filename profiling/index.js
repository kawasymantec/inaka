import { record } from './recorder.js'
import { history } from './history.js'
import {
  summarize,
  report,
  csv,
  fixed,
  ms,
  peakStage,
  where,
  size,
  point,
  gpuLabel,
} from './report.js'
import './profile.css'

function spike(name, frame, s) {
  return `<div class="pf-peak"><strong>${name}</strong><b>${ms(frame === s.peak ? frame.cpu : frame.interval)}</b>
    <span>${frame.place}　${frame.time}　${frame.mode}　${frame.weather}</span>
    <span>${point(frame)}　DPR ${frame.ratio.toFixed(2)}</span>
    <span>CPU側で最長　${peakStage(frame)}</span></div>`
}

function results(s, supported, frames) {
  const f = s.last
  const metric = (name, value) =>
    `<div><span>${name}</span><b>${value}</b></div>`
  const row = (b) =>
    `<tr><th scope="row">${b.label}<i style="width:${(100 * b.mean) / (s.cpu.mean || 1)}%"></i></th><td>${fixed(b.mean)}</td><td>${fixed(b.p95)}</td><td>${fixed(b.max)}</td></tr>`
  const pass = (k) => s.breakdown.find((b) => b.key === k)
  const mirror = pass('mirrors'),
    shadow = pass('shadow')
  return `<div class="pf-context">${where(f)}<br>${size(f)} ・ ${fixed((f.at - s.start) / 1000)}秒間</div>
    <div class="pf-head">
      ${metric('平均 FPS', fixed(s.fps))}
      ${metric('CPU側平均', ms(s.cpu.mean))}
      ${metric('間隔 P95', ms(s.interval?.p95))}
    </div>
    <div class="pf-line">平均間隔 ${ms(s.interval?.mean)}　50 ms以上 ${s.slow}回</div>
    <div class="pf-line">GPU平均　${gpuLabel(s, supported)}</div>
    <h3>CPU側の処理時間 <small>ms / フレーム</small></h3>
    <table><thead><tr><th>処理</th><th>平均</th><th>P95</th><th>最大</th></tr></thead>
      <tbody>${s.breakdown.map(row).join('')}</tbody></table>
    <p>60 FPS の目安は 1 枚 16.7 ms。P95 は全体の 95% が収まる時間です。描画の値には WebGL の呼び出し中に待った時間も含みます。</p>
    ${history(frames, s.start)}
    ${spike('CPU側が最長の場面', s.peak, s)}
    ${s.longest && s.longest !== s.peak ? spike('フレーム間隔が最長の場面', s.longest, s) : s.longest ? '<p>同じ場面でフレーム間隔も最長の ' + ms(s.interval.max) + ' でした。</p>' : ''}
    <h3>描画の負荷 <small>${s.n} フレーム</small></h3>
    <dl>
      <dt>描画命令 / 枚</dt><dd>${Math.round(s.calls.mean).toLocaleString('ja-JP')} 回</dd>
      <dt>三角形 / 枚</dt><dd>${Math.round(s.triangles.mean).toLocaleString('ja-JP')}</dd>
      <dt>影を描いた枚数</dt><dd>${shadow.drawn} 枚</dd>
      <dt>反射を描いた枚数</dt><dd>${mirror.drawn} 枚</dd>
      ${s.captures.map((b) => `<dt>${b.surface}の反射更新</dt><dd>${b.n} 回・平均 ${ms(b.mean)}</dd>`).join('')}
      <dt>DPR 範囲</dt><dd>${s.ratio.min.toFixed(2)} 〜 ${s.ratio.max.toFixed(2)}</dd>
      <dt>解像度の調整</dt><dd>${s.changes.length} 回</dd>
      <dt>テクスチャ数</dt><dd>${f.textures}</dd>
      <dt>形状データ数</dt><dd>${f.geometries}</dd>
      <dt>シェーダー数</dt><dd>${f.programs}</dd>
    </dl>
    <p>GPU は対応端末で反射から仕上げまでを間引いて計測します。CPU と並行して動くため合計には含めません。データ数は最後のフレームの値です。</p>`
}

function download(frames) {
  const url = URL.createObjectURL(
    new Blob([csv(frames)], { type: 'text/csv;charset=utf-8' }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = 'inaka-' + Date.now() + '.csv'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}

async function copy(text, button, root) {
  try {
    await navigator.clipboard.writeText(text)
    button.textContent = 'コピーしました'
  } catch {
    if (!root.contains(button)) return
    const field = root.querySelector('textarea')
    field.hidden = false
    field.value = text
    field.focus()
    field.select()
    field.setSelectionRange(0, text.length)
    button.textContent = '長押しでコピー'
  }
}

export function createProfiler(renderer, panel, menu, close, describe) {
  const hud = document.getElementById('perf-live')
  let session,
    collecting = false
  function live(value) {
    if (!value) {
      hud.hidden = true
      return
    }
    hud.hidden = false
    hud.firstElementChild.textContent =
      fixed(value.fps) + ' FPS　×' + value.ratio.toFixed(2)
    hud.lastElementChild.textContent = value.stage + ' ' + ms(value.ms)
  }
  function suspend() {
    if (!collecting) return
    collecting = false
    session.suspend()
  }
  function stop() {
    session?.stop()
    collecting = false
  }
  function start() {
    stop()
    session = record(renderer, describe, live)
  }
  function frame(step, dt) {
    if (!collecting) {
      hud.hidden = false
      hud.firstElementChild.textContent = '処理分析'
      hud.lastElementChild.textContent = '計測中…'
    }
    collecting = true
    session.frame(step, dt)
  }
  function open() {
    suspend()
    const frames = session?.samples() ?? []
    const s = summarize(frames)
    const running = session?.active
    const intro =
      '<p>本編を歩いたり運転したりして、重く感じる場所で一時停止してください。メニューの「処理分析」で直近30秒の結果を確認できます。</p><p>メニューや特別編の時間は集計から外します。記録は端末内だけで扱い、再読み込みすると消えます。</p>'
    const actions = []
    if (running) actions.push(['計測を続ける', close])
    if (!running)
      actions.push([
        s ? '新しく計測' : '計測を開始',
        () => {
          start()
          close()
        },
      ])
    if (s)
      actions.push(
        [
          '結果をコピー',
          (e) =>
            copy(
              report(s, session.supported),
              e.currentTarget,
              document.getElementById('panel'),
            ),
        ],
        ['CSVを保存', () => download(frames)],
      )
    if (running)
      actions.push([
        '計測を終了',
        () => {
          stop()
          open()
        },
      ])
    if (running && s)
      actions.push([
        '測り直す',
        () => {
          start()
          close()
        },
      ])
    actions.push(['メニューへ', menu])
    panel(
      'profile',
      '処理分析',
      '<div class="pf-state">' +
        (running ? '一時停止中' : s ? '計測終了' : '本編の動作を調べる') +
        '</div>' +
        '<textarea readonly hidden aria-label="コピー用の計測結果"></textarea>' +
        '<div class="pf-report">' +
        (s ? results(s, session.supported, frames) : intro) +
        '</div>',
      actions,
    )
  }
  return {
    start,
    get active() {
      return !!session?.active
    },
    frame,
    suspend,
    open,
    stop,
  }
}
