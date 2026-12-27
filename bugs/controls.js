import { species } from './record.js'
import './net.css'

// Small field-guide illustrations remain legible even on a 320px phone.
function plate(i) {
  const colors = ['#e5bd57', '#64bdd4', '#c89960', '#a66041']
  const halves = [
    '<path fill="#211b16" d="M-2 1Q-10-13-35-18Q-37-3-25 2Q-31 15-18 17L-19 24L-13 18Q-4 18-2 1Z"/><path d="M-6 0L-32-14L-26-5ZM-6 2L-25-3L-21 3ZM-6 4L-21 5L-11 14Z"/><circle cx="-20" cy="12" r="2" fill="#be6338"/>',
    '<path d="M-2-3Q-38-14-36-5Q-35 0-2-1M-3 1Q-37 8-34 13Q-29 17-3 3"/><path d="M-32-6L-6-2M-29 11L-7 3" fill="none"/>',
    '<path d="M-1-8Q-21-11-12 24L-2 15Z"/><path d="M-9 20L-5 9L-9-3M-5 10L-13 2M-11 7L-9 16" fill="none"/><circle cx="-7" cy="-12" r="3"/>',
    '<path d="M-1-6Q-15-11-13 10Q-10 21-1 20ZM0-13Q-9-16-10-8L0-6Z"/><path d="M-8-6L-14-10L-20-15M-10 1L-19 0L-21 6M-9 10L-16 14L-17 20M0-10V-22L-4-25" fill="none" stroke-width="2.5"/>',
  ]
  return (
    '<svg aria-hidden="true" viewBox="-40 -27 80 54"><g fill="' +
    colors[i] +
    '"><path d="M-3 -8Q0-15 3-8L1 17H-1Z"/>' +
    halves[i] +
    '<g transform="scale(-1 1)">' +
    halves[i] +
    '</g>' +
    (i === 1 ? '<rect x="-1.8" y="4" width="3.6" height="21"/>' : '') +
    '</g></svg>'
  )
}

export function makeControls({ swing, exit, book, release }) {
  const root = document.createElement('section')
  root.id = 'bug-net'
  root.setAttribute('aria-label', '虫取り')
  root.innerHTML = `
  <button class="bn-tag" aria-label="虫図鑑"><svg viewBox="0 0 24 24"><path d="M12 7Q8 3 2 5V19Q8 17 12 21Q16 17 22 19V5Q16 3 12 7V21"/></svg>虫図鑑 <b></b></button>
  <div class="bn-guide"></div>
  <div class="bn-circle"></div>
  <div class="bn-lock"></div>
  <div class="bn-news" role="status" hidden></div>
  <div class="bn-buttons"><button data-act="leave" aria-label="しまう">しまう<kbd>I</kbd></button><button data-act="swing" aria-label="振る">振る<kbd>Q</kbd></button></div>
  <dialog aria-label="虫図鑑"><div class="bn-head"><strong>夏の虫図鑑</strong><button>戻る</button></div>
  <small>走ると逃げるよ。そっと歩いて、中央の輪が緑になったら網を振ろう。</small>
  <div class="bn-pages"></div>
  <small>初めての虫は１種につき100円。全４種でさらに500円。</small></dialog>`
  const el = (s) => root.querySelector(s)
  const modal = el('dialog'),
    status = el('.bn-news'),
    guide = el('.bn-guide'),
    mark = el('.bn-lock')
  const button = el('[data-act="swing"]')
  function render() {
    el('.bn-tag b').textContent =
      species.filter((k) => book[k.id]).length + ' / ' + species.length
    el('.bn-pages').innerHTML = species
      .map(({ id, name, hint, measure }, i) => {
        const record = book[id]
        return (
          '<article class="' +
          (record ? 'bn-record' : '') +
          '">' +
          plate(i) +
          '<div><b>' +
          name +
          '</b><small>' +
          (record
            ? record.count + ' 匹　' + measure + '　最大 ' + record.best + ' mm'
            : '未採集') +
          '</small><p>' +
          hint +
          '</p></div></article>'
        )
      })
      .join('')
  }
  function close() {
    modal.close()
    release?.()
  }
  el('dialog button').onclick = close
  modal.oncancel = () => release?.()
  modal.onkeydown = (e) => {
    // Camera movement, shortcut menus and the net are suspended in the book.
    e.stopPropagation()
    if (e.code === 'KeyI' || e.code === 'KeyQ') close()
  }
  el('.bn-tag').onclick = () => {
    release?.()
    modal.showModal()
    modal.scrollTop = 0
  }
  el('[data-act="leave"]').onclick = exit
  button.onpointerdown = (e) => {
    if (e.button !== 0) return
    e.preventDefault()
    swing()
  }
  button.onclick = (e) => {
    if (!e.detail) swing()
  }
  render()
  return {
    root,
    get open() {
      return modal.open
    },
    announce(title, line = '') {
      const b = document.createElement('b')
      b.textContent = title
      status.replaceChildren(b, document.createTextNode(line))
      status.hidden = false
      render()
    },
    update(hint, lock, where, ready, cooldown, news, specimen = false) {
      root.classList.toggle('bn-observe', specimen)
      if (guide.textContent !== hint) guide.textContent = hint
      if (mark.textContent !== lock) mark.textContent = lock
      root.classList.toggle('bn-hit', ready)
      mark.hidden = !where
      if (where) {
        const x = (0.5 + 0.5 * where.x) * innerWidth
        const cx = Math.max(86, Math.min(x, innerWidth - 86))
        mark.style.left = cx + 'px'
        mark.style.setProperty('--tip', 'calc(50% + ' + (x - cx) + 'px)')
        mark.style.top = 50 - 50 * where.y + '%'
      }
      button.disabled = cooldown
      status.hidden = !news
    },
    remove() {
      if (modal.open) close()
      root.remove()
    },
  }
}
