import { readFile } from 'node:fs/promises'
import { defineConfig } from 'vite'
export default defineConfig({
  optimizeDeps: {
    include: [
      'three',
      'three/examples/jsm/geometries/RoundedBoxGeometry.js',
      'three/examples/jsm/utils/BufferGeometryUtils.js',
    ],
  },
  plugins: [
    {
      name: 'pack-elevation',
      enforce: 'pre',
      resolveId(id) {
        if (id.endsWith('/height.json')) return '\0imari-dem'
      },
      async load(id) {
        if (id !== '\0imari-dem') return
        const raw = JSON.parse(
          await readFile(
            new URL('./data/height.json', import.meta.url),
            'utf8',
          ),
        )
        const packed = Buffer.alloc(raw.length * 2)
        raw.forEach((value, i) => packed.writeUInt16LE(value, i * 2))
        return (
          'const raw=atob(' +
          JSON.stringify(packed.toString('base64')) +
          ');export default Uint16Array.from({length:raw.length/2},(_,i)=>raw.charCodeAt(i*2)+256*raw.charCodeAt(i*2+1))'
        )
      },
    },
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith('/three/build/three.core.js')) return 'three-core'
          if (id.includes('node_modules/three/')) return 'three'
          if (id.includes('imari-dem')) return 'elevation'
          // A shared terrain / rendering layer keeps scenery independent
          // of the characters who stand on it.
          if (/\/(?:engine|reflections|wading)\.js$/.test(id)) return 'ground'
          // Keep both ages on the same rig, including its face geometry.
          // A new hairstyle or a change to the gait need not invalidate
          // the cached road network and building footprints.
          if (
            /\/(?:people|schoolDays|cyclist)\.js$/.test(id) ||
            /\/data\/\w*[Rr]elief\.json$/.test(id)
          )
            return 'villagers'
          if (id.includes('data/')) return 'village'
          // Scene construction stays cacheable while the game controls change.
          if (id.endsWith('/world.js')) return 'scenery'
          // Keep the animated animals and insects separate from story and UI.
          if (/\/(bugs|wildlife)\/index\.js$/.test(id)) return 'fieldlife'
          // Static site builders have no dependency on the live game loop.
          // Keep them in a cacheable chunk when the controls or story change.
          if (
            /\/(?:farmyards|farmMachines|farmSupplies|shrine|memorial|kiyomasa(?:Hall|Ginkgo)?)\.js$/.test(
              id,
            )
          )
            return 'landmarks'
        },
      },
    },
  },
  json: { stringify: true },
})
