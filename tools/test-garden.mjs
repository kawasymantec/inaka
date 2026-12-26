// Revisit the flag on the kiln street from a phone-sized viewport, then
// look across and down into the bed, and return after the ground cache
// has crossed several tile boundaries. The shader uses the actual camera.
import { playTest } from './game-test.mjs'
import assert from 'node:assert/strict'

const harness = `
  async plot(x,z,angle=1.82527,down=.609825) {
    release();clearSky();save.minute=441.13
    speed=0
    talkShot=null
    player.set(x,footLevel(x,z),z)
    hero.g.rotation.y=yaw=angle
    hero.motion.reset()
    pitch=down;armLength=3.61
    testTick(.52)
  },
  view(x,z,y,a,b,h){
    talkShot=cam=>{
      hero.g.visible=false
      cam.position.set(x,ground(x,z)+y,z)
      cam.lookAt(a,ground(a,b)+h,b)
    }
  },
  // The CPU can have a mesh in the batch that the vertex shader still
  // hides. Render each representation of one roadside tuft in isolation,
  // cropping around its root without moving the real third-person eye.
  blades(x,z) {
    this.refresh()
    const patch=new T.Scene(), view=camera.clone()
    const target=new T.WebGLRenderTarget(144,144)
    const rgba=new Uint8Array(144*144*4), m=new T.Matrix4()
    const root=new T.Vector3(x,ground(x,z)+.074,z)
    view.aspect=1;view.fov=8;view.lookAt(root);view.updateProjectionMatrix()
    patch.add(new T.AmbientLight(0xffffff,3))
    const counts={mesh:0,sheet:0}
    const previous=renderer.getRenderTarget()
    renderer.setRenderTarget(target)
    scene.traverse(o=>{
      if(!o.isInstancedMesh)return
      const type=o.name==='Garden Sedge'?'mesh':
        o.material.userData.garden===2?'sheet':null
      if(!type)return
      for(let i=0;i<o.count;i++){
        o.getMatrixAt(i,m)
        m.premultiply(o.matrixWorld)
        if(hypot(m.elements[12]-x,m.elements[14]-z)>.01)continue
        const plant=new T.InstancedMesh(o.geometry,o.material,1)
        plant.setMatrixAt(0,m)
        patch.add(plant)
        renderer.render(patch,view)
        renderer.readRenderTargetPixels(target,0,0,144,144,rgba)
        for(let j=1;j<rgba.length;j+=4) if(rgba[j]) counts[type]++
        patch.remove(plant);plant.dispose()
      }
    })
    renderer.setRenderTarget(previous);target.dispose()
    return {...counts,eye:root.distanceTo(view.position),feet:hypot(player.x-x,player.z-z)}
  },
  // Do not move the camera. A cached cell must include the far flower bed
  // after a lens change even if the normal view had already culled it.
  across(fov) {
    const x=81.777,z=65.04
    const at=new T.Vector3(x,ground(x,z)+.52,z)
    const eye=at.clone().add(new T.Vector3(sin(1.95)*12,1.07,cos(1.95)*12))
    talkShot=cam=>{
      hero.g.visible=false
      cam.position.copy(eye);cam.lookAt(at)
      cam.fov=fov;cam.updateProjectionMatrix()
    }
    this.refresh()
    const bed=scene.getObjectByName('Garden Hydrangea')
    const m=new T.Matrix4()
    for(let i=0;i<bed.count;i++){
      bed.getMatrixAt(i,m)
      if(hypot(m.elements[12]-x,m.elements[14]-z)<.1)return true
    }
    return false
  },
  async report(){
    const {turfSample}=await import('./turfGround.js')
    const {plantRoom}=await import('./planting.js')
    const {pavementAt}=await import('./surfaceMasks.js')
    const {paddyLevel}=await import('./irrigation.js')
    const {trackAt}=await import('./farmLanes.js')
    const samples=[],garden={},path={}
    let worst=0,intersections=0,paving=0,field=0,grass=0,triangles=0,tufts=0
    const height={}
    scene.traverse(o=>{
      if(o.name.startsWith('Garden ')){
        garden[o.name.slice(7)]=[o.count,o.geometry.index.count/3]
      }
      if(o.name!=='Summer grasses'&&o.name!=='Wild sorrel'||!o.visible)return
      const g=o.geometry
      triangles+=g.instanceCount*g.index.count/3
      const array=g.attributes.root.data.array
      for(let i=0;i<g.instanceCount;i++){
        const k=i*8
        const x=array[k],y=array[k+1],z=array[k+2]
        if(!turfSample(x,z,height))throw Error('Unrooted plant at '+[x,z])
        worst=Math.max(worst,Math.abs(y+.006-height.y))
        if(plantRoom(x,z)<.115)intersections++
        if(paddyLevel(x,z))field++
        if((pavementAt(x,z)??0)>.175 && !(trackAt(x,z,path)&&Math.abs(path.across)<.249))paving++
        if(Math.hypot(x-81.7,z-65)<4.84)tufts++
        if(!(array[k+3]>0))throw Error('Non-positive plant height')
        if(i<5)samples.push(x,y,z,array[k+3])
        grass++
      }
    })
    return {garden,grass,triangles,tufts,worst,intersections,field,paving,samples,grounded:player.toArray(),yaw,pitch}
  },
  refresh(){frameCamera();camera.updateMatrixWorld();cull(player.x,player.z);meadow(t,hero.motion.contacts,crowd.parked(),bicycle.body)}
`
await playTest(
  {
    name: 'garden',
    harness,
    touch: true,
    viewport: { width: 390, height: 696 },
  },
  async ({ page, shot }) => {
    const stats = async (name, bed = false) => {
      await page.evaluate(() => game.refresh())
      await shot(name)
      const info = await page.evaluate(() => game.report())
      console.log(
        name,
        'grass',
        info.grass,
        'triangles',
        info.triangles,
        'flowers',
        JSON.stringify(info.garden),
        'root error (mm)',
        (info.worst * 1000).toFixed(3),
      )
      assert.ok(info.worst < 0.001)
      assert.deepEqual([info.intersections, info.field, info.paving], [0, 0, 0])
      if (bed) {
        assert.ok(info.tufts > 18)
        for (const type of ['Hydrangea', 'Foxtail']) {
          const [count, faces] = info.garden[type]
          assert.ok(
            count > 0 && faces > 100,
            type + ' needs real articulated mesh geometry',
          )
        }
      }
      return info
    }
    const flag = () => page.evaluate(() => game.plot(83.3657, 65.9796))
    await flag()
    const first = await stats('garden', true)
    const tuft = () => page.evaluate(() => game.blades(81.924, 66.737))
    const near = await tuft()
    await page.evaluate(() => game.plot(82.744, 66.737, Math.PI / 2, 0.84))
    const down = await tuft()
    await page.evaluate(() => game.plot(92.9, 66.737, Math.PI / 2, 0.61))
    const far = await tuft()
    console.log('Roadside grass pixels', { near, down, far })
    for (const p of [near, down]) {
      assert.ok(p.eye > 5 && p.feet < 1.7)
      assert.ok(p.mesh > 10)
      assert.equal(p.sheet, 0)
    }
    assert.equal(far.mesh, 0)
    assert.ok(far.sheet > 10)
    await flag()
    await page.setViewportSize({ width: 980, height: 612 })
    for (const [label, look] of [
      ['rear', [83.47, 64.17, 0.82, 81.72, 64.95, 0.52]],
      ['top', [82.8, 65.84, 1.36, 81.8, 65.1, 0.41]],
      ['leaves', [81.38, 63.8, 0.71, 81.75, 65, 0.52]],
      ['street', [80.71, 62.03, 1.35, 81.47, 65, 0.73]],
    ]) {
      await page.evaluate((v) => game.view(...v), look)
      await stats(label, true)
    }
    for (const [label, v] of [
      ['meadow', [-35.19, -356.01, 0.91, 0.39]],
      ['lane', [-159.19, -346.01, 1.76, 0.325]],
      ['shop', [94.28, 51.94, -0.62, 0.27]],
      ['fair', [54, -9, -1, 0.13]],
      ['paddy', [58.87, -48.21, 0.1, 0.4]],
    ]) {
      await page.evaluate((v) => game.plot(...v), v)
      await stats(label)
    }
    await page.setViewportSize({ width: 390, height: 696 })
    await flag()
    const revisit = await stats('return', true)
    assert.equal(revisit.grass, first.grass)
    assert.deepEqual(revisit.samples, first.samples)
    for (const fov of [65, 22, 65, 22]) {
      const visible = await page.evaluate((f) => game.across(f), fov)
      assert.equal(visible, fov === 22, 'Detail at 12 m with FOV ' + fov)
    }
    await shot('telephoto')
    console.log(
      'PASS: no nearby grass sheets, stable roots, clear floors, stone streets and paddies, zoom across street',
    )
  },
)
