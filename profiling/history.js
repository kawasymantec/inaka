import { ms, fixed } from './report.js'
import { startedAt } from './recorder.js'

// At most 60 time buckets: within each keep the longest real frame,
// never an average that hides a single stutter. The DPR line follows
// every change, even when the new frame wasn't that bucket's peak.
export function history(frames, start) {
  const duration = Math.max(1, frames.at(-1).at - start)
  const count = Math.min(60, Math.max(1, Math.ceil(duration / 500)))
  const width = 300 / count,
    columns = new Array(count)
  const x = (f) =>
    Math.min(299.999, Math.max(0, (300 * (startedAt(f) - start)) / duration))
  const length = (f) => f.interval ?? f.cpu
  let max = 1000 / 60,
    d = '',
    ratio
  for (const f of frames) {
    const i = Math.floor(x(f) / width)
    if (!columns[i] || length(columns[i]) < length(f)) columns[i] = f
    max = Math.max(max, length(f), f.cpu)
    if (f.ratio !== ratio) {
      ratio = f.ratio
      const y = 2 + 76 * (1 - ratio / 1.5)
      d += d
        ? ' H' + x(f).toFixed(2) + ' V' + y.toFixed(2)
        : 'M0 ' + y.toFixed(2)
    }
  }
  const y = (t) => (80 - (76 * t) / max).toFixed(2)
  const bars = columns
    .map((f, i) => {
      const w = width * 0.83
      return `<path d="M${i * width} 80 V${y(length(f))} h${w} V80" fill="#557084"/><path d="M${i * width} 80 V${y(f.cpu)} h${w} V80" fill="#79d6c1"/>`
    })
    .join('')
  const line = y(1000 / 60)
  const changes = frames
    .filter((f) => f.change)
    .slice(-4)
    .reverse()
    .map(
      (f) =>
        `<li>${fixed((startedAt(f) - start) / 1000)}秒　${f.change}　${f.before.toFixed(2)} → ${f.ratio.toFixed(2)}</li>`,
    )
    .join('')
  return `<section class="pf-history">
    <h3>フレームと描画倍率<small>直近 ${fixed(duration / 1000)} 秒</small></h3>
    <div class="pf-legend"><span>■ CPU側</span>　<span>■ 間隔</span>　<span>━ DPR</span></div>
    <svg viewBox="0 0 300 80" role="img" aria-label="フレーム間隔とCPU側の時間、描画倍率の推移">
      ${bars}
      <path d="M0 ${line}H300" stroke="#eef6fc" stroke-opacity=".75" stroke-width=".85" stroke-dasharray="2 4"/>
      <path d="${d} H300" fill="none" stroke="#ffd165" stroke-width="1.8"/>
    </svg>
    <div class="pf-axis"><span>0 秒</span> <span>破線 16.7 ms</span><span>${fixed(duration / 1000)} 秒</span></div>
    <p>各区間で表示間隔が最長の1枚を表示。棒の上限は ${ms(max)}、黄線の上限は 1.50 倍です。</p>
    ${changes ? '<ul>' + changes + '</ul>' : '<p>この間、描画倍率の変更はありません。</p>'}
  </section>`
}
