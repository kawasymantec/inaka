// Render the game's real terrain material over an unobstructed patch of turf.
// Hold the light and camera still, project one period to an integer number of
// pixels, then look for copies of the leaf pattern along and across the rows.
import assert from 'node:assert/strict'
import { playTest } from './game-test.mjs'
import { writeFile } from 'node:fs/promises'

function transform(source, id) {
  if (id.endsWith('/landscape.js'))
    return source + '\nexport {land as turfProbe}'
  if (id.endsWith('/plants.js'))
    return source + '\nexport {bankMaterial as bankProbe}'
}
const harness = `
  async fieldPlot(x,z,bank=false) {
    const {turfProbe,repeats}=await import('./landscape.js')
    const metres=10.56
    const side=768
    const patch=new T.PlaneGeometry(metres,metres,1,1)
    patch.rotateX(-Math.PI/2)
    patch.translate(x,0,z)
    patch.setAttribute('road',new T.Float32BufferAttribute(new Array(12).fill(0),3))
    patch.setAttribute('laneProfile',new T.Float32BufferAttribute(new Array(8).fill(0),2))
    const flat=new T.Scene()
    const material=bank?(await import('./plants.js')).bankProbe():turfProbe
    // The lower half of the bank map is the exposed lip. Avoid testing
    // the silhouettes of the grass blades carried in its upper half.
    if(bank)for(let i=0;i<4;i++)patch.attributes.uv.setY(i,.42)
    flat.add(new T.Mesh(patch,material))
    flat.add(new T.HemisphereLight(0xfffee3,0xd8dfd9,2.52))
    const cam=new T.OrthographicCamera(-metres/2,metres/2,metres/2,-metres/2,.01,30)
    cam.position.set(x,7.1,z)
    cam.up.set(0,0,-1)
    cam.lookAt(x,0,z)
    const canvas=renderer.domElement
    renderer.setPixelRatio(1)
    renderer.setSize(side,side,false)
    renderer.render(flat,cam)
    const copy=document.createElement('canvas')
    copy.width=copy.height=side
    const ctx=copy.getContext('2d')
    ctx.drawImage(canvas,0,0)
    patch.dispose()
    if(bank){material.map.dispose();material.dispose()}

    // High-pass luminance removes the broad shade of a tree or a dry patch
    // without touching the correlation at the original texture period.
    const rgb=ctx.getImageData(0,0,side,side).data
    const high=new Float32Array(side*side)
    for(let i=1;i<side-1;i++) for(let j=1;j<side-1;j++){
      const k=i*side+j,o=k*4+1
      high[k]=rgb[o]-.25*(rgb[o-4]+rgb[o+4]+rgb[o-4*side]+rgb[o+4*side])
    }
    function measure(a,b){
      let xy=0,xx=0,yy=0,n=0
      for(let j=3;j<side-3-b;j++) for(let i=3;i<side-3-a;i++){
        const u=high[i+side*j],v=high[i+a+side*(j+b)]
        xy+=u*v;xx+=u*u;yy+=v*v;n++
      }
      return {correlation:xy/Math.sqrt(xx*yy),contrast:Math.sqrt(xx/n)}
    }
    const step=Math.round(side*repeats.grass/metres)
    return {x,z,step,period:repeats.grass,rows:[measure(step,0),measure(0,step),measure(2*step,0),measure(0,2*step)],jpeg:copy.toDataURL('image/jpeg',.95)}
  },
`
await playTest(
  { name: 'turf', transform, harness, viewport: { width: 768, height: 768 } },
  async ({ page }) => {
    const failed = []
    for (const [x, z, bank = false] of [
      [-762, 579],
      [-35, -356],
      [81, 65],
      [58, -47, true],
    ]) {
      const { rows, period, step, jpeg } = await page.evaluate(
        (p) => game.fieldPlot(...p),
        [x, z, bank],
      )
      if (process.env.SHOTS)
        await writeFile(
          process.env.SHOTS + '/field-' + x + '.jpg',
          Buffer.from(jpeg.split(',')[1], 'base64'),
        )
      const peak = Math.max(...rows.map((r) => Math.abs(r.correlation)))
      const contrast = Math.min(...rows.map((r) => r.contrast))
      console.log(
        x,
        z,
        bank ? 'paddy rim' : 'ground',
        period + 'm',
        step + 'px',
        'peak',
        peak.toFixed(4),
        'contrast',
        contrast.toFixed(3),
      )
      if (!(peak < 0.16 && contrast > 1.5)) failed.push({ x, z, rows })
    }
    assert.deepEqual(failed, [])
  },
)
