// The silhouette, summit star and defensive chevron are solid shapes so
// the same badge can be stamped on a small panel or enlarged on the wall.
const navy = '#081c35'
const gold = '#f4c46a'
let layers

export function insignia(g, x, y, size) {
  layers ??= [
    // The shoulders follow the two descending ridges of the valley.
    [navy, new Path2D('M50 0 96 12 92 60Q90 78 50 100Q10 78 8 60L4 12Z')],
    [gold, new Path2D('M50 2 94 13.5 90 60Q88 77 50 98Q12 77 10 60L6 13.5Z')],
    [navy, new Path2D('M50 7 89 17 85 59Q83 73 50 92Q17 73 15 59L11 17Z')],
    [
      gold,
      new Path2D('M50 10 53.5 16 64 19 53.5 22 50 28 46.5 22 36 19 46.5 16Z'),
    ],
    [
      '#f2fbff',
      new Path2D(
        'M16 48 25 40 33 45 39 36 43 37 50 31 56 36 60 36 68 48 76 42 84 47 83 57 76 52 65 63 56 51 50 40 45 54 36 64 26 51 17 58Z',
      ),
    ],
    // The near face of the rock separates from the shadowed eastern crag.
    ['#8bc4df', new Path2D('M50 40 56 51 65 63 54 58 50 66Z')],
    [gold, new Path2D('M19 62 50 76 81 62 75 71 50 86 25 71Z')],
  ]
  g.save()
  g.translate(x, y)
  g.scale(size / 100, size / 100)
  g.translate(-50, -50)
  for (const [color, path] of layers) {
    g.fillStyle = color
    g.fill(path)
  }
  g.restore()
}
