import {roads,cross,houses,breakables} from './world.js'
const mini=document.getElementById('mini')
export function drawMap(state,atlas){
 const {p,yaw,goal,car,cop,driving,extras}=state
 let canvas=atlas||mini,a=canvas.getContext('2d'),w=canvas.width,u=atlas?5.2:6.2,r=atlas?0:yaw
 function rect(x,z,b,d,c){
 a.fillStyle=c;a.fillRect(x-b/2,z-d/2,b,d)
 }
 function dot(x,z,r,c){
 a.fillStyle=c;a.beginPath();a.arc(x,z,r,0,7);a.fill()
 }
 function label(str,x,z,size,c='#fff'){
 a.textAlign='center';a.textBaseline='middle';a.font='bold '+size+'px Arial,sans-serif'
 a.lineWidth=.67;a.strokeStyle='#172325';a.strokeText(str,x,z);a.fillStyle=c;a.fillText(str,x,z)
 }
 a.save();a.translate(w/2,w/2);a.scale(u,u);a.rotate(-r);a.translate(atlas?0:-p.x,atlas?10:-p.z)
 rect(0,0,380,380,'#374e40')
 rect(0,-10,110,120,'#71865b')
 for(let j=0;j<230;j++)dot(Math.sin(29*j)*54,Math.cos(135*j)*59-10,1.4+j%4,'#50653748')
 rect(0,6,300,11,'#43859b');rect(0,6,300,8,'#6ab3c6')
 for(let k of roads)rect(k,-10,7,120,'#f4e9cd')
 for(let k of cross)rect(0,k,110,7,'#f4e9cd')
 for(let b of houses){rect(b.x,b.z,b.w*2,b.d*2,'#64594c');rect(b.x,b.z,b.w*2-1,b.d*2-1,'#b7a48d')}
 if(atlas){
 for(let [s,x,z] of [['水車小屋',43,9],['登り窯',-25,-61],['まつり広場',2,-65],['鍋島藩窯橋',0,7],['窯元通り',-8,-34],['梨畑',-23,44]])label(s,x,z,3.35)
 }else for(let o of breakables)if(o.g.visible&&!o.can)rect(o.x,o.z,1,1,'#895133')
 for(let e of extras){dot(e.x,e.z,2,'#264950');label('?',e.x,e.z,3.1,'#8df5fb')}
 if(!driving){
 a.save();a.translate(car.x,car.z);a.rotate(r);rect(0,0,4.6,3.8,'#223238')
 rect(0,.15,3.6,1.41,'#fff');rect(0,-.91,2.4,.58,'#fff');a.restore()
 }
 if(cop)dot(cop.x,cop.z,1.59,'#fc3b20')
 if(goal){
 let x=goal.x-p.x,z=goal.z-p.z,s=atlas?1:Math.min(1,29/Math.hypot(x,z))
 a.save();a.translate(p.x+x*s,p.z+z*s);a.rotate(r+Math.PI/4);rect(0,0,3.9,3.9,'#3b311e');rect(0,0,3.23,3.23,'#ffcc4e');a.rotate(-Math.PI/4);a.fillStyle='#232220';a.font='bold 3px Arial';a.textAlign='center';a.textBaseline='middle';a.fillText('!',0,.2);a.restore()
 }
 a.translate(p.x,p.z);a.rotate(yaw);a.beginPath();a.moveTo(0,-2.4);a.lineTo(1.7,1.9);a.lineTo(0,1.2);a.lineTo(-1.7,1.9);a.closePath()
 a.lineWidth=.68;a.strokeStyle='#122631';a.stroke();a.fillStyle='white';a.fill()
 a.restore();a.save();a.translate(atlas?w-35:w/2-183*Math.sin(r),atlas?38:w/2-183*Math.cos(r));a.scale(6,6);dot(0,0,3,'#152527dd');label('N',0,.15,4);a.restore()
}
