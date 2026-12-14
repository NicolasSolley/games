'use strict'
// One decoded effects atlas and one gapless score. No third-party audio calls at runtime.
let audio,mix,music,master,track,bank,requested=false
const sounds=['release','impact','break','gem','air','seed','clear','hurt','warning','ui']
const lastSound={}
async function loadTrack(url){
 const response=await fetch(url)
 if(!response.ok)throw Error(url)
 return audio.decodeAudioData(await response.arrayBuffer())
}
function unlock(){
 try{
  if(!audio){
   audio=new (window.AudioContext||window.webkitAudioContext)()
   master=audio.createGain();master.gain.value=profile.sound?1:0;master.connect(audio.destination)
   mix=audio.createDynamicsCompressor();mix.threshold.value=-14;mix.ratio.value=4;mix.connect(master)
   music=audio.createGain();music.gain.value=0;music.connect(master)
  }
  if(audio.state!=='running')audio.resume()
  if(!requested){
   requested=true
   if(!bank)loadTrack('grove-fx.mp3').then(b=>bank=b).catch(()=>requested=false)
   if(!track)loadTrack('grove.mp3').then(b=>{
    if(track)return
    track=audio.createBufferSource();track.buffer=b;track.loop=true;track.loopEnd=Math.min(b.duration,60)
    track.connect(music);track.start();syncMusic()
   }).catch(()=>requested=false)
  }
 }catch{}
}
let lastMix=''
function syncMusic(){
 if(!audio)return
 const mode=state==='battle'?(bossMap()&&wave===waves?'boss':'battle'):state
 const key=mode+profile.sound+document.hidden
 if(key===lastMix)return
 lastMix=key
 master.gain.setTargetAtTime(profile.sound&&!document.hidden?1:0,audio.currentTime,.021)
 music.gain.setTargetAtTime(({menu:.4,battle:.56,boss:.74,choice:.28,end:.21,pause:0})[mode]||0,audio.currentTime,.16)
}
function play(name,volume=1,pitch=1,delay=0){
 if(!profile.sound||!bank||document.hidden)return
 const slot=sounds.indexOf(name),at=audio.currentTime+delay
 if(slot<0||at-lastSound[name]<.029&&!delay)return
 lastSound[name]=at
 const source=audio.createBufferSource(),gain=audio.createGain()
 source.buffer=bank;source.playbackRate.value=pitch;gain.gain.value=volume*.68
 source.connect(gain).connect(mix);source.start(at,slot*2,1.94)
}
function arrow(x,y,a,length,fire=false){
 g.save();g.translate(x,y);g.rotate(a)
 const feather=fire?'#ff9144':'#6aeffd'
 line(-length,0,-3,0,'#341b30',4);line(-length,0,-3,0,'#ffdf87',2)
 for(const s of [-1,1]){
  line(-length+6,0,-length,s*3,feather,2.6)
  g.beginPath();g.moveTo(2,0);g.lineTo(-8,s*4.4);g.lineTo(-6,0);g.fillStyle=s<0?'#fffbea':feather;g.fill()
 }
 g.restore()
}
function bow(){
 if(walking||portal)return
 const draw=p.draw||0,kick=p.recoil/.115
 g.save();g.translate(p.x,p.y-3);g.rotate(p.angle)
 g.translate(21-kick*4,0)
 for(const side of [-1,1]){
  const tip=-7-draw*3
  line(tip,19*side,-2-draw*14,0,'#fffbcc',1.3)
  for(const [color,width] of [['#2f1930',6],['#c46933',4],['#ffdb75',2]]){
   g.beginPath();g.moveTo(1,0);g.quadraticCurveTo(4,13*side,tip,19*side)
   g.strokeStyle=color;g.lineWidth=width;g.stroke()
  }
  dot(tip,side*19,2.5,'#92ffff')
 }
 line(1,-4,1,4,'#704034',4)
 if(draw>0)arrow(24-draw*14,0,0,26)
 g.restore()
}
// Earliest contact along the entire flight segment, including a glancing hit.
function cover(from,to,r=0){
 const dx=to.x-from.x,dy=to.y-from.y,len=dx*dx+dy*dy
 let first=Infinity
 for(const wall of walls){
  const x=wall.x-from.x,y=wall.y-from.y,reach=wall.r+r
  const gap=x*x+y*y-reach*reach
  if(gap<=0)return 0
  const along=x*dx+y*dy
  if(along<=0||!len)continue
  const det=along*along-len*gap
  if(det<0)continue
  const u=(along-Math.sqrt(det))/len
  if(u<=1&&u<first)first=u
 }
 return first
}
function blockedShot(from,to,r){
 const u=cover(from,to,r)
 if(u===Infinity)return false
 particles(from.x+(to.x-from.x)*u,from.y+(to.y-from.y)*u,'#ffdfab',4)
 play('impact',.21,.71)
 return true
}
function aim(dt){
 const targets=foes.filter(e=>e.hp>0&&e.born<=0)
 const target=targets.sort((a,b)=>dist(p,a)-dist(p,b)).find(e=>cover(p,e,5)===Infinity)
 if(!target){p.draw=0;return}
 const lead=min(.32,dist(target,p)/730)
 const predicted={x:target.x+lead*(target.vx||0),y:target.y+lead*(target.vy||0)}
 const point=cover(p,predicted,5)===Infinity?predicted:target
 const a=atan2(point.y-p.y,point.x-p.x)
 const diff=a-p.angle
 p.angle+=atan2(sin(diff),cos(diff))*min(1,dt*22)
 p.turn=cos(a)<0?-1:1
 p.draw=clamp(1-p.cool/min(.38,p.rate*.66),0,1)
 if(p.cool>0)return
 const charged=p.charge===1
 if(charged){
  p.charge=0;p.pulse=.45;play('air',.73,.82)
  for(let j=0;j<p.rays;j++)shot(p,a+tau*(j+.5)/p.rays,540,false,p.damage)
 }
 p.angle=a;p.draw=0;p.cool=p.rate;p.recoil=.115;p.cast++
 play('release',.86,.95+Math.random()*.1)
 for(let j=0;j<p.count;j++){
  const spread=min(.115,target.r/max(10,dist(p,target))*.44)
  const angle=a+(j-(p.count-1)/2)*spread
  const offset=8*(j-(p.count-1)/2)
  const start={x:p.x+cos(angle)*16-sin(a)*offset,y:p.y+sin(angle)*16+cos(a)*offset}
  if(blockedShot(p,start,5))continue
  shot(start,angle,730,false,p.damage*(charged?2:1),selected===1&&p.cast%4===0)
 }
}
