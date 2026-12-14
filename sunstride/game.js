import * as T from '../vesper/three.module.js'
import {wake,quiet,mute,score,fx} from './sound.js'
const $=s=>document.querySelector(s),canvas=$('canvas'),play=$('#play')
const {sin,cos,PI,abs,min,max,random,floor}=Math
const clamp=x=>min(1,max(0,x)),smooth=x=>x*x*(3-2*x)
const names=['Jade Falls','Frostspire','Cinder Rift']
const palettes=[
 ['#67cddd','#ffedb7',0x426b59,0x90bf3d,0xc4a36d,0x40cac9,'palm'],
 ['#5666b8','#ffcbe4',0x40577b,0xd6fcff,0x9ab6cd,0x7ee3ff,'pine'],
 ['#56264b','#ff9351',0x39293e,0x8e4536,0x986556,0xff571a,'crystal']
]
const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,1,.1,135)
const geo={},mat=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.95,side:T.DoubleSide})
let renderer,hero,torso,scarf,shadow,sky,road,oldRoad,legs=[],arms=[],coins=[],hazards=[]
const light=new T.DirectionalLight(0xffe2ac,2.18)
light.position.set(-6,10,4);scene.add(light,new T.HemisphereLight(0xfffaff,0xc2a2c1,1.69))
const colored=new T.MeshLambertMaterial({flatShading:true}),lit=new T.MeshBasicMaterial()
Object.assign(geo,{box:new T.BoxGeometry(),rock:new T.DodecahedronGeometry(.5),point:new T.ConeGeometry(.5,1,6),pillar:new T.CylinderGeometry(.5,.37,1,7),coin:new T.CylinderGeometry(.31,.31,.11,12).rotateX(PI/2),gem:new T.OctahedronGeometry(.36)})
function unpack(buf){
 const v=new DataView(buf),color=new T.Color()
 let pos=0
 function u16(){pos+=2;return v.getUint16(pos-2,true)}
 while(pos<buf.byteLength){
  const id=new TextDecoder().decode(new Uint8Array(buf,pos,12)).split('\0')[0];pos+=12
  const n=u16(),count=u16(),pts=[],colors=[],idx=[]
  for(let j=0;j<n;j++){
   for(let k=0;k<3;k++){pts.push(v.getInt16(pos,true)/3000);pos+=2}
   color.setRGB(v.getUint8(pos)/255,v.getUint8(pos+1)/255,v.getUint8(pos+2)/255,T.SRGBColorSpace);pos+=3
   colors.push(color.r,color.g,color.b)
  }
  for(let j=0;j<count;j++)idx.push(u16())
  const g=geo[id]=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(idx);g.computeVertexNormals()
 }
}
function part(parent,id,x=0,y=0,z=0){
 const o=id?new T.Mesh(geo[id],mat):new T.Group()
 o.position.set(x,y,z);parent.add(o);return o
}
function explorer(){
 hero=part(scene);torso=part(hero,'torso');scarf=part(torso,'scarf',-.18,.63,.21)
 for(const s of [-1,1]){
  const leg=part(hero,'thigh',s*.134),arm=part(torso,'arm',s*.318,.522,0)
  legs.push([leg,part(leg,'boot',0,-.397,0)]);arms.push([arm,part(arm,'forearm',0,-.307,0)])
 }
 shadow=new T.Mesh(new T.CircleGeometry(.55,22),new T.MeshBasicMaterial({color:0x261428,transparent:true,opacity:.49,depthWrite:false}))
 shadow.rotation.x=-PI/2;scene.add(shadow)
}
function pose(){
 const stride=distance*1.46,air=jump>0,low=slide>0,run=mode!=='title'
 const k=run?sin(stride):0
 hero.position.set(x,.864+height+(low?-.54:run?.075*k*k:.015*sin(time*3)),-z)
 torso.rotation.set(low?-1.11:run?-.22:-.04,.17*k,-.16*(lane*1.75-x))
 scarf.rotation.set(.19+.14*sin(time*14),-.45+.26*sin(time*8),.21)
 legs.forEach(([hip,knee],i)=>{
  const s=i?1:-1,a=k*s
  hip.rotation.x=low?1.45:air?.33+s*.82:run?.28+a*.85:s*.1
  knee.rotation.x=low?-.26:air?-1.35:run?-.16-1.16*max(0,cos(stride)*s):-.09
  arms[i][0].rotation.x=low?-.99:air?-.25-s*.9:-.49-a*.86
  arms[i][0].rotation.z=s*(air?.73:.16)
  arms[i][1].rotation.x=low?.21:run?1.24:.23
 })
 shadow.position.set(x,.045,-z);shadow.scale.set(.87,1.42,1);shadow.material.opacity=.48-height*.125
 shadow.visible=!hazards.some(h=>h.type==='gap'&&abs(z-h.z)<2)
}
const roadLen=108
let mode='title',z=0,distance=0,x=0,lane=0,turn=0,chosen=0,zone=0,stage=0,time=0,jump=0,height=0,slide=0,total=0,best=0,bonus=false,speed=10,previous=0,angle=0,lastStep=0
try{best=Number(localStorage.sunstrideBest)||0}catch{}
function course(){
 zone=floor(stage/2)%3
 turn=stage===0?1:stage%2===1?0:random()<.5?-1:1
 const [top,horizon,stone,grass,tile,water,tree]=palettes[zone]
 scene.fog=new T.FogExp2(horizon,.023)
 sky.style.background='linear-gradient('+top+','+horizon+' 39%,'+horizon+' 62%,'+top+')'
 const group=road=part(scene),batches={},dummy=new T.Object3D(),col=new T.Color()
 let barrier=0
 const put=(id,x,y,z,w,h=w,d=w,c=0xffffff,rot=0,tilt=0,bright=false)=>{
  dummy.position.set(x,y,-z);dummy.rotation.set(0,rot,tilt);dummy.scale.set(w,h,d);dummy.updateMatrix()
  const key=id+(bright?'Lit':'')+barrier
  const batch=batches[key]??={id,bright,barrier,items:[]}
  batch.items.push([dummy.matrix.clone(),col.set(c).clone()])
 }
 const box=(...a)=>put('box',...a)
 function torch(x,z){
  put('pillar',x,.65,z,.34,1.5,.34,0x382234)
  box(x,1.36,z,.5,.23,.5,0xc58427)
  put('point',x,1.93,z,.46,1.04,.47,0xff6a13,0,.09,true)
  put('point',x,1.75,z,.32,.83,.49,0xffed69,0,-.18,true)
 }
 function arch(z){
  for(const s of [-1,1]){
   put('idol',3.55*s,0,z,1.38)
   torch(2.92*s,z-1.61)
   for(let j=0;j<5;j++)box(s*(2.74-j*.14),4.22+j*.23,z,.68,.27,1.44,stone)
  }
  box(0,5.43,z,10,.64,1.97,stone);box(0,5.85,z,10.4,.22,2.16,grass)
  box(0,5.02,z,8.7,.15,1.58,0xe3a647)
  for(let j=-4;j<=4;j++)box(j,5.41,z-1,.36,.36,.12,0xf6b935,0,.785)
  put('gem',0,5.32,z-1.13,2,2,1.2,0x41fadd,0,0,true)
 }
 hazards=[];coins=[]
 const patterns=stage?['wall','gap','slide','wall','jump','gap']:['jump','slide','wall']
 const slots=stage<2?[24,48,74]:stage<5&&!bonus?[20,38,58,78]:[16,32,48,64,80]
 slots.forEach((at,i)=>{
  const type=stage?patterns[floor(random()*patterns.length)]:patterns[i]
  const safe=stage?floor(random()*3)-1:-1
  barrier=at
  hazards.push({z:at,type,safe})
  if(type==='wall'){
   for(const l of [-1,0,1])if(l!==safe){
    put('idol',l*1.75,0,at,.91)
    box(l*1.75,.18,at-1,1.5,.23,.19,0xff5023)
   }
  }else if(type==='slide'){
   for(const s of [-1,1])put('idol',s*2.87,0,at,.97)
   box(0,1.94,at,5.9,1.41,.87,0x512638)
   box(0,2.73,at,6.3,.27,1,0xc06120)
   for(let k=-4;k<=4;k++){
    put('point',k*.55,1.23,at,.32,.48,.36,0xffdc8c,0,PI)
    box(k*.55,1.93,at-.46,.29,.29,.08,0xff9f1b,0,.785,true)
   }
  }else if(type==='jump'){
   box(0,.46,at,6,.92,.74,0x733422)
   for(let k=-5;k<=5;k++)box(k*.55,.48,at-.39,.27,.78,.09,0xffb126,0,-.42)
   box(0,.91,at,6.12,.13,.89,0xff5925)
  }else for(const v of [-2.15,2.15])box(0,.035,at+v,6,.055,.24,0xffb223)
  for(let j=-4;j<=2;j++){
   const y=type==='jump'||type==='gap'?.9+max(0,1.67-.31*j*j):type==='slide'?.59:1
   coins.push({x:type==='wall'?safe*1.75:0,y,z:at+j*1.71})
  }
 })
 barrier=0
 for(let d=stage?4:-8;d<roadLen-4;d+=2){
  if(hazards.some(h=>h.type==='gap'&&abs(h.z-d-1)<2))continue
  box(0,-.5,d+1,6.02,.78,2.01,stone)
  for(let i=-1;i<=1;i++){
   const c=col.set(tile).multiplyScalar(.78+random()*.36).getHex()
   box(i*1.81,-.11,d+1,1.79,.22,1.97,c)
   for(let j=0;j<2;j++)box(i*1.81+random()*1.45-.74,.004,d+.22+random()*1.56,.04+random()*.16,.009,.046,stone,random()*3)
  }
  for(const s of [-1,1]){
   box(2.86*s,.029,d+1,.36,.27,1.96,d%6?stone:grass)
   box(s*2.62,.012,d+1,.068,.033,2,0xf3bd64)
   if(d%8===0){
    put('pillar',s*2.43,-5,d,.88,9,.99,stone)
    if(d%16===0)torch(s*2.93,d)
   }
  }
 }
 if(stage)box(0,-.49,3.5,6,.98,1,tile)
 box(0,-.54,roadLen-.45,6.12,1.08,7.11,tile)
 for(const s of [-1,1]){
  if(!turn||turn===s){
   barrier=1000+s
   for(let j=0;j<22;j++)box(s*(4.02+2*j),-.5,roadLen,1.99,1,6,tile)
   for(const side of [-1,1])box(s*23,.042,roadLen+side*2.77,40,.18,.38,grass)
  }
  barrier=0
  put('idol',s*2.7,0,roadLen+3.84,1.21)
 }
 arch(10);arch(90)
 for(let j=0;j<30;j++){
  const d=j*3.9-6
  if((stage&&d<9)||d>97)continue
  for(const s of [-1,1]){
   const far=j%2,dx=s*(far?17+random()*15:6.5+random()*6),h=far?random()*22+2:random()*6-4
   const w=far?11:5.9
   put('pillar',dx,h-12,d,w,24,w,stone,j)
   put('pillar',dx,h,d,w*1.04,.57,w*1.04,grass,j)
   if(j%7===3)put('spire',dx,h+.21,d,1.34,1.34,1.34,zone===1?0xd6edff:0xffe8ce,.74)
   else put(tree,dx,h+.23,d,1+random()*.45,1+random()*.85,1.32,0xffffff,j)
   if(!far&&j%6===0){
    box(dx-s*2.9,h-8,d,.31,16,2.6,water)
    for(let a=0;a<5;a++)box(dx-s*3.07,h-8,d-1+random()*2,.13,16,.088,zone===2?0xffc335:0xc1ffff)
   }
   if(!far)for(let k=0;k<4;k++){
    put('rock',s*(4+random()*1.86),-.86,d+k,2,1.4,2,stone,j)
    put('point',s*(3.46+random()),.13,d+k,.75,random()*2,.62,grass,0,s*(random()-.6))
   }
  }
 }
 for(let j=-1;j<12;j++)box(0,-9,j*10,175,.5,10,water)
 for(const {id,items,bright,barrier} of Object.values(batches)){
  const mesh=new T.InstancedMesh(geo[id],geo[id].attributes.color?mat:bright?lit:colored,items.length)
  items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
  mesh.userData.barrier=barrier;group.add(mesh)
 }
 $('#zone').textContent=names[zone]
}
function remove(group){
 if(!group)return
 scene.remove(group);group.children.forEach(m=>m.dispose?.())
}
const coinMesh=new T.InstancedMesh(geo.coin,new T.MeshStandardMaterial({color:0xffb000,emissive:0x914500,metalness:.3}),40)
const gleam=new T.InstancedMesh(geo.gem,new T.MeshBasicMaterial({color:0xfff896}),40)
const token=new T.Object3D()
for(const mesh of [coinMesh,gleam]){scene.add(mesh);mesh.frustumCulled=false}
function draw(){
 pose()
 for(const o of road.children)if(o.userData.barrier)o.visible=z<o.userData.barrier+.73
 let n=0
 for(const c of coins)if(!c.used&&c.z>z-1&&c.z<z+50){
  token.position.set(c.x,c.y+.068*sin(time*4+c.z),-c.z)
  token.rotation.y=time*2.7+c.z*.1;token.scale.setScalar(1);token.updateMatrix()
  coinMesh.setMatrixAt(n,token.matrix)
  token.scale.set(.47,.63,.44);token.updateMatrix();gleam.setMatrixAt(n++,token.matrix)
 }
 for(const mesh of [coinMesh,gleam]){mesh.count=n;mesh.instanceMatrix.needsUpdate=true}
 const lead=chosen&&(!turn||turn===chosen)?chosen*.32*smooth(clamp((z-roadLen+4)/4)):0
 const yaw=(angle-Math.sign(angle)*.32)*(1-smooth(clamp(z/7)))-lead,intro=mode==='title'
 const range=(camera.aspect<.6?5.3:4.45)+(intro?-.92:0)
 camera.position.set(x*.61+sin(yaw)*range,(intro?2.56:3.27)+height*.21,-z+cos(yaw)*range)
 camera.rotation.order='YXZ';camera.rotation.set(intro?-.113:-.236,yaw,-.045*sin(yaw*2))
 renderer.render(scene,camera)
}
function reset(){
 remove(oldRoad);remove(road);oldRoad=null
 stage=distance=total=turn=chosen=angle=x=lane=z=jump=height=slide=lastStep=0
 speed=10;bonus=false;course()
}
function menu(title,tag,button){
 $('main').hidden=false;$('#pause').hidden=$('#stats').hidden=true
 $('#cue').textContent=$('#zone').textContent=''
 $('h1').textContent=title;$('#tag').textContent=tag
 $('#record').textContent=(mode==='over'?total+' coins   ·   ':'')+'Best '+best+' m'
 play.textContent=button
}
function lose(reason){
 mode='over';fx('crash');best=max(best,floor(distance))
 try{localStorage.sunstrideBest=best}catch{}
 menu(floor(distance)+' m',reason,'Run again')
}
function input(dir){
 if(mode!=='run')return
 if(dir==='up'){
  if(jump<.05){slide=0;jump=.88;fx('jump')}
 }else if(dir==='down'){
  jump=height=0;slide=.81;fx('slide')
 }else{
  const s=dir==='left'?-1:1
  if(roadLen-z<=min(21,speed*1.43)){
   chosen=s;fx('turn')
  }else lane=max(-1,min(1,lane+s))
 }
}
function advance(dt){
 speed=min(18,10+distance*.008)
 z+=dt*speed;distance+=dt*speed
 const remain=roadLen-z
 x+=(lane*1.75-x)*(1-Math.exp(-dt*17))
 jump=max(0,jump-dt);height=jump*(.88-jump)*9.92;slide=max(0,slide-dt)
 if(floor(distance/2.15)>lastStep){
  lastStep=floor(distance/2.15);if(!jump&&!slide)fx('step')
 }
 let cue=''
 for(const h of hazards){
  const d=h.z-z
  if(d>1&&d<speed*(h.type==='wall'?1.19:.72)&&stage<2)cue=h.type==='wall'?(h.safe===-1?'← Left':h.safe===1?'Right →':'Center'):h.type==='slide'?'↓ Slide':'↑ Jump'
  if(abs(d)<(h.type==='gap'?1.88:.54)){
   if(h.type==='wall'&&abs(x-h.safe*1.75)>.83)return lose('Dodge the guardians')
   if(h.type==='slide'&&!slide)return lose('Slide under the gate')
   if(h.type==='gap'&&height<.08)return lose('Jump across the gap')
   if(h.type==='jump'&&height<.87)return lose('Jump over the barrier')
  }
 }
 for(const c of coins)if(!c.used&&abs(c.z-z)<.7&&abs(x-c.x)<.91&&abs(height+1-c.y)<1.24){
  c.used=true;total+=bonus?2:1;fx('coin',total)
 }
 if(remain<=min(21,speed*1.43)){
  cue=chosen&&(!turn||turn===chosen)?(chosen===1?'Right ✓':'✓ Left'):turn===1?'Turn right →':turn===-1?'← Turn left':'← Safe   •   Double coins →'
  lane=0
 }
 if(remain<=0){
  if(!chosen||turn&&chosen!==turn)return lose(turn===1?'Swipe right at the bend':turn===-1?'Swipe left at the bend':'Choose a path')
  bonus=!turn&&chosen===1
  angle=chosen*PI/2
  remove(oldRoad);oldRoad=road
  // The new causeway replaces the selected branch past the corner.
  oldRoad.rotation.y=angle;oldRoad.position.x=chosen*roadLen
  for(const mesh of oldRoad.children)if(mesh.userData.barrier===1000+chosen)mesh.visible=false
  stage++;z=-remain;x=lane=chosen=0;course();cue=names[zone];fx('turn')
 }
 if(z>8&&oldRoad){remove(oldRoad);oldRoad=null}
 if(stage&&z<10)cue=names[zone]+(bonus?'  ×2':'')
 if($('#cue').textContent!==cue)$('#cue').textContent=cue
 if($('#meters').textContent!==floor(distance)+' m')$('#meters').textContent=floor(distance)+' m'
 if($('#coins').textContent!=='◆ '+total)$('#coins').textContent='◆ '+total
}
function start(){
 if(play.disabled||mode==='run')return
 if(mode==='over')reset()
 mode='run';wake();previous=performance.now()
 $('main').hidden=true;$('#pause').hidden=$('#stats').hidden=false;$('#zone').textContent=names[zone]
}
function pause(){
 if(mode!=='run')return
 mode='pause';quiet();menu('Paused',names[zone]+' · '+floor(distance)+' m','Resume')
}
play.onclick=start;$('#pause').onclick=pause
$('#mute').onclick=e=>e.currentTarget.textContent=mute()?'♫ Off':'♫ On'
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
addEventListener('blur',pause)
addEventListener('keydown',e=>{
 if(e.repeat)return
 if(e.code==='Escape'||e.code==='KeyP'){if(mode==='pause')start();else pause();return}
 if(e.code==='Space'||e.code==='Enter'){e.preventDefault();if(mode!=='run')start();else input('up')}
 if(e.key.startsWith('Arrow')){e.preventDefault();input(e.key.slice(5).toLowerCase())}
})
let finger
canvas.onpointerdown=e=>{
 if(!e.isPrimary)return
 finger=e;canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
 if(!finger||finger.pointerId!==e.pointerId)return
 const a=e.clientX-finger.clientX,b=e.clientY-finger.clientY
 if(max(abs(a),abs(b))<21)return
 input(abs(a)>abs(b)?a<0?'left':'right':b<0?'up':'down')
 finger=null
}
canvas.onpointerup=e=>{canvas.onpointermove(e);finger=null}
canvas.onpointercancel=()=>finger=null
function resize(){
 camera.aspect=innerWidth/innerHeight
 camera.fov=camera.aspect<.65?67:55;camera.updateProjectionMatrix()
 renderer.setPixelRatio(min(1.65,devicePixelRatio,Math.sqrt(1400000/(innerWidth*innerHeight))))
 renderer.setSize(innerWidth,innerHeight,false);draw()
}
function frame(now){
 let dt=min(.085,max(0,(now-previous)*.001));previous=now
 if(mode==='run'||mode==='title'){
  time+=dt
  if(mode==='run'){
   score(zone)
   while(dt>0&&mode==='run'){const step=min(dt,1/90);advance(step);dt-=step}
  }
  draw()
 }
 requestAnimationFrame(frame)
}
try{
 const data=await fetch('relic.bin')
 if(!data.ok)throw Error('Missing scenery')
 unpack(await data.arrayBuffer())
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
 renderer=context?new T.WebGLRenderer({canvas,context,alpha:true,antialias:true}):(await import('./software.js')).software(canvas)
 sky=document.body;explorer();reset();resize();addEventListener('resize',resize)
 menu('SUNSTRIDE','◆  Lost kingdoms  ◆','Start run');play.disabled=false
 requestAnimationFrame(frame)
}catch(error){
 console.error(error);play.textContent='Reload game';play.disabled=false;play.onclick=()=>location.reload()
 $('#record').textContent='3D unavailable. Check WebGL and reload.'
}
