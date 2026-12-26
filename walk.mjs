// Run a continuous, keyboard-only playthrough without resetting player coordinates.
// The test-only Vite plugin lets Chromium advance the game's own update loop at
// a reproducible cadence, taking full frames at named points on the walk.
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { scenes, lookout } from './scrapbook.js'
const folder = process.env.SHOTS
if (folder) mkdirSync(folder, { recursive: true })
const testModule = `
import {vines} from "./vergeShrubs.js"
import {galleries} from "./gallery.js"
import {pads as barnPads} from "./farmyards.js"
import {printPhoto} from "./scrapbook.js"
import {creditedPhoto} from "./viewfinder.js"
let waterWithoutGlint
const view=()=>({weather:{...weather},eating:tama.eating,inside:!!shopAt(player.x,player.z),walkingSpeed,runningSpeed,x:player.x,z:player.z,y:player.y,yaw,pitch,facing:hero.g.rotation.y,transfer:transfer?.phase,door:Math.max(...car.rig.doors.map(d=>Math.abs(d.rotation.y))),time:t,mode,step:save.step,goal:goal(),car:car.position,action:$('action').dataset.label,hero:hero.g.visible,contact:crowd.cast[0].kind,elapsed:crowd.cast[0].elapsed,local:local.g.position,near:player.distanceTo(local.g.position),stumble:crowd.stumble,speed,arm:local.arms[1].rotation.x,angle:car.rotation.y,district:$('district').innerText,cam:camera.position,heat,driving})
window.walk={
  sights,
  route(to){return guide(player,to,-1,crowd.parked()).map(p=>[p.x,p.z])},
  posture(){
    const [a,b]=hero.hands.map(h=>h.localToWorld(new T.Vector3(0,-18,0)))
    return {praying:hero.motion.praying,palms:a.distanceTo(b),bend:hero.trunk.rotation.x}
  },
  onFoot(x,z,dir=-.43,down=.58,m=851){
    if(scenic)toggleFinder()
    player.set(x,footing(x,z),z)
    release()
    yaw=hero.g.rotation.y=dir
    hero.motion.reset()
    pitch=down
    save.minute=m
    update(.002)
    return view()
  },
  riceCover(){
    frameCamera()
    wind(t,driving?null:player,crowd.parked())
    // Same camera culling, wind and instance update as a drawn frame.
    const m=scene.children.find(o=>o.geometry?.attributes?.rootPoint)
    const p=m.geometry.attributes.rootPoint,n=m.geometry.instanceCount
    let close=0,d=Infinity
    for(let i=0;i<n;i++){
      let r=Math.hypot(p.getX(i)-player.x,p.getZ(i)-player.z)
      if(r<1)close++
      d=Math.min(d,r)
    }
    return {visible:m.visible,n,close,d}
  },
  plantsInRooms(){
    // Check final geometry after instance packing. Open doors and empty
    // spaces inside are the cases a survey of collision boxes would miss.
    const g=new T.Matrix4(),m=new T.Matrix4(),q=new T.Vector3()
    let plants=0,points=0,rows=0
    const bad=[]
    const sills=galleries.map(f=>({
      ...f, kind:'sill', half:Math.min(1.435,f.opening*.5+.39),
      near:0,far:.75
    }))
    const barns=barnPads.map(([x,z,r,w,d])=>({
      x,z,c:Math.cos(r),s:Math.sin(r),y:ground(x,z),kind:'barn',
      half:w*.5,near:-d*.5,far:d*.5+.606
    }))
    const bins=new Map(), tile=v=>Math.floor(v/16)
    for(const pad of [...sills,...barns]){
      const radius=Math.hypot(pad.half,pad.far)+1
      for(let i=tile(pad.x-radius);i<=tile(pad.x+radius);i++)
        for(let j=tile(pad.z-radius);j<=tile(pad.z+radius);j++){
          const k=i*1000+j
          if(!bins.has(k))bins.set(k,[])
          bins.get(k).push(pad)
        }
    }
    function check(x,y,z,kind,extra=0){
      points++
      const floor=shopAt(x,z,extra)
      if(floor && y>floor.y-.03 && y<floor.y+2.9 && bad.length<15)
        bad.push([kind,x,y,z,floor.x,floor.z])
      const list=bins.get(tile(x)*1000+tile(z))
      if(!list||bad.length>=15)return
      for(const p of list){
        const u=(x-p.x)*p.c-(z-p.z)*p.s
        const v=(x-p.x)*p.s+(z-p.z)*p.c
        if(Math.abs(u)>=p.half+extra||v<p.near-extra||v>p.far+extra)continue
        const level=p.kind==='sill'?footing(x,z):p.y
        if(y>level-.01 && y<level+2.9) bad.push([p.kind,kind,x,y,z,p.x,p.z])
      }
    }
    scene.traverse(o=>{
      const hill=o.geometry?.attributes.hill
      if(hill){
        for(let i=0;i<hill.count;i++) {
          rows++
          check(hill.getX(i),hill.getY(i)+.6,hill.getZ(i),'rice',.72)
        }
        return
      }
      if(!o.isMesh)return
      const kind=o.name.startsWith('Kiln garden ')?o.name:o.material===vines?'vines':o.material.map?.image?.src?.split('/').pop()
      if(kind!=='vines' && !kind?.startsWith('flower') && !kind?.startsWith('Kiln garden ')) return
      const pos=o.geometry.attributes.position
      const n=o.isInstancedMesh?o.count:1
      for(let i=0;i<n;i++){
        plants++
        if(o.isInstancedMesh){
          o.getMatrixAt(i,g)
          m.multiplyMatrices(o.matrixWorld,g)
        }else m.copy(o.matrixWorld)
        for(let j=0;j<pos.count;j++){
          q.fromBufferAttribute(pos,j).applyMatrix4(m)
          check(q.x,q.y,q.z,kind,kind==='vines'?.045:kind.startsWith('Kiln garden ')?.023:.002)
        }
      }
    })
    for(const f of galleries){
      for(let u of [-.99,0,.99])for(let v of [-.99,-.01,-.5])
        if(surfaceAt(f.x+f.w*u*f.c+v*f.d*f.s,f.z-f.w*u*f.s+v*f.d*f.c)!=='wood')bad.push(['floor',f.x,f.z,u,v])
      for(let u of [-1.22,0,1.22])for(let v of [.12,.48,.74])
        if(surfaceAt(f.x+u*f.c+v*f.s,f.z-u*f.s+v*f.c)!=='stone')bad.push(['sill',f.x,f.z,u,v])
    }
    return {galleries:galleries.length,barns:barns.length,plants,points,rows,bad}
  },
  view,
  // Keep Haru at Kiyo's kiln, with the same actors, collisions and time.
  // Re-read only the chapter record from the old step-five save format.
  // test.mjs reloads the entire page at this point to test cold startup.
  resumeLegacy(){
    const raw=JSON.parse(localStorage.getItem(saveKey))
    if(mode || raw.step!==5 || raw.tale.legacy)throw Error('Expected a new chapter after visiting Kiyo')
    delete raw.tale
    localStorage.setItem(saveKey,JSON.stringify(raw))
    const old=readProgress(steps.length,side.map(item=>item.title))
    Object.assign(save.tale,old.tale)
    hud()
    interact()
    return {legacy:save.tale.legacy,goal:$('goal').textContent,money:save.money}
  },
  jobView(){return {save,spot:work.spot(),target:work.target(),busy:work.busy,range:work.range()}},
  advance(seconds){
    while(seconds>1e-8&&!mode){const d=Math.min(seconds,1/60);update(d);seconds-=d}
    return view()
  },
  converse(seconds){
    if(mode!=='dialogue'||!speaking)throw Error('No conversation open')
    while(seconds>1e-8){const dt=Math.min(1/60,seconds);converse(dt);seconds-=dt}
    return view()
  },
  sunAt(m){save.minute=m;lighting()},
  viewpoint(x,z,m,dir,down,zoomCount){
    if(scenic)toggleFinder()
    player.set(x,footing(x,z),z)
    release()
    yaw=hero.g.rotation.y=dir
    hero.motion.reset()
    pitch=down
    save.minute=m
    update(.002)
    toggleFinder()
    for(let i=0;i<zoomCount;i++)finderInput('Equal')
    return view()
  },
  checkField([detail,distance,postcard,comparison]){
    const tiles=waterLayer.children.filter(o=>{
      if(!o.userData.paddy)return false
      const [x,z]=o.userData.tile
      const d=Math.hypot(player.x-x,player.z-z)
      return distance===230?(x===-496&&z===-816):Math.abs(d-distance)<28
    })
    const water=tiles[0].material
    // This control keeps the sky, rice, mud, shadows and ripples intact.
    // Only the sun's specular contribution on the chosen tiles is omitted.
    if(detail&&!waterWithoutGlint){
      waterWithoutGlint=water.clone()
      waterWithoutGlint.onBeforeCompile=(shader,renderer)=>{
        water.onBeforeCompile(shader,renderer)
        const sun='color+=glitter*trace*solarPower*sunlit;'
        if(!shader.fragmentShader.includes(sun))throw Error('Missing water highlight')
        shader.fragmentShader=shader.fragmentShader.replace(sun,'')
      }
    }
    const show=material=>{
      for(const o of tiles){
        o.layers.mask=material?1:0
        o.material=material||water
      }
      try{
        render()
        return creditedPhoto(renderer.domElement)
      }finally{
        for(const o of tiles){o.layers.mask=1;o.material=water}
      }
    }
    const canvas=show(water)
    const jpeg=canvas.toDataURL('image/jpeg',.958)
    const n=waterLayer.children.filter(o=>o.userData.paddy&&o.visible).length
    const result={jpeg,n,changed:0,brighter:0,peak:0}
    if(postcard)result.sample=printPhoto(renderer.domElement,676)
    if(detail){
      const w=canvas.width,h=canvas.height
      const rgb=c=>c.getContext('2d').getImageData(0,0,w,h).data
      const flat=show(waterWithoutGlint)
      const a=rgb(canvas),b=rgb(show(null)),c=rgb(flat)
      if(comparison)result.withoutSun=flat.toDataURL('image/jpeg',.958)
      result.sunPixels=result.sunPeak=0
      for(let i=0;i<a.length;i+=4){
        const delta=a[i]+a[i+1]+a[i+2]-b[i]-b[i+1]-b[i+2]
        const glint=a[i]+a[i+1]+a[i+2]-c[i]-c[i+1]-c[i+2]
        if(glint>24)result.sunPixels++
        result.sunPeak=Math.max(result.sunPeak,glint)
        if(Math.abs(delta)>21)result.changed++
        if(delta>93)result.brighter++
        result.peak=Math.max(result.peak,delta)
      }
    }
    return result
  },
  capture(){render();$('loading').hidden=true;return view()},
  film(delta){
    this.advance(delta)
    render()
    return creditedPhoto(renderer.domElement).toDataURL('image/jpeg',.965)
  },
  tune(){
    tune(renderer,.02)
    return {ratio:renderer.getPixelRatio(),label:pictureLabel()}
  },
  errors(){return renderer.getContext().getError()},
  rider(){return {p:cyclist.p,speed:cyclist.speed,along:cyclist.progress,visible:cyclist.g.visible}},
  lane(){return cyclist.audit()},
  sample(){render();return printPhoto(renderer.domElement,676)},
  walkGuide(){return mapState().line.map(p=>[p.x,p.z])},
  go(x,z){
    let line=path(player,{x,z},38000,crowd.parked())
    return line.map(p=>[p.x,p.z])
  },
  check(x,z,r=.33){return collides(x,z,r)},
  budget(){
    const old=renderer.renderBufferDirect,byType={},passes={},byMesh=[],seen=new Set()
    const bytes=attr=>{
      const buffer=attr?.array?.buffer
      if(!buffer||seen.has(buffer))return 0
      seen.add(buffer)
      return buffer.byteLength
    }
    let cpu=performance.now()
    const stat={objects:0,frozen:0,dataMB:0,active:0,sizes:{}}
    scene.traverse(o=>{
      stat.objects++
      if(!o.matrixAutoUpdate)stat.frozen++
      if (o.geometry){
        // LOD meshes may share vertex buffers. Count their storage once,
        // along with per-instance transforms and colours on each mesh.
        const n=Object.values(o.geometry.attributes).reduce((x,a)=>x+bytes(a),0)+
          bytes(o.geometry.index)+bytes(o.instanceMatrix)+bytes(o.instanceColor)
        stat.dataMB+=n/1e6
        const k=(o.material.map?.image?.src||'').split('/').at(-1)+' '+o.geometry.type+' '+(o.material.vertexColors?'rgb':'')
        stat.sizes[k]=(stat.sizes[k]||0)+n/1e6
      }
    })
    scene.traverseVisible(o=>stat.active++)
    stat.sizes=Object.entries(stat.sizes).sort((a,b)=>b[1]-a[1]).slice(0,12)
    stat.statTime=performance.now()-cpu
    cpu=performance.now()
    renderer.renderBufferDirect=function(c,s,g,m,o,gr){
      const name=c===camera?'view':m.type.includes('Depth')?'shadow':'offscreen'
      const count=(o.isInstancedMesh?o.count:g.instanceCount??1)*(g.index?g.index.count:g.attributes.position.count)/3
      const type=m.type.replace(/Mesh|Material/g,'')+' '+(m.map?.image?.src||'').split('/').at(-1)+' '+g.type
      if (!passes[name])passes[name]=[0,0]
      passes[name][0]++;passes[name][1]+=count
      if(c===camera){
        const pos=o.getWorldPosition(new T.Vector3())
        byMesh.push([type,count,Math.round(pos.x),Math.round(pos.z),o.isInstancedMesh?o.count:0,o.material.vertexColors?1:0,o.layers.mask])
        if (!byType[type])byType[type]=[0,0]
        byType[type][0]++;byType[type][1]+=count
      }
      return old.call(renderer,c,s,g,m,o,gr)
    }
    render()
    renderer.renderBufferDirect=old
    stat.renderTime=performance.now()-cpu
    return {passes,stat,byType:Object.entries(byType).sort((a,b)=>b[1][1]-a[1][1]).slice(0,24),byMesh:byMesh.sort((a,b)=>b[1]-a[1]).slice(0,40)}
  },
  entries:galleries,
  survey(){
    const scale=[hero,local,widow,kid,potter,girl,police].map(a=>{
      a.g.updateWorldMatrix(true,true);const bounds=new T.Box3().setFromObject(a.pivot,true),size=bounds.getSize(new T.Vector3())
      return [a.kind,+size.y.toFixed(3),+(bounds.min.y-a.g.position.y).toFixed(3),+size.x.toFixed(3)]
    })
    const level=car.children[0].clone()
    const truckSize=new T.Box3().setFromObject(level,true).getSize(new T.Vector3())
    return {scale,truckSize,blocked:crowd.cast.filter(a=>collides(a.p.x,a.p.z,a.r)).map(a=>[a.i,a.p.x,a.p.z]),doors:galleries.map(g=>{
      const tests=[]
      for(let v=-Math.min(g.d-1.2,2.4);v<2.5;v+=.12){
        const x=g.x+g.s*v,z=g.z+g.c*v
        if(collides(x,z,.33)){ tests.push([+v.toFixed(2),+x.toFixed(1),+z.toFixed(1)]);break }
      }
      return [g.id,tests]
    }).filter(([,bad])=>bad.length)}
  },
  gesture(name){hero.motion.act(name)},
  motion(azimuth,draw){
    const a=hero
    const pHeight=a=>footing(a.g.position.x,a.g.position.z)
    a.g.updateWorldMatrix(true,true)
    const feet=a.knees.map((k,i)=>{
      const joint=a.feet?.[i]||k.children.find(c=>c.isGroup)
      const bounds=new T.Box3().setFromObject(joint,true)
      const center=joint.getWorldPosition(new T.Vector3())
      const toe=joint.localToWorld(new T.Vector3(0,-16,-48))
      return [center.x,center.z,bounds.min.y-footing(center.x,center.z),toe.x,toe.z,joint.rotation.x,
       a.motion.contacts[i].flight===0,
       k.rotation.x,a.arms[i].rotation.x,
       a.hands[i].getWorldPosition(new T.Vector3()).y-pHeight(a),
       a.head.getWorldPosition(new T.Vector3()).y-pHeight(a),a.motion.drinkGap]
    })
    if(!draw)return {feet}
    const sceneTest=new T.Scene(),c=new T.OrthographicCamera(-.76,.76,1,-1,.05,12)
    const center=player.clone()
    center.y=footing(player.x,player.z)+.93
    c.position.set(center.x+4*Math.sin(azimuth),center.y+.14,center.z+4*Math.cos(azimuth))
    c.lookAt(center)
    const diffuse=new T.HemisphereLight(0xfff8e9,0xc4bfc4,2)
    const key=new T.DirectionalLight(0xfff5e5,1.87)
    key.position.set(3,6,-3)
    sceneTest.background=new T.Color(0xcecfc9)
    const grid=new T.GridHelper(3,12,0x6d726f,0x959996)
    grid.position.set(player.x,center.y-.93,player.z)
    const was=a.g.visible
    a.g.visible=true
    sceneTest.add(diffuse,key,a.g,grid)
    renderer.setSize(228,300,false)
    renderer.render(sceneTest,c)
    const url=renderer.domElement.toDataURL('image/jpeg',.94)
    grid.dispose()
    scene.add(a.g)
    a.g.visible=was
    return {feet,url}
  },
  party(){return [kid.g.position,potter.g.position]},
  holdAtFestival(){save.step=6;save.minute=1115;hud();startShow()},
  road:osm.roads
};update(.001);$('loading').hidden=true
`
const server = await createServer({
  cacheDir: 'node_modules/.vite-walk',
  server: { host: '127.0.0.1', port: 0, hmr: false },
  plugins: [
    {
      name: 'walk-audit',
      enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('/main.js'))
          return code.split('renderer.setAnimationLoop')[0] + testModule
      },
    },
  ],
})
await server.listen()
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
})
const width = Number(process.env.WIDTH || 960),
  height = Number(process.env.HEIGHT || 576)
const page = await browser.newPage({
  viewport: { width, height },
  hasTouch: Boolean(process.env.TOUCH),
  isMobile: Boolean(process.env.TOUCH),
  deviceScaleFactor: +process.env.DPR || 1,
})
if (
  process.argv[2] === 'grass' ||
  (process.argv[2] === 'film' && process.env.PART === 'footsteps')
) {
  await page.addInitScript(() => {
    window.steps = []
    const proto = AudioBufferSourceNode.prototype
    const start = proto.start
    const decode = BaseAudioContext.prototype.decodeAudioData
    BaseAudioContext.prototype.decodeAudioData = async function (...args) {
      const buffer = await decode.apply(this, args)
      if (Math.abs(buffer.duration - 8) < 0.08) window.audioReady = true
      return buffer
    }
    const connect = AudioNode.prototype.connect
    const ramp = AudioParam.prototype.linearRampToValueAtTime
    AudioParam.prototype.linearRampToValueAtTime = function (value, end) {
      this.peak = value
      return ramp.apply(this, arguments)
    }
    AudioNode.prototype.connect = function (dest, ...args) {
      if (dest instanceof AudioNode) this.route = dest
      return connect.call(this, dest, ...args)
    }
    proto.start = function (when, offset, length) {
      if (length === 0.451 || length === 0.458 || length === 0.407) {
        window.steps.push({
          kind: length === 0.407 ? 'stone' : offset >= 3.5 ? 'water' : 'grass',
          id: offset,
          time: +window.walk.view().time.toFixed(4),
          gain: this.route?.gain?.peak,
          length,
          side: this.route?.route?.pan?.value ?? 0,
          rate: this.playbackRate.value,
        })
      }
      return start.apply(this, arguments)
    }
  })
}
page.setDefaultTimeout(145000)
const errors = []
page.on('pageerror', (e) => {
  console.error(e)
  errors.push(e.message)
})
page.on('console', (m) => {
  if (m.type() === 'error') {
    console.log(m.text())
    errors.push(m.text())
  }
})
let p,
  length = 0,
  trace = [],
  distance = 0
const rad = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const state = async () => (p = await page.evaluate(() => walk.view()))
const step = async (seconds) => {
  let old = p
  p = await page.evaluate((s) => walk.advance(s), seconds)
  distance += Math.hypot(p.x - old.x, p.z - old.z)
}
async function hold(k, t) {
  await page.keyboard.down(k)
  await step(t)
  await page.keyboard.up(k)
}
async function turn(a) {
  let delta = rad(a - p.yaw)
  if (Math.abs(delta) > 0.00001)
    await hold(delta > 0 ? 'ArrowLeft' : 'ArrowRight', Math.abs(delta) / 2.2)
}
async function snap(label, force = true) {
  if (
    !['postcards', 'film', 'slope', 'paddies', 'distance'].includes(
      process.argv[2],
    ) &&
    folder &&
    force &&
    (!process.env.ONLY || new RegExp(process.env.ONLY).test(label))
  ) {
    p = await page.evaluate(() => walk.capture())
    await page.screenshot({ path: folder + '/' + label + '.jpg', quality: 90 })
  }
  trace.push([label, p])
  console.log(
    label,
    ...[p.x, p.z, p.y, p.yaw].map((v) => v.toFixed(2)),
    p.action || '',
    p.mode,
    p.hero ? '' : 'hidden',
  )
}
async function press(k) {
  await page.keyboard.press(k)
  await step(0.03)
}
async function toward(x, z, run = false) {
  const d = Math.hypot(p.x - x, p.z - z)
  if (d < 0.02) return
  await turn(Math.atan2(p.x - x, p.z - z))
  const v = run ? p.runningSpeed : p.walkingSpeed
  if (run) await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  await step(d / v + 0.01)
  // When the player turns, short steps cover less than the nominal distance.
  for (let i = 0; i < 3; i++) {
    const remaining = (p.x - x) * Math.sin(p.yaw) + (p.z - z) * Math.cos(p.yaw)
    if (remaining < 0.08 * v || p.stumble > 0) break
    const x0 = p.x,
      z0 = p.z
    await step(remaining / v - 0.031)
    if (Math.hypot(x0 - p.x, z0 - p.z) < 0.005) break
  }
  await page.keyboard.up('w')
  if (run) await page.keyboard.up('Shift')
  await step(p.stumble > 0 ? 0.01 : 0.16)
}
async function follow(x, z, label, interval = 24, planned) {
  const line =
    planned ?? (await page.evaluate(([x, z]) => walk.go(x, z), [x, z]))
  console.log('walk', label, x, z, 'path nodes', line.length)
  let last = distance,
    index = 0
  for (let i = 0; i < line.length;) {
    // Only skip points collinear with the edge we are walking now.
    // The outgoing edge alone can cut the corner of a building or a post.
    let j = i + 1,
      dx = line[i][0] - (line[i - 1]?.[0] ?? p.x),
      dz = line[i][1] - (line[i - 1]?.[1] ?? p.z)
    while (
      j < line.length &&
      line[j][0] - line[j - 1][0] === dx &&
      line[j][1] - line[j - 1][1] === dz &&
      j - i < interval
    )
      j++
    let [a, b] = line[j - 1]
    await toward(a, b)
    if (Math.hypot(p.x - a, p.z - b) > 0.27) await toward(a, b)
    if (Math.hypot(p.x - a, p.z - b) > 1.02) {
      await snap(label + '-stuck')
      throw Error('Blocked before ' + [a, b])
    }
    if (distance - last > interval * 0.77) {
      await snap(label + '-' + String(index++).padStart(2, '0'))
      last = distance
    }
    i = j
  }
  assert.ok(
    Math.hypot(p.x - x, p.z - z) < 2.5,
    'unreachable ' + label + ' from ' + [p.x, p.z],
  )
  await turn(Math.atan2(p.x - x, p.z - z))
  await step(0.22)
  await snap(label + '-end')
}
async function errands() {
  const task = () => page.evaluate(() => walk.jobView())
  const accept = async (x, z, title, label) => {
    await follow(x, z, label, 138)
    await step(0.45)
    if (p.action !== title) await toward(x, z)
    assert.equal(p.action, title)
    await press('e')
    assert.equal(p.mode, 'dialogue')
    await press('e')
    assert.equal((await task()).save.errand, title)
    await step(0.44)
  }
  const doWork = async (name, angle) => {
    const { spot, target } = await task()
    await follow(spot.x, spot.z, name, 138)
    await toward(spot.x, spot.z)
    await turn(Math.atan2(p.x - target.x, p.z - target.z) + angle)
    await step(0.44)
    assert.ok((await task()).range < 0.87)
    await press('e')
    assert.ok((await task()).busy)
    await step(0.941)
    await snap(name + '-action')
    await step(2.19)
    assert.equal((await task()).busy, false)
    await snap(name + '-completed')
  }
  await accept(72, 2, '回覧板の行方', 'bulletin')
  await follow(80, 34, 'bridge', 90)
  await turn(-2.7)
  await step(0.32)
  await snap('carrying')
  await doWork('post', 0.83)
  assert.deepEqual((await task()).save.extras, ['回覧板の行方'])
  await accept(150, 85, '夏の草刈り', 'volunteer')
  for (let i = 0; i < 3; i++) {
    await doWork('cut-' + i, 0.91 - i * 0.98)
    const { save } = await task()
    assert.equal(save.cut, (i + 1) % 3)
    const persisted = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('inaka-summer-v1')),
    )
    assert.equal(save.cut, persisted.cut)
    assert.equal(save.errand, persisted.errand)
  }
  const { save } = await task()
  assert.equal(save.errand, '')
  assert.deepEqual(save.extras, ['回覧板の行方', '夏の草刈り'])
  assert.equal(save.money, 3850)
}
async function story() {
  let beforeFestival
  for (let i = 0; i < 6; i++) {
    const g = p.goal
    await follow(g.x, g.z, 'story' + (i + 1))
    await press('e')
    assert.equal(p.mode, 'dialogue')
    if (i === 0 || i === 3 || i === 5) {
      p = await page.evaluate(() => walk.converse(0.91))
      await snap('talk-' + i)
    }
    await press('e')
    assert.equal(p.step, i + 1)
    if (i === 4) {
      assert.equal(p.mode, 'story-book')
      await press('Escape')
      beforeFestival = await page.evaluate(() => walk.resumeLegacy())
      assert.equal(beforeFestival.legacy, true)
      assert.match(beforeFestival.goal, /千夏/)
      await state()
    }
    if (i === 3) {
      await step(0.828)
      assert.ok(p.eating)
      await snap('feed')
      await step(0.596)
      await snap('nibble')
      await step(1.944)
      assert.ok(!p.eating)
      await snap('cat')
    }
  }
  await step(2.21)
  await snap('ending')
  assert.equal(p.step, 6)
  assert.deepEqual(
    await page.evaluate(() => {
      const { step, money, tale } = JSON.parse(
        localStorage.getItem('inaka-summer-v1'),
      )
      return [step, money, tale.hung, tale.legacy, tale.endings]
    }),
    [6, beforeFestival.money + 1500, true, false, []],
  )
  const party = await page.evaluate(() => walk.party())
  for (const point of party) {
    assert.ok(
      Math.hypot(point.x - 52, point.z + 9) < 5.2,
      'family joins the festival',
    )
  }
  await step(3.12)
  await snap('together')
}
async function tour() {
  const positions = [
    [82.8, 53.7],
    [80.9, 44.5],
    [78.3, 28.6],
    [77.6, 16.7],
    [76.9, 11],
    [75.8, -10.4],
    [73.7, -31.9],
    [69.5, -66],
    [64.5, -84.9],
    [58.7, -96.8],
    [50.1, -109.9],
    [40.3, -123.6],
    [26.8, -140.6],
    [17.4, -151.3],
    [-3.8, -172.3],
    [-25.1, -189],
    [-35.8, -196.7],
  ]
  const highway = await page.evaluate(
    () => walk.road.find((r) => r[0] === 420909935)[1],
  )
  positions.push(...highway.slice(1))
  for (let [i, [x, z]] of positions.entries()) {
    if (z < -1200) break
    await toward(x, z, i > 18)
    if ([0, 2, 4, 6, 7, 11, 15, 16, 20, 23, 27, 31, 35, 38, 41].includes(i))
      await snap('north' + i)
    if (Math.hypot(x - p.x, z - p.z) > 0.3) await toward(x, z, i > 18)
    if (Math.hypot(x - p.x, z - p.z) > 1) {
      await snap('highway-stuck')
      throw Error('stuck ' + i)
    }
    if (i === 2) {
      await toward(78, 22)
      await turn(1.55)
      await snap('bridge-west')
      await toward(72.71, 22)
      await hold('ArrowDown', 0.39)
      await snap('water-close')
      await turn(-1.58)
      await toward(83.35, 22)
      await snap('water-east')
      await hold('ArrowUp', 0.39)
      await snap('bridge-east')
      await toward(78, 22)
    }
  }
}
async function motions() {
  const tracks = []
  async function sequence(name, frames, dt, angle = 1.57) {
    let start = p.yaw
    for (let i = 0; i < frames; i++) {
      await step(dt)
      const label = name + '-' + String(i).padStart(2, '0')
      const draw =
        !!folder &&
        (!process.env.ONLY || new RegExp(process.env.ONLY).test(label))
      const { feet, url } = await page.evaluate(
        ([a, d]) => walk.motion(a, d),
        [start + angle, draw],
      )
      tracks.push([label, p, feet])
      if (url)
        writeFileSync(
          folder + '/' + label + '.jpg',
          Buffer.from(url.split(',')[1], 'base64'),
        )
    }
  }
  await sequence('idle', 3, 0.4)
  await page.keyboard.down('w')
  await sequence('walk', 18, 1 / 15)
  await page.keyboard.down('Shift')
  await sequence('run', 16, 1 / 20)
  await page.keyboard.up('Shift')
  await page.keyboard.up('w')
  await sequence('stop', 6, 0.08, 0)
  await turn(p.yaw + Math.PI)
  await page.keyboard.down('w')
  await sequence('turn', 8, 0.057, 0)
  await page.keyboard.up('w')
  await step(0.55)
  await press('Space')
  await sequence('jump', 15, 0.066)
  await step(0.4)
  await press('q')
  await sequence('throw', 12, 0.064, 1.2)
  await step(0.4)
  await page.keyboard.down('w')
  await sequence('back', 12, 0.072, 0)
  await page.keyboard.up('w')
  await step(0.91)
  for (const [name, dt] of [
    ['talk', 0.125],
    ['feed', 0.242],
    ['tea', 0.26],
    ['pray', 0.286],
    ['bow', 0.286],
  ]) {
    await page.evaluate((name) => walk.gesture(name), name)
    await sequence(name, 9, dt, 1.35)
    await step(1.82)
  }
  if (folder) writeFileSync(folder + '/footprints.json', JSON.stringify(tracks))
  const sample = (label) =>
    tracks.filter(([name]) => name.startsWith(label + '-')).map((x) => x[2])
  let locked = 0,
    slip = 0
  const stats = {}
  for (const name of [
    'idle',
    'walk',
    'run',
    'stop',
    'turn',
    'jump',
    'throw',
    'back',
    'feed',
    'tea',
  ]) {
    const frames = sample(name),
      feet = frames.flat()
    const range = (j) =>
      [
        Math.min(...feet.map((f) => f[j])),
        Math.max(...feet.map((f) => f[j])),
      ].map((n) => +n.toFixed(3))
    const gap = Math.max(...frames.map(([a, b]) => Math.min(a[2], b[2])))
    const spread = Math.max(
      ...frames.map(([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1])),
    )
    stats[name] = [
      range(2),
      range(7),
      range(8),
      range(9),
      range(10),
      +gap.toFixed(3),
      +spread.toFixed(3),
    ]
    if (!['walk', 'run'].includes(name)) continue
    for (let j = 1; j < frames.length; j++)
      for (let i = 0; i < 2; i++) {
        const a = frames[j - 1][i],
          b = frames[j][i]
        if (!a[6] || !b[6]) continue
        locked++
        slip = Math.max(slip, Math.hypot(a[0] - b[0], a[1] - b[1]))
      }
  }
  assert.ok(
    locked >= 20 && slip < 0.001,
    'feet must remain anchored through stance',
  )
  assert.ok(
    stats.walk[6] < 0.69 && stats.run[6] < 0.78,
    'plausible stride length',
  )
  assert.ok(
    stats.walk[5] < 0.016 && stats.run[5] < 0.026,
    'one foot near ground',
  )
  assert.ok(
    stats.jump[5] > 0.12 && stats.jump[5] < 0.32,
    'short jump clearance',
  )
  assert.ok(
    stats.feed[4][0] < 1.03 && stats.feed[3][0] < 0.55,
    'crouch and reach down',
  )
  assert.ok(
    Math.min(...sample('tea').map((f) => f[0][11])) < 0.02,
    'bottle reaches lips',
  )
  console.log(
    'Planted samples, max drift in mm',
    locked,
    slip * 1000,
    JSON.stringify(stats),
  )
}
// Hold an eye-height camera on actual banks, roads and hills at different
// distances. Compare the same instant with only the flooded surfaces hidden.
async function distantRice() {
  const views = [
    ['20m', -672.5001, -797.5229, 397, -1.5752, 0.3051, 2],
    ['50m', -696.4999, -795.6359, 397, -1.5752, 0.29795, 2],
    ['100m', -709, -843.5, 371, -1.4607, 0.1942, 2],
    ['160m', -763.5, -714.5, 371, -1.4581, 0.1493, 3],
    ['230m', -729, -787.5, 371, -1.4618, 0.1532, 3],
    ['100m-dusk', -140.5, -442.5, 1115, 1.5408, 0.2619, 2],
    ['160m-dusk', -111.5, -395.5, 1115, 1.5333, 0.1605, 3],
  ]
  for (const [name, ...v] of views) {
    if (process.env.ONLY && !new RegExp(process.env.ONLY).test(name)) continue
    p = await page.evaluate((args) => walk.viewpoint(...args), v)
    const detail = !process.env.SINGLE
    const { jpeg, sample, withoutSun, ...diff } = await page.evaluate(
      (check) => walk.checkField(check),
      [
        detail,
        parseInt(name),
        !!folder && name === '160m',
        !!folder && ['160m', '230m'].includes(name),
      ],
    )
    if (sample)
      writeFileSync(
        folder + '/lookout.webp',
        Buffer.from(sample.split(',')[1], 'base64'),
      )
    if (withoutSun)
      writeFileSync(
        folder + '/' + name + '-without-sun.jpg',
        Buffer.from(withoutSun.split(',')[1], 'base64'),
      )
    if (folder)
      writeFileSync(
        folder + '/' + name + '.jpg',
        Buffer.from(jpeg.split(',')[1], 'base64'),
      )
    trace.push([name, diff])
    console.log(name, JSON.stringify(diff))
    assert.equal(await page.evaluate(() => walk.errors()), 0)
    assert.ok(diff.n > 0)
    if (detail) {
      const pixels = width * height
      assert.ok(diff.changed > pixels * 0.00022, 'water visible at ' + name)
      assert.ok(
        diff.brighter > pixels * 0.000083 && diff.peak > 55,
        'reflected light at ' + name,
      )
      assert.ok(
        diff.sunPixels > pixels * 0.000042 && diff.sunPeak > 32,
        'direct specular sunlight at ' + name,
      )
    }
  }
}
async function panoramaWalk() {
  const click = async (name) =>
    page.getByRole('button', { name, exact: true }).click()
  await press('b')
  await page.locator('[data-photo=field]').click()
  await click('高台からの眺め')
  await page.locator('#snapshot').evaluate((image) => image.decode())
  await snap('lookout-card')
  await click('撮影場所へ案内')
  await step(0.15)
  assert.match(await page.locator('#goal').textContent(), /北の林道の高台/)
  const points = await page.evaluate(() => walk.walkGuide())
  console.log('Route to rice overlook', points.length)
  assert.ok(points.length > 80)
  for (const [x, z] of points) {
    await toward(x, z, true)
    if (Math.hypot(p.x - x, p.z - z) > 0.32) await toward(x, z)
    assert.ok(Math.hypot(p.x - x, p.z - z) < 1.22, 'blocked near ' + [x, z])
  }
  await toward(lookout.x, lookout.z)
  assert.match(p.action, /写真帳/)
  await press('b')
  await page.locator('[data-photo=field]').click()
  await click('晴れた朝に撮る')
  await step(0.19)
  assert.ok(await page.isVisible('#finder'))
  assert.ok(Math.abs(rad(p.yaw - lookout.yaw)) < 0.021)
  assert.ok(Math.abs(p.pitch - lookout.pitch) < 0.015)
  assert.equal(await page.locator('#time').textContent(), '06:16')
  await snap('lookout-frame')
  const image = page.waitForEvent('download')
  await page.locator('#shutter').click()
  await page.evaluate(() => walk.capture())
  assert.equal(await (await image).failure(), null)
  await press('Escape')
  await press('b')
  const card = page.locator('[data-photo=field].collected')
  assert.match(await card.textContent(), /北の林道の高台/)
  await card.click()
  await click('稲のそばを見る')
  await page.locator('#snapshot').evaluate((image) => image.decode())
  assert.match(await page.locator('.postmark').textContent(), /関所跡の田んぼ/)
}
async function budget() {
  const report = await page.evaluate(() => walk.budget())
  for (const [label, data] of Object.entries(report))
    console.log(label, JSON.stringify(data))
}
async function scale() {
  const audit = await page.evaluate(() => walk.survey())
  console.log(JSON.stringify(audit))
  assert.deepEqual(audit.blocked, [])
  assert.deepEqual(audit.doors, [])
  assert.equal(await page.evaluate(() => walk.entries.length), 35)
  for (const [i, [kind, h, gap]] of audit.scale.entries()) {
    const [min, max] =
      kind === 'kid'
        ? [1.18, 1.48]
        : kind === 'elder'
          ? [1.44, 1.6]
          : [1.52, 1.86]
    assert.ok(h >= min && h <= max && Math.abs(gap) < 0.024, 'character ' + i)
  }
  assert.ok(Math.abs(audit.truckSize.z - 3.39) < 0.04)
  await toward(85.4, 67.99)
  await turn(-2.9)
  await snap('scale-potter')
  await toward(90, 74)
  await turn(2.11)
  await snap('scale-door')
}
async function shop() {
  const r = 2.11021
  const local = (u, v) => [
    87.21 + Math.cos(r) * u + Math.sin(r) * v,
    77.96 - Math.sin(r) * u + Math.cos(r) * v,
  ]
  await toward(85, 67)
  await toward(91, 73)
  await turn(r - 0.45)
  await snap('shop-side')
  await toward(...local(0, 5))
  await turn(r)
  await snap('shop-front')
  await toward(...local(0, 1.36))
  await snap('shop-noren')
  await toward(...local(0, -2.05))
  assert.ok(p.inside, 'through the open doorway')
  await snap('shop-room')
  await turn(r - 1.34)
  await snap('shop-room-right')
  await turn(r + Math.PI)
  await snap('shop-outlook')
  await toward(...local(0, 2.2))
  await toward(...local(3, 2.45))
  await turn(r - 0.31)
  await snap('shop-cabinet')
  await toward(...local(4, 0.6))
  await turn(r)
  assert.ok(!p.inside, 'back on the street')
  await snap('shop-window')
}
async function workshop() {
  await toward(85, 67)
  await toward(91, 73)
  await toward(91.5, 75.39)
  await toward(85.45, 79.01)
  assert.equal(p.action, '絵付けの澄江と話す')
  await step(0.4)
  await snap('workshop-entry')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await press('e')
  assert.equal(p.mode, 'dialogue')
  await page.getByRole('button', { name: '絵付け', exact: true }).click()
  await state()
  assert.equal(p.mode, 'workshop')
  assert.ok(!(await page.isVisible('#task')))
  const picture = async (name) => {
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    )
    if (folder)
      await page.screenshot({ path: folder + '/' + name + '.jpg', quality: 93 })
  }
  await picture('workshop-bowl')
  await page.getByRole('button', { name: '花瓶' }).click()
  await press('2')
  await press('3')
  await page.locator('#workshop-save').click()
  assert.deepEqual(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem('inaka-porcelain-v1')),
    ),
    [2, 1, 1],
  )
  await page.mouse.move(160, 174)
  await page.mouse.down()
  await page.mouse.move(254, 222, { steps: 4 })
  await page.mouse.up()
  assert.equal(
    await page.locator('#workshop-hold').getAttribute('aria-pressed'),
    'true',
  )
  await picture('workshop-vase')
  await press('1')
  await page.locator('#workshop-recall').click()
  assert.match(await page.locator('#workshop-art').innerText(), /花瓶/)
  await press('Escape')
  assert.ok(!p.mode && p.inside)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('#action').click()
  await page.getByRole('button', { name: '絵付け', exact: true }).click()
  assert.match(await page.locator('#workshop-art').innerText(), /花瓶/)
  await page.getByRole('button', { name: '湯呑' }).click()
  await page.getByRole('button', { name: '瑠璃釉' }).click()
  await page.getByRole('button', { name: '菊花文' }).click()
  await picture('workshop-mobile')
  await page.locator('#workshop-close').click()
  await state()
  assert.ok(!p.mode && p.inside)
  assert.ok(await page.isVisible('#task'))
  await turn(2.11 + Math.PI)
  await toward(90.12, 75.99)
  assert.ok(!p.inside)
  await snap('workshop-return')
}
// Inspect actual decoded Web Audio buffer starts. A shuffled bag of
// samples must not repeat, stop on a slope or turn a wet step into gravel.
async function grass() {
  const at = async (...args) => {
    p = await page.evaluate((a) => walk.onFoot(...a), args)
    await step(0.76)
    await page.evaluate(() => {
      window.steps = []
    })
  }
  await page.keyboard.press('Shift')
  await page.waitForFunction(() => window.audioReady, null, { timeout: 12000 })
  const audioSteps = () => page.evaluate(() => window.steps)
  const stick = await page.locator('#stick').boundingBox()
  const forward = async () => {
    if (!stick) return page.keyboard.down('w')
    const x = stick.x + stick.width / 2,
      y = stick.y + stick.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y - 45, { steps: 6 })
  }
  const stop = () => (stick ? page.mouse.up() : page.keyboard.up('w'))
  for (const [x, z] of [
    [-263, -323],
    [-265.55, -315.18],
    [-121, -221],
    [69, -151],
    [-235, -235],
  ]) {
    const atTruck = x === -265.55
    await at(
      x,
      z,
      atTruck ? -0.146 : -0.43,
      +(process.env.DOWN || (atTruck ? 0.676 : 0.58)),
    )
    await forward()
    const cover = []
    for (let j = 0; j < 6; j++) {
      await step(0.531)
      await snap('grass' + x + '-' + j, x === -263 || !j)
      const green = await page.evaluate(() => walk.riceCover())
      cover.push(green.close)
      if (atTruck || x === -263 || !j)
        assert.ok(green.visible && green.close >= 17, JSON.stringify(green))
    }
    await stop()
    await step(0.3)
    console.log(
      'slope',
      x,
      z,
      cover.join(' '),
      'travel',
      Math.hypot(p.x - x, p.z - z).toFixed(2),
    )
    assert.ok(Math.hypot(p.x - x, p.z - z) > 2.8)
  }
  for (const [x, z, dir, material] of [
    [-263, -323, -0.43, 'grass'],
    [58.87, -48.21, -0.43, 'water'],
    [84.7, 61, -3.02, 'stone'],
  ]) {
    await at(x, z, dir)
    await forward()
    await step(material === 'stone' ? 3 : material === 'grass' ? 6 : 5)
    await stop()
    await step(0.54)
    const steps = await audioSteps()
    console.log(
      material,
      steps
        .map((s) => [s.kind[0], s.id, Math.sign(s.side), s.time].join('/'))
        .join(' '),
    )
    assert.ok(steps.length >= (material === 'stone' ? 5 : 8))
    assert.ok(steps.every((s) => s.kind === material))
    if (material === 'stone') continue
    const n = material === 'grass' ? 7 : 9
    // The walk on the slopes above can finish halfway through a bag.
    // Every 2*n - 1 steps must contain at least one full shuffle.
    if (steps.length >= 2 * n - 1)
      assert.equal(new Set(steps.map((s) => s.id)).size, n)
    for (let i = 1; i < steps.length; i++) {
      assert.notEqual(steps[i].id, steps[i - 1].id)
      assert.ok(steps[i].time - steps[i - 1].time > 0.22)
      assert.ok(steps[i].side * steps[i - 1].side < 0)
    }
  }
}
async function entrances() {
  const geometry = await page.evaluate(() => walk.plantsInRooms())
  console.log('vegetation audit', geometry)
  assert.ok(
    geometry.galleries >= 35 && geometry.plants > 1000 && geometry.rows > 10000,
  )
  assert.deepEqual(geometry.bad, [])
  assert.equal(geometry.barns, 4)
  const entries = await page.evaluate(() => walk.entries)
  entries.sort((a, b) => a.z - b.z)
  console.log('Galleries', entries.length)
  const errors = []
  for (const [i, g] of entries.entries()) {
    const point = (v) => [g.x + g.s * v, g.z + g.c * v]
    const near = (v) => Math.hypot(p.x - point(v)[0], p.z - point(v)[1])
    const label = 'gallery-' + g.id
    try {
      const approach = point(2.36)
      await follow(...approach, label, 55)
      await toward(...approach)
      if (near(2.36) > 0.31) await toward(...point(1.55))
      const depth = -Math.min(2.01, g.d - 1.33)
      await toward(...point(depth))
      if (near(depth) > 0.23) await toward(...point(depth))
      await snap(label + '-inside')
      assert.ok(p.inside && near(depth) < 0.3, 'door blocked')
      assert.ok(Math.abs(p.y - g.y) < 0.05, 'floor height')
      await toward(...point(2.31))
      assert.ok(!p.inside && near(2.31) < 0.38, 'exit blocked')
    } catch (e) {
      const message = [g.id, g.x, g.z, p.x, p.z, e.message]
      console.log('FAILED', JSON.stringify(message))
      errors.push(message)
      await toward(...point(1.25))
    }
  }
  assert.deepEqual(errors, [])
}
async function reactions() {
  await toward(85.8, 69.4)
  await snap('bump')
  assert.equal(p.contact, 'bump')
  assert.ok(p.near > 0.62 && p.near < 1.63)
  assert.ok(p.arm > 0.34)
  await step(0.61)
  await snap('step-back')
  await toward(84.7, 61)
  await step(1.8)
  assert.ok(Math.hypot(p.local.x - 85.8, p.local.z - 69.4) < 0.11)
  await toward(85.8, 69.4, true)
  await snap('run-hit')
  assert.equal(p.contact, 'run')
  assert.ok(p.near >= 0.62 && p.stumble > 0)
  assert.equal(p.heat, 0)
  await toward(85, 66)
  await step(1.7)
  await toward(p.local.x, p.local.z, true)
  await snap('run-twice')
  assert.ok(p.heat > 0)
  await step(7)
  assert.equal(p.heat, 0)
  await toward(85, 65)
  await step(1.3)
  await turn(Math.atan2(p.x - p.local.x, p.z - p.local.z))
  await press('q')
  await step(0.817)
  await snap('stone-hit')
  assert.equal(p.contact, 'stone')
  assert.ok(p.heat > 0)
}
async function climb(enter, frames = false) {
  await press('f')
  let open = 0
  for (let i = 0; i < 130 && p.transfer !== undefined; i++) {
    await step(0.072)
    open = Math.max(open, p.door)
    if (frames && p.transfer !== undefined && p.transfer > 0 && i % 3 === 0)
      await snap((enter ? 'entry' : 'exit') + String(i).padStart(2, '0'))
  }
  assert.ok(open > 0.99, 'door motion')
  assert.equal(p.driving, enter)
  assert.ok(p.door < 0.005)
}
async function boarding() {
  await toward(88.4, 64.1)
  await snap('near-truck')
  await climb(true, true)
  await snap('seated')
  await step(0.67)
  await climb(false, true)
  await step(0.444)
  await snap('stepped-out')
  assert.ok(p.hero)
  assert.ok(Math.hypot(p.x - p.car.x, p.z - p.car.z) > 1.16)
}
async function vehicle() {
  await toward(88.4, 64.1)
  assert.ok(Math.hypot(p.car.x - p.x, p.car.z - p.z) > 1.25)
  await climb(true)
  if (process.env.HORN || process.argv[2] === 'horn') {
    await press('q')
    await step(0.3)
    assert.equal(p.contact, 'horn')
    await snap('horn')
    return
  }
  await page.keyboard.down('w')
  await hold('d', +(process.env.STEER || 0.72))
  await step(0.61)
  await page.keyboard.up('w')
  console.log(
    'Vehicle result',
    p.car,
    p.local,
    p.angle,
    p.contact,
    p.heat,
    p.speed,
  )
  assert.equal(p.contact, 'car')
  assert.equal(p.heat, 2)
  await snap('car-reaction')
}
async function trail() {
  async function photo(label, a, b, zoom = 1) {
    await press('v')
    assert.ok(await page.isVisible('#finder'))
    await turn(a)
    const tilt = b - p.pitch
    if (Math.abs(tilt) > 0.0001)
      await hold(tilt > 0 ? 'ArrowDown' : 'ArrowUp', Math.abs(tilt))
    for (let j = 0; j < zoom; j++) await press('=')
    if (
      folder &&
      (!process.env.ONLY || new RegExp(process.env.ONLY).test(label))
    ) {
      const download = page.waitForEvent('download')
      await page.locator('#shutter').click()
      await page.evaluate(() => walk.capture())
      const file = await download
      assert.equal(await file.failure(), null)
      await file.saveAs(folder + '/' + label + '.jpg')
    }
    console.log('view', label, p.x.toFixed(1), p.z.toFixed(1))
    await press('v')
  }
  await toward(82.8, 53.7)
  await toward(80.9, 44.5)
  await toward(78.3, 28.6)
  await toward(77.5, 26.2)
  await photo('porcelain', 1.05, 0.019, 1)
  await toward(72.8, 24.3)
  await photo('river', 1.898, 0.132, 1)
  await photo('urn', 0.571, 0.109, 0)
  await toward(77.6, 16.7)
  await toward(76.9, 11)
  await toward(75.8, -10.4)
  await toward(73.7, -31.9)
  await toward(68, -39)
  await photo('paddy', 0.946, 0.049, 1)
  await toward(65, -46)
  await photo('summer', 0.688, 0.12, 0)
  await toward(69.5, -66)
  for (const [x, z] of [
    [64.5, -84.9],
    [58.7, -96.8],
    [50.1, -109.9],
    [40.3, -123.6],
    [26.8, -140.6],
    [17.4, -151.3],
    [-3.8, -172.3],
    [-25.1, -189],
    [-35.8, -196.7],
  ])
    await toward(x, z, true)
  const highway = await page.evaluate(
    () => walk.road.find((r) => r[0] === 420909935)[1],
  )
  for (const [x, z] of highway.slice(1)) {
    await toward(x, z, true)
    if (z <= -364) break
  }
  await photo('valley', 1.599, -0.034, 1)
  await photo('route', 0.649, 0.029, 1)
  assert.ok(p.z < -355, 'reached the northern river valley')
}
async function ridge() {
  await snap('morning-street')
  await follow(105, 168, 'kilns', 180)
  await press('v')
  await hold('ArrowUp', 0.238)
  for (const [x, z, bearing, name] of [
    [105, 168, 0.36, 'gate'],
    [102, 176, 0.342, 'birch'],
    [99, 182, 0.315, 'approach'],
    [97, 187, 0.362, 'avenue'],
    [95, 194, 0.4, 'narrow'],
  ]) {
    await toward(x, z)
    await turn(-Math.PI - bearing)
    await snap('kiln-' + name)
    if (name === 'birch') {
      await press('=')
      await snap('chime')
      await press('-')
    }
  }
  await hold('ArrowUp', 0.139)
  await turn(-Math.PI - 0.486)
  await snap('kiln-wall')
}
async function cycle() {
  const audit = await page.evaluate(() => walk.lane())
  console.log(
    'Cycle route',
    JSON.stringify({
      ...audit,
      hits: audit.errors.length,
      errors: audit.errors.slice(0, 12),
    }),
  )
  const rider = async () => page.evaluate(() => walk.rider())
  for (const [x, z] of [
    [82.8, 53.7],
    [80.9, 44.5],
    [78.3, 28.6],
    [77.5, 17],
    [79.13, 7.4],
  ])
    await toward(x, z, true)
  await turn(0)
  let bicycle = await rider()
  console.log('Approach', p.time, p.x, p.z, JSON.stringify(bicycle))
  for (let n = 0; n < 90 && bicycle.p.z < p.z - 7; n++) {
    await step(0.15)
    bicycle = await rider()
  }
  await press('v')
  await snap('rider-approach')
  await press('=')
  for (let n = 0; n < 80 && bicycle.speed > 0.06; n++) {
    await step(0.11)
    bicycle = await rider()
  }
  console.log('Stopped', JSON.stringify(bicycle))
  await step(0.51)
  await snap('rider-stop')
  assert.ok(bicycle.visible && bicycle.speed < 0.15, 'brakes for the player')
  assert.ok(Math.hypot(p.x - bicycle.p.x, p.z - bicycle.p.z) > 1.2)
  await press('v')
  await hold('a', 2.61)
  await turn(-1)
  await step(1.37)
  await snap('rider-turn')
  await step(6)
  bicycle = await rider()
  assert.ok(bicycle.speed > 1, 'continues when clear')
  assert.deepEqual(audit.errors, [], 'clear of all fixed scenery')
  assert.ok(audit.verge > 0.33, 'wheels stay on their lane')
}
async function sun() {
  await follow(102.76, 177.14, 'kilns', 180)
  await toward(102.76, 177.14)
  await turn(-Math.PI - 0.366)
  await hold('ArrowUp', 0.226)
  for (const time of ['noon', 'gold', 'evening', 'dawn']) {
    await press('v')
    await press('=')
    await snap('sun-' + time)
    if (time === 'noon' && process.env.ARRIVAL) {
      const raw = await page.evaluate(() => {
        walk.capture()
        return document
          .querySelector('body>canvas')
          .toDataURL('image/webp', 0.94)
      })
      writeFileSync(
        process.env.ARRIVAL,
        Buffer.from(raw.split(',')[1], 'base64'),
      )
    }
    await press('v')
    await press('Escape')
    await page.getByRole('button', { name: '時間を進める' }).click()
    await step(0.21)
  }
}
// Stand on the eastern bund and in the rows, checking the same plot
// against the sun, across it and during a shower.
async function paddies() {
  await follow(65, -48, 'north-fields', 165)
  await toward(65, -48)
  const look = async (
    label,
    minute,
    a,
    b,
    magnification = 0,
    kneel = false,
  ) => {
    if (process.env.ONLY && !new RegExp(process.env.ONLY).test(label)) return
    await page.evaluate((m) => walk.sunAt(m), minute)
    await turn(a)
    await press('v')
    const tilt = b - p.pitch
    if (Math.abs(tilt) > 0.001)
      await hold(tilt > 0 ? 'ArrowDown' : 'ArrowUp', Math.abs(tilt))
    for (let i = 0; i < magnification; i++) await press('=')
    if (kneel) {
      await press('c')
      await step(0.74)
    }
    if (folder) {
      const data = await page.evaluate(() => walk.film(0.016))
      writeFileSync(
        folder + '/' + label + '.jpg',
        Buffer.from(data.split(',')[1], 'base64'),
      )
      assert.equal(await page.evaluate(() => walk.errors()), 0)
    }
    await snap(label, false)
    await press('v')
  }
  await look('bund', 588, 1.061, 0.229)
  await look('south', 1010, 2.16, 0.361)
  await toward(62.38, -49.43)
  await look('rows', 579, 0.427, 0.509)
  await look('westerly', 1023, 1.91, 0.578)
  await look('glitter', 1080, 1.771, 0.352, 0, true)
  await look('dusk', 1098, 1.696, 0.216, 0, true)
  await look('light', 1045, 1.858, 0.653, 1)
  await toward(59.61, -46.51)
  await look('hills', 516, 0.375, 0.205)
  await look('valley-wind', 581, 0.117, 0.308, 0, true)
  await look('daybreak', 409, -1.633, 0.289, 0, true)
  await look('sunward', 437, -1.756, 0.342, 0, true)
  await look('field-lights', 1053, 1.789, 0.392, 0, true)
  await look('stems', 601, 0.435, 0.854, 1)
  await look('morning', 487, -1.993, 0.716)
  await look('noon', 724, -3.018, 1.195, 1)
  // The suggested photograph should turn to the actual sun. Follow the
  // in-game book controls without supplying a bearing to the camera.
  await page.evaluate(() => walk.sunAt(487))
  await press('b')
  await page.locator('[data-photo=field]').click()
  await page.getByRole('button', { name: 'ここで撮影する' }).click()
  await step(0.51)
  assert.ok(await page.isVisible('#finder'))
  assert.ok(
    Math.abs(rad(p.yaw + 1.975)) < 0.039 && Math.abs(p.pitch - 0.59) < 0.04,
    'morning reflection framing',
  )
  if (
    folder &&
    (!process.env.ONLY || new RegExp(process.env.ONLY).test('automatic'))
  ) {
    const data = await page.evaluate(() => walk.film(0.016))
    writeFileSync(
      folder + '/automatic.jpg',
      Buffer.from(data.split(',')[1], 'base64'),
    )
  }
  await press('v')
  await press('y')
  await step(3.95)
  await look('rain', 600, -0.183, 0.631, 1)
  assert.ok(p.x < 60 && p.z < -45)
}
// Southbound, starting at the Higuchi side-road bend. Numbers follow the
// reference views in reverse order: a walk from the walls up to the kiln.
async function slope() {
  await follow(122.6, 132.1, 'lower-road', 180)
  if (process.env.MINUTE)
    await page.evaluate((m) => walk.sunAt(m), Number(process.env.MINUTE))
  for (const [i, x, z, angle] of [
    [8, 122.6, 132.1, 0.453],
    [7, 118.23, 141.2, 0.323],
    [6, 114.97, 149.34, 0.289],
    [5, 108.25, 163.31, 0.329],
    [4, 103.46, 175.82, 0.353],
    [3, 98.68, 187.48, 0.33],
    [2, 95.37, 197.46, 0.287],
    [1, 92.71, 206.36, 0.238],
  ]) {
    await toward(x, z)
    if (Math.hypot(p.x - x, p.z - z) > 0.25) await toward(x, z)
    assert.ok(Math.hypot(p.x - x, p.z - z) < 1.1, 'street blocked at ' + [x, z])
    await turn(-Math.PI - angle)
    if (i === 8) await hold('ArrowUp', 0.209)
    await press('v')
    const label = 'slope-' + i
    if (
      folder &&
      (!process.env.ONLY || new RegExp(process.env.ONLY).test(label))
    ) {
      const data = await page.evaluate(() => walk.film(0.016))
      writeFileSync(
        folder + '/' + label + '.jpg',
        Buffer.from(data.split(',')[1], 'base64'),
      )
    }
    await snap(label, false)
    await press('v')
  }
}
// Choose the destination with the actual map, then use its pedestrian
// guidance. The starting position is not reset between any of these trips.
async function waypoints(farms = false) {
  const start = { x: p.x, z: p.z }
  const points = await page.evaluate(() => walk.sights)
  const click = (name) =>
    page.getByRole('button', { name, exact: true }).click()
  const visit = async (item, label) => {
    const before = distance
    await press('m')
    await click('散策先を選ぶ')
    await click(item.name)
    assert.equal(
      await page.locator('#goal').textContent(),
      item.name + 'に向かう',
    )
    const guide = await page.evaluate(() => walk.walkGuide())
    await click('里に戻る')
    await step(0.08)
    assert.ok(guide.length > 1)
    await follow(item.x, item.z, label, 75, guide)
    await toward(item.x, item.z)
    await turn(item.yaw)
    await step(0.33)
    assert.ok(Math.hypot(p.x - item.x, p.z - item.z) < 0.19)
    assert.notEqual(await page.locator('#quest').textContent(), '自由散策')
    console.log('On foot:', label, Math.round(distance - before), 'm')
    await snap(label + '-stop')
  }
  if (farms === 'water') {
    for (const kind of ['creek', 'falls']) {
      const site = points.find((o) => o.kind === kind)
      await visit(site, kind)
      assert.equal(p.action, site.view)
      await press('e')
      await step(0.34)
      assert.ok(await page.locator('#finder').isVisible())
      await snap(kind + '-scenic')
      await press('v')
      await step(0.39)
      assert.ok(await page.locator('#finder').isHidden())
    }
    return
  }
  if (farms) {
    for (let i = 0; i < 4; i++) {
      const b = points.filter((o) => o.kind === 'barn')[i]
      const label = 'farm-' + i
      await visit(b, label)
      const s = Math.sin(b.yaw),
        c = Math.cos(b.yaw)
      await toward(b.x - s * 3.28, b.z - c * 3.28)
      await turn(b.yaw + 0.43)
      await step(0.14)
      await snap(label + '-tractor')
      await toward(b.x - s * 6.24, b.z - c * 6.24)
      await turn(b.yaw)
      await step(0.32)
      await snap(label + '-bench')
      assert.equal(p.action, 'カレンダーを読む')
      await press('e')
      assert.match(await page.locator('#panel-title').innerText(), /八月/)
      await snap(label + '-august')
      await press('e')
      await toward(b.x, b.z)
      assert.ok(Math.hypot(p.x - b.x, p.z - b.z) < 0.27)
    }
    return
  }
  for (const kind of ['memorial', 'hall', 'shrine']) {
    const site = points.find((o) => o.kind === kind)
    await visit(site, kind)
    assert.equal(p.action, kind === 'shrine' ? 'お参りする' : '手を合わせる')
    if (kind === 'shrine') assert.ok(p.inside)
    const [x, z] = [p.x, p.z]
    await press('e')
    await step(1.27)
    const pose = await page.evaluate(() => walk.posture())
    console.log('prayer:', kind, pose)
    assert.ok(pose.bend < -0.28 && pose.praying)
    if (kind !== 'shrine') assert.ok(pose.palms > 0.025 && pose.palms < 0.062)
    await snap(kind + '-gesture')
    await step(1.74)
    assert.ok(!(await page.evaluate(() => walk.posture())).praying)
    assert.ok(Math.hypot(p.x - x, p.z - z) < 0.075)
    const back = await page.evaluate((a) => walk.route(a), start)
    await follow(start.x, start.z, kind + '-return', 110, back)
    await toward(start.x, start.z)
    await step(0.12)
    assert.ok(Math.hypot(p.x - start.x, p.z - start.z) < 0.28)
  }
}
async function landmarks() {
  const click = (name) =>
    page.getByRole('button', { name, exact: true }).click()
  const goal = async (name) =>
    assert.equal(await page.locator('#goal').textContent(), name + 'に向かう')
  const checkButtons = async () => {
    assert.equal(await page.locator('.sight-link').count(), 12)
    assert.ok(
      await page.locator('#panel').evaluate((panel) => {
        const rects = Array.from(panel.querySelectorAll('button'), (el) =>
          el.getBoundingClientRect(),
        )
        return (
          panel.scrollWidth <= panel.clientWidth + 1 &&
          rects.every(
            (r, i) =>
              r.width >= 44 &&
              r.height >= 32 &&
              r.left >= 0 &&
              r.right <= innerWidth &&
              rects
                .slice(i + 1)
                .every(
                  (q) =>
                    q.left >= r.right ||
                    r.left >= q.right ||
                    q.bottom <= r.top ||
                    r.bottom <= q.top,
                ),
          )
        )
      }),
      'the ten destinations and back button fit without overlap',
    )
  }
  await press('m')
  await snap('sights-village')
  const point = await page.evaluate(() =>
    walk.sights.find((o) => o.kind === 'memorial'),
  )
  const rect = await page.locator('#atlas').boundingBox()
  await page.mouse.click(
    rect.x + rect.width * (0.5 + ((point.x - 104) * 1.34) / 720),
    rect.y + rect.height * (0.5 + ((point.z - 143) * 1.34) / 720),
  )
  await goal(point.name)
  await click('広域地図')
  await snap('sights-area')
  await click('散策先を選ぶ')
  await checkButtons()
  await snap('sights-list')
  await page.setViewportSize({ width: 390, height: 760 })
  await checkButtons()
  await snap('sights-portrait')
  await click('岳神社')
  await goal('岳神社')
  await snap('sights-shrine')
  await click('散策先を選ぶ')
  await page.setViewportSize({ width: 844, height: 390 })
  await checkButtons()
  await snap('sights-landscape')
  await click('清正公堂')
  await goal('清正公堂')
  await snap('sights-hall')
  await page.setViewportSize({ width: 390, height: 740 })
  await snap('sights-phone')
  await click('里に戻る')
  await step(0.1)
  assert.ok(!p.mode)
  await goal('清正公堂')
  await snap('sights-back')
}
async function maps() {
  const click = (name) =>
    page.getByRole('button', { name, exact: true }).click()
  const key = () => page.locator('#quest').textContent()
  const choose = async (x, z, region = false) => {
    const rect = await page.locator('#atlas').boundingBox()
    const [cx, cz, s] = region ? [-100, -400, 0.34] : [104, 143, 1.34]
    await page.mouse.click(
      rect.x + rect.width * (0.5 + ((x - cx) * s) / 720),
      rect.y + rect.height * (0.5 + ((z - cz) * s) / 720),
    )
    assert.equal(await key(), '自由散策')
  }
  await press('Escape')
  await snap('pause')
  await click('操作方法')
  await snap('guide')
  await press('Escape')
  assert.equal(p.mode, 'menu pause')
  await click('里の地図')
  await snap('atlas')
  await choose(85, 67)
  await click('里に戻る')
  await step(0.07)
  await snap('pin')
  await toward(85, 67)
  assert.match(await key(), /風鈴まつり/)
  await press('m')
  await click('広域地図')
  await choose(-353, -800, true)
  await snap('valley-map')
  await page.setViewportSize({ width: 390, height: 844 })
  await snap('phone-map')
  await click('印を消す')
  assert.match(await key(), /風鈴まつり/)
  await press('Escape')
  await snap('phone-pause')
  await click('里の地図')
  await page.setViewportSize({ width: 844, height: 390 })
  await choose(104, 183)
  await snap('land-map')
  assert.equal(
    await page
      .locator('#panel')
      .evaluate((p) => p.scrollHeight <= p.clientHeight + 1),
    true,
    'landscape map buttons fit',
  )
  await click('印を消す')
  assert.match(await key(), /風鈴まつり/)
}
async function postcards() {
  for (const scene of scenes) {
    await follow(scene.x, scene.z, scene.id, 150)
    await toward(scene.x, scene.z)
    if (scene.id === 'fair') {
      await page.evaluate(() => walk.sunAt(1135))
    }
    if (scene.id === 'field') {
      await page.evaluate(() => walk.sunAt(487))
    }
    await turn(scene.id === 'field' ? -1.984 : scene.yaw)
    await press('v')
    const tilt = (scene.id === 'field' ? 0.621 : scene.pitch) - p.pitch
    if (Math.abs(tilt) > 0.001)
      await hold(tilt > 0 ? 'ArrowDown' : 'ArrowUp', Math.abs(tilt))
    for (let j = 0; j < scene.zoom; j++) await press('=')
    if (
      folder &&
      (!process.env.ONLY || new RegExp(process.env.ONLY).test(scene.id))
    ) {
      const src = await page.evaluate(() => walk.sample())
      writeFileSync(
        folder + '/' + scene.id + '.webp',
        Buffer.from(src.split(',')[1], 'base64'),
      )
    }
    await press('v')
  }
}
async function albumWalk() {
  const click = async (name) =>
    page.getByRole('button', { name, exact: true }).click()
  const preview = async (label) => {
    await page.evaluate(() =>
      Promise.all(
        [...document.querySelectorAll('#panel img')].map((i) => i.decode()),
      ),
    )
    await snap(label)
  }
  await press('m')
  await click('夏の写真帳')
  assert.equal(await page.locator('.print').count(), 6)
  await preview('album-empty')
  await page.locator('[data-photo=bell]').click()
  await preview('album-sample')
  await click('撮影場所へ案内')
  await step(0.1)
  assert.match(await page.locator('#quest').textContent(), /軒先の風鈴/)
  await snap('album-guide')
  await toward(85, 67)
  await toward(91, 73)
  await toward(scenes[0].x, scenes[0].z)
  assert.match(p.action, /写真帳/)
  await press('e')
  assert.ok(await page.isVisible('#finder'))
  assert.ok(Math.abs(p.yaw - scenes[0].yaw) < 0.1)
  await snap('album-frame')
  const image = page.waitForEvent('download')
  await page.locator('#shutter').click()
  await page.evaluate(() => walk.capture())
  assert.equal(await (await image).failure(), null)
  assert.match(await page.locator('#photoNotice').textContent(), /1 \/ 6/)
  await press('Escape')
  assert.match(await page.locator('#quest').textContent(), /風鈴まつりの支度/)
  await press('b')
  assert.equal(await page.locator('.collected').count(), 1)
  await page.setViewportSize({ width: 390, height: 844 })
  await preview('album-mobile')
  await page.locator('.collected').click()
  await preview('album-print')
  await click('取り除く')
  await click('やめる')
  await click('写真帳に戻る')
  assert.equal(await page.locator('.collected').count(), 1)
  await page.locator('[data-photo=brook]').click()
  await click('撮影場所へ案内')
  await press('m')
  await click('案内をやめる')
  await step(0.2)
  assert.match(await page.locator('#quest').textContent(), /風鈴まつりの支度/)
}
async function photos() {
  await press('v')
  assert.ok(await page.isVisible('#finder'))
  assert.ok(!(await page.isVisible('#task')))
  await press('c')
  assert.equal(
    await page.locator('#lowView').getAttribute('aria-pressed'),
    'true',
  )
  await page.locator('#lowView').click()
  assert.equal(
    await page.locator('#lowView').getAttribute('aria-pressed'),
    'false',
  )
  await hold('ArrowUp', 0.22)
  await snap('valley-wide')
  await press('=')
  assert.equal(await page.locator('#focal').textContent(), '1.4×')
  await snap('valley-normal')
  await press('-')
  await press('v')
  assert.ok(!(await page.isVisible('#finder')))
  assert.ok(await page.isVisible('#task'))
  await follow(94, 194, 'pottery-road', 180)
  await turn(-3.394)
  await hold('ArrowDown', 0.048)
  await press('v')
  await snap('south-wide')
  await press('=')
  await snap('south-peak')
  const download = page.waitForEvent('download')
  await page.locator('#shutter').click()
  const raw = await page.evaluate((save) => {
    walk.capture()
    if (save)
      return document.querySelector('body>canvas').toDataURL('image/webp', 0.94)
  }, !!process.env.ARRIVAL)
  if (raw)
    writeFileSync(process.env.ARRIVAL, Buffer.from(raw.split(',')[1], 'base64'))
  const file = await download
  assert.match(file.suggestedFilename(), /^Okawachiyama-.*.jpg$/)
  assert.equal(await file.failure(), null)
  if (folder) await file.saveAs(folder + '/photograph.jpg')
  await page.locator('#return').click()
  assert.ok(!(await page.isVisible('#finder')))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('#pause').click()
  await page.getByText('写真モード（V）', { exact: true }).click()
  assert.ok(await page.isVisible('#finder'))
  assert.ok(await page.isVisible('#stick'))
  assert.ok(!(await page.isVisible('#action')))
  await snap('photo-mobile')
  await press('Escape')
  assert.ok(!(await page.isVisible('#finder')))
}
async function probes() {
  const pick = async (current, next) => {
    await press('Escape')
    await page.getByRole('button', { name: '画質 ' + current }).click()
    await page.getByRole('button', { name: '続ける' }).click()
    const { ratio, label } = await page.evaluate(() => walk.tune())
    assert.ok(label.endsWith(next))
    return ratio
  }
  const high = await pick('自動', '画質優先')
  const low = await pick('画質優先', '軽量')
  assert.ok(low < high)
  for (const name of ['dry', 'wet']) {
    if (name === 'wet') {
      await press('y')
      await step(3.9)
      await pick('軽量', '自動')
    }
    for (let i = 0; i < 8; i++) {
      await step(0.083)
      await page.evaluate(() => walk.capture())
      assert.equal(await page.evaluate(() => walk.errors()), 0)
    }
    await snap('probe-' + name)
  }
}
async function showers() {
  await press('Escape')
  assert.ok(await page.isVisible('#panel'))
  await page.getByRole('button', { name: '空模様 晴れ' }).click()
  await page.getByRole('button', { name: '続ける' }).click()
  await step(4)
  assert.equal(p.weather.rain, 1)
  assert.equal(p.weather.wet, 1)
  await snap('shower')
  await press('v')
  await hold('ArrowUp', 0.108)
  await snap('rain-lane')
  await press('v')
  await toward(85, 67)
  await toward(91, 73)
  await turn(2.11)
  await snap('rain-front')
  await toward(85.45, 79.01)
  await step(0.6)
  assert.ok(p.inside)
  await turn(2.11 + Math.PI)
  await snap('shelter')
  await toward(90.12, 75.99)
  assert.ok(!p.inside)
  await press('y')
  await step(4)
  assert.equal(p.weather.rain, 0)
  assert.equal(p.weather.wet, 1)
  await turn(-3.09)
  await snap('after')
  await press('y')
  await step(4)
  assert.equal(p.weather.wet, 0)
  await snap('dry')
}
async function festival() {
  await page.evaluate(() => walk.holdAtFestival())
  await state()
  await step(2.06)
  await snap('ending')
  await step(2.89)
  await snap('family')
  await press('v')
  await turn(0.42)
  await hold('ArrowDown', 0.157)
  await press('=')
  await snap('at-stalls')
}
// Optional real game captures. The simulation advances by one fixed interval
// per picture even on a software GPU. No interpolated frames or camera rails.
async function film() {
  assert.ok(folder, 'Set SHOTS to a folder for film frames')
  const fps = Number(process.env.FPS || 24)
  const part = process.env.PART
  const selected = (n) => !part || part.split(',').includes(n)
  const render = async (name, seconds, drag) => {
    const count = Math.round(seconds * fps)
    for (let i = 0; i < count; i++) {
      if (drag) await drag(i / Math.max(1, count - 1))
      const path =
        folder + '/' + name + '-' + String(i).padStart(4, '0') + '.jpg'
      if (existsSync(path)) {
        await step(1 / fps)
        continue
      }
      const jpeg = await page.evaluate((delta) => walk.film(delta), 1 / fps)
      writeFileSync(path, Buffer.from(jpeg.split(',')[1], 'base64'))
      if (i % 8 === 0) console.log(name, i, count, new Date().toISOString())
    }
    await state()
  }
  const frame = async (item) => {
    await follow(item.x, item.z, item.id, 155)
    await toward(item.x, item.z)
    await turn(item.yaw)
    await press('v')
    const tilt = item.pitch - p.pitch
    if (Math.abs(tilt) > 0.001)
      await hold(tilt > 0 ? 'ArrowDown' : 'ArrowUp', Math.abs(tilt))
    for (let i = 0; i < item.zoom; i++) await press('=')
  }
  if (part === 'river') {
    p = await page.evaluate(
      (a) => walk.viewpoint(...a),
      [25.47, 52.39, 671, -1.07, 0.417, 1],
    )
    await step(0.32)
    await render('river', 5.6)
  }
  if (part === 'footsteps') {
    await page.keyboard.press('Shift')
    await page.waitForFunction(() => window.audioReady)
    for (const [name, x, z, down, time] of [
      ['grass', -263, -323, 0.551, 851],
      ['water', 58.87, -48.21, 0.465, 487],
    ]) {
      p = await page.evaluate(
        (a) => walk.onFoot(...a),
        [x, z, -0.43, down, time],
      )
      await step(0.63)
      await page.evaluate(() => {
        window.steps = []
      })
      const start = p.time
      await page.keyboard.down('w')
      await render(name, 3.8)
      await page.keyboard.up('w')
      const steps = await page.evaluate(() => window.steps)
      assert.ok(
        steps.length >= 7 && steps.every((s) => s.kind === name && s.gain > 0),
      )
      writeFileSync(
        folder + '/' + name + '.json',
        JSON.stringify({ start, steps }),
      )
    }
  }
  if (selected('walk')) {
    await follow(105.53, 170.3, 'street', 175)
    await toward(105.53, 170.3)
    await turn(-Math.PI - 0.376)
    await hold('ArrowUp', 0.065)
    await page.keyboard.down('w')
    await step(0.14)
    await render('walk', 3)
    await page.keyboard.up('w')
  }
  for (const name of ['bell', 'brook', 'field', 'ridge']) {
    if (!selected(name)) continue
    const item = scenes.find((i) => i.id === name)
    if (name === 'field') {
      await frame({ ...item, yaw: -1.984, pitch: 0.621 })
      await page.evaluate(() => walk.sunAt(487))
      await step(0.64)
    } else await frame(item)
    if (name === 'ridge') await page.evaluate(() => walk.sunAt(1016))
    await render(name, name === 'field' ? 1.75 : 2)
    await press('v')
  }
  if (selected('fireworks')) {
    await page.evaluate(() => walk.holdAtFestival())
    await step(1.22)
    await render('fireworks', 3)
  }
  if (selected('lookout')) {
    p = await page.evaluate(
      (args) => walk.viewpoint(...args),
      [
        lookout.x,
        lookout.z,
        376,
        lookout.yaw - 0.028,
        lookout.pitch + 0.042,
        lookout.zoom,
      ],
    )
    await page.mouse.move(width / 2, height / 2)
    await page.mouse.down()
    await render('lookout', 1.75, async (progress) => {
      const ease = progress * progress * (3 - 2 * progress)
      await page.mouse.move(width / 2 - 31 * ease, height / 2 - 50 * ease)
    })
    await page.mouse.up()
    await press('v')
  }
}
async function details() {
  await toward(88.4, 64.1)
  await snap('parked')
  await toward(84.7, 61)
  await toward(85.8, 69.4)
  await snap('potter')
  await toward(84.7, 61)
  await toward(88, 56)
  await snap('vending')
  await toward(84.7, 61)
  await toward(81.7, 65)
  await turn(-1)
  await snap('wall-back')
  await toward(83.2, 65)
  await turn(-1)
  await snap('wall-turn')
}
try {
  await page.goto(server.resolvedUrls.local[0], { waitUntil: 'networkidle' })
  if (errors.length) throw Error(errors[0])
  await page.waitForFunction(() => Boolean(window.walk))
  await state()
  await snap('start', process.argv[2] !== 'postcards')
  await {
    story,
    tour,
    errands,
    paddies,
    distance: distantRice,
    lookout: panoramaWalk,
    details,
    probes,
    maps,
    landmarks,
    pilgrimage: waypoints,
    farms: () => waypoints(true),
    riverside: () => waypoints('water'),
    film,
    slope,
    workshop,
    showers,
    festival,
    photos,
    ridge,
    sun,
    postcards,
    album: albumWalk,
    cycle,
    trail,
    motions,
    boarding,
    shop,
    scale,
    budget,
    reactions,
    vehicle,
    horn: vehicle,
    entrances,
    grass,
  }[process.argv[2] || 'story']()
  console.log('Walked', Math.round(distance), 'm')
  assert.deepEqual(errors, [])
} finally {
  if (folder)
    writeFileSync(
      folder + '/' + (process.argv[2] || 'story') + '.json',
      JSON.stringify(trace, null, 2),
    )
  await browser.close()
  await server.close()
}
