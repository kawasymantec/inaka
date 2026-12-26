// Projected destinations can fall behind the minimap or a thumb control,
// especially on a narrow phone. Cache the actual controls' screen rectangles
// on a layout change so that ordinary frames never force a browser reflow.
export function waypoint(marker) {
  const obstacles = document.querySelectorAll(
    '#hud header,#status,#wanted,#task,#mapButton,#keys,#action,#hint,#speed,#stick,#mobile button,#runJob,#timer,#toast',
  )
  const boxes = []
  let half = 28,
    height = 57,
    x = 0,
    y = 0
  function layout() {
    if (marker.hidden) return
    const bounds = marker.getBoundingClientRect()
    if (!bounds.height) return
    half = bounds.width * 0.5
    height = bounds.height + 6 // top corner of the rotated diamond
    boxes.length = 0
    for (const element of obstacles) {
      const b = element.getBoundingClientRect()
      if (!b.width || !b.height) continue
      // With these expanded bounds a point represents the bottom centre
      // of both the pin and its distance label.
      boxes.push({
        l: b.left - half - 7,
        r: b.right + half + 7,
        t: b.top - 7,
        b: b.bottom + height + 7,
      })
    }
    place(x, y)
  }
  const observer = new ResizeObserver(layout)
  for (const el of [marker, ...obstacles, document.getElementById('hud')])
    observer.observe(el)

  function place(nx, ny) {
    x = nx
    y = ny
    const left = Math.max(half + 6, innerWidth * 0.05)
    const right = innerWidth - left
    const top = Math.max(height + 6, innerHeight * 0.26)
    const bottom = Math.min(innerHeight - 12, innerHeight * 0.82)
    const u = Math.max(left, Math.min(right, (0.5 + nx * 0.5) * innerWidth))
    const v = Math.max(top, Math.min(bottom, (0.5 - ny * 0.5) * innerHeight))
    let bestX = u,
      bestY = v,
      best = Infinity
    const bias = Math.abs(nx) >= 1 ? 4 : 1
    function candidate(a, b) {
      if (a < left || a > right || b < top || b > bottom) return
      const score = (a - u) ** 2 * bias + (b - v) ** 2
      if (score >= best) return
      for (const box of boxes)
        if (a > box.l && a < box.r && b > box.t && b < box.b) return
      best = score
      bestX = a
      bestY = b
    }
    candidate(u, v)
    if (best > 0) {
      for (const box of boxes) {
        if (v > box.t && v < box.b) {
          candidate(box.l, v)
          candidate(box.r, v)
        }
        if (u > box.l && u < box.r) {
          candidate(u, box.t)
          candidate(u, box.b)
        }
      }
      // On a short landscape screen the only gap can be at the corner
      // between two different controls.
      if (best === Infinity)
        for (const a of boxes)
          for (const b of boxes) {
            candidate(a.l, b.t)
            candidate(a.l, b.b)
            candidate(a.r, b.t)
            candidate(a.r, b.b)
          }
    }
    marker.style.left = bestX + 'px'
    marker.style.top = bestY + 'px'
  }
  return place
}
