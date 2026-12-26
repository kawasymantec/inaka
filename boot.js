// iOS Safari may allow page zoom even with maximum-scale=1. Catch its
// native pinch before it takes over the stick and camera pointers. Leave
// taps and one-finger movement alone so buttons and scrollable menus work.
const active = { capture: true, passive: false }
function preventZoom(event) {
  if (event.cancelable) event.preventDefault()
}
for (const type of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick'])
  document.addEventListener(type, preventZoom, active)
document.addEventListener(
  'touchmove',
  (event) => {
    if (event.touches.length > 1) preventZoom(event)
  },
  active,
)

const loader = document.getElementById('loading')
function unavailable() {
  loader.innerHTML =
    '大川内山<small>WebGL 2 対応のブラウザで開いてください。<br>端末のグラフィックアクセラレーションも確認してください。</small>'
}
if (!document.createElement('canvas').getContext('webgl2')) unavailable()
else
  import('./main.js').catch((error) => {
    console.error(error)
    loader.innerHTML =
      '大川内山<small>読み込みに失敗しました。通信環境を確認して再読み込みしてください。</small>'
  })
