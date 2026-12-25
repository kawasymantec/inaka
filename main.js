import {T,renderer,scene,camera,ambient,sun,sky,panorama,pi,ground,group,place,ball,box,cyl,shadow,bake} from './engine.js'
import {houses,roads,cross,collides,lights,bells,breakables,wheel,smoke} from './world.js'
import {person,truck} from './people.js'
const $=id=>document.getElementById(id)
const hero=person(0,23),car=truck(),local=person(2.46,15.7,0x827057,'man')
local.g.rotation.y=2.65
import {drawMap} from './map.js'
import * as audio from './sound.js'
const {sin,cos,min,max,hypot,abs,round}=Math
const clamp=(v,a,b)=>max(a,min(v,b)),angle=x=>Math.atan2(sin(x),cos(x))
const player=hero.g.position,vec=new T.Vector3(),canvas=renderer.domElement
const saveKey='inaka-summer-v1'
let save={step:0,money:3000,minute:570,extras:[],visited:0}
try{Object.assign(save,JSON.parse(localStorage.getItem(saveKey)))}catch{}
function persist(){
 try{localStorage.setItem(saveKey,JSON.stringify(save))}catch{}
}
const widow=person(31,-1,0x984443),kid=person(-3,-15,0x338991,'kid'),potter=person(-23,-55,0x414d66,'man'),girl=person(2.4,-59,0xe35843)
kid.g.scale.setScalar(.79);widow.g.rotation.y=1.1;potter.g.rotation.y=pi;girl.g.rotation.y=pi
const police=person(0,35,0x4174a4,'cop');police.g.visible=false
const people=[local,widow,kid,potter,girl],walkers=[]
for(let [x,z,range,c] of [[-2.6,-27,12,0xb44e44],[2.5,-40,11,0x345789],[-32,23,8,0xe6aa32],[36,-34,16,0x657a43],[-36,-35,18,0x78988f],[32,27,9,0x924467]]){
 let actor=person(x,z,c,'man');walkers.push({actor,z,range});people.push(actor)
}
function cat(x,z){
 let a=place(x,z,2.19)
 shadow(a,.98,.55)
 ball(a,0xffefd2,0,.27,0,.21,.19,.346,true)
 ball(a,0xc47b36,0,.38,.08,.188,.114,.199)
 ball(a,0xffedc7,0,.434,-.27,.19,.18,.162,true)
 for(let s of [-1,1]){
 cyl(a,s===1?0x292729:0xc17837,.12*s,.591,-.27,0,.18,.085,5)
 ball(a,0x211f1c,.076*s,.454,-.41,.021)
 for(let k of [-1,1])cyl(a,0xfff4db,.101*s,.13,.19*k,.059,.26)
 }
 cyl(a,0xc33a1e,0,.316,-.231,.153,.061)
 bake(a);let tail=group(a,0,.3,.21);cyl(tail,0xa35626,0,.211,0,.038,.45,.049);return {a,tail}
}
const tama=cat(-31,-38)
const steps=[
 [local.g, '風鈴まつりの支度','窯元の源さんに話しかける','源さん','ハルさん、今年も世話になるねえ。水車小屋のフミさんが、子どもらの願いごとば短冊にしよると。軽トラで受け取りに行ってくれんね？','任せときんしゃい',0],
 [widow.g,'川風にのせて','水車小屋で短冊を受け取る','フミさん','短冊はここにあるよ。……あら、１枚足りん。さっき黄色い紙をくわえたタマが橋ば渡っていったとよ。あの子の飼い主、湊くんなら窯元通りにおるよ。','湊くんを探す',300],
 [kid.g,'夏休みの迷子','窯元通りの湊くんに聞く','湊くん','タマ、風でひらひらするもんが好きやけん。西の窯元の裏で鈴の音がしたよ。ばあちゃん、この煮干し使って！','煮干しをもらう',0],
 [tama.a,'猫と黄色い短冊','西の路地でタマを見つける','三毛猫のタマ','にゃあ。　煮干しと引き換えに、しわくちゃの短冊が落ちた。「じいちゃんと、もういちど風鈴をつくれますように」……登り窯の清さん、これを見たら何て言うかね。','短冊を拾う',200],
 [potter.g,'もう一度、ふたりで','登り窯の清さんに届ける','清さん','湊がそんなことを……。手が震えるけん、今年で窯を閉めようと思っとった。絵付けをあの子に頼む手もあるか。ハルさん、この風鈴に短冊ば結んでくれんね。','風鈴を預かる',700],
 [girl.g,'夕暮れの風鈴まつり','広場で最後の風鈴を飾る','祭り当番の千夏','これで十四個、ぜんぶ揃った！　ほら、清さんと湊くんが並んで歩いてきたよ。ハルばあちゃん、来年もこの音、一緒に聴こうね。','夕暮れまで祭りを楽しむ',1500]
]
const side=[
 [-32,24,'回覧板の行方','公民館の回覧板がベンチに置きっぱなし。隣組のポストへ入れておこう。','回覧板を回す',250],
 [22,39,'梨のおすそ分け','袋いっぱいの伊万里梨。傷のある分は今夜のコンポートにするけん、選り分けてくれんね？','梨を選り分ける',400],
 [34,-55,'夏の草刈り','道ばたの草が伸びて、通学路のカーブミラーが見えん。日が落ちる前に、ひと仕事しよう。','鎌で草を刈る',600]
].map(([x,z,title,body,action,reward])=>{
 let npc=person(x,z,0x656d46,'man');people.push(npc);npc.g.rotation.y=pi
 return {x,z,title,body,action,reward,npc}
})
let driving=false,yaw=0,pitch=.111,phase=0,speed=0,lift=0,vertical=0,t=0,heat=0,chase=0,thrown=0,action=null,mode='',toastTimer,joystick=[0,0],stickId=null,drag=null,lookTime=0,fireworks=0
const keys=new Set(),particles=[],goal=()=>steps[save.step]?.[0].position,extras=()=>side.filter(e=>!save.extras.includes(e.title))
const pos=()=>driving?car.position:player,dist=(a,b=pos())=>hypot(a.x-b.x,a.z-b.z)
function notify(s,d=2800){$('toast').textContent=s;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',d)}
function hud(){
 let step=steps[save.step]
 $('quest').textContent=step?.[1]||'風鈴まつりの夜'
 $('goal').textContent=step?.[2]||('里の頼まれごと　'+save.extras.length+' / 3　・　自由散策')
 $('money').textContent=save.money.toLocaleString('ja-JP')
 $('wanted').textContent=heat?'★'.repeat(heat)+'☆'.repeat(3-heat):''
 $('keys').innerHTML=(driving?[['W S','前進・後退'],['A D','ハンドル'],['Space','ブレーキ'],['F','降りる'],['M','地図']]:[['W A S D','移動'],['Shift','走る'],['F','乗車'],['Q','投石'],['M','地図']]).map(([k,a])=>'<span><kbd>'+k+'</kbd>'+a+'</span>').join('')
 $('run').textContent=driving?'加速':'走る';$('jump').textContent=driving?'制動':'跳ぶ';$('attack').textContent=driving?'警笛':'投石'
}
function release(){
 keys.clear();drag=null;stickId=null;joystick=[0,0];$('stick').firstElementChild.style.transform=''
}
function close(){mode='';$('overlay').hidden=true;release()}
function panel(name,title,body,actions){
 release();audio.rev(-1);mode=name;$('overlay').hidden=false
 const p=$('panel');p.className=name;p.innerHTML='<h2>'+title+'</h2>'+body
 actions.forEach(([label,fn],i)=>{
 let b=document.createElement('button');b.textContent=label;b.onclick=fn;if(!i)b.className='primary';p.append(b)
 })
 p.scrollTop=0
}
function complete(){
 let step=steps[save.step++];save.money+=step[6];save.minute=Math.min(1090,save.minute+58)
 if(!goal()){save.minute=1115;fireworks=13}
 close();hud();persist();audio.chime()
 notify((goal()?'次の目的地を地図に記しました':'物語完結　「ばあちゃんの夏休み」')+(step[6]?'　＋¥'+step[6]:''),3600)
}
function talk(){
 const step=steps[save.step]
 panel('dialogue',step[3],'<p>'+step[4]+'</p>',[[step[5],complete],['あとで',close]])
}
function help(e){
 panel('dialogue',e.title,'<p>'+e.body+'</p>',[[e.action,()=>{
 save.extras.push(e.title);save.money+=e.reward;persist();hud();close();audio.chime();notify('お礼をもらった　＋¥'+e.reward)
 }],['またあとで',close]])
}
function mapState(){return {p:pos(),yaw,goal:goal(),car:car.position,cop:heat?police.g.position:null,driving,extras:extras()}}
function openMap(){
 if(mode==='map')return close()
 panel('map','大川内山　散策図','<canvas id="atlas" width="720" height="720"></canvas><div>▲ 現在地　<span style="color:#ffd165">◆ 物語</span>　<span style="color:#8df5fb">？ 頼まれごと</span>　▰ 軽トラ</div><p>'+$('goal').textContent+(goal()?'　約 '+round(dist(goal()))+' m':'')+'</p>',[['里に戻る',close],['メニュー',menu]])
 drawMap(mapState(),$('atlas'))
}
function resetCar(){
 if(heat)return notify('追跡中は移動できません')
 driving=false;speed=0;yaw=0;pitch=.111;hero.g.visible=true;hero.g.rotation.y=0;player.set(0,ground(23),23);car.position.set(-2.68,ground(18.9),18.9);car.rotation.y=0;close();hud()
}
function menu(){
 panel('menu','ばあちゃんの夏休み','<p>佐賀県 伊万里市・大川内山　／　八月の風鈴まつり<br>物語 '+save.step+' / 6　　頼まれごと '+save.extras.length+' / 3　　自動保存</p><p>WASD で移動、ドラッグか矢印キーで見回す。Shift で走り、Space でジャンプ。E で話す・調べる。F で軽トラに乗り降り。運転中は Space でブレーキ。<br>Q で正面に投石。木箱や空き缶を壊すと駐在さんに追われます。捕まると修理代がかかります。<br>スマホでは左スティックで移動、画面をスワイプして視点を操作します。</p>',[['続ける',close],['里の地図',openMap],['出発地点に戻る',resetCar],['時間を進める',()=>{
 if(heat)return notify('追跡中は休めません')
 save.minute=save.minute<900?1040:save.minute<1100?1140:570;persist();close()
 }],['最初から',()=>panel('menu','最初から遊びますか？','<p>保存した物語と所持金をリセットします。</p>',[['やめる',menu],['初期化する',()=>{try{localStorage.removeItem(saveKey)}catch{}location.reload()}]])]])
}
$('pause').onclick=menu;$('task').onclick=$('mapButton').onclick=openMap
$('sound').onclick=()=>{audio.toggle();$('waves').setAttribute('d',audio.muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14');if(!audio.muted)audio.chime()}
function ride(){
 if(driving){
 let c=car.position
 for(let off of [1.62,-1.62,2.15,-2.15]){
 let x=c.x+cos(car.rotation.y)*off,z=c.z-sin(car.rotation.y)*off
 if(collides(x,z))continue
 player.set(x,ground(z),z);hero.g.visible=true;driving=false;speed=0;hero.g.rotation.y=car.rotation.y;hud();return
 }
 notify('少し広いところに停めよう')
 }else if(dist(car.position)<3.45){
 driving=true;speed=lift=vertical=0;hero.g.visible=false;yaw=car.rotation.y;lookTime=0;hud();audio.tone(93,.34,.23,47)
 }else notify('軽トラまで '+Math.ceil(dist(car.position))+' m　・　地図の車マークへ')
}
function interact(){
 action=null;let label='',k='E'
 if(!driving&&goal()&&dist(goal())<2.95){label=save.step===3?'タマに煮干しをあげる':steps[save.step][3]+'と話す';action=talk}
 let extra=extras().find(e=>dist(e)<2.7)
 if(!action&&extra&&!driving){label=extra.title;action=()=>help(extra)}
 if(!action&&(driving||dist(car.position)<3.45)){k='F';label=driving?'軽トラを降りる':'軽トラに乗る';action=ride}
 if(!action&&!goal()&&dist(girl.g.position)<3){label='打ち上げ花火を見る';action=()=>{fireworks=11;save.minute=1120;persist()}}
 if(heat&&action!==ride){label='';action=null}
 if($('action').dataset.label!==label){
 $('action').dataset.label=label;$('action').innerHTML=label&&!driving?'<kbd>'+k+'</kbd>'+label:''
 $('use').textContent=action===ride?(driving?'降りる':'乗る'):action?'調べる':'地図'
 }
}
function use(){if(action)action();else openMap()}
$('use').onclick=$('action').onclick=use
function alertCop(n){
 if(!heat){
 let p=pos(),c=police.g.position
 let best=Infinity
 for(let i=0;i<28;i++){
 let x=p.x+sin(i)*12,z=p.z+cos(i)*12
 let score=abs(sin(i)-sin(yaw))+.2*abs(cos(i)-cos(yaw))
 if(!collides(x,z)&&score<best){best=score;c.set(x,ground(z),z)}
 }
 police.g.visible=true
 }
 heat=min(3,heat+n);chase=10+heat*5;hud();audio.tone(590,.45,.19,980);notify('駐在さんが追跡中！　距離を取って逃げよう')
}
function clearHeat(caught){
 if(caught){
 let fine=min(save.money,heat*300);save.money-=fine;persist();speed=0
 notify('駐在さんに捕まった！　修理代 −¥'+fine,3400)
 }else notify('駐在さんをまいた！')
 police.g.visible=false;heat=0;hud()
}
function move(p,x,z,r){
 let moved=false
 if(!collides(p.x+x,p.z,r)){p.x+=x;moved=true}
 if(!collides(p.x,p.z+z,r)){p.z+=z;moved=true}
 p.y=ground(p.z);return moved
}
let route=[],lastPath=-1
// Shortest walking route around houses and across the three bridges.
function path(from,to){
 let q=[[round(from.x),round(from.z),null]],seen=new Set()
 for(let i=0;i<q.length&&i<13000;i++){
 let node=q[i],[x,z]=node
 if(hypot(x-to.x,z-to.z)<1.3){
 let result=[];for(let n=node;n[2];n=n[2])result.unshift({x:n[0],z:n[1]})
 return result
 }
 for(let [a,b] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]]){
 let key=a*256+b;if(seen.has(key))continue;seen.add(key)
 if(!collides(a,b,.23))q.push([a,b,node])
 }
 }
 return []
}
function pursue(dt){
 if(!heat)return
 let p=pos(),c=police.g.position,d=dist(c)
 if(d<(driving?2.15:1.26)&&abs(speed)<4)return clearHeat(true)
 if((chase-=dt)<=0||d>43)return clearHeat(false)
 let target=p
 for(let i=1;i<d;i+=.63)if(collides(c.x+(p.x-c.x)*i/d,c.z+(p.z-c.z)*i/d,.24)){
 if(t-lastPath>.6){route=path(c,p);lastPath=t}
 while(route.length&&dist(route[0],c)<.38)route.shift()
 target=route[0]||p;break
 }
 let a=Math.atan2(c.x-target.x,c.z-target.z),v=dt*(3.1+heat*.41)
 move(c,-sin(a)*v,-cos(a)*v,.21);police.g.rotation.y=a;police.animate(t,1,t*12)
}
function particle(x,y,z,col,r,vx,vy,vz,life,kind='chip'){
 let o=ball(scene,col,x,y,z,r);particles.push({o,vx,vy,vz,life,kind})
 if(kind==='spark'){o.material=new T.MeshBasicMaterial({color:col});o.castShadow=false}
}
function smash(b){
 b.g.visible=false;b.back=t+48
 for(let i=0;i<11;i++)particle(b.x,ground(b.z)+.3,b.z,b.can?0xc5c6c2:0xb77a45,.04+Math.random()*.085,Math.random()*6-3,Math.random()*5,Math.random()*6-3,1.3)
 audio.hit(1450,.3,.7);if(b.can)audio.tone(1020,.48,.21,300)
}
function throwRock(){
 if(driving){audio.tone(390,.49,.32);audio.tone(316,.48,.22);return}
 if(thrown>0)return
 thrown=.54;hero.g.rotation.y=yaw
 let p=player,a=yaw,d=8,best=.24
 for(let b of breakables){
 let offset=abs(angle(Math.atan2(p.x-b.x,p.z-b.z)-yaw)),r=dist(b)
 if(b.g.visible&&r<12&&offset<best){d=r;best=offset;a=Math.atan2(p.x-b.x,p.z-b.z)}
 }
 let flight=clamp(d/13,.18,.9)
 particle(p.x,p.y+1.31,p.z,0x555057,.093,-sin(a)*d/flight,5*flight+(.055*cos(a)*d-1.05)/flight,-cos(a)*d/flight,1.7,'stone')
 audio.hit(2000,.15,.12)
}
function effects(dt){
 for(let b of breakables)if(!b.g.visible&&b.back<t&&dist(b)>7)b.g.visible=true
 let damage=0
 if(driving&&abs(speed)>1.1)for(let b of breakables)if(b.g.visible&&dist(b)<1.72){smash(b);damage++}
 for(let i=particles.length-1;i>=0;i--){
 let u=particles[i],p=u.o.position
 p.x+=u.vx*dt;p.y+=u.vy*dt;p.z+=u.vz*dt;u.vy-=dt*(u.kind==='spark'?3:10);u.life-=dt
 if(u.kind==='stone'){
 let b=breakables.find(b=>b.g.visible&&dist(b,p)<.48&&p.y-ground(p.z)<.86)
 if(b){smash(b);damage++;u.life=0}
 else if(collides(p.x,p.z,.06,true))u.life=0
 }
 if(u.life<=0||p.y<ground(p.z)){
 scene.remove(u.o);if(u.kind==='spark')u.o.material.dispose();particles.splice(i,1)
 }
 }
 if(damage)alertCop(damage>2?2:1)
 if(fireworks>0){
 if(Math.floor(fireworks*1.4)!==Math.floor((fireworks-dt)*1.4)){
 let x=Math.random()*28-14,c=[0xff8f45,0xffdf75,0xff6d92,0x7bdfff][Math.floor(Math.random()*4)]
 for(let i=0;i<55;i++){
 let a=2*pi*Math.random(),b=Math.random()*2-1,h=Math.sqrt(1-b*b)*5
 particle(x,14+Math.random(),-84,c,.117,sin(a)*h,5*b,cos(a)*h,1.3+Math.random()*.34,'spark')
 }
 audio.hit(210,.84,1)
 }
 fireworks-=dt
 }
}
function jump(){if(!driving&&lift===0){vertical=4.73;audio.hit()}}
function input(code){
 if(code==='Escape'){if(mode)close();else menu();return}
 if(code==='KeyM'){openMap();return}
 if(mode){if(mode==='dialogue'&&(code==='KeyE'||code==='Enter'))$('panel').querySelector('button').click();return}
 if(code==='KeyE')use()
 if(code==='KeyF')ride()
 if(code==='Space')jump()
 if(code==='KeyQ')throwRock()
}
addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return
 audio.unlock()
 if(['Space','ArrowDown','ArrowUp','ArrowRight','ArrowLeft'].includes(e.code))e.preventDefault()
 if(!e.repeat){keys.add(e.code);input(e.code)}
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{release();audio.rev(-1)})
addEventListener('pointerdown',audio.unlock,{capture:true})
canvas.onpointerdown=e=>{drag=e.pointerId;canvas.setPointerCapture(drag)}
canvas.onpointermove=e=>{
 if(e.pointerId===drag&&!mode){
 yaw-=e.movementX*.005;pitch=clamp(pitch+e.movementY*.004,-.18,.84);lookTime=1.2
 }}
canvas.onlostpointercapture=()=>drag=null
const stick=$('stick')
stick.onpointerdown=e=>{stickId=e.pointerId;stick.setPointerCapture(stickId);stick.onpointermove(e)}
stick.onpointermove=e=>{
 if(stickId!==e.pointerId)return
 let b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,s=max(39,hypot(x,y))
 joystick=[x/s,y/s];stick.firstElementChild.style.transform='translate('+x/s*39+'px,'+y/s*39+'px)'
}
stick.onlostpointercapture=()=>{stickId=null;joystick=[0,0];stick.firstElementChild.style.transform=''}
for(let [id,k] of [['jump','Space'],['run','ShiftLeft'],['attack','KeyQ']]){
 let b=$(id);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(k);input(k)};b.onlostpointercapture=()=>keys.delete(k)
}
const key=k=>keys.has(k)?1:0
function drive(dt,x,z,fast){
 let a=car.rotation.y,p=car.position
 speed=clamp(speed-z*dt*9,-6,fast?17:11)
 if(abs(z)<.1||key('Space'))speed=Math.sign(speed)*max(0,abs(speed)-dt*(key('Space')?27:4))
 a-=x*dt*(1.16+min(abs(speed)*.08,.71))*Math.sign(speed||1);car.rotation.y=a
 let dx=-sin(a)*speed*dt,dz=-cos(a)*speed*dt
 if(collides(p.x+dx,p.z+dz,1.13)){
 if(abs(speed)>3)audio.hit(330,.3,.6)
 speed*=-.23
 }else{p.x+=dx;p.z+=dz}
 p.y=ground(p.z)+.04
 if(lookTime<=0)yaw+=angle(a-yaw)*min(1,dt*5)
 audio.rev(abs(speed));$('speed').textContent=round(abs(speed)*3.6)+' km/h'
}
function update(dt){
 t+=dt;save.minute+=dt*.43;if(save.minute>=1210)save.minute=370
 let x=clamp(key('KeyD')-key('KeyA')+joystick[0],-1,1),z=clamp(key('KeyS')-key('KeyW')+joystick[1],-1,1),fast=key('ShiftLeft')||key('ShiftRight')
 yaw+=(key('ArrowLeft')-key('ArrowRight'))*dt*2.2
 pitch=clamp(pitch+(key('ArrowDown')-key('ArrowUp'))*dt,-.18,.84)
 lookTime-=dt;thrown=max(0,thrown-dt)
 if(driving)drive(dt,x,z,fast)
 else{
 audio.rev(-1);$('speed').textContent=''
 let n=hypot(x,z),v=(fast?6.7:3.14)*dt/max(n,1)
 if(n>.04){
 let dx=(x*cos(yaw)+z*sin(yaw))*v,dz=(-x*sin(yaw)+z*cos(yaw))*v
 move(player,dx,dz,.33)
 let a=Math.atan2(-dx,-dz)
 hero.g.rotation.y+=angle(a-hero.g.rotation.y)*min(1,dt*14)
 let before=phase;phase+=dt*(fast?13:8)*min(1,n)
 if(Math.floor(before/pi)!==Math.floor(phase/pi)&&!lift)audio.hit(640,.112,.19)
 }
 vertical-=dt*12;lift=max(0,lift+vertical*dt);player.y=ground(player.z)+lift
 hero.animate(t,min(1,n)*(fast?1:.73),phase,sin(pi*thrown/.54))
 }
 for(let [i,w] of walkers.entries()){
 let a=t/w.range+i*3
 w.actor.g.position.z=w.z+sin(a)*w.range;w.actor.g.position.y=ground(w.actor.g.position.z)
 w.actor.g.rotation.y=cos(a)>0?pi:0;w.actor.animate(t,.45,t*5)
 }
 for(let a of people.slice(0,5)){
 if(dist(a.g.position)<4)a.g.rotation.y=Math.atan2(a.g.position.x-pos().x,a.g.position.z-pos().z)
 a.animate(t,0,0)
 }
 tama.tail.rotation.x=sin(t*3)*.4;wheel.rotation.x+=dt*.32
 bells.forEach((b,i)=>b.rotation.x=sin(t*2+i)*.24+.19)
 if(Math.floor(t/3.75)!==Math.floor((t-dt)/3.75)&&bells.some(b=>dist(b.getWorldPosition(vec))<10))audio.chime(.56)
 effects(dt);pursue(dt);interact()
}
const day=new T.Color(0xfff0d4),dusk=new T.Color(0xff9874),dayFog=new T.Color(0xc5e1eb),eveFog=new T.Color(0xb5848a)
let previous=-1,night=-1
function lighting(){
 let m=Math.floor(save.minute)
 if(previous===m)return
 previous=m
 $('time').textContent=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
 night=clamp((m-970)/170,0,1)
 sun.intensity=2.59-night*2;sun.color.copy(day).lerp(dusk,night)
 ambient.intensity=1.51-night*.77
 scene.fog.color.copy(dayFog).lerp(eveFog,night)
 panorama.material.color.setRGB(1-night*.37,1-night*.67,1-night*.69)
 lights.forEach(m=>m.emissiveIntensity=.24+night*1.8)
 $('sun').style.color=night>.55?'#f99a6f':'#ffd165'
}
function marker(){
 let target=goal(),m=$('marker')
 m.hidden=!target||dist(target)<2.95||!!mode
 if(m.hidden)return
 vec.copy(target);vec.y+=save.step===3?.91:2.18+sin(t*2.5)*.071;vec.project(camera)
 let x=vec.x,y=vec.y
 if(vec.z>1){x=x>=0?-1:1;y=0}
 m.style.left=clamp(50+x*50,5,95)+'%';m.style.top=clamp(50-y*50,26,82)+'%'
 m.lastElementChild.textContent=Math.ceil(dist(target))+' m'
}
function render(){
 let p=pos(),l=driving?7.1:4.24,h=driving?1.54:1.19
 let dx=sin(yaw)*cos(pitch),dz=cos(yaw)*cos(pitch)
 for(let i=.36;i<=l;i+=.2)if(collides(p.x+dx*i,p.z+dz*i,.18,true)){l=i-.21;break}
 camera.position.set(p.x+dx*l,p.y+h+(sin(pitch)+(driving?.2:.111))*l,p.z+dz*l)
 camera.lookAt(p.x,p.y+h+(driving?.04:.12)*l,p.z)
 if(!driving)hero.g.visible=l>1
 camera.updateMatrixWorld()
 sky.position.copy(camera.position);panorama.position.copy(camera.position);panorama.position.y+=1
 sun.target.position.copy(p);sun.position.copy(p).add(vec.set(-24,46-night*25,23))
 lighting();marker()
 drawMap(mapState())
 $('district').textContent=p.z>11?'鍋島藩窯橋前':p.z>=1?(abs(p.x)<8?'鍋島藩窯橋':'川沿い'):p.z<-51?(p.x<-14?'登り窯':'まつり広場'):p.x>26?'水車通り':p.x<-22?'西の路地':'窯元通り'
 renderer.render(scene,camera)
}
hud();lighting();interact()
let then=performance.now()
renderer.setAnimationLoop(now=>{
 let dt=min(.14,(now-then)/1000);then=now
 if(mode)return
 while(dt>0){let s=min(.025,dt);update(s);dt-=s}
 render();$('loading').hidden=true
})
