'use strict'
const $=s=>document.getElementById(s),canvas=$('world'),ctx=canvas.getContext('2d'),bg=document.createElement('canvas')
let g=ctx,w,h,scale,t=0,state='load',level=1,p,foes=[],shots=[],dust=[],labels=[],loot=[],walls=[],pointer=null,keys=new Set(),elapsed=0,shake=0,run=0,kills=0,combo=0,lastKill=0,previous=0,clearing=0
const tau=Math.PI*2,{sin,cos,hypot,min,max,abs,atan2}=Math,clamp=(v,a,b)=>max(a,min(b,v)),dist=(a,b)=>hypot(a.x-b.x,a.y-b.y)
const art={},profile={active:0,unlocked:0,progress:chapters.map(()=>0),saves:{},gems:0,best:0,power:0,hero:0,owned:[0],wins:0,sound:true}
try{Object.assign(profile,JSON.parse(localStorage.getItem('starbloom-v1')))}catch{}
// Older checkpoints included a whole powered-up keeper. Keep only map progress.
for(const cp of Object.values(profile.saves))if(cp)delete cp.hero
if(profile.power>0){
 const ranks=clamp(profile.power,0,10)
 profile.gems+=12*ranks+3*ranks*(ranks-1)
 profile.power=0
}
const keepers=[['Pip','Charge power shots 35% faster',0],['Ember','Every fourth shot explodes',60],['Luma','Restore a heart after every map',120]]
const worlds=[['Clover Ruins','#3d9179','#62be88','#1a5357','#9ceb68','#3baf56','#167957','#ffe381'],['Twilight Fen','#51478b','#786ac2','#342957','#89ebff','#657add','#433483','#ff93bd'],['Sunfall Temple','#b76050','#e5a060','#652e4a','#ffcc52','#eb703e','#982545','#fff2b0']]
const skills=[
 ['Twin shot','Fire one more arrow per shot.','✦','#19afad',2,()=>p.count++],
 ['Starfall','Deal 32% more damage.','★','#eb7637',4,()=>p.damage*=1.32],
 ['Quick draw','Reduce shot delay by 18%.','»','#3e93df',4,()=>p.rate*=.82],
 ['Lifebud','Gain two hearts and heal three.','♥','#ed4c74',3,()=>{p.max+=2;heal(3)}],
 ['Chain light','Hits arc to a nearby foe.','ϟ','#8755c8',2,()=>p.chain++],
 ['Ice pollen','Slow enemies on hit.','❄','#2d91cb',1,()=>p.frost=true],
 ['Comet','Arrows pass through one extra foe.','➤','#845ed3',2,()=>p.pierce++],
 ['Orbit','A circling star blocks enemy shots.','◈','#389cac',3,()=>p.guard++],
 ['Star fan','Add four arrows to a charged shot.','☀','#d68731',2,()=>p.rays+=4],
 ['Wild step','Move and charge 18% faster.','↑','#469b5c',2,()=>p.speed*=1.18],
 ['Lucky star','Gain 20% critical chance.','✧','#c45bb1',3,()=>p.crit+=.2]
]
window.addEventListener('pointerdown',unlock,{passive:true})
function chime(){play('clear',.82)}
function save(){try{localStorage.setItem('starbloom-v1',JSON.stringify(profile))}catch{}$('wallet').textContent=profile.gems;$('mute').textContent=profile.sound?'♫':'×'}
worlds.push(['Rime Coast','#25689f','#468aaa','#182a52','#9ffcff','#7ec7ee','#417eb6','#ffffff'],
 ['Cinder Rift','#67314a','#9b464e','#271c30','#ff9245','#e26c37','#9a3746','#ffcf63'],
 ['Astral Isles','#494281','#8075bb','#271e61','#fee5a5','#9284db','#5844bb','#f6a8ff'])
const world=()=>worlds[chapter]
function dot(x,y,r,c,ry=r,a=0){g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,ry,a,0,tau);g.fill()}
function box(x,y,b,d,c,r=6){g.fillStyle=c;g.beginPath();g.roundRect(x,y,b,d,r);g.fill()}
function ring(x,y,r,c,b=2,start=0,end=tau){g.beginPath();g.arc(x,y,r,start,end);g.strokeStyle=c;g.lineWidth=b;g.stroke()}
function line(x,y,X,Y,c,b){g.strokeStyle=c;g.lineWidth=b;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
function text(msg,x,y,size,c='white',align='center'){
 g.textBaseline='middle';g.textAlign=align;g.font='900 '+size+'px system-ui';g.lineWidth=max(2,size*.19);g.lineJoin='round';g.strokeStyle='#182045dc';g.strokeText(msg,x,y+1);g.fillStyle=c;g.fillText(msg,x,y)
}
function star(x,y,r,c,a=0){
 g.beginPath();for(let j=0;j<8;j++){const b=j*tau/8+a,R=j%2?r*.32:r;g.lineTo(x+R*cos(b),y+R*sin(b))}g.closePath();g.fillStyle=c;g.fill()
}
function glow(x,y,r,c){
 const gradient=g.createRadialGradient(x,y,0,x,y,r);gradient.addColorStop(0,c);gradient.addColorStop(1,c.slice(0,7)+'00');dot(x,y,r,gradient)
}
let trap=null,nextTrap=0
let topY=70,lowY=600,margin=23
function drawGarden(){
 bg.width=canvas.width;bg.height=canvas.height;g=bg.getContext('2d');g.scale(scale,scale)
 let seed=level*7919
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const [,base,grass,deep,light,leaf,shade,petal]=world()
 g.fillStyle=deep;g.fillRect(0,0,w,h)
 const x0=margin-7,y0=topY-9,b=w-2*x0,d=lowY-y0+9
 box(x0-7,y0-7,b+14,d+20,'#171e40',23)
 box(x0-4,y0-5,b+8,d+14,'#536476',20)
 box(x0,y0,b,d,base,18)
 const grad=g.createRadialGradient(w/2,h*.49,0,w/2,h*.49,max(w,h)*.55)
 grad.addColorStop(0,grass);grad.addColorStop(1,base);box(x0+4,y0+4,b-8,d-8,grad,16)
 for(let i=0;i<1600;i++){
 const x=x0+rand()*b,y=y0+rand()*d
 dot(x,y,rand()*2.4+.45,i%2?'#f7ffd01a':'#08264213',1.12)
 if(i%9===0){line(x,y,x+2,y-4,'#093d411c',2);line(x-1,y,x-3,y-3,'#caff9f38',2)}
 }
 for(let i=0;i<26;i++){
 const x=x0+rand()*(b-34),y=y0+rand()*(d-25)
 box(x,y+2,33,21,'#06284510',6);box(x,y,33,20,'#fffac915',6)
 }
 const cx=w/2,cy=(topY+lowY)*.5
 ring(cx,cy,90,'#fffec424',3);ring(cx,cy,80,'#11345615',2)
 for(let i=0;i<8;i++)dot(cx+32*cos(i*tau/8),cy+32*sin(i*tau/8),28,'#ffffd418',10,i*tau/8)
 ring(cx,cy,13,'#fff9c836',4)
 function bush(x,y,r){
 dot(x,y+5,r*1.1,'#08253bb0',r*.82)
 for(let j=0;j<8;j++){
 const a=j*tau/8+rand()*.5,X=x+r*.52*cos(a),Y=y+r*.48*sin(a)
 dot(X,Y+2,r*.6,shade,r*.34,a);dot(X,Y-2,r*.51,leaf,r*.28,a)
 dot(X,Y-4,r*.31,light,r*.12,a)
 }
 if(rand()>.44){
 for(let j=0;j<5;j++)dot(x+4*cos(j*tau/5),y+4*sin(j*tau/5),3.5,rand()>.78?'#fff6e1':petal)
 dot(x,y,3.3,'#ff9442')
 }
 }
 for(let q of [-1,1]){
 const X=q<0?0:w,Y=q<0?y0-20:lowY+29
 for(let y=-5;y<h+20;y+=20)bush(X+rand()*8*q,y,15+rand()*13)
 for(let x=0;x<w+22;x+=19)bush(x,Y+rand()*6,16+rand()*12)
 }
 if(state==='menu'){
 for(let i=0;i<52;i++)bush(i%2?rand()*w*.17:w-rand()*w*.17,rand()*h,16+rand()*21)
 const x=w*(w>h?.28:.5),y=h*(w>h?.82:.55)
 glow(x,y-60,162,'#fff9a366');dot(x,y+9,96,deep,32);dot(x,y+4,96,'#6f839b',32);dot(x,y,95,'#ffde69',31);dot(x,y,89,'#84d5bb',28);dot(x,y,80,'#408c8f',24)
 }
 for(const a of walls){
 dot(a.x,a.y+8,26,'#102f475e',17)
 box(a.x-19,a.y-15,38,40,'#354268',11);box(a.x-19,a.y-21,38,35,'#748899',11);box(a.x-16,a.y-20,32,24,'#bed2cd',9)
 bush(a.x-6,a.y-15,13);star(a.x+6,a.y+6,6,'#ffec96')
 }
 g=ctx
}
function resize(){
 const old=[w,h,topY,lowY],wide=innerWidth>innerHeight
 const k=min(innerWidth/(wide?610:384),innerHeight/(wide?352:583))
 w=innerWidth/k;h=innerHeight/k
 const ratio=min(2.6,devicePixelRatio||1,Math.sqrt(1990000/(innerWidth*innerHeight)))
 canvas.width=Math.round(innerWidth*ratio);canvas.height=Math.round(innerHeight*ratio);scale=canvas.width/w
 topY=wide?53:74;lowY=h-(wide?22:36);margin=wide?42:23
 if(p)bounds()
 if(old[0]&&p){
 for(const obj of [p,...foes,...shots,...loot,...walls,...(trap?[trap]:[])]){
 obj.x*=w/old[0];obj.y=topY+(obj.y-old[2])/(old[3]-old[2])*(lowY-topY)
 }
 layout();resizeFeatures();dust=[];labels=[];pointer=null
 }
 if(p){view=clamp(p.y-h*.55,0,span);terrain()}else drawGarden()
}
window.onresize=resize
function panel(title,desc,options,kicker='STARBLOOM'){
 $('panel').scrollTop=0;$('layer').hidden=false;$('panel').innerHTML='<small>'+kicker+'</small><h2>'+title+'</h2><p>'+desc+'</p>'
 options.forEach(([label,fn,style,icon,color,copy])=>{
 const b=document.createElement('button');b.className=style||''
 if(icon){b.style.setProperty('--color',color);b.innerHTML='<i>'+icon+'</i><span>'+label+'<em>'+copy+'</em></span>'}else b.textContent=label
 b.onclick=()=>{$('layer').hidden=true;play('ui',.36);fn()};$('panel').append(b)
 })
}
let selected=profile.hero
function menu(){
 state='menu';chapter=profile.active;view=0;level=1;walls=[];p=null;pointer=null;keys.clear();$('menu').hidden=false;$('layer').hidden=true;document.querySelector('header').hidden=false
 const [name,desc,price]=keepers[selected]
 $('hero').textContent=name;$('power').textContent=desc
 $('begin').textContent=profile.owned.includes(selected)?(profile.saves[chapter]?'Continue ':'Play ')+(chapter+1)+'–'+(profile.saves[chapter]?.level||1):'Unlock ✦ '+price
 $('forge').textContent='Creature guide'
 $('record').textContent='Chapters   ›   '+chapters[chapter].name
 save();resize()
}
$('record').onclick=atlas
$('next').onclick=()=>{selected=(selected+1)%3;menu()}
$('prev').onclick=()=>{selected=(selected+2)%3;menu()}
$('mute').onclick=()=>{profile.sound=!profile.sound;unlock();save();syncMusic();play('ui',.41)}
function pay(cost,fn){
 if(profile.gems<cost)return panel('More stars needed','Collect '+(cost-profile.gems)+' more stars by defeating creatures. All stars stay with you after a run.',[['Back',menu,'gold']])
 profile.gems-=cost;fn();chime();menu()
}
$('forge').onclick=()=>{guide()}
$('begin').onclick=()=>{
 if(!profile.owned.includes(selected))return pay(keepers[selected][2],()=>profile.owned.push(selected))
 start()
}
// The arena is taller than the display. Only the visible slice is blitted each frame.
let view=0,span=0,wave=1,waves=2,stageTime=0,pending=0,portal=0,walking=0,flash=0,freeze=0,flashes=[],fallen=[],echoes=[],pickup=0,ramp=0
function bounds(){
 const wide=w>h
 topY=wide?93:130
 span=Math.round(h*(wide?.43:.24))
 lowY=h+span-(wide?37:65)
 margin=wide?51:30
}
function terrain(){
 const [,base,grass,deep,light,leaf,shade,petal]=world()
 const [dark,stone,cap,gem]=chapters[chapter].colors
 let seed=71+level+chapter*271
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 bg.width=canvas.width;bg.height=Math.ceil((h+span)*scale)
 g=bg.getContext('2d');g.scale(scale,scale)
 const H=h+span,L=margin-12,Y=topY-19,W=w-2*L,D=lowY-Y+10
 box(0,0,w,H,'#101634',0)
 const floor=g.createLinearGradient(0,Y,0,lowY)
 floor.addColorStop(0,dark);floor.addColorStop(.35,stone);floor.addColorStop(1,dark)
 box(L,Y,W,D,floor,12)
 g.save();g.beginPath();g.rect(L,Y,W,D);g.clip()
 // Staggered beveled pavers with moss in the joints.
 for(let row=0;row<D/72;row++){
 const b=87+rand()*22
 for(let x=L-(row%2)*b*.47;x<w-L;x+=b){
 const y=Y+row*72
 box(x+.5,y+1,b-1,71,'#101c4826',8)
 box(x+1,y+.5,b-2,69,'#ffffff14',7)
 box(x+1,y+2,b-2,68,rand()<.52?dark+'21':stone+'72',7)
 if(rand()>.5){
 const j=x+rand()*b;line(j,y,j+8,y+9,'#1718362e',1.3);line(j+8,y+9,j+4,y+19,'#1718362e',1.3)
 }
 for(let i=0;i<8;i++)dot(x+rand()*b,y+rand()*70,rand()*1.9,'#dffaff19',.95)
 }
 }
 for(let i=0;i<17;i++){
 const x=i%2?L:w-L,y=Y+rand()*D
 for(let k=0;k<12;k++){
 const xx=x+(rand()-.5)*58,yy=y+rand()*68
 dot(xx,yy,8,shade+'b0',6)
 line(xx,yy,xx+3,yy-5,leaf,2)
 }
 }
 const cy=(Y+lowY)/2
 landmarks(w/2,cy,rand)
 const edge=g.createLinearGradient(L,0,w-L,0)
 edge.addColorStop(0,'#050e3788');edge.addColorStop(.2,'#11247300');edge.addColorStop(.8,'#11247300');edge.addColorStop(1,'#050e3788')
 box(L,Y,W,D,edge,0);g.restore()
 function pillar(x,y){
 box(x-17,y-12,34,44,'#141735',8);box(x-16,y-18,32,38,dark,7)
 box(x-13,y-16,26,25,cap,6);box(x-11,y-12,22,23,stone,5)
 for(let s of [-1,1])line(x+s*7,y+9,x+s*7,y+18,gem,2)
 glow(x,y-7,38,gem+'7c');dot(x,y-6,10,'#162140');dot(x,y-8,8,gem)
 star(x,y-8,6,'#fff9ca')
 }
 function bush(x,y){
 for(let k=0;k<8;k++){
 const a=k*tau/8,u=x+cos(a)*8,v=y+sin(a)*7
 dot(u,v+3,11,'#112943',6,a);dot(u,v,10,shade,5,a)
 dot(u,v-2,8,leaf,4,a);dot(u,v-4,4,light,1.6,a)
 }
 if(rand()<.48){for(let k=0;k<5;k++)dot(x+4*cos(k*1.257),y+4*sin(k*1.257),3.1,petal);dot(x,y,3,'#fff9a2')}
 }
 for(let s of [-1,1]){
 const x=s<0?L-5:w-L+5
 for(let y=Y;y<lowY+14;y+=44){
 box(x-13,y,26,44,'#121537',5);box(x-11,y-3,22,43,stone,4)
 box(x-10,y-3,20,39,cap,4);box(x-9,y-1,18,36,stone,3)
 if(rand()>.44)bush(x+s*15,y+14)
 }
 for(let y=Y+34;y<lowY;y+=184)pillar(x,y)
 for(let n=0;n<2;n++){
 const y=n?lowY+20:Y-12
 for(let u=0;u<w/2-41;u+=39){
 const X=w/2+s*(64+u)
 box(X-21,y-10,41,32,'#141636',6);box(X-20,y-17,39,32,stone,5);box(X-20,y-17,39,17,cap,5)
 bush(X,y+(n?22:-19))
 }
 }
 }
 for(let i=0;i<6;i++)box(w/2-50,lowY+i*11,100,9,stone,2)
 for(let i=0;i<3;i++)line(w/2-23,lowY+8+i*13,w/2+23,lowY+8+i*13,gem+'69',3)
 for(const a of walls){
 dot(a.x+7,a.y+12,30,'#07133045',17,.45)
 glow(a.x,a.y,45,gem+'43')
 landmarkProp(a.x,a.y)
 if(chapter===0)bush(a.x-12,a.y-23)
 }
 g=ctx
}
function gate(){
 const cx=w/2,base=topY+8,open=clamp((portal-.25)*1.65,0,1),color=world()[4]
 g.save();g.translate(cx,base)
 for(let j=0;j<4;j++){box(-58-j*5,j*6,116+j*10,10,'#1a2245',3);box(-58-j*5,j*6,116+j*10,5,'#758cbb',3)}
 box(-61,-75,122,77,'#151337',22)
 if(open){
 glow(0,-24,84,'#53faffb8')
 for(let k=0;k<4;k++)dot(0,-28,45-k*8,'#beffff77',37-k*6)
 dot(0,-2,45,'#effff9',7)
 }
 g.save();g.beginPath();g.rect(-46,-67,92,67);g.clip()
 for(const s of [-1,1]){
 const x=s*(23+open*52)
 box(x-23,-68,46,69,'#372047',2)
 for(let n=-1;n<=1;n++)box(x-6+n*14,-67,13,68,'#854759',3)
 for(const y of [-52,-14]){box(x-23,y,46,7,'#381f43',1);dot(x,y+3,3,'#ffc362')}
 }
 g.restore()
 for(const s of [-1,1]){
 const x=s*53
 box(x-10,-61,20,67,'#283058',5);box(x-8,-60,16,56,'#738fc1',4)
 box(x-14,-8,28,17,'#365080');box(x-13,-11,26,9,'#93b8d3')
 box(x-13,-67,26,16,'#ffba32',5)
 }
 box(-62,-81,124,23,'#302957',9);box(-60,-85,120,20,'#96adce',7)
 for(let i=-2;i<=2;i++)box(i*23-10,-83,21,17,'#546ca1',4)
 dot(0,-72,19,'#39295a');dot(0,-73,16,'#ffb844');dot(0,-74,13,'#372451')
 star(0,-74,11,open?'#99ffff':'#ffd13d',open*t)
 if(!open){dot(0,-32,14,'#431934');dot(0,-33,11,'#ffac39');dot(0,-35,4,'#461e3a');box(-2,-34,4,9,'#461e3a',1)}
 else{
 for(let i=0;i<18;i++){
 const phase=(t*1.3+i*.73)%1
 star(35*sin(i*123+phase),7-76*phase,5*(1-phase),i%2?'#fffac7':color,t)
 }
 for(let k=0;k<2;k++){
 const y=37+k*13-4*sin(t*6);line(-9,y,0,y-6,'#fff3a1',4);line(9,y,0,y-6,'#fff3a1',4)
 }
 }
 g.restore()
}
function spawn(){
 stageTime=0;pending=0
 const boss=bossMap()&&wave===waves,tier=chapter
 const total=boss?1:min(8,3+Math.floor((level+chapter)*.32)+(wave-1)%2)
 foes=[]
 for(let i=0;i<total;i++){
 const kind=boss?4:species(i)
 const col=Math.ceil(total/Math.ceil(total/4))
 const formation=(chapter+level+wave)%4
 let x=boss?w/2:margin+((i%col)+.5)*(w-2*margin)/col
 let y=clamp(view+h*(boss?.28:.22+Math.floor(i/col)*.18+(i%2)*.071),topY+48,lowY-40)
 if(!boss&&level>1){
 const lane=(i%col)/(col-1)-.5
 if(formation===1)y+=abs(lane)*h*.18
 if(formation===2)y+=lane*h*.2
 if(formation===3){x=margin+(w-2*margin)*(i%2?.82:.18);y=view+h*(.19+.13*Math.floor(i/2))}
 }
 if(hypot(x-p.x,y-p.y)<110)y=clamp(p.y+(p.y<view+h*.53?1:-1)*h*.38,topY+44,lowY-43)
 const hp=boss?[315,640,1060,1580][level/5-1]+tier*(level*8+16):
 Math.round([17,32,19,22,0,34,19,34,27][kind]+level*2+chapter*3+max(0,level-10)*4)
 const e={x,y,hp,max:hp,kind,r:boss?37:[1,5,7,8].includes(kind)?18:15,speed:boss?39:kind===5?0:[65,46,64,49,0,0,78,43,57][kind]+level*2+chapter*2,phase:i*1.7,cd:1.05+i*.22,hit:0,slow:0,born:.56+i*.048}
 move(e,0,0);foes.push(e)
 }
 p.cool=1;p.draw=0;p.recoil=0;p.safe=.85
 play('air',.44,.72)
}
function enter(){
 state='battle';elapsed=0;trap=null;nextTrap=1.7;clearing=0;pointer=null;keys.clear();shots=[];dust=[];labels=[];foes=[];loot=[];walls=[]
 bounds();pending=portal=walking=freeze=flash=0;flashes=[];fallen=[];echoes=[];ramp=0;wave=1;waves=bossMap()?2:level<=3?2:3
 p.x=w/2;p.y=lowY-min(114,h*.18);p.charge=0;p.moving=false;p.pulse=0;p.recoil=0
 view=span
 layout();features();terrain();spawn();checkpoint()
}
function particles(x,y,c,n=8){
 for(let j=0;j<n;j++){const a=Math.random()*tau,r=40+Math.random()*135;dust.push({x,y,vx:r*cos(a),vy:r*sin(a),life:.26+Math.random()*.3,c})}
}
function label(x,y,msg,c){labels.push({x,y,msg,c,life:.68})}
function heal(n){const gain=min(n,p.max-p.hp);p.hp+=gain;if(gain)label(p.x,p.y-25,'+'+gain+' ♥','#92ffb0')}
function harm(){
 if(p.safe>0||clearing)return
 p.hp--;p.safe=.84;shake=7;particles(p.x,p.y,'#ff6055');play('hurt',.91)
}
function hit(e,d,chain=false){
 if(e.hp<=0||e.born>0)return
 const crit=!chain&&Math.random()<p.crit
 d=Math.round(d*(crit?2:1));e.hp-=d;e.hit=.122
 const a=atan2(e.y-p.y,e.x-p.x)
 if(e.kind!==4&&e.kind!==5&&!e.dash)move(e,cos(a)*5,sin(a)*5)
 flashes.push({x:e.x,y:e.y,age:0,life:.19,r:crit?34:22,color:'#b4fffd'})
 if(p.frost)e.slow=1.25
 label(e.x,e.y-19,crit?d+'!':d,crit?'#ffea4e':'#fff')
 particles(e.x,e.y,'#b7fffc',4);play('impact',chain?.19:.57,.9+Math.random()*.22)
 if(!chain&&p.chain){
 const other=foes.filter(f=>f!==e&&f.hp>0&&dist(e,f)<200&&cover(e,f)===Infinity).sort((a,b)=>dist(e,a)-dist(e,b))[0]
 if(other){dust.push({x:e.x,y:e.y,to:other,life:.16,c:'#98fff9',vx:0,vy:0});hit(other,d*.45*p.chain,true)}
 }
 if(e.hp<=0){
 fallen.push({x:e.x,y:e.y,a,r:e.r,id:portrait(e),time:t})
 if(e.kind===7)fractures.push(e)
 kills++;combo=t-lastKill<1.65?combo+1:1;lastKill=t
 particles(e.x,e.y,'#ffde63',17)
 flashes.push({x:e.x,y:e.y,age:0,life:.34,r:e.kind===4?97:46,color:'#ffdf68'})
 freeze=max(freeze,e.kind===4?.064:.022);shake=max(shake,e.kind===4?7:2.7)
 play('break',.65,e.kind===4?.65:1+Math.random()*.12)
 for(let j=0;j<4;j++)loot.push({x:e.x,y:e.y,age:-.046*j,value:0,dx:cos(j*1.58)*130,dy:sin(j*1.58)*130})
 loot.push({x:e.x,y:e.y,value:e.kind===4?12:1,age:0,heart:Math.random()<.043})
 }
}
function shot(from,a,speed,enemy,damage=0,blast=false){
 shots.push({x:from.x,y:from.y,vx:cos(a)*speed,vy:sin(a)*speed,life:5,r:enemy?6:5,enemy,damage,blast,seen:new Set()})
}
function move(o,dx,dy){
 o.x+=dx;o.y+=dy
 for(const a of walls){
 const r=o.r+a.r,l=dist(a,o)
 if(l<r){const angle=atan2(o.y-a.y,o.x-a.x);o.x=a.x+r*cos(angle);o.y=a.y+r*sin(angle)}
 }
 o.x=clamp(o.x,margin+o.r,w-margin-o.r);o.y=clamp(o.y,topY+o.r,lowY-o.r)
}
function enemy(e,dt){
 if(e.hp<=0)return
 if(e.born>0){e.born-=dt;if(e.born<=0)particles(e.x,e.y,'#b89dff',7);return}
 e.hit-=dt;e.slow-=dt;e.cd-=dt
 const a=atan2(p.y-e.y,p.x-e.x),d=dist(e,p),k=e.kind,spd=e.speed*(e.slow>0?.48:1),boss=k===4
 let dir=a,velocity=spd
 if(k>=5&&special(e,a,d,spd,dt))return
 if(k===2||k===3){
 velocity=d>219?spd:d<119?-spd:spd*.6
 if(d>=119&&d<=219)dir+=sin(t*1.4+e.phase)>0?1.57:-1.57
 }else if(k===0)dir+=.48*sin(e.phase+t*3)
 if(k===1&&e.cd<.7&&!e.dash){
 if(e.aim===undefined)e.aim=a
 velocity=0
 if(e.cd<=0){e.dash=.38;e.cd=3.1;play('air',.46,.72)}
 }
 if(e.dash>0){velocity=344;dir=e.aim;e.dash-=dt;if(e.dash<=0){e.dash=0;delete e.aim}}
 if(k>=2&&k<=4&&e.cd<=0){
 const s=148+level*4+chapter*4
 if(boss){
 e.pattern=(e.pattern||0)+1
 const count=7+Math.floor(level/2)+chapter
 if((chapter%3===2||level===chapterLength&&chapter===3)&&e.pattern%3===0){
 for(let j=0;j<10;j++){shot(e,tau*j/10,112,true);shot(e,tau*(j+.5)/10,177,true)}
 }else if(chapter%3===1&&e.pattern%3===0){
 for(let j=0;j<8;j++)shot({x:margin+(j+.5)*(w-2*margin)/8,y:topY},Math.PI/2,144,true)
 }else if(e.pattern%2)for(let j=0;j<count;j++)shot(e,a+tau*j/count,s*.82,true)
 else for(let j=-2;j<=2;j++)shot(e,a+j*.23,s,true)
 e.cd=e.hp<e.max*.5?.87:1.24
 }else{
 for(let j=k===3?-1:0;j<=(k===3?1:0);j++)shot(e,a+j*.27,s,true)
 e.cd=k===2?1.9:2.65
 }
 play('air',.22,1.24)
 }
 if(boss&&e.hp<e.max*.55&&!e.summoned){e.summoned=true;fractures.push(e)}
 if(boss)dir+=sin(t*1.3)*1.36
 for(const f of foes){
 if(f===e)continue
 const l=dist(e,f)
 if(l<e.r+f.r+4&&l>0)move(e,(e.x-f.x)/l*28*dt,(e.y-f.y)/l*28*dt)
 }
 e.vx=cos(dir)*velocity;e.vy=sin(dir)*velocity
 move(e,e.vx*dt,e.vy*dt)
 if(dist(p,e)<p.r+e.r)harm()
}
function orbit(i){return {x:p.x+42*cos(t*3+i*tau/p.guard),y:p.y+42*sin(t*3+i*tau/p.guard)}}
function collect(a){
 profile.gems+=a.value;run+=a.value
 if(a.heart&&p.hp>0)heal(1)
 if(t-pickup>.042){pickup=t;const freq=[784,988,1175,1318,1568][ramp++%5];play('gem',.16,freq/1080)}
}
function step(dt){
 if(freeze>0){freeze-=dt;return}
 flash=max(0,flash-dt*2)
 stageTime+=dt
 // Give the exit more screen space as the room clears.
 const anchor=.55+.24*min(1,portal*1.6)
 view+=(clamp(p.y-h*anchor,0,span)-view)*min(1,dt*8)
 if(walking){
 walking+=dt;p.x+=(w/2-p.x)*dt*10;p.y+=(topY-32-p.y)*dt*7
 if(walking>.5){loot.forEach(collect);loot=[];if(level===chapterLength)finish(true);else upgrade()}
 return
 }
 p.recoil=max(0,(p.recoil||0)-dt)
 for(const f of flashes)f.age+=dt
 flashes=flashes.filter(f=>f.age<f.life)
 fallen=fallen.filter(e=>t-e.time<.32)
 echoes=echoes.filter(f=>t-f.t<.23)
 elapsed+=dt;shake=max(0,shake-33*dt)
 p.safe-=dt;p.cool-=dt;p.pulse-=dt
 let dx=(+keys.has('KeyD')||+keys.has('ArrowRight'))-(+keys.has('KeyA')||+keys.has('ArrowLeft'))
 let dy=(+keys.has('KeyS')||+keys.has('ArrowDown'))-(+keys.has('KeyW')||+keys.has('ArrowUp'))
 if(pointer){dx=(pointer.x-pointer.sx)/32;dy=(pointer.y-pointer.sy)/32}
 const len=hypot(dx,dy)
 p.moving=len>.115
 if(p.moving){
 if(!echoes.length||t-echoes.at(-1).t>.04)echoes.push({x:p.x,y:p.y,t})
 const speed=p.speed*(portal?1.34:1)*dt/max(1,len)
 move(p,dx*speed,dy*speed);p.turn=dx<0?-1:1
 p.draw=0;p.angle=atan2(dy,dx);p.cool=max(.16,p.cool)
 p.charge=min(1,p.charge+dt*p.speed/388*(selected===0?1.35:1))
 }else if(!clearing&&!(trap&&trap.age>1.25&&dist(trap,p)<trap.r)){
 aim(dt)
 }
 if((level>=2||chapter)&&!clearing&&elapsed>=nextTrap){
 trap={x:p.x,y:p.y,r:bossMap()?54:42,age:0};nextTrap=elapsed+3.8
 play('warning',.59)
 }
 if(trap){
 trap.age+=dt
 if(trap.age>1.25){
 if(dist(trap,p)<trap.r)harm()
 if(trap.age-dt<=1.25)particles(trap.x,trap.y,'#ff683e',19)
 if(trap.age>2.65)trap=null
 }
 }
 if(!clearing)touchFeatures(dt)
 for(const e of foes)enemy(e,dt)
 for(const b of shots){
 if(b.life<=0)continue
 const next={x:b.x+b.vx*dt,y:b.y+b.vy*dt}
 if(blockedShot(b,next,b.r)){b.life=0;continue}
 b.x=next.x;b.y=next.y;b.life-=dt
 if(b.enemy){
 for(let i=0;i<p.guard;i++)if(dist(orbit(i),b)<15)b.life=0
 if(b.life>0&&dist(b,p)<p.r+b.r){harm();b.life=0}
 }else for(const e of foes){
 if(e.hp<=0||e.born>0||b.seen.has(e)||dist(b,e)>b.r+e.r)continue
 hit(e,b.damage);b.seen.add(e)
 if(b.blast){particles(e.x,e.y,'#ff8b35',13);for(const q of foes)if(q!==e&&dist(q,e)<105&&cover(e,q)===Infinity)hit(q,b.damage*.8,true)}
 if(b.seen.size>p.pierce){b.life=0;break}
 }
 }
 shots=shots.filter(b=>b.life>0&&b.x>margin-5&&b.x<w-margin+5&&b.y>topY-8&&b.y<lowY+8)
 foes=foes.filter(e=>e.hp>0)
 hatch()
 loot=loot.filter(a=>{
 a.age+=dt
 if(a.age<.16&&a.dx){a.x+=a.dx*dt;a.y+=a.dy*dt}
 if(a.age>.23){
 const k=min(1,dt*(5+a.age*20));a.x+=(p.x-a.x)*k;a.y+=(p.y-a.y)*k
 if(dist(a,p)<14){collect(a);return false}
 }
 return true
 })
 for(const a of dust){a.x+=a.vx*dt;a.y+=a.vy*dt;a.life-=dt}
 for(const a of labels){a.y-=46*dt;a.life-=dt}
 dust=dust.filter(a=>a.life>0);labels=labels.filter(a=>a.life>0)
 if(p.hp<=0){finish(false);return}
 if(!foes.length){
 if(!clearing){
 shots=[];trap=null;clearing=.001
 if(wave<waves){
 pending=.86;play('warning',.42,1.28)
 }else{
 profile.best=max(level,profile.best)
 if(level<chapterLength)profile.progress[chapter]=max(profile.progress[chapter],level)
 save()
 shake=5;flash=.23;chime();play('break',.4,.69)
 for(let j=0;j<26;j++)particles(w/2+cos(j)*48,topY-15,world()[4],2)
 }
 }
 clearing+=dt
 if(pending>0){
 pending-=dt
 if(pending<=0){pending=0;clearing=0;wave++;nextTrap=elapsed+1.7;spawn()}
 }else if(wave===waves){
 portal+=dt
 if(portal>.85&&portal-dt<=.85)save()
 if(portal>.84&&p.y<=topY+55&&abs(p.x-w/2)<45&&p.moving&&dy<=0){
 walking=.001;pointer=null;keys.clear();play('air',.65,1.4);particles(p.x,p.y,'#fffaaa',25)
 }
 }
 }
}
function upgrade(){
 state='choice';pointer=null
 heal(bossMap()?3:selected===2?2:1)
 const pool=skills.filter(s=>(level>=3||!['Twin shot','Star fan','Chain light'].includes(s[0]))&&(p.perks[s[0]]||0)<s[4]),opts=[]
 while(opts.length<3&&pool.length){
 const forced=opts.length===0?(level===1?'Quick draw':level===3?'Twin shot':''):''
 const idx=pool.findIndex(a=>a[0]===forced)
 const s=pool.splice(idx>=0?idx:Math.floor(Math.random()*pool.length),1)[0]
 opts.push([s[0],()=>{p.perks[s[0]]=(p.perks[s[0]]||0)+1;s[5]();level++;enter()},'pick',s[2],s[3],s[1]])
 }
 panel('Choose a blessing','Next  ·  '+chapters[chapter].maps[level],opts,address()+' CLEAR   ·   ♥ '+p.hp+' / '+p.max)
}
function pause(){
 if(state!=='battle')return
 state='pause';pointer=null;keys.clear();save()
 panel('Take a breath','Drag to dodge. Stop to shoot. Fill the ring by moving for a double-damage arrow. Death ends the run. Retry from level 1 without blessings.',[['Resume',()=>state='battle','gold'],[profile.sound?'Mute sound':'Enable sound',()=>{$('mute').click();state='battle';pause()}],['Restart chapter',()=>start(chapter,true)],['End run',()=>finish(false)]],address()+'  ·  '+mapName())
}
function sprite(id,x,y,size,flip=1,tilt=0,squash=1){
 g.save();g.translate(x,y);g.rotate(tilt);g.scale(flip/squash,squash);g.drawImage(art[id],-size/2,-size/2,size,size);g.restore()
}
// Light shafts and drifting petals, mist, dust, snow, sparks or stars are kept behind enemies.
let detail=1,slowFrames=0,samples=0
function weather(){
 const tint=chapters[chapter].colors[3]
 g.save()
 g.globalCompositeOperation='lighter'
 for(let i=0;i<3;i++){
  const x=w*(.23+i*.42)+sin(.27*t+i)*23
  const shaft=g.createLinearGradient(x,0,x-h*.45,h)
  shaft.addColorStop(0,tint+'20');shaft.addColorStop(1,tint+'00')
  g.fillStyle=shaft;g.beginPath();g.moveTo(x,0);g.lineTo(x+42,0)
  g.lineTo(x+130-h*.48,h);g.lineTo(x-h*.48,h);g.fill()
 }
 const rate=[23,-11,9,53,-44,-7][chapter]
 for(let i=0;i<detail*56;i++){
  const depth=.43+.56*(i*31%71)/71
  const x=(i*113.76+sin(t*.74+i)*23+w)%w
  const y=((i*73+(t*rate-view*.27)*depth)%h+h)%h
  const k=.5+.5*sin(t*1.67+i)
  g.globalAlpha=.23+.4*k
  if(chapter===0)dot(x,y,3.3*depth,'#ffb3ab',1.5*depth,t+i)
  else if(chapter===4)line(x,y,x+1,y+depth*5,'#ff9730',1.5)
  else if(chapter===5)star(x,y,depth*(1.4+3*k),tint,t*.4)
  else dot(x,y,depth*2.1,chapter===3?'#fffaff':tint)
  if(i%6===0&&chapter!==3)glow(x,y,9,tint+'76')
 }
 g.restore()
}
function paint(){
 g=ctx;g.setTransform(1,0,0,1,0,0);g.drawImage(bg,0,-Math.round(view*scale));g.scale(scale,scale)
 if(state!=='menu')weather()
 else for(let i=0;i<31;i++){
 const x=(i*113.76+sin(t+i)*12+w)%w,y=(i*73-t*13%h+h)%h
 g.globalAlpha=.48+sin(t*2+i)*.43;star(x,y,2+i%4,'#fffdad')
 }
 g.globalAlpha=1
 if(state==='menu'){
 const wide=w>h,x=w*(wide?.28:.5),y=h*(wide?.82:.55),size=wide?h*.42:min(h*.335,286)
 dot(x,y,size*.24,'#08295192',size*.06)
 sprite('keeper'+selected,x,y-size*.295+4*sin(t*2.8),size,1,.05*sin(t*2))
 for(let j=0;j<7;j++){
 const a=t*.74+j*tau/7,X=x+cos(a)*size*.414,Y=y-size*.28+sin(a)*size*.28
 glow(X,Y,15,'#ffdc3e96');star(X,Y,6,'#fff8a0',a)
 }
 return
 }
 g.save()
 g.translate(0,-view);gate()
 if(shake)g.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake)
 drawFeatures()
 if(trap){
 dot(trap.x,trap.y,trap.r,'#fc1f435e')
 ring(trap.x,trap.y,trap.r,'#ff394e',3)
 if(trap.age<1.25)ring(trap.x,trap.y,trap.r*trap.age/1.25,'#ffe5a4',2)
 else {
 dot(trap.x,trap.y,trap.r,'#ff512bb0')
 for(let i=0;i<9;i++)star(trap.x+cos(i*2.4+t)*i*4,trap.y+sin(i*2.4+t)*i*4,5,'#ffdc6b',t)
 }
 if(dist(p,trap)<trap.r)text('MOVE!',trap.x,trap.y-trap.r-13,14,'#ffdd7b')
 }
 for(const a of loot){
 const Y=a.y-min(24,abs(sin(a.age*13))*16)
 glow(a.x,Y,15,'#ffe461a3')
 if(a.heart)text('♥',a.x,Y,16,'#ff6581')
 else if(a.value){dot(a.x,Y,8,'#ba5621');dot(a.x,Y-1,7,'#ffbf30');star(a.x,Y-1,6,'#fffbc2',t*5)}
 else star(a.x,Y,5,'#ffea67',t*4)
 }
 for(const e of foes){
 if(e.born>0){
 ring(e.x,e.y,19+4*sin(t*12),'#ff4c82',3);dot(e.x,e.y,16,'#45153b99')
 star(e.x,e.y,15,'#ff848b',t*3);continue
 }
 telegraph(e)
 if(e.aim!==undefined&&!e.dash){
 const X=e.x+cos(e.aim)*135,Y=e.y+sin(e.aim)*135
 line(e.x,e.y,X,Y,'#ff243966',21);line(e.x,e.y,X,Y,'#fff6b8',2)
 }
 const boss=e.kind===4,fly=e.kind===2||e.kind===6
 const bob=sin(t*(fly?6:4)+e.phase)
 dot(e.x,e.y+e.r*.66,e.r*1.15,'#10204061',e.r*.53)
 if(e.slow>0)ring(e.x,e.y,e.r+2,'#afffff')
 if(e.hit>0)glow(e.x,e.y,e.r*2,'#fffbe7')
 sprite(portrait(e),e.x,e.y-(e.lift||0)-(fly?9:4)+bob*2,e.r*(fly?3.92:boss?3.22:3.45),e.x<p.x?1:-1,bob*.105,e.hit>0?1-.16*sin(Math.PI*e.hit/.122):1+bob*.04)
 if(!boss&&e.hp<e.max){
 box(e.x-15,e.y-29,30,5,'#201731');box(e.x-14,e.y-28,28*e.hp/e.max,3,'#ff5767')
 }

 }
 for(const e of fallen){
 const u=(t-e.time)/.32
 g.globalAlpha=1-u*u
 sprite(e.id,e.x+cos(e.a)*u*32,e.y-6+sin(e.a)*u*22-18*sin(Math.PI*u),e.r*3.4*(1-u*u),1,cos(e.a)*u*1.7,1-.2*sin(u*tau))
 }
 g.globalAlpha=1
 for(const a of dust){
 g.globalAlpha=min(1,a.life*5)
 if(a.to)line(a.x,a.y,a.to.x,a.to.y,a.c,4)
 else star(a.x,a.y,3+a.life*5,a.c,t*5)
 }
 g.globalAlpha=1
 if(p.pulse>0)ring(p.x,p.y,100-p.pulse*200,'#d6ffff',p.pulse*11)
 for(const e of echoes){g.globalAlpha=.64*(1-(t-e.t)/.23);star(e.x,e.y+9,8,'#88ffff',t*5)}
 g.globalAlpha=1
 box(p.x-25,p.y-45,50,7,'#151f42',3);box(p.x-24,p.y-44,48*max(0,p.hp)/p.max,5,'#77ff78',2)
 for(let n=1;n<p.max;n++)line(p.x-24+n*48/p.max,p.y-44,p.x-24+n*48/p.max,p.y-39,'#18405096',1)
 dot(p.x,p.y+10,21,'#0a18365e',9)
 ring(p.x,p.y,25,'#11395588',3)
 if(p.charge>0)ring(p.x,p.y,25,p.charge===1?'#fffc75':'#40faff',3.6,-tau/4,-tau/4+tau*p.charge)
 if(p.safe>0&&elapsed>1)g.globalAlpha=.72+.24*sin(t*25)
 if(p.charge===1){
 for(let i=0;i<7;i++){const a=i*tau/7+t*2;star(p.x+cos(a)*29,p.y+sin(a)*29,2.8,'#fffda7',t)}
 }
 const recoil=sin(Math.PI*p.recoil/.115)*3
 sprite('keeper'+selected,p.x-cos(p.angle)*recoil,p.y-7-sin(p.angle)*recoil+(p.moving?-abs(sin(t*12))*4:sin(t*4)),73,p.turn,p.moving?sin(t*12)*.102:-p.draw*.045,1-p.recoil*.61)
 bow()
 g.globalAlpha=1
 for(let j=0;j<p.guard;j++){const a=orbit(j);star(a.x,a.y,10,'#fffb7b',t*3)}
 for(const b of shots){
 if(!b.enemy){
 const color=b.blast?'#ffa44a':'#7dfaff'
 const a=atan2(b.vy,b.vx)
 line(b.x,b.y,b.x-b.vx*.078,b.y-b.vy*.078,color+'39',5)
 glow(b.x,b.y,14,color+'98')
 arrow(b.x,b.y,a,29,b.blast);continue
 }
 const col=b.tint||'#ff3148'
 glow(b.x,b.y,20,col+'92')
 for(let n=5;n>=1;n--)dot(b.x-b.vx*.012*n,b.y-b.vy*.012*n,b.r*(1-n*.14),col+'75')
 line(b.x,b.y,b.x-b.vx*.024,b.y-b.vy*.024,'#fffff1c0',3)
 dot(b.x,b.y,b.r+2,b.enemy?'#701f4c':'#0f628e');dot(b.x,b.y,b.r+1,col);dot(b.x-1,b.y-1,b.r*.55,b.enemy?'#fff797':'white')
 }
 for(const a of labels){g.globalAlpha=min(1,a.life*5);text(a.msg,a.x,a.y,15,a.c)}
 g.globalAlpha=1; for(const f of flashes){
 const q=f.age/f.life
 g.globalAlpha=1-q;ring(f.x,f.y,4+q*f.r,f.color,4*(1-q)+.6)
 star(f.x,f.y,(1-q)*f.r*.66,'#ffffff',q)
 }
 g.globalAlpha=1
 if(portal&&!walking){
 const dy=p.y-topY
 if(dy>90)for(let n=1;n<=5;n++){
 const k=(n+t*2%1)/6
 star(p.x+(w/2-p.x)*k,p.y-dy*k,3+3*sin(k*Math.PI),'#fff095',t)
 }
 }
 g.restore()
 if(pointer&&!walking){
 const a=atan2(pointer.y-pointer.sy,pointer.x-pointer.sx),r=min(32,hypot(pointer.x-pointer.sx,pointer.y-pointer.sy))
 dot(pointer.sx,pointer.sy,44,'#0a104682');ring(pointer.sx,pointer.sy,44,'#aecbff99');dot(pointer.sx+cos(a)*r,pointer.sy+sin(a)*r,18,'#65edffee')
 ring(pointer.sx+cos(a)*r,pointer.sy+sin(a)*r,17,'#c8ffff',2)
 }
 const Y=30
 if(!portal||portal<.94){
 box(w/2-92,8,184,46,'#0f173bdc',22)
 text(address(),w/2-56,Y,11,'#f8eeaf')
 for(let j=1;j<=waves;j++){
 const x=w/2-9+(j-1)*36
 const done=portal||j<wave||(pending&&j===wave)
 if(j>1)line(x-27,Y,x-9,Y,'#7994bc',3)
 dot(x,Y,14,j===wave?'#54eaff':'#495779');dot(x,Y,12,done?'#1d9174':'#121935')
 if(done)text('✓',x,Y,13)
 else sprite(bossMap()&&j===waves?'elder'+elder():portrait({kind:species(0,j)}),x,Y-1,29)
 }
 }
 const edge=w>h?margin:12
 box(edge,13,69,33,'#132043db',16);text('✦ '+run,edge+34,29,14,'#ffdf6b')
 box(w-edge-35,11,36,36,'#182744eb',12)
 for(const x of [w-edge-22,w-edge-13])line(x,Y-7,x,Y+5,'white',4)
 const boss=foes.find(e=>e.kind===4)
 if(boss){box(w/2-92,58,184,10,'#180e31');box(w/2-90,60,180*boss.hp/boss.max,6,'#ff456c')}
 if(chapter===0&&level===1&&wave===1&&elapsed<6&&!pending)text(p.charge===1?'Release for a power shot!':'Drag to move   •   Stop to shoot',w/2,h-26,14)
 if(elapsed<2&&wave===1){
 g.globalAlpha=clamp((2-elapsed)*3,0,1)
 text(mapName(),w/2,82,19,'#ffe69b');g.globalAlpha=1
 }
 if(p.charge===1&&!portal&&p.y-view>114)text('READY',p.x,p.y-view-54,11,'#ffef72')
 if(combo>=3&&t-lastKill<1.45&&!portal)text(combo+' combo!',w/2,90,21,'#ffea83')
 if(pending>0)text('WAVE '+(wave+1),w/2,h*.34,26,'#fff5b3')
 if(portal&&!walking){
 const y=clamp(topY+89-view,82,h*.4)
 if(portal<.94)text('MAP CLEAR!',w/2,h*.43,29,'#fff89f')
 else if(p.y>topY+119){
 box(w/2-98,y-16,196,32,'#101739d9',15);text('Walk up through the gate',w/2,y,13,'#fff1a3')
 }
 }
 if(state==='battle'&&(flash>0||walking)){
 g.globalAlpha=walking?min(1,walking*2.2):flash
 box(0,0,w,h,walking?'#d4fff7':'#fff9d4',0);g.globalAlpha=1
 }
}
canvas.onpointerdown=e=>{
 if(state!=='battle'||pointer)return
 const x=e.clientX*w/innerWidth,y=e.clientY*h/innerHeight
 if(x>w-(w>h?margin:12)-46&&y<56)return pause()
 pointer={id:e.pointerId,x,y,sx:x,sy:y};canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
 if(!pointer||pointer.id!==e.pointerId)return
 pointer.x=e.clientX*w/innerWidth;pointer.y=e.clientY*h/innerHeight
 const d=hypot(pointer.x-pointer.sx,pointer.y-pointer.sy)
 if(d>46){pointer.sx=pointer.x-(pointer.x-pointer.sx)*46/d;pointer.sy=pointer.y-(pointer.y-pointer.sy)*46/d}
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(pointer?.id===e.pointerId)pointer=null}
canvas.addEventListener('touchstart',e=>e.preventDefault(),{passive:false})
window.oncontextmenu=e=>e.preventDefault()
window.onkeydown=e=>{if(e.code==='Escape')pause();keys.add(e.code)}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>{keys.clear();pointer=null}
document.onvisibilitychange=()=>{previous=0;keys.clear();pointer=null;save();syncMusic()}
function frame(now){
 let dt=previous?min(.065,(now-previous)/1000):0;previous=now
 if(state==='battle'){
  if(dt>.023)slowFrames++
  if(++samples>=90){detail=slowFrames>25?.42:1;samples=slowFrames=0}
 }
 if(state==='menu'||state==='battle')t+=dt
 while(dt>0&&state==='battle'){const sub=min(dt,1/100);step(sub);dt-=sub}
 syncMusic();paint();requestAnimationFrame(frame)
}
resize()
Promise.all(['keeper0','keeper1','keeper2','imp0','imp1','imp2','imp3','elder0','elder1','elder2','spitter','moth','geode','burrow'].map(id=>new Promise((resolve,reject)=>{
 const img=new Image();art[id]=img;img.onload=resolve;img.onerror=reject;img.src=id+'.webp'
}))).then(()=>{$('loading').hidden=true;menu();requestAnimationFrame(frame)}).catch(()=>$('loading').textContent='Reload to grow the grove.')
