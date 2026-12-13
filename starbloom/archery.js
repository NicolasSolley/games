'use strict'
// Short layered samples, synthesized once at the device sample rate.
let audio,mix,bank={}
function unlock(){
 try{
 if(!audio){
  audio=new AudioContext()
  mix=audio.createDynamicsCompressor()
  mix.threshold.value=-16;mix.ratio.value=5;mix.connect(audio.destination)
  for(const [name,length] of Object.entries({release:.48,impact:.31,break:.49,gem:.52,air:.27})){
   const sample=audio.createBuffer(1,Math.ceil(length*audio.sampleRate),audio.sampleRate)
   const data=sample.getChannelData(0)
   let low=0,soft=0
   for(let i=0;i<data.length;i++){
    const x=i/audio.sampleRate,n=Math.random()*2-1
    low+=(n-low)*.31;soft+=(low-soft)*.045
    const tone=(f,k)=>sin(tau*x*f)*Math.exp(-x*k)
    const crack=(low-soft)*Math.exp(-x*80)
    let value=0
    if(name==='release'){
     const wind=Math.exp(-(((x-.066)/.043)**2))
     value=crack*.52+.23*tone(194,26)+.14*tone(393,29)+.065*tone(782,35)+.14*(low-soft)*wind+.064*tone(293,13)
    }else if(name==='impact')value=crack*.7+.48*tone(106,27)+.23*tone(219,42)+soft*Math.exp(-x*18)
    else if(name==='break')value=.5*sin(380*x+11*(1-Math.exp(-52*x)))*Math.exp(-x*13)+.52*low*Math.exp(-x*20)+.1*tone(510,16)
    else if(name==='gem')value=.3*tone(587,10)+.13*tone(1176,12)+.042*tone(2632,19)
    else value=(low-soft)*Math.sin(Math.PI*x/length)**3*.4
    data[i]=value*Math.min(1,x*1400,(data.length-i)/120)
   }
   bank[name]=sample
  }
 }
 if(audio.state==='suspended')audio.resume()
 }catch{}
}
function play(name,volume=1,pitch=1,delay=0){
 if(!profile.sound||!bank[name])return
 const src=audio.createBufferSource(),gain=audio.createGain()
 src.buffer=bank[name];src.playbackRate.value=pitch;gain.gain.value=volume
 src.connect(gain).connect(mix);src.start(audio.currentTime+delay)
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
function aim(dt){
 const targets=foes.filter(e=>e.hp>0&&e.born<=0)
 const target=targets.sort((a,b)=>dist(p,a)-dist(p,b))[0]
 if(!target){p.draw=0;return}
 const lead=min(.32,dist(target,p)/730)
 const a=atan2(target.y+lead*(target.vy||0)-p.y,target.x+lead*(target.vx||0)-p.x)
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
  shot(start,angle,730,false,(p.damage+profile.power*1.6)*(charged?2:1),selected===1&&p.cast%4===0)
 }
}
