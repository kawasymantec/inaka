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
