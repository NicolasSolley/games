// Three scores share a pulse, so transitions keep the same downbeat.
let ctx,bus,wind,noise,beat=0,next=0,muted=false
const lines=[
 [0,7,12,14,15,14,7,3,5,7,10,7,3,2,0,7],
 [12,19,16,14,9,12,7,4,5,12,17,16,14,7,9,12],
 [0,3,7,6,0,3,10,7,-2,0,3,7,10,7,6,3]
]
function note(freq,vol,len,when,type='sine',end=freq,attack=.008){
 if(!ctx)return
 const o=ctx.createOscillator(),g=ctx.createGain(),t=when??ctx.currentTime
 o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+len)
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+len)
 o.connect(g).connect(bus);o.start(t);o.stop(t+len+.01)
}
function hiss(f,v,d,t=ctx.currentTime){
 const s=ctx.createBufferSource(),g=ctx.createGain(),b=ctx.createBiquadFilter()
 s.buffer=noise;b.type='bandpass';b.frequency.value=f
 g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d)
 s.connect(b).connect(g).connect(bus);s.start(t,Math.random());s.stop(t+d)
}
export function wake(){
 if(!ctx){
  const AC=window.AudioContext||window.webkitAudioContext
  if(!AC)return
  ctx=new AC();bus=ctx.createGain();bus.gain.value=muted?0:.54;bus.connect(ctx.destination)
  noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
  const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  const s=ctx.createBufferSource(),g=ctx.createGain()
  s.buffer=noise;s.loop=true;wind=ctx.createBiquadFilter();wind.frequency.value=600;g.gain.value=.18
  s.connect(wind).connect(g).connect(bus);s.start()
 }
 ctx.resume();next=ctx.currentTime+.03
}
export function quiet(){ctx?.suspend()}
export function mute(){muted=!muted;if(ctx)bus.gain.setTargetAtTime(muted?0:.54,ctx.currentTime,.02);return muted}
export function score(z){
 if(!ctx||muted)return
 if(next<ctx.currentTime)next=ctx.currentTime
 while(next<ctx.currentTime+.13){
  const t=next,i=beat%32,root=[146.83,164.81,110][z],f=root*2**(lines[z][i>>1]/12)
  wind.frequency.setTargetAtTime([790,1450,310][z]+110*Math.sin(beat*.17),t,.4)
  if(i%4===0||i%16===11)note(143,.31,.31,t,'sine',42)
  if(i%4===2)hiss(2800,.08,.14,t)
  if(i%8===0){
   const bass=root*[.5,.375,.445,.5][i>>3]
   note(bass,.136,1.45,t,'triangle',bass,.16);note(bass*3,.044,1.6,t,'sine',bass*3,.3)
  }
  if(i%2===0){
   note(f*2,.081,z===1?1.4:.54,t,z===1?'sine':'triangle')
   note(f*4,.033,.23,t);note(f*2,.022,.48,t+.36)
  }
  if(!i){
   if(z===0){note(1480,.038,.32,t,'sine',2600);note(2010,.03,.29,t+.27,'sine',1330)}
   if(z===1)note(505,.04,2,t,'sine',530,.9)
   if(z===2){hiss(135,.47,1.7,t);note(62,.19,1.45,t,'sine',27)}
  }
  next+=.113;beat++
 }
}
export function fx(kind,i=0){
 if(!ctx||muted)return
 const t=ctx.currentTime
 if(kind==='coin'){const f=880*2**([0,3,7,10,12][i%5]/12);note(f,.106,.26,t);note(2*f,.043,.12,t)}
 if(kind==='step'){hiss(650,.16,.1);note(115,.082,.085,t,'sine',48)}
 if(kind==='jump'){hiss(1450,.18,.44);note(180,.077,.3,t,'sine',490)}
 if(kind==='slide')hiss(480,.41,.64)
 if(kind==='wood'){hiss(870,.11,.09);note(177,.085,.13,t,'triangle',96)}
 if(kind==='turn')hiss(860,.23,.52)
 if(kind==='turn')for(let j=0;j<3;j++)note(330*1.26**j,.12,.6,t+j*.075,'triangle')
 if(kind==='crash'){hiss(310,.72,1);note(155,.38,1.22,t,'triangle',30)}
}
