// Coordinates on the terraces in front of the hall and the worship pavilion.
// Both installations belong to the summer festival, separate from the trees,
// offertory boxes, existing votive offerings and stonework.
export const ginkgo = {
  kind: 'ginkgo',
  name: '清正公堂の大銀杏',
  note: '大銀杏の木陰で、祭りの版木を見つける',
  x: 115.61,
  z: 283.83,
  yaw: 1.34,
  pitch: 0.27,
}
export const votive = {
  kind: 'votive',
  name: '岳神社の絵馬掛け',
  note: '拝殿の前で、六枚の絵をつなぎ直す',
  x: 453.68,
  z: 390.03,
  yaw: -Math.PI * 0.5,
  pitch: 0.116,
}
export const lectern = { x: 113.68, z: 283.38, yaw: ginkgo.yaw }
export const rail = { x: 455.575, z: 389.88, yaw: votive.yaw }
export const labels = ['大銀杏', '燕と月', '岩山', '石段と社', '川と橋', '窯元']
export const start = [4, 2, 0, 5, 3, 1]
export const solved = (pieces) => pieces.every((piece, i) => i === piece)
export function createPuzzle() {
  const pieces = [...start],
    history = []
  let selected = -1
  function exchange(a, b) {
    const piece = pieces[a]
    pieces[a] = pieces[b]
    pieces[b] = piece
    selected = -1
  }
  return {
    pieces,
    get selected() {
      return selected
    },
    get moves() {
      return history.length
    },
    get solved() {
      return solved(pieces)
    },
    get hint() {
      const a = pieces.findIndex((n, i) => n !== i)
      if (a < 0) return null
      const b = pieces.indexOf(a)
      return {
        a,
        b,
        text:
          labels[a] +
          'を' +
          (a < 3 ? '上' : '下') +
          'の段の' +
          ['左', '真ん中', '右'][a % 3] +
          'に掛けよう',
      }
    },
    select(i) {
      if (this.solved || !Number.isInteger(i) || i < 0 || i > 5) return false
      if (selected === i) {
        selected = -1
        return false
      }
      if (selected < 0) {
        selected = i
        return false
      }
      history.push([selected, i])
      exchange(selected, i)
      return true
    },
    cancel() {
      selected = -1
    },
    undo() {
      selected = -1
      if (!history.length || this.solved) return
      exchange(...history.pop())
    },
  }
}

// The inked area is measured with a fixed grid, independent of CSS scale,
// pixel density or an interrupted gesture. Overlapping strokes count once.
export function createRubbing() {
  const w = 48,
    h = 28,
    marks = new Uint8Array(w * h)
  let count = 0
  return {
    get fraction() {
      return Math.min(1, count / (w * h * 0.73))
    },
    mark(x, y, r) {
      for (
        let j = Math.max(0, Math.floor((y - r) * h));
        j < Math.min(h, (y + r) * h);
        j++
      )
        for (
          let i = Math.max(0, Math.floor((x - r * 0.55) * w));
          i < Math.min(w, (x + r * 0.55) * w);
          i++
        ) {
          const k = j * w + i
          if (
            !marks[k] &&
            Math.hypot(((i + 0.5) / w - x) / 0.55, (j + 0.5) / h - y) < r
          ) {
            count++
            marks[k] = 1
          }
        }
    },
  }
}
