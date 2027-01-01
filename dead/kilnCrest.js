// The folded fans on the kiln edict and the warden's cuirass share a maker.
// Leave the paper or porcelain below the brushwork visible between the ribs.
export function paintCrest(ctx, x, y, radius) {
  const tau = 2 * Math.PI
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(radius, radius)
  ctx.fillStyle = ctx.strokeStyle = '#172e59'
  for (const [r, w] of [
    [0.955, 0.088],
    [0.867, 0.021],
  ]) {
    ctx.lineWidth = w
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, tau)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.arc(0, 0, 0.076, 0, tau)
  ctx.fill()
  for (let fan = 0; fan < 3; fan++) {
    ctx.rotate(tau / 3)
    ctx.save()
    ctx.translate(0, -0.128)
    for (let i = -3; i <= 3; i++) {
      ctx.save()
      ctx.rotate(i * 0.221)
      ctx.lineWidth = 0.025
      ctx.beginPath()
      ctx.moveTo(0, -0.017)
      ctx.lineTo(0, -0.334)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(-0.038, -0.302)
      ctx.lineTo(-0.073, -0.671)
      ctx.quadraticCurveTo(0, -0.701, 0.073, -0.671)
      ctx.lineTo(0.038, -0.302)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }
    ctx.lineWidth = 0.025
    ctx.beginPath()
    ctx.arc(0, 0, 0.252, -Math.PI / 2 - 0.724, -Math.PI / 2 + 0.724)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(0, 0, 0.039, 0, tau)
    ctx.fill()
    ctx.restore()
  }
  ctx.restore()
}
