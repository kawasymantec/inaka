// Each browser starts with a new profile. Keep diagnostic names in the
// report and run the other routes even if one assertion fails.
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const all = [
  'story',
  'tour',
  'entrances',
  'grass',
  'shop',
  'scale',
  'motions',
  'reactions',
  'vehicle',
  'horn',
  'boarding',
  'photos',
  'trail',
  'showers',
  'workshop',
  'album',
  'cycle',
  'maps',
  'landmarks',
  'pilgrimage',
  'farms',
  'riverside',
  'postcards',
  'errands',
  'slope',
  'paddies',
  'lookout',
]
const chosen = process.argv.slice(2)
const script = fileURLToPath(new URL('../walk.mjs', import.meta.url))
const failed = []
for (const mode of chosen.length ? chosen : all) {
  if (!all.includes(mode)) throw Error('Unknown playthrough ' + mode)
  console.log('\n--- ' + mode + ' ---')
  const result = spawnSync(process.execPath, [script, mode], {
    stdio: 'inherit',
  })
  if (result.error) throw result.error
  if (result.status !== 0) failed.push(mode)
  else console.log('PASS ' + mode)
}
if (failed.length) {
  console.error('Failed routes', failed.join(', '))
  process.exitCode = 1
}
