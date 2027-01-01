// Serve exactly the static build under a project subdirectory. A fallback
// to index.html would hide missing files and assets written as root URLs.
import { createServer } from 'node:http'
import { recorded } from '../voices.js'
import { banks } from '../hakuji/soundBank.js'
import { extname, relative, join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readFile, readdir } from 'node:fs/promises'
import { once } from 'node:events'
import assert from 'node:assert/strict'
const root = new URL('../docs/', import.meta.url)
const mime = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.bin': 'application/octet-stream',
  '.txt': 'text/plain',
}
const prefix = '/inaka/'
const files = new Map()
for (const name of await readdir(root, {
  recursive: true,
  withFileTypes: true,
})) {
  if (!name.isFile()) continue
  const path = join(name.parentPath, name.name)
  const url = relative(fileURLToPath(root), path).split(sep).join('/')
  files.set(prefix + url, {
    data: await readFile(path),
    type: mime[extname(path)] || 'application/octet-stream',
  })
}
assert.ok(files.has(prefix + '.nojekyll'))
assert.ok(files.has(prefix + 'index.html'))
assert.ok(files.has(prefix + 'compare/index.html'))
for (const bank of ['news', 'sortie']) {
  const asset = [...files.keys()].find(
    (path) =>
      path.startsWith(prefix + 'assets/' + bank + '-') && path.endsWith('.bin'),
  )
  assert.ok(asset, 'Missing score bank ' + bank)
  const original = await readFile(
    new URL('../hakuji/' + bank + '.bin', import.meta.url),
  )
  assert.ok(
    files.get(asset).data.equals(original),
    bank + ' score data changed',
  )
}
for (const name of [
  ...Object.keys(banks).map((clip) => 'hakuji/' + clip + '.mp3'),
  'surface.bin',
  'surface.png',
  'boards.webp',
  'faces.webp',
  'neighbors.webp',
  'nape.webp',
  'kin.webp',
  'haru1966.webp',
  'artisans.webp',
  'visitors.webp',
  'residents.webp',
  'foresters.webp',
  'andesite.webp',
  'escarpment.webp',
  'infected.webp',
  'infected-small.webp',
  'compare/night.mp4',
  'compare/cliff.jpg',
  'compare/cliff-control.jpg',
  'compare/garden.jpg',
  'compare/shallows.jpg',
  'compare/shallows-control.jpg',
  'compare/riverbank.jpg',
  'compare/riverbank-control.jpg',
  'compare/wading.jpg',
  'compare/creek.jpg',
  'compare/bend.jpg',
  'compare/hydrangea.jpg',
  'compare/hydrangea-control.jpg',
  'compare/garden-control.jpg',
  'compare/bend-control.jpg',
  'compare/creek-control.jpg',
  'compare/stroll.mp4',
  'compare/streams.mp4',
  'compare/river-motion.mp4',
  'compare/windows.mp4',
  'compare/truck-shadow.mp4',
  'compare/tree-light.mp4',
  'compare/paddy-windows.mp4',
  'compare/hakuji-hatch.mp4',
  'compare/yoibami.mp4',
  'compare/banks.jpg',
  'compare/banks-control.jpg',
  'compare/rows.jpg',
  'compare/rows-control.jpg',
  'compare/stance.jpg',
  'compare/uniform.jpg',
  'compare/uniform-control.jpg',
  'compare/right-hand.jpg',
  'compare/right-hand-control.jpg',
  'compare/stance-control.jpg',
  'compare/wrist.jpg',
  'compare/wrist-control.jpg',
  'compare/ankles.jpg',
  'compare/ankles-control.jpg',
  'compare/haru.jpg',
  'compare/haru.mp4',
  'compare/summer.jpg',
  'compare/summer-control.jpg',
  'compare/minato.jpg',
  'compare/minato-control.jpg',
]) {
  const data = files.get(prefix + name)?.data
  assert.ok(
    data?.equals(await readFile(new URL('../public/' + name, import.meta.url))),
    name + ' was not built',
  )
}
for (const name of [
  ...Object.keys(banks).map((key) => 'hakuji/' + key),
  'steps',
  'foley',
  'grove',
  'brook',
  'bell',
  'shower',
  'motor',
  'contact',
  'audio/bike',
  'audio/falls',
  'audio/market',
  'audio/stalls',
  'night/valley',
  'night/moans',
  'night/foley',
  ...recorded.map((name) => 'voices/' + name),
]) {
  const sound = files.get(prefix + name + '.mp3')
  assert.ok(
    sound?.type === 'audio/mpeg' && sound.data.length > 1024,
    'Missing sound ' + name,
  )
}
files.set(prefix, files.get(prefix + 'index.html'))
const missing = []
const server = createServer((req, res) => {
  const path = req.url.split('?')[0]
  const resource = files.get(path)
  if (!resource) {
    missing.push(path)
    res.writeHead(404)
    return res.end()
  }
  res.writeHead(200, {
    'Content-Type': resource.type,
    'Content-Length': resource.data.length,
  })
  res.end(resource.data)
})
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  process.env.URL = 'http://127.0.0.1:' + server.address().port + prefix
  console.log('Checking static build', process.env.URL, files.size - 1, 'files')
  await import('../test.mjs')
  assert.deepEqual(missing, [])
} finally {
  server.close()
}
