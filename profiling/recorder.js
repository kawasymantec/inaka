// Times are wall-clock milliseconds on the main thread, including time
// blocked in WebGL. Keep a GPU query separate from these exclusive slices.
import { createGpuTimer } from './gpuTimer.js'

export const stages = {
  quality: '解像度調整',
  motion: '移動・当たり判定',
  actors: '住人・動物・農作業',
  events: '音・効果・イベント',
  camera: 'カメラ・周辺判定',
  lighting: '光源・空の更新',
  cull: '表示範囲の判定',
  map: '地図・画面表示',
  weather: '水・天候',
  plants: '草木・風',
  mirrors: '反射',
  shadow: '影の描画',
  scene: '本画面の描画',
  finish: '画面の仕上げ',
}
export const keys = Object.keys(stages)
const index = Object.fromEntries(keys.map((k, i) => [k, i]))
const capacity = 4096
export const windowMs = 30000
export const startedAt = (f) => f.at - (f.interval ?? f.cpu)

function sample() {
  return {
    times: new Float32Array(keys.length),
    draws: new Uint32Array(keys.length),
  }
}

// Pair the work with the interval UNTIL the next animation callback. A
// long interval may also include compositor time or unrelated browser work.
export function record(
  renderer,
  describe,
  onLive,
  clock = performance,
  gpuFactory = createGpuTimer,
) {
  const ring = []
  const recent = new Float64Array(keys.length)
  let first = 0,
    count = 0,
    elapsed = 0,
    serial = 0,
    pending,
    row
  let lastTime, lastCall, phase, info, originalShadow
  let previousRatio
  let liveFrames = 0,
    liveMs = 0,
    interrupted = false
  let gpu = gpuFactory(renderer.getContext())
  const session = {
    active: true,
    supported: !!gpu,
    frame,
    suspend,
    stop,
    samples: () =>
      Array.from({ length: count }, (_, i) => ring[(first + i) % capacity]),
  }
  const canvas = renderer.domElement
  function resetContext() {
    suspend()
    gpu?.dispose()
    gpu = gpuFactory(renderer.getContext())
    session.supported = !!gpu
  }
  canvas.addEventListener('webglcontextrestored', resetContext)
  function stop() {
    suspend()
    session.active = false
    canvas.removeEventListener('webglcontextrestored', resetContext)
    gpu?.dispose()
    gpu = null
  }
  function suspend() {
    interrupted = true
    // A menu can open during an update. Never include the time spent
    // paused, and keep CPU data even for a final frame without a successor.
    if (pending) commit(null)
    liveFrames = liveMs = 0
    recent.fill(0)
    onLive(null)
  }
  function commit(interval) {
    const item = pending
    pending = null
    item.interval = interval
    elapsed += interval ?? item.cpu
    item.at = elapsed
    count++
    while (
      count > 1 &&
      (count >= capacity || elapsed - startedAt(ring[first]) > windowMs)
    ) {
      first = (first + 1) % capacity
      count--
    }
    if (interval == null) return
    liveMs += interval
    liveFrames++
    for (let i = 0; i < keys.length; i++) recent[i] += item.times[i]
    if (liveMs >= 650) {
      const i = recent.indexOf(Math.max(...recent))
      onLive({
        fps: (liveFrames * 1000) / liveMs,
        stage: stages[keys[i]],
        ms: recent[i] / liveFrames,
        ratio: item.ratio,
      })
      recent.fill(0)
      liveFrames = liveMs = 0
    }
  }
  function part(name) {
    const now = clock.now(),
      calls = info.render.calls
    row.times[phase] += now - lastTime
    row.draws[phase] += calls - lastCall
    phase = index[name]
    lastCall = calls
    lastTime = now
  }
  // Three r180 renders shadows inside render(scene, camera), before its
  // normal counter reset. Split only actual shadow updates out of this pass.
  function shadows(lights, scene, camera) {
    if (
      !this.enabled ||
      (!this.autoUpdate && !this.needsUpdate) ||
      !lights.some(
        (light) => light.shadow?.needsUpdate || light.shadow?.autoUpdate,
      )
    )
      return originalShadow.call(this, lights, scene, camera)
    const resume = keys[phase]
    part('shadow')
    try {
      return originalShadow.call(this, lights, scene, camera)
    } finally {
      part(resume)
    }
  }
  function draw() {
    part('mirrors')
    // Use an odd cadence so alternating shadow updates are sampled too.
    if (serial % 7 === 0) gpu?.begin()
  }
  const trace = { part, draw, change: null, reflection: null }
  function frame(step, dt) {
    const start = clock.now()
    if (pending) commit(start - pending.start)
    interrupted = false
    const slot = (first + count) % capacity
    row = ring[slot] ??= sample()
    row.times.fill(0)
    row.draws.fill(0)
    row.start = start
    phase = index.quality
    info = renderer.info
    const auto = info.autoReset
    if (auto) info.reset()
    const calls = (lastCall = info.render.calls),
      tris = info.render.triangles
    const shadow = renderer.shadowMap
    originalShadow = shadow.render
    info.autoReset = false
    shadow.render = shadows
    try {
      trace.change = null
      trace.reflection = null
      row.before = previousRatio ?? renderer.getPixelRatio()
      // Samples arrive later than their corresponding draw. They contribute
      // to the GPU average only, never to a particular frame's CPU time.
      row.gpu = gpu?.poll() ?? null
      // Keep the profiler's own sampling and HUD update out of the first
      // game slice. They still contribute to the observed frame interval.
      lastTime = clock.now()
      const cpuStart = lastTime
      step(dt, trace)
      part('finish')
      row.cpu = lastTime - cpuStart
    } finally {
      shadow.render = originalShadow
      info.autoReset = auto
      gpu?.end()
    }
    row.calls = info.render.calls - calls
    row.triangles = info.render.triangles - tris
    row.textures = info.memory.textures
    row.geometries = info.memory.geometries
    row.programs = info.programs?.length ?? 0
    row.ratio = renderer.getPixelRatio()
    row.reflection = trace.reflection ?? ''
    row.change =
      trace.change ?? (row.before !== row.ratio ? '画面サイズ変更' : '')
    previousRatio = row.ratio
    row.width = canvas.width
    row.height = canvas.height
    describe(row)
    serial++
    pending = row
    if (interrupted) commit(null)
  }
  return session
}
