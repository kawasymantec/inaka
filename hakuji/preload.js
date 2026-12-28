import { Vector4 } from 'three'
import { cachedPhoto } from '../engine.js'
import { portraitsReady } from '../heads.js'
import { prepareValley } from './arena.js'
import { warmCast } from './crewCast.js'
import { createLift } from './lift.js'
import { prepareGlaze } from './modelParts.js'
import { buildPod } from './pod.js'
import { createCrewFilm } from './crewFilm.js'
import { frames, previewNews, releaseOpening } from './shots.js'
import { createWeight } from './weight.js'

const frame = () => new Promise(requestAnimationFrame)

// Use the real framebuffer: a linear off-screen target would compile a
// different set of output shaders. Keep fragment cost and shadow passes low.
function preview(renderer, sample, repeat = false) {
  const viewport = renderer.getViewport(new Vector4())
  const shadows = renderer.shadowMap.autoUpdate
  try {
    renderer.setViewport(0, 0, 8, 8)
    if (repeat) renderer.shadowMap.autoUpdate = false
    const set = sample()
    // The village shot draws through the regular game's camera pipeline.
    if (set.scene) renderer.render(set.scene, set.camera)
  } finally {
    renderer.shadowMap.autoUpdate = shadows
    renderer.setViewport(viewport)
  }
}

// A render() return only means the work was submitted. Let the device
// finish it without gl.finish(), keeping Cancel and the progress UI alive.
async function drain(renderer, signal) {
  const gl = renderer.getContext()
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  if (!sync) return
  try {
    gl.flush()
    const end = performance.now() + 5000
    do {
      await frame()
      signal.throwIfAborted()
    } while (
      gl.clientWaitSync(sync, 0, 0) === gl.TIMEOUT_EXPIRED &&
      performance.now() < end
    )
  } finally {
    gl.deleteSync(sync)
  }
}

// Each step is synchronous, and finishes before the next visible draw.
// On phones, build one part per frame after the last walkable shot.
// No timers can keep a cancelled episode alive or race a skip.
function launchSteps(session, hero, renderer) {
  return [
    [
      'sit',
      76,
      '格納庫を組み立て中',
      () => {
        session.down = createLift({
          mode: 'down',
          hero: hero.pivot ? hero : null,
        })
        preview(renderer, () => session.down)
      },
    ],
    [
      'sit',
      81,
      '白磁一号を描画中',
      () => {
        const { down } = session
        down.preview(10)
        preview(renderer, () => down)
        down.preview(0)
      },
    ],
    [
      'button',
      87,
      '操縦席を準備中',
      () => {
        const pod = (session.pod = buildPod())
        pod.camera.aspect = innerWidth / innerHeight
        pod.camera.updateProjectionMatrix()
        pod.drive(0, 0, 0, 0, false, 0)
        preview(renderer, () => pod)
      },
    ],
    [
      'cockpit',
      91,
      '指揮所を準備中',
      () => {
        const crew = (session.crew = createCrewFilm({
          name: 'team',
          valley: session.valley,
        }))
        crew.camera.aspect = innerWidth / innerHeight
        crew.frame(31, 0.02, frames[31][0], 0)
        preview(renderer, () => crew)
      },
    ],
    [
      'cockpit',
      93,
      '隊員の席を描画中',
      () => {
        const { crew } = session
        crew.frame(31, 4.6, frames[31][0], 0)
        preview(renderer, () => crew, true)
      },
    ],
  ]
}

export async function prepareEpisode(props) {
  const { hero, renderer, signal, progress, sound, score, compact } = props
  signal.throwIfAborted()
  const fx = sound.machinery(createWeight, signal)
  const opening = new Map()
  let disposed = false
  const session = {
    fx,
    opening,
    dispose() {
      if (disposed) return
      disposed = true
      signal.removeEventListener('abort', session.dispose)
      fx.dispose()
      releaseOpening(opening)
      session.down?.dispose()
      session.pod?.dispose()
      session.crew?.dispose()
      if (session.valley) {
        for (const texture of session.valley.values()) texture.dispose()
        session.valley.clear()
      }
      session.dropGlaze?.()
    },
  }
  signal.addEventListener('abort', session.dispose, { once: true })
  async function waitFor(assets, timeout) {
    let timer, cancel
    const stop = new Promise((resolve) => {
      cancel = () => resolve(null)
      timer = setTimeout(cancel, timeout)
      signal.addEventListener('abort', cancel, { once: true })
    })
    try {
      const result = await Promise.race([assets, stop])
      signal.throwIfAborted()
      return result
    } finally {
      clearTimeout(timer)
      signal.removeEventListener('abort', cancel)
    }
  }
  async function step(percent, label) {
    signal.throwIfAborted()
    progress(percent, label)
    await frame()
    signal.throwIfAborted()
  }
  try {
    if (compact) {
      await step(4, '散策中の描画データを整理中')
      props.releaseVillage()
    }
    // Run downloads in parallel with the CPU work. The wait below joins
    // them before any scene can see a texture with an empty image.
    const valley = prepareValley(cachedPhoto)
    const audio = Promise.allSettled([
      score.preload(),
      fx.warm(),
      ...['intro', 'power', 'ready'].map((key) =>
        sound.warmLine('fumi-' + key),
      ),
    ])
    await step(8, '登場人物を準備中')
    warmCast('presenter', 'haru', 'sayo')
    await step(14, '防衛隊を準備中')
    warmCast('fumi', 'gen', 'kiyoshi')
    await step(19, '白磁一号の装甲を準備中')
    session.dropGlaze = prepareGlaze()
    await step(24, '大川内山の風景を読み込み中')
    const images = await waitFor(Promise.all([valley, portraitsReady()]), 30000)
    if (!images) throw new Error('Timed out loading episode images')
    session.valley = images[0]
    const news = { ...props, valley: session.valley }
    const shots = [
      [28, 'テレビの中継を準備中', 1],
      [34, '窯元通りを描画中', 2],
      [40, 'ハルの家を描画中', 3],
      [46, 'ヨイバミを描画中', 7],
      [52, '暗雲を描画中', 7, 0.85],
      [56, '落下地点を描画中', 6, 0.85],
      [60, '里の町並みを描画中', 5],
      [65, '彗星を描画中', 5, 0.85],
      [69, '地下施設を描画中', 11],
      [72, '通信映像を準備中', 12],
    ]
    for (const [percent, label, n, time = 0.02] of shots) {
      await step(compact ? Math.round(percent * 1.25) : percent, label)
      preview(
        renderer,
        () => previewNews(news, opening, n, time),
        time > 0.02 || n === 12,
      )
    }
    const steps = launchSteps(session, hero, renderer)
    if (compact) {
      session.warmNext = (phase) => {
        if (disposed || steps[0]?.[0] !== phase) return
        const [, , , run] = steps.shift()
        run()
      }
      session.releaseVillage = props.releaseVillage
    } else {
      for (const [, percent, label, run] of steps) {
        await step(percent, label)
        run()
      }
    }
    await step(94, '描画の準備を確認中')
    await drain(renderer, signal)
    await step(98, '音声を確認中')
    // A slow audio connection must not lock out silent play.
    await waitFor(audio, 10000)
    await step(100, '準備完了')
    signal.removeEventListener('abort', session.dispose)
    return session
  } catch (error) {
    if (!signal.aborted) session.dispose()
    throw error
  }
}
