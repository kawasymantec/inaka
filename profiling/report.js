import { keys, stages, startedAt } from './recorder.js'

const sum = (a) => a.reduce((s, n) => s + n, 0)
function stats(numbers) {
  if (!numbers.length) return null
  const sorted = numbers.slice().sort((a, b) => a - b)
  return {
    n: numbers.length,
    mean: sum(numbers) / numbers.length,
    min: sorted[0],
    p95: sorted[Math.ceil(sorted.length * 0.95) - 1],
    max: sorted.at(-1),
  }
}
export const fixed = (n) => (n == null ? '—' : n.toFixed(1))
export const ms = (n) => (n == null ? '—' : fixed(n) + ' ms')
export function peakStage(frame) {
  const peak = Math.max(...frame.times)
  return peak
    ? stages[keys[frame.times.indexOf(peak)]] + ' ' + ms(peak)
    : '計測精度未満'
}

// Sort and format only while paused. Safari can quantise marks to whole
// milliseconds. Average all frames, including zeroes and skipped passes.
export function summarize(frames) {
  if (!frames.length) return null
  const values = (key) => frames.map((f) => f[key]).filter((n) => n != null)
  const intervals = values('interval')
  const interval = stats(intervals)
  const breakdown = keys
    .map((key, i) => {
      const draws = frames.map((f) => f.draws[i])
      return {
        key,
        label: stages[key],
        ...stats(frames.map((f) => f.times[i])),
        calls: sum(draws) / frames.length,
        drawn: draws.filter((n) => n > 0).length,
      }
    })
    .sort((a, b) => b.mean - a.mean)
  const worst = (key) =>
    frames.reduce(
      (best, f) => (f[key] != null && (!best || f[key] > best[key]) ? f : best),
      null,
    )
  const changes = frames.filter((f) => f.change)
  const captures = new Map()
  for (const frame of frames) {
    if (!frame.reflection) continue
    let group = captures.get(frame.reflection)
    if (!group) captures.set(frame.reflection, (group = []))
    group.push(frame.times[keys.indexOf('mirrors')])
  }
  const last = frames.at(-1)
  return {
    last,
    n: frames.length,
    start: startedAt(frames[0]),
    fps: interval?.mean > 0 ? 1000 / interval.mean : null,
    interval,
    cpu: stats(values('cpu')),
    gpu: stats(values('gpu')),
    calls: stats(values('calls')),
    triangles: stats(values('triangles')),
    ratio: stats(values('ratio')),
    changes,
    captures: Array.from(captures, ([surface, times]) => ({
      surface,
      ...stats(times),
    })),
    slow: intervals.filter((n) => n >= 50).length,
    peak: worst('cpu'),
    longest: worst('interval'),
    breakdown,
  }
}

export function gpuLabel(s, supported) {
  return s.gpu
    ? ms(s.gpu.mean) + '（' + s.gpu.n + '回）'
    : supported
      ? '結果待ち'
      : '非対応'
}
export const where = (f) =>
  [f.place, f.time, f.mode, f.weather, f.quality].join(' / ')
export const size = (f) =>
  f.width + '×' + f.height + '（DPR ' + f.ratio.toFixed(2) + '）'
export const point = (f) => 'X ' + fixed(f.x) + '  Z ' + fixed(f.z)
export function describePeak(f) {
  return [
    where(f),
    point(f) + '  ' + size(f),
    'フレーム間隔 ' + ms(f.interval) + '　CPU側 ' + ms(f.cpu),
    peakStage(f) + '　描画 ' + f.calls + '回　' + f.triangles + '三角形',
    ...(f.reflection ? ['反射の更新　' + f.reflection] : []),
  ].join('\n')
}

export function report(s, supported) {
  const f = s.last
  return [
    '大川内山　処理分析 / ' +
      fixed((f.at - s.start) / 1000) +
      '秒　' +
      s.n +
      'フレーム',
    where(f) + '　' + size(f),
    '平均 ' +
      fixed(s.fps) +
      ' FPS　間隔 ' +
      ms(s.interval?.mean) +
      '　P95 ' +
      ms(s.interval?.p95) +
      '　最大 ' +
      ms(s.interval?.max),
    '50 ms以上 ' +
      s.slow +
      '回　CPU側平均 ' +
      ms(s.cpu.mean) +
      '　GPU平均 ' +
      gpuLabel(s, supported),
    '平均描画 ' +
      Math.round(s.calls.mean) +
      '回　平均三角形 ' +
      Math.round(s.triangles.mean),
    'DPR ' +
      s.ratio.min.toFixed(2) +
      '～' +
      s.ratio.max.toFixed(2) +
      '　調整 ' +
      s.changes.length +
      '回',
    '直近のテクスチャ ' +
      f.textures +
      '　形状 ' +
      f.geometries +
      '　プログラム ' +
      f.programs,
    '',
    'CPU側の処理（平均 / P95 / 最大 ms）',
    ...s.breakdown.map(
      (b) =>
        b.label +
        '　' +
        [b.mean, b.p95, b.max].map(fixed).join(' / ') +
        (b.drawn ? '　平均描画 ' + fixed(b.calls) + '回' : ''),
    ),
    ...s.captures.map(
      (b) =>
        b.surface +
        'の反射更新　' +
        b.n +
        '回　平均 ' +
        ms(b.mean) +
        '　最大 ' +
        ms(b.max),
    ),
    '',
    'CPU側が最長の場面',
    describePeak(s.peak),
    ...(s.longest && s.longest !== s.peak
      ? ['フレーム間隔が最長の場面', describePeak(s.longest)]
      : []),
    ...s.changes
      .slice(-5)
      .map(
        (r) =>
          fixed((startedAt(r) - s.start) / 1000) +
          '秒　' +
          r.change +
          '　DPR ' +
          r.before.toFixed(2) +
          ' → ' +
          r.ratio.toFixed(2) +
          '　' +
          where(r),
      ),
    '描画のCPU側時間にはWebGL呼び出し中の待ち時間を含みます。GPUは対応端末で別途計測しています。',
  ].join('\n')
}

// GPU results arrive asynchronously and cannot be assigned to a CPU row.
// CSV rows contain only observations belonging to that specific frame.
export function csv(frames) {
  const header = [
    '開始時点_秒',
    '間隔_ms',
    'CPU側_ms',
    '地区',
    '時刻',
    '移動',
    '空模様',
    '画質',
    'X',
    'Z',
    '視線横_rad',
    '視線縦_rad',
    '幅_px',
    '高さ_px',
    'DPR調整前',
    'DPR',
    '変更理由',
    '反射更新',
    '描画回数',
    '三角形',
    'テクスチャ',
    '形状',
    'プログラム',
    ...keys.map((k) => stages[k] + '_ms'),
    ...keys.map((k) => stages[k] + '_描画回数'),
  ]
  const lines = frames.map((f) =>
    [
      ((startedAt(f) - startedAt(frames[0])) / 1000).toFixed(3),
      f.interval?.toFixed(3) ?? '',
      f.cpu.toFixed(3),
      f.place,
      f.time,
      f.mode,
      f.weather,
      f.quality,
      f.x.toFixed(2),
      f.z.toFixed(2),
      f.heading.toFixed(3),
      f.pitch.toFixed(3),
      f.width,
      f.height,
      f.before.toFixed(3),
      f.ratio.toFixed(3),
      f.change,
      f.reflection,
      f.calls,
      f.triangles,
      f.textures,
      f.geometries,
      f.programs,
      ...Array.from(f.times, (n) => n.toFixed(3)),
      ...f.draws,
    ].join(','),
  )
  return '\uFEFF' + [header.join(','), ...lines].join('\r\n') + '\r\n'
}
