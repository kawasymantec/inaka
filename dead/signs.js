// Thin ink marks in the style of a stamped kiln ledger.
const paths = {
  map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2V5ZM9 3v16m6-14v16',
  book: 'M5 3h14v18H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM5 17h14M8 3v14m4-10h4m-4 4h3',
  bag: 'M8 6V4q0-2 4-2t4 2v2M4 20V9q0-4 4-4h8q4 0 4 4v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2ZM4 12h16m-11 0v2m-2 3h10',
  pause: 'M8 5v14M16 5v14',
  use: 'M3 14l4 6h9l5-7-4-8h-6M5 9l6-6M4 4l7 7M18 14h-6',
  lamp: 'M6 3h12l-3 7v10h-6V10L6 3ZM9 10h6m-3 4v1',
  jump: 'M12 20V4M5 11l7-7 7 7M4 21h16',
  run: 'M12 5l-3 4-5 2m9-5 2 5 5 1M12 8l-3 6 5 2-2 5M8 14L6 17H2M14 2h.1',
  attack: 'M3 21l6-7 2 2-6 6M7 12l6 6M10 13 19 3l3-1-1 4-9 9',
  shoot: 'M2 13v-2l5-2h13l2 1-1 2-8 1-2 3H9L8 20H5l2-7Z M10 13v1M15 9V7h4v2',
  aim: 'M12 2v5m0 10v5M2 12h5m10 0h5M12 4a8 8 0 1 0 .01 0 M12 12h.01',
  load: 'M6 5a9 9 0 1 1-2 11M3 3v6h6m1 1v7h4v-7l-2-3Z',
  heal: 'M3 6h18v14H3zM9 6V3h6v3m-3 4v6m-3-3h6',
  sound: 'M3 9h4l5-4v14l-5-4H3ZM16 8q5 4 0 8m3-11q7 7 0 14',
  muted: 'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m0-6-6 6',
  close: 'M5 5l14 14M19 5 5 19',
  next: 'M6 12h12M12 5l7 7-7 7',
  back: 'M18 12H6m6-7-7 7 7 7',
  time: 'M12 3a9 9 0 1 0 .01 0M12 7v5l3 2',
  rescue: 'M12 3a3.5 3.5 0 1 0 .01 0M5 21v-3q1-5 7-5t7 5v3',
  fire: 'M3 18l6-6 2 2-6 6zM13 9l4-4m-6 1V2m6 9 5-1M6 9 3 7m12 7 3 4',
  throw: 'M4 16l5-4 4 2 5-2q4 0 2 3l-8 5-5-1-3 1m5-12 1-3 4-1 3 3-2 3h-5Z',
  car: 'M3 17V9l2-4h14l2 4v8ZM3 10h18m-15 3h2m8 0h2M5 17v2m14-2v2',
}
export const icon = (k) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
  (paths[k] || paths.use) +
  '"/></svg>'
export const bellMark = `<svg class="dn-seal" viewBox="0 0 86 146" aria-hidden="true">
<path stroke-width="1.8" d="M42 0q2 9 0 23m-6 3q1-9 6-9t7 9M22 30Q41 16 62 30q15 10 11 39-29 9-61 0Q10 40 22 30ZM13 65q26 7 60-1M42 73v19m0 0-11 2 3 45 21-4-4-44-9 1M41 81l-3-6h8l-3 6Z"/>
<path stroke-width="2.8" d="M20 59q14 6 46-1M18 53q17 6 49-1M19 46q16 7 48-1"/>
<path stroke="#b54935" stroke-width="2.1" d="m37 119 3-18m2 22 3-22m2 17 2-16"/>
</svg>`
export const windTitle = `<div class="dn-brand"><span>特 別 篇</span><h1>死者<span>の</span>風鈴</h1><em>大 川 内 山　　異 聞</em></div>`
