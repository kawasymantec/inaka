import {T,pi,box,group,place,mesh,ball,cyl,line,bake,shadow,texture,sign} from './engine.js'
const skin=0xe7ab83,black=0x292632,linen=0xf3ddbc,hair=0xbdbbb8
const fabric=texture(256,256,(a)=>{
 a.fillStyle='#213553';a.fillRect(0,0,256,256)
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){
 a.fillStyle=(i+j)%3?'#758eab':'#cad3dd'
 for(let k=0;k<5;k++){a.beginPath();a.arc(16+i*32+5*Math.sin(k*1.257),16+j*32+5*Math.cos(k*1.257),2.6,0,7);a.fill()}
 }
})
const indigo=new T.MeshLambertMaterial({map:fabric})
export function person(x,z,c=indigo,kind='elder'){
 const g=place(x,z),pivot=group(g),body=group(pivot,0,.79,0),arms=[],legs=[],old=kind==='elder',cop=kind==='cop'
 shadow(g,1.23,.76)
 body.rotation.x=old?-.17:0
 let suit=group(body)
 cyl(suit,c,0,.208,0,.203,.56,.247,24).scale.z*=.78
 ball(suit,c,0,.41,0,.27,.154,.163,true)
 cyl(suit,skin,0,.55,-.045,.09,.18)
 const head=group(body,0,.709,-.073);head.rotation.x=.11
 ball(head,skin,0,0,0,.185,.211,.185,true)
 ball(head,skin,0,-.037,-.172,.036,.038,.039)
 ball(head,0x983d39,0,-.096,-.166,.046,.008,.008)
 for(let s of [-1,1]){
 ball(head,skin,s*.18,-.022,-.003,.037,.048,.027)
 ball(head,black,s*.069,.001,-.176,.011,.016,.008)
 if(old){
 let ring=mesh(head,new T.TorusGeometry(.055,.0055,6,24),0x694630,s*.073,-.008,-.19)
 line(head,0x694630,[s*.13,0,-.184],[s*.19,0,0],.005)
 }}
 if(old)box(head,0x694630,0,0,-.195,.04,.009,.01)
 ball(head,old?hair:black,0,.083,.038,.206,.183,.201,true)
 if(old){
 ball(head,hair,0,.026,.108,.193,.178,.147,true)
 for(let i=-6;i<=6;i++){
 let a=i*.216
 ball(head,i%2?0xc5c2bf:0xa6a4a3,Math.sin(a)*.147,.076,Math.cos(a)*.16+.032,.059,.163,.068,true).rotation.x=-.43
 }
 ball(head,0x82281b,0,.186,.206,.112,.079,.082)
 ball(head,0xd2cdca,0,.236,.227,.127,.107,.118,true)
 line(head,0x673c26,[-.14,.186,.25],[.16,.267,.202],.013)
 ball(head,0xd53321,.162,.27,.202,.028)
 }else{
 cyl(head,cop?0x1c273d:0xe0b771,0,.195,0,.186,.164,.22)
 cyl(head,cop?black:0xc8954b,0,.127,cop?-.071:0,cop?.224:.375,.026)
 if(cop)ball(head,0xffc353,0,.205,-.21,.041)
 }
 bake(head)
 for(let s of [-1,1]){
 let leg=group(pivot,.118*s,.777,0);legs.push(leg)
 cyl(leg,black,0,-.33,0,.121,.57,.086)
 ball(leg,black,0,-.31,0,.12,.23,.126,true)
 cyl(leg,linen,0,-.623,0,.07,.105)
 ball(leg,0x382b29,0,-.696,-.054,.099,.084,.166,true)
 ball(leg,0x211f1e,0,-.733,-.054,.103,.042,.169,true);bake(leg)
 let arm=group(body,.235*s,.41,0);arms.push(arm);arm.rotation.z=s*.106
 ball(arm,c,0,-.124,0,.089,.215,.112,true)
 cyl(arm,c,0,-.227,0,.093,.246,.102)
 line(arm,skin,[0,-.31,0],[0,-.495,-.13],.056)
 ball(arm,skin,0,-.507,-.152,.065,.088,.063,true);bake(arm)
 if(old){
 line(suit,linen,[s*.16,.534,0],[s*.16,.45,.166],.024)
 line(suit,linen,[s*.16,.45,.166],[-s*.153,.056,.196],.024)
 line(suit,linen,[s*.16,.53,0],[s*.17,.31,-.142],.027)
 ball(suit,linen,.057*s,.073,.242,.077,.036,.041).rotation.z=s*.4
 line(suit,linen,[0,.07,.244],[.078*s,-.107,.24],.016)
 }
 }
 if(old){
 cyl(suit,linen,0,.074,0,.248,.065,.26,24).scale.z*=.815
 ball(suit,linen,0,.156,-.122,.204,.262,.075,true)
 box(suit,linen,0,-.104,-.174,.412,.408,.063)
 line(suit,0x78442b,[-.184,.531,.105],[.22,.017,.256],.018)
 let bag=group(suit,.21,-.032,.178);bag.rotation.y=.56
 box(bag,0x964621,0,0,0,.235,.213,.092)
 box(bag,0xb86130,0,.036,.052,.244,.137,.038)
 ball(bag,0xfec26c,0,-.007,.078,.016)
 }
 bake(suit)
 if(!old)g.scale.setScalar(1.07)
 return {g,pivot,arms,legs,body,head,animate(t,pace,phase,throwing=0){
 let move=Math.sin(phase)*pace
 legs[0].rotation.x=move*.58;legs[1].rotation.x=-move*.58
 arms[0].rotation.x=-move*.6;arms[1].rotation.x=move*.6+throwing*2
 body.position.y=.79+.043*Math.abs(move)+.006*Math.sin(t*2.6)
 head.rotation.y=.085*Math.sin(t*1.4+x);body.rotation.y=move*.115
 }}
}
export function truck(){
 let g=place(-2.68,18.9),shell=group(g),ivory=0xf4f1d9,tyre=0x201e21,glass=0x2e4853
 shadow(g,2.7,4.8)
 box(shell,tyre,0,.38,0,1.46,.22,3.48)
 box(shell,ivory,0,.614,0,1.68,.33,3.52)
 box(shell,ivory,0,.951,-1.06,1.68,.57,1.42)
 box(shell,glass,0,1.454,-.989,1.59,.662,1.2)
 box(shell,ivory,0,1.806,-1,1.73,.124,1.35)
 box(shell,glass,0,1.414,-1.615,1.59,.64,.062).rotation.x=.31
 box(shell,ivory,0,.897,1.747,1.68,.39,.081)
 box(shell,0x9a9a8f,0,.79,.699,1.58,.023,1.92)
 box(shell,tyre,0,.508,-1.77,1.68,.172,.079)
 box(shell,tyre,0,.862,-1.78,.78,.183,.05)
 box(shell,0xf9bb27,0,.514,1.781,.417,.218,.05)
 sign(shell,'・７７７',0,.514,1.811,.39,.174,'#ffc944','#261e1c',false)
 for(let s of [-1,1]){
 for(let i of [-1.06,1.099]){
 let wheel=group(shell,.772*s,.327,i)
 cyl(wheel,tyre,0,0,0,.322,.199,.322,24).rotation.z=pi/2
 cyl(wheel,0xaaa9a3,s*.028,0,0,.195,.176,.195,16).rotation.z=pi/2
 cyl(wheel,0x676562,s*.118,0,0,.1,.026).rotation.z=pi/2
 }
 box(shell,ivory,s*.81,.926,.701,.07,.403,2.05)
 box(shell,ivory,s*.79,1.452,-1.607,.089,.756,.093).rotation.x=.31
 box(shell,ivory,s*.78,1.46,-.409,.12,.669,.129)
 box(shell,tyre,s*.86,1.057,-.59,.043,.053,.213)
 box(shell,tyre,s*.964,1.412,-1.53,.182,.251,.092)
 box(shell,0xfffae9,s*.591,.91,-1.789,.343,.23,.04)
 box(shell,0xc42619,s*.626,.577,1.782,.326,.135,.039)
 box(shell,0xf59716,s*.759,.577,1.811,.074,.126,.028)
 box(shell,ivory,s*.493,1.394,-.335,.05,.88,.056)
 }
 box(shell,ivory,0,1.18,-.322,1.63,.049,.062)
 for(let i=0;i<2;i++){
 box(shell,0xd58421,.356-i*.768,1.012,.16,.68,.437,.746)
 for(let j=0;j<5;j++)box(shell,0xa75817,.356-i*.768,.848+j*.076,.54,.7,.026,.028)
 }
 bake(shell);return g
}
