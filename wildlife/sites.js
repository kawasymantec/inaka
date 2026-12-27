// Points on real, walkable lanes looking into a feeding area. Pin the
// observer's position, never an animal that can move while Haru walks.
export const wildSites = [
  {
    id: 'boar',
    animal: 'イノシシ',
    yen: 480,
    name: '関所跡北の田んぼ',
    x: 33,
    z: -65,
    yaw: -0.38051,
    pitch: 0.12079,
  },
  {
    id: 'deer',
    animal: 'シカ',
    yen: 400,
    name: '西の見晴台の林',
    x: -614,
    z: 217,
    yaw: 2.1588,
    pitch: -0.09329,
  },
  {
    id: 'hare',
    animal: 'ウサギ',
    yen: 200,
    name: '西の沢の草地',
    x: -345,
    z: 91,
    yaw: -2.92292,
    pitch: -0.06142,
  },
]

// A few small groups around the valley. The first three correspond to
// the field guide. Each also has a quieter range off the main route.
export const ranges = [
  ['boar', 39, -80, -0.04],
  ['deer', -623, 223, 1.78],
  ['hare', -343, 100, -2.65],
  ['boar', -189, -368, 2.3],
  ['deer', -296, -1102, 1.84],
  ['hare', -16, -131, 0.38],
  ['boar', -325, -985, -0.13],
  ['deer', -350, -417, 0.27],
  ['hare', -651, 162, 1.12],
  ['deer', -109, -247, 0.67],
  ['boar', -705, -711, 0.83],
  ['boar', -286, -419, -0.23],
]
