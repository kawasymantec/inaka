import {T,scene,pi,rand,pick,mesh,group,place,ball,box,cyl,line,sign,shadow,bake,photo,ground,texture} from './engine.js'
export const blocks=[], bells=[], lights=[], smoke=[],houses=[],breakables=[]
const dark=0x3a281e,gray=0x6b6964,blue=0x163568,white=0xfffae7
export const roads=[-34,0,34],cross=[-57,-14,36]
function block(x,z,w,d,house=false){
 const b={x,z,w:w/2,d:d/2};blocks.push(b);if(house)houses.push(b);return b
}
export function collides(x,z,r=.3,cam=false){
 if(!cam&&(Math.abs(x)>54-r||z< -70+r||z>49-r||Math.abs(z-6)<5+r&&roads.every(k=>Math.abs(k-x)>3.25-r)))return true
 return (cam?houses:blocks).some(b=>Math.abs(x-b.x)<b.w+r&&Math.abs(z-b.z)<b.d+r)
}
function floor(x,z,w,d,mat,y=0){
 let o=mesh(scene,new T.PlaneGeometry(w,d*Math.hypot(1,.055)),mat,x,ground(z)+y,z)
 o.rotation.x=-pi/2+Math.atan(.055);o.castShadow=false;return o
}
let grass=texture(512,512,a=>{
 a.fillStyle='#808743';a.fillRect(0,0,512,512)
 for(let i=0;i<35000;i++){a.fillStyle=pick(['#49331948','#f4f68048','#2b461649']);a.fillRect(rand()*512,rand()*512,rand()*3,rand()*6)}
})
grass.wrapS=grass.wrapT=T.RepeatWrapping;grass.repeat.set(30,30)
const lawn=new T.MeshLambertMaterial({map:grass})
floor(0,-55,205,112,lawn,-.035);floor(0,65,205,104,lawn,-.035)
const stone=photo('m0',1,20,0xd9d7d4),side=photo('m0',1,23,0xa69d91)
for(let x of roads){
 floor(x,-10,6.4,120,stone)
 for(let s of [-1,1]){
 for(let [z,d] of [[-35,70],[31,38]])floor(x+s*5.7,z,5,d,side,-.015)
 floor(x+s*3.12,-10,.18,120,0x635e56,.009)
 }
}
for(let z of cross)floor(0,z,110,6,photo('m0',18,1,0xcecece),.013)
export const river=floor(0,6,180,14,new T.MeshPhongMaterial({color:0x389695,shininess:75}),-1.18)
const bank=group(scene)
for(let i=0;i<650;i++){
 let x=rand()*140-70,z=rand()*10+1
 if(i<210)ball(bank,pick([0x625849,0x565551,0x726e62]),x,-1.6,z,rand()*.7,.45,rand()*.5)
 else box(bank,pick([0xbbe6d9,0x65baba]),x,ground(z)-1.15,z,rand()*1.2,.009,.05)
}
for(let z of [.6,11.4])box(bank,photo('m0',24,1,0x837d76),0,ground(z)-.79,z,148,1.6,1.1)
bake(bank)
function vase(p,x,y,z,s){
 let g=group(p,x,y,z);g.scale.setScalar(s)
 cyl(g,white,0,.34,0,.32,.48,.19);ball(g,white,0,.54,0,.34,.27,.34,true)
 cyl(g,white,0,.79,0,.18,.19,.135);cyl(g,blue,0,.9,0,.2,.04)
 for(let i of [.18,.22,.65,.7])cyl(g,blue,0,i,0,i>.5?.317-(i-.65)*.44:.225+(i-.18)*.26,.023)
 for(let i=0;i<10;i++){let a=i*pi/5;ball(g,blue,.313*Math.cos(a),.5,.313*Math.sin(a),.047,.091,.047)}
}
for(let x of roads)for(let s of [-1,1]){
 let g=place(x+3.28*s,6);g.rotation.x=Math.atan(.055)
 block(x+3.28*s,6,.32,11)
 box(g,white,0,.4,0,.22,.8,11);box(g,blue,0,.83,0,.31,.09,11)
 for(let i=-5;i<=5;i++){
 box(g,blue,0,.44,i,.24,.42,.42).rotation.x=pi/4;ball(g,white,0,.44,i,.14,.14,.14)
 if(i%5===0){box(g,gray,0,.5,i,.6,1,.6);box(g,white,0,1,i,.64,.1,.64);vase(g,0,1,i,.88)}
 }
 bake(g)
}
const treeM=['maple','sugi'].map((k,i)=>{
 let mat=photo(k,1,1,i?0xcddaca:0xd4d5bb);mat.side=T.DoubleSide;mat.alphaTest=.47;return mat
})
let plane=new T.PlaneGeometry()
function tree(x,z,h=8,type=0){
 let g=place(x,z)
 for(let r of [0,pi/2]){
 let o=mesh(g,plane,treeM[type],0,h*.46,0,h*(type?.88:1.16),h,1);o.rotation.y=r+Math.sin(x)*.6
 }
 if(!type){cyl(g,0x493522,0,h*.14,0,h*.013,h*.31,h*.022);shadow(g,h*.8,h*.62)}
}
for(let i=0;i<86;i++){
 let a=i*2*pi/86;tree(83*Math.sin(a),-10+88*Math.cos(a),12+rand()*18,1)
}
for(let s of [-1,1])for(let i=-65;i<=48;i+=8)tree(s*(53+rand()*5),i,9+rand()*8,i%3?1:0)
for(let x of [-45,-22,-11,12,22,44]){
 for(let z of [-65,-50,-24,-4,16,31,43])tree(x+rand()*4,z,6+rand()*7,rand()<.32?1:0)
}
const roof=photo('m1',3,1),wood=photo('m2',2,1),brick=photo('m3',1,6)
const shops=[0,1,2,3].map(i=>photo('shop'+i))
const lamp=new T.MeshLambertMaterial({color:0xf34823,emissive:0xff3700,emissiveIntensity:.21})
lights.push(lamp)
export function chimes(p,n,w,y,z){
 let beam=group(p,0,y,z)
 box(beam,dark,0,0,0,w,.075,.075)
 let start=group(beam)
 for(let i=0;i<n;i++){
 let x=(i-(n-1)/2)*w/n,b=-.22-rand()*.18
 line(start,dark,[x,0,0],[x,b-.45,0],.007)
 ball(start,white,x,b,0,.109,.12,.109)
 cyl(start,blue,x,b-.065,0,.102,.026,.115)
 box(start,pick([0xf35832,0xffedd1,0x3d9db2,0xf8ae38,0x315496]),x,b-.56,0,.105,.35,.014).rotation.y=rand()-.5
 }
 bake(start);bells.push(start)
}
function flowers(p,x,z){
 let a=group(p,x,0,z)
 cyl(a,0x964933,0,.185,0,.31,.36,.21);cyl(a,0xb36236,0,.35,0,.335,.078)
 let col=pick([0xcacaff,0x8ea1e6,0xda5e8b,0xefeef5,0xab89da])
 for(let i=0;i<22;i++){
 let b=rand()*pi*2,r=rand()*.43
 ball(a,pick([0x43732c,0x698833,0x295028]),Math.cos(b)*r,.49+rand()*.27,Math.sin(b)*r,.17,.15,.17)
 if(i%2)ball(a,col,Math.cos(b)*r,.75+rand()*.16,Math.sin(b)*r,.096)
 }
}
let count=0
function house(x,z,s,w,d=7){
 let g=place(x+s*(5.9+d/2),z,-s*pi/2)
 block(g.position.x,z,d,w,true)
 let h=pick([3.55,5.15,5.55]),f=d/2,idx=count++%4
 box(g,wood,0,h/2-.28,0,w,h+.64,d)
 box(g,gray,0,.03,f,w,.56,.82)
 mesh(g,plane,shops[idx],0,1.64,f+.018,w,2.74,1)
 for(let i of [-1,1]){
 box(g,dark,i*(w/2-.09),1.52,f+.08,.18,3.1,.2)
 if(h>4){
 box(g,0xe2dac2,0,4,f+.03,w,2.1,.07)
 box(g,0x273036,i*w*.24,4.09,f+.1,w*.35,1.35,.09)
 for(let j=-5;j<=5;j++)box(g,dark,i*w*.24+w*j*.034,4.09,f+.18,.056,1.45,.08)
 }
 let r=group(g,0,h+.82,i*(f+.58)/2);r.rotation.x=i*.38
 box(r,roof,0,0,0,w+.94,.19,(f+.75)/Math.cos(.38))
 line(r,0x414047,[-w/2-.49,0,i*(f+.73)*.54],[w/2+.49,0,i*(f+.73)*.54],.1)
 }
 box(g,0x3c3d43,0,h+1.68,0,w+1.3,.24,.26)
 box(g,dark,0,2.96,f+.12,w,.2,.38)
 box(g,roof,0,3.09,f+.57,w+.55,.16,1.46).rotation.x=.21
 if(count%3!==0){
 let a=group(g,-w*.33,2.26,f+1.02,pi/2)
 box(a,dark,0,0,0,.68,2.05,.098)
 for(let j of [-1,1])sign(group(a,0,0,0,j<0?pi:0),['鍋島焼','秘窯の里','伊万里焼','陶芸工房'][idx],0,0,.052,.61,1.98,'#efe3c1','#31231b')
 }
 let l=group(g,w*.34,2.42,f+.84)
 cyl(l,dark,0,0,0,.15,.86);ball(l,lamp,0,0,0,.295,.389,.295,true)
 for(let j=-3;j<=3;j++)cyl(l,0x942f19,0,j*.085,0,.29*Math.sqrt(1-(j*.22)**2),.009)
 if(count%2){box(g,0x633820,0,.56,f+.75,2.4,.12,.62);for(let j of [-1,1])box(g,dark,j,.28,f+.75,.13,.58,.48)
 for(let j=-2;j<=2;j++)vase(g,j*.46,.62,f+.75,.37+rand()*.32)}
 for(let j=0;j<3;j++)flowers(g,w/2-.41-j*.64,f+.75)
 if(count%3===1||count===2){
 let H=10+rand()*5
 box(g,brick,w*.3,H/2,-1,1.25,H,1.25)
 for(let k=0;k<4;k++)box(g,0x613c2b,w*.3,H-k*2.4,-1,1.35,.12,1.35)
 smoke.push(g.localToWorld(new T.Vector3(w*.3,H,-1)))
 }
 bake(g);chimes(g,7,w*.47,2.97,f+1.13)
}
for(let s of [-1,1]){
 for(let z of [20,29,-6,-24,-35,-47])house(0,z,s,z===20||z===29?8.8:9.9)
 for(let z of [22,-6,-23,-44])house(34*s,z,s,10)
 for(let z of [27,-31,-47])house(34*s,z,-s,10)
}
for(let s of [-1,1])for(let z of [15,32,-2,-21,-40,-54]){
 let g=place(s*4.83,z,-s*.56)
 cyl(g,0x4e4235,0,1.85,0,.031,3.7)
 box(g,dark,.41,3.56,0,.91,.034,.05)
 sign(g,'風鈴まつり',.41,2.33,0,.78,2.45,s===1?'#a93521':'#163669')
 flowers(g,-.2,0);bake(g)
}
const poles=group(scene)
for(let x of [-5.31,30,-38]){
 for(let z=-60;z<=40;z+=20){
 let g=group(poles,x,ground(z),z)
 cyl(g,0x827c72,0,4.3,0,.084,9,.125)
 box(g,0x353334,0,8.17,0,2.36,.09,.09)
 cyl(g,0x555452,.41,7,0,.25,.78)
 for(let k=-1;k<=1;k++){
 cyl(g,white,k,8.35,0,.076,.27)
 if(z<40)for(let j=0;j<8;j++){
 let point=a=>[k,8.48-a*.1375-Math.sin(a*pi/8)*.61,a*2.5]
 line(g,0x1d2323,point(j),point(j+1),.018,4)
 }}
 block(x,z,.3,.3)
 }
}
bake(poles)
export const wheel=place(39,4)
wheel.position.y+=1.66
for(let k=0;k<24;k++){
 let a=group(wheel);a.rotation.x=k*pi/12
 box(a,0x784629,0,2.36,0,1.5,.14,.71)
 if(k%2===0)box(a,dark,0,1.14,0,.22,2.34,.17)
 for(let s of [-1,1])box(a,dark,s*.65,2.1,0,.12,.22,.6)
}
bake(wheel)
const mill=place(43,-2)
box(mill,wood,0,1.5,0,6,3.6,5);box(mill,roof,0,3.34,0,7,.27,6);block(43,-2,6,5,true);bake(mill)
const kiln=place(-23,-61)
for(let i=0;i<5;i++){
 ball(kiln,brick,0,i*.62,-i*2,3.1,2.35,1.98,true)
 ball(kiln,0x221912,0,i*.62,-i*2+1,.98,1.62,1)
}
box(kiln,brick,0,4.2,-8,1.55,8,1.55);block(-23,-65,6,11,true);bake(kiln)
export const festival=place(0,-61)
for(let s of [-1,1]){
 box(festival,0xa23519,4*s,2.26,0,.34,4.52,.34)
 for(let i=0;i<4;i++)ball(festival,lamp,s*(1+i*.81),3.59,0,.27,.39,.27,true)
}
box(festival,dark,0,4.34,0,10,.29,.35)
box(festival,0xad3723,0,3.17,0,8,.18,.22)
sign(festival,'大川内山　風鈴まつり',0,4.39,.21,4.6,.91,'#193d55','#fff4d4',false)
bake(festival);chimes(festival,14,7.7,3.17,0)
for(let x of [-25,22,45,-45]){
 let g=place(x,41)
 for(let i=-3;i<=3;i++)for(let j=0;j<4;j++)ball(g,pick([0x7a9a36,0x92aa41,0x618032]),i*1.4,.46,j*1.8,.97,.71,.96)
 bake(g)
}
for(let [x,z] of [[-3.6,14],[3.78,-5],[-2,-28],[2,-45],[30,23],[-30,-17],[-36,32],[13,36],[-13,-14],[19,-55],[33,-33]]){
 for(let i=0;i<4;i++){
 let can=i>1,g=place(x+i%2*.58,z+(can?.52:0),rand()*.23)
 if(can){
 cyl(g,i===2?0xdf2821:blue,0,.184,0,.12,.36);cyl(g,0xdbdcda,0,.36,0,.119,.035)
 cyl(g,white,0,.15,0,.124,.08)
 }else{
 box(g,0xb67639,0,.29,0,.55,.58,.55)
 for(let s of [-1,1]){box(g,0xe5a75c,0,.3,s*.28,.071,.68,.034).rotation.z=.77;box(g,0xd8a05f,0,.3+s*.234,0,.59,.07,.59)}
 }
 bake(g);breakables.push({g,x:g.position.x,z:g.position.z,can})
 }
}
