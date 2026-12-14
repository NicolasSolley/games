import * as T from '../vesper/three.module.js'
import {wake,quiet,mute,score,fx} from './sound.js?v=2'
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
let renderer,hero,torso,scarf,shadow,sky,road,legs=[],arms=[]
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
const bodyMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.83})
let head,tail,hips,stride=0,duck=0
function explorer(){
 hero=part(scene);hips=part(hero);torso=part(hips,'torso')
 head=part(torso,'head',0,.586,-.015);tail=part(head,'tail',0,.128,.15)
 scarf=part(torso,'scarf',-.065,.508,.082)
 for(const s of [-1,1]){
  const leg=part(hips,'thigh',s*.09,0,0),arm=part(torso,'arm',s*.199,.436,0)
  legs.push([leg,part(leg,'boot',0,-.42,0)])
  arms.push([arm,part(arm,'forearm',0,-.314,0)])
 }
 hero.traverse(o=>{if(o.isMesh)o.material=bodyMaterial})
 shadow=new T.Mesh(new T.CircleGeometry(.42,26),new T.MeshBasicMaterial({color:0x140e1a,transparent:true,depthWrite:false}))
 shadow.rotation.x=-PI/2;scene.add(shadow)
}
function pose(px,pz,heading,turnLean){
 const run=mode!=='title',air=clamp(height*1.9),k=run?sin(stride):0
 const lean=turnLean*.32+(lane*1.47-x)*.12
 const beat=run?.046*k*k+.012:.007*sin(time*3)
 hero.position.set(px,height,pz);hero.rotation.y=-heading
 hips.position.set(0,.926+beat-.65*duck-.05*air,0)
 hips.rotation.set(0,-k*.13,-lean)
 torso.rotation.set(-.035-(run?.24:0)+duck*1.01+air*.09,k*.36,-lean*.26+.052*k)
 head.rotation.set(run?.172:0,-k*.2-.25*turnLean,.04*k)
 tail.rotation.set(-.22-(run?.67:0)+.24*cos(stride*2+1),.32*k,.23*k)
 scarf.rotation.set(-.51-(run?1.07:0)+.21*sin(time*17),-.52+.29*k,.18)
 for(let i=0;i<2;i++){
  const s=i?1:-1,a=k*s,lift=run?max(0,s*cos(stride-.42)):0
  const [hip,knee]=legs[i],[arm,elbow]=arms[i]
  const sprint=run?.29+.89*a:.05*s
  hip.rotation.set(sprint*(1-duck-air)+duck*(1.4+s*.23)+air*(.6+s*.74),0,s*(.044+duck*.13))
  knee.rotation.x=-(run?.19+1.65*lift:.05)*(1-duck-air)-air*(1.07+s*.2)-duck*(.48-.31*s)
  arm.rotation.set(run?-.27-a*.96-duck*.69:-.03,s*.15,s*(.145+air*.49))
  elbow.rotation.x=run?1.41-.23*a-duck*1.06:.27
 }
 shadow.position.set(px,.052,pz);shadow.rotation.z=-heading;shadow.scale.set(.84,1.62,1);shadow.material.opacity=.43-height*.15
 shadow.visible=!road.hazards.some(h=>h.type==='gap'&&abs(z-h.z)<2)
}
const quarter=PI/2,radius=5.5
let mode='title',z=0,distance=0,x=0,lane=0,chosen=0,zone=0,stage=0,time=0,jump=0,height=0,slide=0,total=0,best=0,speed=14,previous=0
let incoming=0,branches=[],retired=[],nextBuild=[]
try{best=Number(localStorage.sunstrideBest)||0}catch{}
function segment(index,ox,oz,yaw,bonus=false){
 const zone=floor(index/3)%3
 const len=index===0?82:[66,74,86,94][floor(random()*4)]
 const turn=index===0?1:index%3===1?0:index===2?-1:random()<.5?-1:1
 const group=part(scene);group.position.set(ox,0,oz);group.rotation.y=-yaw
 const hazards=[],coins=[]
 const bridge=index%3===1
 const path={group,ox,oz,yaw,len,zone,index,hazards,coins,turn,bonus,bridge}
 const slots=[]
 for(let at=index?22:26;at<=len-26;at+=index<3?22:bonus?16:18)slots.push(at)
 const options=['wall','gap','slide','jump','wall']
 for(const [i,at] of slots.entries()){
  let type=index?options[floor(random()*options.length)]:['jump','slide'][i]
  if(index===1&&i===0)type='wall'
  if(index===2&&i===0)type='gap'
  const safe=index===1?-1:floor(random()*3)-1
  hazards.push({z:at,type,safe})
  for(let j=-4;j<=2;j++){
   const y=type==='jump'||type==='gap'?.88+max(0,1.55-.26*j*j):type==='slide'?.56:.95
   coins.push({x:type==='wall'?safe*1.47:0,y,z:at+j*1.78})
  }
 }
 // Each exit is a real world-space road, including its obstacles and collectibles.
 for(let i=0;i<5;i++)coins.push({x:0,y:1,z:len-17+i*1.96})
 path.builder=build(path);return path
}
function* build(path){
 const {group,index,zone,turn,bonus,bridge,hazards,len}=path
 const [, ,stone,grass,tile,water,tree]=palettes[zone]
 const batches={},dummy=new T.Object3D(),col=new T.Color()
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
 for(const {z:at,type,safe} of hazards){
  if(type==='wall'){
   for(const l of [-1,0,1])if(l!==safe){
    put('idol',l*1.47,0,at,.79)
    box(l*1.47,.18,at-1,1.5,.23,.19,0xff5023)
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
   box(0,.46,at,6,.92,.74,0x71301e)
   for(let k=-5;k<=5;k++)box(k*.55,.48,at-.39,.27,.78,.09,0xf7ac32,0,-.42)
   box(0,.91,at,6.12,.13,.89,0xff5925)
  }else for(const v of [-2.15,2.15])box(0,.035,at+v,6,.055,.24,0xffb223)
 }
 barrier=0
 const width=2.55
 for(let d=index?3:-9;d<len-3;d+=2){
  if(hazards.some(h=>h.type==='gap'&&abs(h.z-d-1)<2))continue
  if(bridge){
   for(let i=0;i<4;i++){
    box(0,-.115,d+.25+i*.5,4.96+random()*.25,.22,.474,[0x966440,0xb7824e,0x9a6942,0xa27343][floor(random()*4)],random()*.008)
   }
  }else{
   box(0,-.51,d+1,5.25,.82,2,stone)
   const seam=.78+random()*1.54
   for(const s of [-1,1]){
    const w=s<0?seam:4.72-seam
    box(s*(2.36-w/2),-.11,d+1,w-.018,.22,1.983,col.set(tile).multiplyScalar(.78+random()*.3).getHex())
    for(let i=0;i<3;i++)box(s*random()*2.18,.003,d+random()*1.81,.05+random()*.24,.007,.024,stone,random()*3)
   }
  }
  for(const s of [-1,1]){
   if(bridge){
    box(2.46*s,.58,d+1,.058,.074,2.02,0x553626)
    box(2.46*s,.29,d+1,.045,.06,2.02,0x553626)
    if(d%4===3)box(2.46*s,.12,d,.16,1.48,.18,0x784425)
   }else{
    box(width*s,.058,d+1,.39,.32,1.96,d%6===1?grass:stone)
    box(s*2.29,.01,d+1,.05,.022,2,0xedc886)
    if(d%8===3)put('pillar',s*2.15,-5,d,.99,9,.99,stone)
   }
   if(d%16===3&&d>6&&d<len-7)torch(s*2.63,d)
  }
  if(d%12===3)yield
 }
 // Small tiles keep the near plane clear as the camera banks.
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
  const rim=Math.max(abs(i),abs(j))===2
  box(i*1.2,-.49,len+j*1.2,1.2,.98,1.2,rim?tile:stone)
 }
 for(let j=0;j<12;j++){
  const a=j*PI/6
  box(sin(a)*1.39,.009,len+cos(a)*1.39,.56,.025,.14,0xffc24c,a)
 }
 put('pillar',0,-.06,len,1.43,.17,1.43,0xe79c35)
 // A backdrop across the ravine gives the corner depth without blocking either exit.
 for(let i=-2;i<=2;i++){
  const high=4+3*cos(i*11+index)
  put('pillar',i*8,high-11,len+19+abs(i)*2,8,22,8,stone,i)
  put('pillar',i*8,high,len+19+abs(i)*2,8.4,.7,8.4,grass,i)
  put(i===0?'spire':tree,i*8,high+.25,len+19+abs(i)*2,1.65,1.65,1.65,0xffffff,.78)
 }
 for(const s of [-1,1]){
  if(turn&&s!==turn)box(s*2.8,.12,len,.32,.36,5.95,stone)
  put('idol',s*2.14,0,len+3.92,1.21)
 }
 box(0,.5,len+3.23,5.7,1.16,.52,stone)
 for(const s of [-1,1])if(!turn||s===turn){
  for(const v of [-1,1])box(turn?0:s*.76,1.37+v*.24,len+2.84,.81,.17,.12,0xffcf3c,0,-v*s*.72,true)
 }
 if(!bridge)arch(index?13:10)
 yield
 for(let j=0;j<len/3.9;j++){
  const d=j*3.9-6
  if((index&&d<12)||d>len-12)continue
  if(j%4===0)yield
  for(const s of [-1,1]){
   const far=j%2,dx=s*(far?14+random()*4:6.5+random()*4),h=far?random()*22+2:random()*6-4
   if(far&&(d<22||d>len-22))continue
   const w=far?9:5.9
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
 for(let j=4;j<len;j+=8)box(0,-9-index*.004,j,28,.5,8,water)
 for(const {id,items,bright,barrier} of Object.values(batches)){
  yield
  const mesh=new T.InstancedMesh(geo[id],geo[id].attributes.color?mat:bright?lit:colored,items.length)
  items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
  mesh.userData.barrier=barrier;group.add(mesh)
 }
}
function remove(group){
 if(!group)return
 scene.remove(group);group.children.forEach(m=>m.dispose?.())
}
const coinMesh=new T.InstancedMesh(geo.coin,new T.MeshStandardMaterial({color:0xffb000,emissive:0x914500,metalness:.3}),40)
const gleam=new T.InstancedMesh(geo.gem,new T.MeshBasicMaterial({color:0xfff896}),40)
const token=new T.Object3D()
for(const mesh of [coinMesh,gleam]){scene.add(mesh);mesh.frustumCulled=false}
function plan(){
 const {ox,oz,yaw,len,turn,index}=road
 branches=(turn?[turn]:[-1,1]).map(s=>{
  const path=segment(index+1,ox+sin(yaw)*len,oz-cos(yaw)*len,yaw+s*quarter,!turn&&s===1)
  path.side=s;path.group.visible=false;return path
 })
 nextBuild=branches.slice()
}
function prepare(budget){
 while(nextBuild.length&&budget-->0){
  const path=nextBuild[0]
  if(path.builder.next().done){path.group.visible=true;nextBuild.shift()}
 }
}
function reset(){
 for(const path of [road,...branches,...retired])if(path)remove(path.group)
 retired=[];stage=zone=distance=total=chosen=x=lane=z=jump=height=slide=incoming=stride=duck=0
 speed=14;road=segment(0,0,0,0)
 while(!road.builder.next().done){}
 plan();prepare(1000)
}
const baseColor=new T.Color(),highColor=new T.Color()
scene.fog=new T.FogExp2(0xffedb7,.029)
function atmosphere(){
 const a=palettes[(zone+2)%3],b=palettes[zone],f=stage&&stage%3===0?smooth(clamp(z/27)):1
 const c=scene.fog.color.set(a[1]).lerp(baseColor.set(b[1]),f)
 const top=highColor.set(a[0]).lerp(baseColor.set(b[0]),f)
 const gradient='linear-gradient(#'+top.getHexString()+',#'+c.getHexString()+' 38%,#'+c.getHexString()+' 66%,#'+top.getHexString()+')'
 if(gradient!==sky.last){sky.style.background=sky.last=gradient}
}
// The two halves of one quadratic bend share the same tangent and position at z=0.
function follow(){
 const {len,yaw,ox,oz}=road
 const remain=len-z
 let forward=z,right=x,heading=yaw,view=yaw,tilt=0
 const exit=chosen&&(!road.turn||chosen===road.turn)?chosen:0
 if(exit&&remain<radius){
  const t=(radius-remain)/(2*radius)
  forward=len-radius*(1-t)**2;right+=exit*radius*t*t
  heading+=exit*Math.atan2(t,1-t)
  tilt=exit*sin(PI*t)
 }else if(incoming&&z<radius){
  const t=(radius+z)/(2*radius)
  forward=radius*t*t;right+=incoming*radius*(1-t)**2
  heading-=incoming*Math.atan2(1-t,t)
  tilt=incoming*sin(PI*t)
 }
 if(exit&&remain<7)view+=exit*quarter*smooth((7-remain)/16)
 if(incoming&&z<9)view-=incoming*quarter*(1-smooth((7+z)/16))
 const px=ox+sin(yaw)*forward+cos(yaw)*right,pz=oz-cos(yaw)*forward+sin(yaw)*right
 pose(px,pz,heading,tilt)
 const launch=smooth(clamp(distance/9))
 const range=3.95+launch*((camera.aspect<.61?4.78:4.32)-3.95)
 camera.position.set(px-sin(view)*range-x*.27*cos(yaw),2.09+.44*launch+height*.16+.018*sin(stride*2),pz+cos(view)*range-x*.27*sin(yaw))
 camera.rotation.order='YXZ';camera.rotation.set(-.101-.052*launch,-view,tilt*.059)
}
function draw(){
 atmosphere();follow()
 for(const o of road.group.children)if(o.userData.barrier)o.visible=z<o.userData.barrier+.76
 let n=0
 function tokens(path,at){
  const {yaw,ox,oz}=path
  for(const c of path.coins)if(!c.used&&c.z>at-1&&c.z<at+49&&n<40){
   token.position.set(ox+sin(yaw)*c.z+cos(yaw)*c.x,c.y+.065*sin(time*4+c.z),oz-cos(yaw)*c.z+sin(yaw)*c.x)
   token.rotation.y=time*2.7+c.z*.1-yaw;token.scale.setScalar(.85);token.updateMatrix()
   coinMesh.setMatrixAt(n,token.matrix)
   token.scale.set(.41,.53,.42);token.updateMatrix();gleam.setMatrixAt(n++,token.matrix)
  }
 }
 tokens(road,z)
 if(road.len-z<32)for(const p of branches)tokens(p,z-road.len)
 for(const mesh of [coinMesh,gleam]){mesh.count=n;mesh.instanceMatrix.needsUpdate=true}
 renderer.render(scene,camera)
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
const turnWindow=()=>min(21,speed*.95+7)
function input(dir){
 if(mode!=='run')return
 if(dir==='up'){
  if(jump<.095){slide=0;jump=.77;fx('jump')}
 }else if(dir==='down'){
  jump=height=0;slide=.72;fx('slide')
 }else{
  const s=dir==='left'?-1:1
  if(road.len-z<=turnWindow()){
   if(road.len-z>=7)chosen=s
  }else if(z>radius||!stage)lane=max(-1,min(1,lane+s))
 }
}
function cross(){
 const next=branches.find(p=>p.side===chosen)
 // Geometry stays in world coordinates. Only the simulation's active reference changes.
 retired.push(road,...branches.filter(p=>p!==next))
 z-=road.len;incoming=chosen;road=next;chosen=0;stage=road.index;zone=road.zone
 plan();fx('turn')
}
function advance(dt){
 speed=min(22,14+distance*.013)
 z+=dt*speed;distance+=dt*speed
 const remain=road.len-z
 const old=stride
 stride+=dt*(14.8+(speed-14)*.49)
 if(floor(stride/PI)>floor(old/PI)&&!jump&&!slide)fx(road.bridge?'wood':'step')
 x+=(lane*1.47-x)*(1-Math.exp(-dt*19))
 jump=max(0,jump-dt);height=jump*(.77-jump)*11.9;slide=max(0,slide-dt)
 duck+=((slide?1:0)-duck)*(1-Math.exp(-dt*31))
 let cue=''
 for(const h of road.hazards){
  const d=h.z-z
  if(d>1&&d<speed*(h.type==='wall'?.98:.69)&&stage<3)cue=h.type==='wall'?(h.safe===-1?'← Left':h.safe===1?'Right →':'Center'):h.type==='slide'?'↓ Slide':'↑ Jump'
  if(abs(d)<(h.type==='gap'?1.89:.51)){
   if(h.type==='wall'&&abs(x-h.safe*1.47)>.78)return lose('Dodge the guardians')
   if(h.type==='slide'&&!slide)return lose('Slide under the gate')
   if(h.type==='gap'&&height<.06)return lose('Jump across the gap')
   if(h.type==='jump'&&height<.77)return lose('Jump over the barrier')
  }
 }
 for(const c of road.coins)if(!c.used&&abs(c.z-z)<.73&&abs(x-c.x)<.86&&abs(height+1-c.y)<1.24){
  c.used=true;total+=road.bonus?2:1;fx('coin',total)
 }
 if(remain<=turnWindow()){
  const {turn}=road
  cue=chosen&&(!turn||turn===chosen)?(chosen===1?'Right ✓':'✓ Left'):turn===1?'Turn right →':turn===-1?'← Turn left':'← Safe   •   Double coins →'
  lane=0
  if(remain<7&&(!chosen||turn&&chosen!==turn))return lose(turn===1?'Swipe right at the bend':turn===-1?'Swipe left at the bend':'Choose a path')
  if(remain<6)cue=''
 }
 if(remain<=0)cross()
 if(z>18&&retired.length){for(const p of retired)remove(p.group);retired=[]}
 if($('#cue').textContent!==cue)$('#cue').textContent=cue
 const region=names[zone]+(road.bridge?' · Skybridge':'')+(road.bonus?'  ×2':'')
 if($('#zone').textContent!==region)$('#zone').textContent=region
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
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode==='run')pause();else quiet()}})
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
 if(max(abs(a),abs(b))<16)return
 input(abs(a)>abs(b)?a<0?'left':'right':b<0?'up':'down')
 finger=null
}
canvas.onpointerup=e=>{canvas.onpointermove(e);finger=null}
canvas.onpointercancel=()=>finger=null
function resize(){
 camera.aspect=innerWidth/innerHeight
 camera.fov=camera.aspect<.65?68:57;camera.updateProjectionMatrix()
 renderer.setPixelRatio(min(1.65,devicePixelRatio,Math.sqrt(1400000/(innerWidth*innerHeight))))
 renderer.setSize(innerWidth,innerHeight,false);draw()
}
function frame(now){
 let dt=min(.085,max(0,(now-previous)*.001));previous=now
 if(mode==='run'||mode==='title'){
  time+=dt
  if(mode==='run'){
   score(zone);prepare(z>32?12:4)
   while(dt>0&&mode==='run'){const step=min(dt,1/90);advance(step);dt-=step}
  }
  draw()
 }
 requestAnimationFrame(frame)
}
try{
 const data=await fetch('relic.bin?v=2')
 if(!data.ok)throw Error('Missing scenery')
 unpack(await data.arrayBuffer())
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
 renderer=context?new T.WebGLRenderer({canvas,context,alpha:true,antialias:true}):(await import('./software.js?v=2')).software(canvas)
 sky=document.body;explorer();reset();resize();addEventListener('resize',resize)
 menu('SUNSTRIDE','◆  Lost kingdoms  ◆','Start run');play.disabled=false
 requestAnimationFrame(frame)
}catch(error){
 console.error(error);play.textContent='Reload game';play.disabled=false;play.onclick=()=>location.reload()
 $('#record').textContent='3D unavailable. Check WebGL and reload.'
}
