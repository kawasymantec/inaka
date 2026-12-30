// TIME_ELAPSED counts GPU commands between begin/end in nanoseconds. Some
// browsers (especially on mobile) expose WebGL2 without this extension.
export function createGpuTimer(gl) {
  let ext
  try {
    ext = gl.getExtension('EXT_disjoint_timer_query_webgl2')
    if (
      !ext?.TIME_ELAPSED_EXT ||
      !ext.GPU_DISJOINT_EXT ||
      !ext.QUERY_COUNTER_BITS_EXT ||
      gl.isContextLost() ||
      !(gl.getQuery(ext.TIME_ELAPSED_EXT, ext.QUERY_COUNTER_BITS_EXT) > 0)
    )
      return null
  } catch {
    return null
  }
  const target = ext.TIME_ELAPSED_EXT
  const pending = []
  let active = null,
    stopped = false

  function release(query) {
    try {
      gl.deleteQuery(query)
    } catch {}
  }
  function discard() {
    for (const query of pending) release(query)
    pending.length = 0
  }
  function dispose() {
    stopped = true
    if (active) {
      try {
        if (!gl.isContextLost()) gl.endQuery(target)
      } catch {}
      release(active)
      active = null
    }
    discard()
  }
  function begin() {
    // Skip a sample instead of waiting for earlier frames or interfering
    // with a query started by an external profiler.
    if (stopped || active || pending.length >= 4) return
    let query
    try {
      if (gl.isContextLost()) return dispose()
      if (gl.getQuery(target, gl.CURRENT_QUERY)) return
      query = gl.createQuery()
      if (!query) return
      gl.beginQuery(target, query)
      active = query
    } catch {
      if (query) release(query)
      dispose()
    }
  }
  function end() {
    if (!active) return
    try {
      if (gl.isContextLost()) return dispose()
      gl.endQuery(target)
      pending.push(active)
      active = null
    } catch {
      release(active)
      active = null
      dispose()
    }
  }
  function poll() {
    if (!pending.length || active) return null
    try {
      if (gl.isContextLost()) dispose()
      while (pending.length) {
        const q = pending[0]
        const ready = gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)
        // Reading DISJOINT clears it, so invalidate the entire queue.
        if (gl.getParameter(ext.GPU_DISJOINT_EXT)) {
          discard()
          break
        }
        if (!ready) break
        const ns = gl.getQueryParameter(q, gl.QUERY_RESULT)
        release(pending.shift())
        if (Number.isFinite(ns) && ns >= 0) return ns / 1e6
      }
    } catch {
      dispose()
    }
    return null
  }
  return { begin, end, poll, dispose }
}
