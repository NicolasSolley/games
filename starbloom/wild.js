'use strict'
const cast=['imp0','imp1','imp2','imp3',null,'spitter','moth','geode','burrow']
const portrait=e=>e.kind===4?'elder'+elder():cast[e.kind]
function guide(){
 const entries=[
  ['spitter','Seedspitter','Sidestep the three pink seed trails.'],
  ['moth','Lantern moth','Circles you before firing a crossing volley.'],
  ['geode','Geode','Splits into two fast shards when defeated.'],
  ['burrow','Thorn crab','Leave the marked circle before it leaps.']
 ]
 panel('Creature guide',entries.map(([id,title,copy])=>'<span style="display:flex;align-items:center;text-align:left;margin:8px 0"><img width="60" height="60" alt="" src="'+id+'.webp"><span><strong>'+title+'</strong><br>'+copy+'</span></span>').join('')+'<br>Step on a blue rune to clear nearby shots. A green flower restores a heart. Avoid red brambles.',[['Back',menu,'gold']])
}
const formations=[
 [5,0,2,1,6,3,8,7],[6,1,0,5,2,7,3,8],[8,2,0,3,6,1,5,7],
 [7,1,3,6,0,8,2,5],[5,3,8,1,7,2,6,0],[6,7,2,8,3,5,0,1],
 [8,0,6,7,1,5,2,3],[7,5,1,8,2,0,6,3]
]
function species(i,round=wave){
 return formations[(chapter*3+2*(level-1)+round-1)%formations.length][i]
}
let fractures=[],pads=[]
function features(){
 fractures=[];pads=[]
 const kind=(level+chapter)%2?'nova':'bloom'
 pads.push({kind,used:false})
 if(level>=2||chapter)pads.push({kind:'thorn',used:false})
 if(level>=6)pads.push({kind:'thorn',used:false})
 resizeFeatures()
}
function resizeFeatures(){
 pads.forEach((pad,i)=>{
  const side=(chapter+level+i)%2?1:-1
  for(let j=0;j<18;j++){
   pad.x=w/2+side*(.22+.12*cos(2.4*j))*(w-2*margin)
   pad.y=topY+(lowY-topY)*(.65-i*.19+.11*sin(2.4*j))
   if([...walls,...pads.slice(0,i)].every(q=>dist(q,pad)>53))break
  }
 })
}
function touchFeatures(){
 for(const pad of pads){
  if(pad.used||dist(p,pad)>22)continue
  if(pad.kind==='thorn'){harm();continue}
  if(pad.kind==='bloom'){
   if(p.hp===p.max)continue
   heal(1)
  }else{
   for(const b of shots)if(b.enemy&&dist(pad,b)<172)b.life=0
   p.charge=1;label(p.x,p.y-32,'Charged!','#7dfaff')
   flashes.push({x:pad.x,y:pad.y,age:0,life:.39,r:172,color:'#7dfaff'})
  }
  pad.used=true;particles(pad.x,pad.y,'#baffe6',16);play('clear',.46,1.3)
 }
}
function drawFeatures(){
 for(const {kind,x,y,used} of pads){
  if(used||portal)continue
  const thorn=kind==='thorn',c=thorn?'#ff504c':kind==='nova'?'#6efaff':'#85ff91'
  dot(x,y,21,'#102740ad');ring(x,y,21,c,2)
  for(let j=0;j<8;j++){
   const a=tau*j/8+t*.4
   dot(x+cos(a)*14,y+sin(a)*14,thorn?7:4,c,2.4,a)
  }
  text(thorn?'!':kind==='nova'?'ϟ':'♥',x,y,16,'white')
 }
}
function hatch(){
 for(const e of fractures){
  const boss=e.kind===4
  for(const s of [-1,1]){
   const hp=boss?22+chapter*3:12+chapter
   const child={x:e.x+s*36,y:e.y,hp,max:hp,kind:boss?(s<0?5:6):0,r:boss?15:10,speed:boss?72:118,phase:3*s,cd:1.14,hit:0,slow:0,born:.53}
   move(child,0,0);foes.push(child)
  }
 }
 fractures=[]
}
function launch(e,a,v,tint){
 shot(e,a,v,true);shots.at(-1).tint=tint
}
function special(e,a,d,speed,dt){
 const v=155+level*3+chapter*4
 if(e.kind===5){
  if(e.cd<.56&&e.lock===undefined)e.lock=a
  if(e.cd<=0){
   for(let j=-1;j<=1;j++)launch(e,e.lock+j*.24,v,'#ff4273')
   play('seed',.59,.91);e.cd=2.55-.07*chapter;delete e.lock
  }
 }else if(e.kind===6){
  const direction=a+Math.sign(sin(e.phase)||1)*(d>204?.67:d<114?2.39:1.57)
  e.vx=cos(direction)*speed;e.vy=sin(direction)*speed
  move(e,e.vx*dt,e.vy*dt)
  if(e.cd<=0){
   for(const s of [-1,1])launch(e,a+s*.14,v*1.12,'#f13eff')
   e.cd=1.94;play('air',.31,1.55)
  }
 }else if(e.kind===8){
  if(e.cd<.87&&!e.target)e.target={x:p.x,y:p.y,sx:e.x,sy:e.y}
  if(e.target){
   const q=e.target,k=clamp(1-e.cd/.27,0,1)
   e.x=q.sx+(q.x-q.sx)*k;e.y=q.sy+(q.y-q.sy)*k
   e.lift=sin(k*Math.PI)*46
   if(e.cd<=0){
    move(e,0,0);particles(q.x,q.y,'#ff9838',12);play('hurt',.43,1.25)
    if(dist(q,p)<39)harm()
    e.cd=2.72;delete e.target
   }
  }else move(e,cos(a)*speed*dt,sin(a)*speed*dt)
 }else return false
 if(!e.lift&&dist(p,e)<p.r+e.r)harm()
 return true
}
function telegraph(e){
 if(e.lock!==undefined){
  for(let i=-1;i<2;i++){
   const a=e.lock+i*.24
   line(e.x,e.y,e.x+cos(a)*146,e.y+sin(a)*146,'#ff367689',4)
  }
  ring(e.x,e.y,20+e.cd*13,'#ffd084',2)
 }
 if(e.target){
  const {x,y}=e.target
  dot(x,y,39,'#fa394a66');ring(x,y,39,'#ff5061',2);ring(x,y,39*clamp(1-e.cd/.87,0,1),'#fff8c3',2)
 }
}
