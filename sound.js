// Procedural sound effects. Audio starts on the first gesture.
let ctx,gain,engine,motor,noise
export let muted=false
export function unlock(){
 if(!window.AudioContext)return
 if(ctx){if(ctx.state==='suspended')ctx.resume();return}
 ctx=new AudioContext()
 gain=ctx.createGain();gain.connect(ctx.destination);gain.gain.value=.35
 engine=ctx.createOscillator();motor=ctx.createGain();motor.gain.value=0
 engine.type='triangle';engine.connect(motor).connect(gain);engine.start()
 noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
 let a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
}
export function toggle(){
 unlock();muted=!muted;if(gain)gain.gain.value=muted?0:.35
}
export function rev(n){
 if(!ctx)return
 motor.gain.setTargetAtTime(n<0?0:.21,ctx.currentTime,.08)
 engine.frequency.setTargetAtTime(58+Math.abs(n)*6,ctx.currentTime,.08)
}
export function tone(hz,d=.36,v=.19,end=hz){
 if(!ctx||muted)return
 let t=ctx.currentTime,a=ctx.createOscillator(),b=ctx.createGain()
 a.frequency.setValueAtTime(hz,t);a.frequency.exponentialRampToValueAtTime(end,t+d)
 b.gain.setValueAtTime(v,t);b.gain.exponentialRampToValueAtTime(.0001,t+d)
 a.connect(b).connect(gain);a.start();a.stop(t+d)
}
export function hit(freq=380,d=.19,v=.22){
 if(!ctx||muted)return
 let n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),t=ctx.currentTime;n.buffer=noise;f.frequency.value=freq
 g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d)
 n.connect(f).connect(g).connect(gain);n.start();n.stop(t+d)
}
export function chime(n=1){
 let f=1410+Math.random()*680;tone(f,2.1,.102*n);tone(f*2.36,.9,.039*n);tone(f*1.008,1.78,.055*n)
}
