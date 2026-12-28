// Loaded with the television menu. The 3D chapter itself stays lazy.
export function openingScreen(cancel) {
  const root = document.createElement('section')
  root.id = 'hj-loading'
  root.tabIndex = -1
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-modal', 'true')
  root.setAttribute('aria-labelledby', 'hj-loading-title')
  root.innerHTML = `<div>
    <small>HAKUJI 01 &nbsp; / &nbsp; SYSTEM CHECK</small>
    <h2 id="hj-loading-title">決戦！大川内山</h2>
    <div role="status"><span></span><b></b></div>
    <progress max="100" aria-label="特別編の準備"></progress>
    <button>中断して戻る</button>
  </div>`
  const label = root.querySelector('span')
  const value = root.querySelector('b')
  const bar = root.querySelector('progress')
  function update(percent, text) {
    label.textContent = text
    bar.value = percent
    value.textContent = percent + '%'
  }
  update(2, '特別編を読み込み中')
  root.querySelector('button').onclick = cancel
  function key(e) {
    if (e.code === 'Escape' && !e.repeat) {
      e.preventDefault()
      cancel()
    }
  }
  window.addEventListener('keydown', key)
  document.body.append(root)
  root.focus({ preventScroll: true })
  return {
    update,
    remove() {
      window.removeEventListener('keydown', key)
      root.remove()
    },
  }
}
