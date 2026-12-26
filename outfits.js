// [height in metres, breadth multiplier]. The role, face and clothing are
// independent. Never let the order in which a street loads decide the fit.
const builds = [
  [1.692, 1.067],
  null,
  [1.636, 0.944],
  [1.751, 1],
  null,
  [1.67, 0.984],
  [1.542, 0.979],
  [1.627, 0.96],
  null,
  [1.705, 1.104],
  [1.531, 1.06],
  [1.784, 0.976],
  [1.606, 0.992],
  [1.655, 1.14],
  [1.594, 0.953],
  [1.643, 0.996],
  [1.742, 1.055],
  [1.568, 0.98],
  [1.622, 0.931],
  [1.654, 0.926],
  [1.763, 1.023],
]
const women = [2, 6, 7, 10, 12, 14, 15, 17, 18]
const older = [5, 6, 10, 13, 19]

export function kindForLook({ face, outfit }) {
  if (face === 5 || face === 13) return 'potter'
  if (older.includes(face)) return 'elder'
  if (outfit === 'vendor' || outfit === 'merchant') return 'vendor'
  return women.includes(face) ? 'woman' : 'man'
}

// Patterns 0, 2, 3 are the button shirt and two tees on the first sheet.
// 5 and 6 are the indigo work coat and the floral print on the summer sheet.
function tops(outfit, woman, senior) {
  switch (outfit) {
    case 'hunter':
      return [0]
    case 'orchard':
      return woman ? [6, 2] : [0, 3]
    case 'artisan':
      return woman ? [5, 6, 2, 5] : [5, 0, 5, 3]
    case 'merchant':
      return woman ? [3, 6, 2, 5] : [0, 3, 5]
    case 'vendor':
      return woman ? [3, 2, 6] : [3, 5, 0]
    case 'guide':
      return [3]
    default:
      if (woman) return senior ? [6, 6, 3] : [2, 3, 3, 6]
      return senior ? [0, 5, 3] : [3, 0, 3]
  }
}

function headwear(outfit, v, woman) {
  switch (outfit) {
    case 'hunter':
      return 'safety'
    case 'orchard':
      return 'straw'
    case 'vendor':
      return 'festival'
    case 'guide':
      return 'cap'
    case 'visitor':
      return v % 3 === 0 ? (woman ? 'straw' : 'cap') : null
    case 'local':
      return v % 4 === 1 ? 'cap' : null
  }
}

export function wardrobe(look, kind, rider) {
  if (!look || rider || ['kid', 'haru', 'cop'].includes(kind)) return
  const { face, outfit = 'local', variant = 0 } = look
  if (!Number.isInteger(face) || !builds[face]) return
  const [height, frame] = builds[face]
  const v = Math.abs(Math.trunc(variant))
  const woman = women.includes(face),
    senior = older.includes(face)
  const hunter = outfit === 'hunter',
    orchard = outfit === 'orchard'
  const visitor = outfit === 'visitor',
    guide = outfit === 'guide'
  const shirts = tops(outfit, woman, senior)
  const shirt = shirts[v % shirts.length]
  // Choose trousers from the same sheet so a moving leg and the seat
  // can use the same UVs and still be drawn in one piece with the shirt.
  const slacks =
    shirt >= 5
      ? woman
        ? [6, 7, 6, 5]
        : [5, 6, 5]
      : woman
        ? [2, 3, 2, 0]
        : [3, 0, 2]
  const trousers = hunter ? 0 : slacks[(v + face) % slacks.length]
  const dye =
    shirt === 3
      ? [
          0xe7e3d7, 0x48667d, 0x547165, 0xb98453, 0xbfc9cc, 0x463e54, 0x697785,
          0x973f39,
        ]
      : [0xfff5de, 0xb3c3de, 0xe3cecd, 0xf6e6d4, 0xc6d6bb]
  let apron = null
  if (outfit === 'vendor') apron = 'bib'
  if (outfit === 'merchant' || orchard || (outfit === 'artisan' && v % 3 !== 1))
    apron = v % 2 === 0 ? 'bib' : 'waist'
  let shoes = 'slip'
  if (orchard || hunter) shoes = 'boots'
  else if (guide || visitor || (!senior && v % 2 === 0)) shoes = 'trainers'
  return {
    face,
    shirt,
    trousers,
    outfit,
    variant: v,
    height: height + (((v + face) % 7) - 3) * 0.011,
    frame: frame + (((v * 3 + face) % 5) - 2) * 0.014,
    tint: guide ? 0xd8d2be : dye[(v + face) % dye.length],
    hat: headwear(outfit, v, woman),
    glasses: !hunter && (senior ? v % 2 === 0 : (face + v) % 4 === 1),
    apron,
    hunter,
    shoes,
    bag: guide || visitor,
  }
}
