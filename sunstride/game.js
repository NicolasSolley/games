import * as T from '../vesper/three.module.js'
import {wake,quiet,mute,score,fx} from './sound.js?v=2'
const $=s=>document.querySelector(s),canvas=$('canvas'),play=$('#play')
const {sin,cos,PI,abs,min,max,random,floor}=Math
const clamp=x=>min(1,max(0,x)),smooth=x=>x*x*(3-2*x)
const names=['Jade Falls','Frostspire','Cinder Rift']
const palettes=[
 ['#579ebc','#ffdfb1',0x536454,0x729637,0xbd9c74,0x40cac9,'palm'],
 ['#5666b8','#ffcbe4',0x40577b,0xd6fcff,0x9ab6cd,0x7ee3ff,'pine'],
 ['#56264b','#ff9351',0x39293e,0x8e4536,0x986556,0xff571a,'crystal']
]
const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,1,.1,135)
const geo={},mat=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.95,side:T.DoubleSide})
let renderer,hero,torso,scarf,shadow,sky,road,legs=[],arms=[]
const light=new T.DirectionalLight(0xffe2ac,2.18)
light.position.set(-6,10,4);scene.add(light,new T.HemisphereLight(0xc2e6ff,0x9a754f,1.27))
const colored=new T.MeshLambertMaterial({flatShading:true}),lit=new T.MeshBasicMaterial()
Object.assign(geo,{box:new T.BoxGeometry(),rock:new T.DodecahedronGeometry(.5),point:new T.ConeGeometry(.5,1,6),pillar:new T.CylinderGeometry(.5,.37,1,7),coin:new T.CylinderGeometry(.31,.31,.11,12).rotateX(PI/2),gem:new T.OctahedronGeometry(.36)})
const terrainMats={}
function surface(bytes,slot,strength){
 const gray=new Uint8Array(bytes,slot*65536,65536)
 const rgba=new Uint8Array(gray.length*4)
 for(let i=0;i<gray.length;i++){
  const k=4*i
  rgba[k]=rgba[k+1]=rgba[k+2]=gray[i];rgba[k+3]=255
 }
 const map=new T.DataTexture(rgba,256,256)
 map.generateMipmaps=true;map.anisotropy=4;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
 map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true
 const m=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:strength,roughness:.91})
 m.userData.gray=gray
 return m
}
function materials(data){
 terrainMats.tile=surface(data,0,.024);terrainMats.wood=surface(data,1,.013)
 terrainMats.cliff=surface(data,2,.11);terrainMats.rock=terrainMats.cliff
 geo.tile=geo.wood=geo.box
 // Irregular basalt columns, with taper, ledges and minor fissures.
 const cliff=geo.cliff=new T.CylinderGeometry(.5,.45,1,14,10)
 const pts=cliff.attributes.position,uv=cliff.attributes.uv
 for(let i=0;i<pts.count;i++){
  const x=pts.getX(i),y=pts.getY(i),z=pts.getZ(i)
  const radial=1+.064*sin(x*22+z*37)+.087*sin(z*13-y*18)+.043*sin(76*y+x*8)
  pts.setXYZ(i,x*radial,y,z*radial)
  uv.setY(i,uv.getY(i)*3)
 }
 cliff.computeVertexNormals()
 const pixels=new Uint8Array(64*64*4)
 for(let j=0;j<4096;j++){
  const d=Math.hypot(j%64-31.5,floor(j/64)-31.5)/32
  pixels.fill(255,j*4,j*4+3);pixels[j*4+3]=255*(1-smooth(clamp(d)))
 }
 const shade=new T.DataTexture(pixels,64,64)
 shade.magFilter=T.LinearFilter;shade.needsUpdate=true;shadow.material.map=shade
}
function daylight(){
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.14
 light.castShadow=true;light.intensity=3.3
 light.shadow.mapSize.set(1024,1024)
 Object.assign(light.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:.4,far:50})
 light.shadow.camera.updateProjectionMatrix()
 light.shadow.bias=-.00025;light.shadow.normalBias=.023
 scene.add(light.target)
}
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
  const shin=part(leg,'boot',0,-.42,0)
  legs.push([leg,shin,part(shin,'shoe',0,-.39,0)])
  arms.push([arm,part(arm,'forearm',0,-.314,0)])
 }
 hero.traverse(o=>{if(o.isMesh){o.material=bodyMaterial;o.castShadow=true;o.receiveShadow=true}})
 shadow=new T.Mesh(new T.CircleGeometry(.42,26),new T.MeshBasicMaterial({color:0x140e1a,transparent:true,depthWrite:false}))
 shadow.rotation.x=-PI/2;scene.add(shadow)
}
// Periodic cubic interpolation keeps angular velocity continuous through foot strike.
const thighCycle=[.43,.18,-.19,-.48,-.58,-.41,-.08,.38,.86,1.11,1.02,.73]
const kneeCycle=[-.32,-.57,-.33,-.22,-.75,-1.49,-1.96,-2.11,-1.86,-1.33,-.78,-.43]
// Foot pitch in world space. Roll off the toes, tuck, then level before contact.
const footCycle=[-.07,.01,.2,.63,1.02,1.32,1.51,1.32,.83,.35,.07,-.12]
function cycle(values,u){
 const i=floor(u),t=u-i,n=values.length
 const a=values[(i+n-1)%n],b=values[i%n],c=values[(i+1)%n],d=values[(i+2)%n]
 return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
}
function pose(px,pz,heading,turnLean){
 const run=mode!=='title'?smooth(clamp(distance/2.7))*smooth(clamp(pace*1.65)):0
 const air=smooth(clamp(height*1.46)),k=cos(stride+1.29)*run,roll=turnLean*.31+lean
 const grounded=(1-duck)*(1-air),swing=grounded*run
 hero.position.set(px,height,pz);hero.rotation.y=-heading
 hips.rotation.set(0,k*.116,-roll)
 torso.rotation.set(-.045-.245*run+duck*1.27-air*.074-landing*.16+.013*sin(time*3),-k*.265,-roll*.18+.031*k)
 head.rotation.set(.15*run-.78*duck,k*.143-.22*turnLean,-.035*k)
 tail.rotation.set(-.22-.7*run+.19*cos(stride*2+1)-.29*air,.38*k+.31*turnLean,.13*k)
 scarf.rotation.set(-.71-.97*run+.13*sin(time*16),-.42+.21*k-.26*turnLean,.17)
 let reach=0
 for(let i=0;i<2;i++){
  const s=i?1:-1,u=stride*6/PI+i*6
  const [hip,knee,ankle]=legs[i],[arm,elbow]=arms[i]
  const forward=cycle(thighCycle,u),flex=cycle(kneeCycle,u)
  hip.rotation.set(forward*swing+.06*s*(1-run)+duck*(1.57+s*.12)+air*(.65+s*.66)+landing*.31,0,s*(.042+duck*.13))
  knee.rotation.x=flex*swing-.07*(1-run)-air*(1.22+s*.28)-duck*(.33-.21*s)-landing*.55
  const shin=hip.rotation.x+knee.rotation.x
  const pitch=-cycle(footCycle,u)*swing-.48*air+.14*duck
  ankle.rotation.x=pitch-shin
  reach=max(reach,.42*cos(hip.rotation.x)+.39*cos(shin)+.11*cos(pitch)+max(-.18*sin(pitch),.08*sin(pitch)))
  arm.rotation.set(-.02-.34*run+s*k*.81-duck*.46-air*.26,s*.15,s*(.099+air*.54+abs(turnLean)*.22))
  elbow.rotation.x=.31+run*1.11+.22*s*k-duck*1.09
 }
 const hipsY=max(reach,.805+.071*(1-cos(2*stride-1.15))-.095*landing)
 hips.position.set(.024*sin(stride)*run,hipsY*grounded+.237*duck+.84*air*(1-duck),0)
 shadow.position.set(px,.053,pz);shadow.rotation.z=-heading;shadow.scale.set(.93,1.54,1);shadow.material.opacity=.53-height*.21
 shadow.visible=!road.hazards.some(h=>h.type==='gap'&&abs(z-h.z)<2)
}
const quarter=PI/2,radius=5.5
// A late swipe shortens only the entry half. Never jump to a point on a curve.
let approach=radius,previousApproach=radius,grace=0,pace=1,landing=0,lean=0
let mode='title',z=0,distance=0,x=0,lane=0,chosen=0,zone=0,stage=0,time=0,jump=0,height=0,slide=0,total=0,best=0,speed=14,previous=0
let fall=null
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
  barrier=at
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
    put('wood',0,-.115,d+.25+i*.5,4.96+random()*.25,.22,.474,[0x966440,0xb7824e,0x9a6942,0xa27343][floor(random()*4)],random()*.008)
   }
  }else{
   box(0,-.51,d+1,5.25,.82,2,stone)
   const seam=.78+random()*1.54
   for(const s of [-1,1]){
    const w=s<0?seam:4.72-seam
    put('tile',s*(2.36-w/2),-.11,d+1,w-.018,.22,1.983,col.set(tile).multiplyScalar(.78+random()*.3).getHex())
    for(let i=0;i<3;i++)box(s*random()*2.18,.003,d+random()*1.81,.05+random()*.24,.007,.024,stone,random()*3)
   }
  }
  for(const s of [-1,1]){
   if(bridge){
    box(2.46*s,.58,d+1,.058,.074,2.02,0x553626)
    box(2.46*s,.29,d+1,.045,.06,2.02,0x553626)
    if(d%4===3){
     put('wood',2.46*s,.12,d,.16,1.48,.18,0x784425)
     for(const y of [.3,.58,.74])box(2.46*s,y,d,.2,.054,.22,0xd69c53)
     put('braid',2.46*s,.86,d,.62)
    }
    for(const v of [.3,1.3])put('pillar',s*2.14,.005,d+v,.094,.022,.094,0x473328)
   }else{
    box(width*s,.058,d+1,.39,.32,1.96,d%6===1?grass:stone)
    box(s*2.29,.01,d+1,.05,.022,2,0xedc886)
    if(d%4===3){
     put('braid',s*width,.22,d+1,.94,.84,.94,0xffffff,.785)
     for(const v of [-1,1])box(width*s,.222,d+1+.34*v,.36,.017,.046,0xc7a368)
    }
    if(d%8===3)put('pillar',s*2.15,-5,d,.99,9,.99,stone)
   }
   if(d%16===3&&d>6&&d<len-7)torch(s*2.63,d)
  }
  if(d%12===3)yield
 }
 // Small tiles keep the near plane clear as the camera banks.
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
  const rim=Math.max(abs(i),abs(j))===2
  put('tile',i*1.2,-.49,len+j*1.2,1.2,.98,1.2,rim?tile:stone)
 }
 for(let j=0;j<12;j++){
  const a=j*PI/6
  box(sin(a)*1.39,.009,len+cos(a)*1.39,.56,.025,.14,0xffc24c,a)
 }
 put('pillar',0,-.06,len,1.43,.17,1.43,0xe79c35)
 // A backdrop across the ravine gives the corner depth without blocking either exit.
 for(let i=-2;i<=2;i++){
  const high=4+3*cos(i*11+index)
  put('cliff',i*8,high-11,len+19+abs(i)*2,8,22,8,stone,i)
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
 for(const side of [-1,1]){
  const at=len-16,dx=side*8.6
  for(let h=0;h<4;h++){
   const w=5.4-h*.69
   put('cliff',dx,h*1.18-.45,at,w,1.24,w,stone,.18)
   put('pillar',dx,h*1.18+.17,at,w+.31,.21,w+.31,grass,.18)
  }
  put('spire',dx,3.8,at,1.08,1.12,1.08,0xffffff,.31)
 }
 yield
 for(let j=0;j<len/3.9;j++){
  const d=j*3.9-6
  if((index&&d<12)||d>len-12)continue
  if(j%4===0)yield
  for(const s of [-1,1]){
   const far=j%2,dx=s*(far?14+random()*4:6.5+random()*4),h=far?random()*22+2:random()*6-4
   if(far&&(d<22||d>len-22))continue
   const w=far?9:5.9
   put('cliff',dx,h-12,d,w,24,w,stone,j)
   put('pillar',dx,h,d,w*1.04,.57,w*1.04,grass,j)
   if(j%7===3)put('spire',dx,h+.21,d,1.34,1.34,1.34,zone===1?0xd6edff:0xffe8ce,.74)
   else put(tree,dx,h+.23,d,1+random()*.45,1+random()*.85,1.32,0xffffff,j)
   if(!far&&j%6===0){
    box(dx-s*2.9,h-8,d,.31,16,2.6,water)
    for(let a=0;a<5;a++)box(dx-s*3.07,h-8,d-1+random()*2,.13,16,.088,zone===2?0xffc335:0xc1ffff)
   }
   if(!far&&j%4===2){
    // Split hanging vines, icicles and glowing mineral seams along cliff lips.
    for(let k=0;k<8;k++){
     const drop=.46+random()*2.85
     const offset=k*.36-1.27
     put(zone===1?'point':'pillar',dx-s*(3.04-offset*offset*.19),h-drop/2,d+offset,
      .09+random()*.13,drop,.11,[0x598431,0xcffaff,0xff7028][zone],0,PI,zone===2)
    }
   }
   if(!far&&zone===0){
    put('fern',s*3.59,-.07,d,1.18,1.22,1.37,0xffffff,j)
    put('fern',s*3.45,-.11,d+2.25,.8,1,.77,0xffffff,j+.9)
   }
   if(!far)for(let k=0;k<4;k++){
    put('rock',s*(4+random()*1.86),-.86,d+k,2,1.4,2,stone,j)
    if(zone!==0)put('point',s*(3.46+random()),.13,d+k,.75,random()*2,.62,grass,0,s*(random()-.6))
   }
  }
 }
 for(let j=4;j<len;j+=8)box(0,-9-index*.004,j,28,.5,8,water)
 for(const {id,items,bright,barrier} of Object.values(batches)){
  yield
  const mesh=new T.InstancedMesh(geo[id],terrainMats[id]||(geo[id].attributes.color?mat:bright?lit:colored),items.length)
  mesh.receiveShadow=!bright
  mesh.castShadow=!bright&&!['tile','wood','pillar'].includes(id)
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
 motes.length=0;fall=null;finger=null;grace=landing=lean=0;pace=1;approach=previousApproach=radius
 speed=14;road=segment(0,0,0,0)
 while(!road.builder.next().done){}
 plan();prepare(1000)
}
const horizon=$('#horizon')
const baseColor=new T.Color(),highColor=new T.Color()
scene.fog=new T.FogExp2(0xffedb7,.014)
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
 if(chosen&&remain<=approach){
  const t=(approach-remain)/(approach+radius)
  const inset=approach ? (approach-remain)**2/(4*approach) : 0
  forward-=inset;right+=chosen*inset
  heading+=chosen*quarter*smooth(t)
  view+=chosen*quarter*smooth((approach-remain)/(approach+9))
  tilt=chosen*sin(PI*t)
 }else if(incoming&&z<9){
  const t=clamp((previousApproach+z)/(previousApproach+radius))
  if(z<radius){
   const inset=z<previousApproach ? (previousApproach-z)**2/(4*previousApproach) : 0
   forward+=inset;right+=incoming*inset
   heading-=incoming*quarter*(1-smooth(t))
   tilt=incoming*sin(PI*t)
  }
  view-=incoming*quarter*(1-smooth((previousApproach+z)/(previousApproach+9)))
 }
 const px=ox+sin(yaw)*forward+cos(yaw)*right,pz=oz-cos(yaw)*forward+sin(yaw)*right
 pose(px,pz,heading,tilt)
 const launch=smooth(clamp(distance/9))
 const range=3.95+launch*((camera.aspect<.61?5.14:4.7)-3.95)
 camera.position.set(px-sin(view)*range-x*.27*cos(yaw),2.26+.81*launch+height*.14+.009*sin(stride*2),pz+cos(view)*range-x*.27*sin(yaw))
 camera.rotation.order='YXZ';camera.rotation.set(-.118-.075*launch,-view,tilt*.059)
 if(fall)fallPose(yaw)
 horizon.style.backgroundPositionX=(camera.aspect*50-200-view*200/PI)+"dvh"
}
// A single batch of paired wings crosses the ravine. Each flock has its own flight path.
const wings=new T.BufferGeometry()
wings.setAttribute('position',new T.Float32BufferAttribute([0,0,0,.33,.09,-.16,.87,.024,-.06,.31,.03,.15],3))
wings.setIndex([0,1,3,1,2,3])
const birds=new T.InstancedMesh(wings,new T.MeshBasicMaterial({color:0x263846,side:T.DoubleSide}),16)
const mote=new T.Object3D(),debris=new T.InstancedMesh(geo.gem,new T.MeshBasicMaterial(),64)
for(const mesh of [birds,debris]){mesh.frustumCulled=false;scene.add(mesh)}
const motes=[],trailColor=new T.Color()
function footfall(n){
 const side=sin(stride+.3)>0?1:-1
 for(let i=0;i<n;i++){
  const alpha=random()*2*PI
  if(motes.length>=64)motes.shift()
  motes.push({x:hero.position.x+side*.083,y:.087,z:hero.position.z,vx:cos(alpha)*.76,vz:sin(alpha)*.76,vy:.5+random()*1.42,start:time})
 }
}
function scenery(){
 const {ox,oz,yaw}=road
 const forward=road.len*.58
 const flight=sin(time*.29+stage)*14
 let n=0
 for(let i=0;i<8;i++){
  const right=flight+i*.89,along=forward+sin(i*7)*2+cos(time*.22)*3
  mote.position.set(ox+sin(yaw)*along+cos(yaw)*right,5.4+sin(i*23)*1.53+.3*sin(time*1.2+i),oz-cos(yaw)*along+sin(yaw)*right)
  for(const s of [-1,1]){
   mote.rotation.set(0,-yaw+1.57,s*(.27+.58*sin(time*6+i)))
   mote.scale.set(.56*s,.56,.56)
   mote.updateMatrix();birds.setMatrixAt(n++,mote.matrix)
  }
 }
 birds.instanceMatrix.needsUpdate=true
 n=0
 for(let i=motes.length-1;i>=0;i--){
  const m=motes[i],age=time-m.start,y=m.y+m.vy*age-5*age*age
  if(y<.035||age>.42){motes.splice(i,1);continue}
  mote.position.set(m.x+m.vx*age,y,m.z+m.vz*age)
  mote.rotation.set(age*11,i,age*8)
  mote.scale.setScalar(.058*(1-age/.43));mote.updateMatrix()
  debris.setMatrixAt(n,mote.matrix)
  debris.setColorAt(n++,trailColor.set([0xffd18a,0xdfffff,0xff7739][zone]))
 }
 debris.count=n;debris.instanceMatrix.needsUpdate=true
 if(n)debris.instanceColor.needsUpdate=true
}
let quality=1,frames=0,slow=0
function tune(dt){
 if(!renderer.shadowMap||!dt)return
 if(dt>.023)slow++
 if(++frames<110)return
 const next=slow>33?max(.52,quality-.12):slow<3?min(1,quality+.08):quality
 slow=frames=0
 if(next!==quality){quality=next;resize()}
}
function draw(){
 atmosphere();follow();scenery()
 if(renderer.shadowMap){
  // Anchor the light on whole shadow texels to prevent shimmer on distant stone.
  const lx=Math.round((hero.position.x-sin(camera.rotation.y)*5)*32)/32
  const lz=Math.round((hero.position.z-cos(camera.rotation.y)*5)*32)/32
  light.target.position.set(lx,0,lz);light.position.set(lx-12,17,lz-8)
 }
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
function advanceFall(dt){
 fall.t+=dt
 if(fall.t<1.36)return
 mode='over'
 menu(floor(distance)+' m',fall.reason,'Run again')
}
// Rebuild the pose from the final stride each frame so a slow frame can't amplify the fall.
function fallPose(yaw){
 const {kind,t}=fall,gap=kind==='gap',bend=kind==='turn'
 const lead=bend ? .18 : 0,u=max(0,t-lead),hit=smooth(clamp(u/.22))
 const down=clamp(u/.57),settle=smooth(clamp((u-.53)/.38))
 const ease=smooth(clamp(t/1.12)),flinch=sin(PI*clamp(u/.22))
 const bounce=sin(PI*clamp((u-.57)/.24))*(1-settle)
 const travel=gap?min(2.15,t*4.6):bend?1.94*(1-(1-clamp(t/lead))**2):0
 const offset=travel-(gap?0:(kind==='jump'?1.14:.87)*smooth(down))
 hero.position.x+=sin(yaw)*offset;hero.position.z-=cos(yaw)*offset
 const mix=(a,b,f=hit)=>a+(b-a)*f
 const side=x<0?-1:1
 if(gap){
  hero.position.y-=10*t*t
  hips.rotation.x=mix(0,-.46)
  shadow.visible=false
 }else{
  hero.position.y*=1-hit
  hips.position.y=mix(hips.position.y,.91+.105*flinch-.744*down*down+.095*bounce)
  hips.rotation.set(1.53*smooth(down)+.13*flinch-.09*bounce,side*.21*hit,side*.13*hit)
  shadow.position.copy(hero.position);shadow.position.y=.053
  shadow.scale.set(1.02,1.54+down*.98,1);shadow.material.opacity=.51
 }
 torso.rotation.set(mix(torso.rotation.x,gap?-.19:.17*flinch-.11+.145*settle),mix(torso.rotation.y,.06*side),mix(torso.rotation.z,0))
 head.rotation.set(mix(head.rotation.x,-.27+.32*settle),mix(head.rotation.y,.42*side),0)
 scarf.rotation.x=mix(scarf.rotation.x,gap?-2.58:-.42)
 for(let i=0;i<2;i++){
  const s=i?1:-1,[hip,knee,foot]=legs[i],[arm,elbow]=arms[i]
  const scramble=s*sin(15*u)*(1-settle)
  hip.rotation.x=mix(hip.rotation.x,gap ? .46+scramble*.72 : 1.18-.89*settle+s*.17+.23*scramble)
  hip.rotation.z=mix(hip.rotation.z,s*.22)
  knee.rotation.x=mix(knee.rotation.x,gap?-1.03:-1.44+1.05*settle-s*.28)
  foot.rotation.x=mix(foot.rotation.x,-.32)
  arm.rotation.set(mix(arm.rotation.x,gap?2.31+.65*scramble:1.32-1.22*settle),0,mix(arm.rotation.z,s*(.96+.32*scramble-.21*settle)))
  elbow.rotation.x=mix(elbow.rotation.x,.83-.67*settle)
 }
 camera.position.y+=ease*.72
 camera.rotation.x-=ease*(gap ? .52 : bend ? .115 : .412)+.025*flinch
 camera.rotation.z+=side*(.043*flinch+.018*ease)
}
function lose(reason,kind='turn'){
 fall={kind,reason,t:0}
 $('#pause').hidden=true;$('#cue').textContent=''

 finger=null;mode='fall';fx('crash');best=max(best,floor(distance))
 try{localStorage.sunstrideBest=best}catch{}

}
// Reserve the end of the road for turns only after the last hazard.
const turnWindow=()=>min(road.len-(road.hazards.at(-1)?.z??0)-1.25,speed*1.75)
function input(dir){
 if(mode!=='run')return
 if(dir==='up'){
  if(jump<.095){slide=0;landing=0;jump=.77;fx('jump')}
 }else if(dir==='down'){
  jump=0;slide=.72;fx('slide')
 }else{
  const s=dir==='left'?-1:1
  if(road.len-z<=turnWindow()){
   if(chosen&&road.len-z<=approach)return
   if(road.turn&&road.turn!==s)return
   chosen=s;approach=min(radius,max(0,road.len-z))
  }else if(z>radius||!stage)lane=max(-1,min(1,lane+s))
 }
}
function cross(){
 const next=branches.find(p=>p.side===chosen)
 // Geometry stays in world coordinates. Only the simulation's active reference changes.
 retired.push(road,...branches.filter(p=>p!==next))
 previousApproach=approach;approach=radius;grace=0
 z-=road.len;incoming=chosen;road=next;chosen=0;stage=road.index;zone=road.zone
 plan();fx('turn')
}
function advance(dt){
 speed=min(22,14+distance*.013)
 const left=road.len-z
 const slow=chosen?1:.33+.67*smooth(clamp(left/5))
 pace=chosen?min(1,pace+dt*3.6):slow
 const step=chosen?dt*speed*pace:min(left,dt*speed*pace)
 z+=step;distance+=step
 const remain=road.len-z
 const old=stride
 stride+=step/speed*(12.35+(speed-14)*.36)
 if(floor(stride/PI)>floor(old/PI)&&!jump&&!slide){fx(road.bridge?'wood':'step');footfall(4)}
 lean+=((lane*1.47-x)*.16-lean)*(1-Math.exp(-dt*12))
 landing=max(0,landing-dt*5.5)
 if(jump>0&&jump<=dt){landing=.94;footfall(18)}
 x+=(lane*1.47-x)*(1-Math.exp(-dt*19))
 jump=max(0,jump-dt);slide=max(0,slide-dt)
 height=slide?max(0,height-dt*13):jump*(.77-jump)*11.9
 duck+=((slide?1:0)-duck)*(1-Math.exp(-dt*31))
 let cue=''
 for(const h of road.hazards){
  const d=h.z-z
  if(d>1&&d<speed*(h.type==='wall'?.98:.69)&&stage<3)cue=h.type==='wall'?(h.safe===-1?'← Left':h.safe===1?'Right →':'Center'):h.type==='slide'?'↓ Slide':'↑ Jump'
  if(abs(d)<(h.type==='gap'?1.89:.51)){
   if(h.type==='wall'&&abs(x-h.safe*1.47)>.78)return lose('Dodge the guardians','wall')
   if(h.type==='slide'&&!slide)return lose('Slide under the gate','gate')
   if(h.type==='gap'&&height<.06)return lose('Jump across the gap','gap')
   if(h.type==='jump'&&height<.77)return lose('Jump over the barrier','jump')
  }
 }
 for(const c of road.coins)if(!c.used&&abs(c.z-z)<.73&&abs(x-c.x)<.86&&abs(height+1-c.y)<1.24){
  c.used=true;total+=road.bonus?2:1;fx('coin',total)
 }
 if(remain<=turnWindow()){
  const {turn}=road
  cue=chosen&&(!turn||turn===chosen)?(chosen===1?'Right ✓':'✓ Left'):turn===1?'Turn right →':turn===-1?'← Turn left':'← Safe   •   Double coins →'
  lane=0
  if(remain<=0&&!chosen)grace+=dt
  if(grace>(finger ? .66 : .43)&&!chosen)return lose(turn===1?'Swipe right at the bend':turn===-1?'Swipe left at the bend':'Choose a path')
  if(chosen&&remain<4)cue=''
 }
 if(remain<=0&&chosen)cross()
 if(z>18&&retired.length){for(const p of retired)remove(p.group);retired=[]}
 if($('#cue').textContent!==cue)$('#cue').textContent=cue
 const region=names[zone]+(road.bridge?' · Skybridge':'')+(road.bonus?'  ×2':'')
 if($('#zone').textContent!==region)$('#zone').textContent=region
 if($('#meters').textContent!==floor(distance)+' m')$('#meters').textContent=floor(distance)+' m'
 if($('#coins').textContent!=='◆ '+total)$('#coins').textContent='◆ '+total
}
function start(){
 if(play.disabled||mode==='run'||mode==='fall')return
 if(mode==='over')reset()
 mode='run';wake();previous=performance.now()
 $('main').hidden=true;$('#pause').hidden=$('#stats').hidden=false;$('#zone').textContent=names[zone]
}
function pause(){
 if(mode!=='run')return
 finger=null;mode='pause';quiet();menu('Paused',names[zone]+' · '+floor(distance)+' m','Resume')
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
 if(max(abs(a),abs(b))<12)return
 if(max(abs(a),abs(b))<25&&abs(abs(a)-abs(b))<4&&e.type!=='pointerup')return
 input(abs(a)>abs(b)?a<0?'left':'right':b<0?'up':'down')
 finger=null
}
canvas.onpointerup=e=>{canvas.onpointermove(e);finger=null}
canvas.onpointercancel=()=>finger=null
function resize(){
 camera.aspect=innerWidth/innerHeight
 camera.fov=camera.aspect<.65?68:57;camera.updateProjectionMatrix()
 renderer.setPixelRatio(min(2.4,devicePixelRatio,Math.sqrt(2030000/(innerWidth*innerHeight)))*quality)
 renderer.setSize(innerWidth,innerHeight,false);draw()
}
function frame(now){
 let dt=min(.085,max(0,(now-previous)*.001));previous=now
 if(mode==='run'||mode==='title'||mode==='fall'){
  time+=dt
  if(mode==='fall')advanceFall(dt)
  if(mode==='run'){
   tune(dt);score(zone);prepare(z>32?12:4)
   while(dt>0&&mode==='run'){const step=min(dt,1/90);advance(step);dt-=step}
  }
  draw()
 }
 requestAnimationFrame(frame)
}
try{
 const [data,maps]=await Promise.all([fetch('relic.bin?v=4'),fetch('surfaces.bin?v=1')])
 if(!data.ok)throw Error('Missing scenery')
 unpack(await data.arrayBuffer())
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true})
 renderer=context?new T.WebGLRenderer({canvas,context,alpha:true,antialias:true}):(await import('./software.js?v=4')).software(canvas)
 sky=document.body;explorer();materials(await maps.arrayBuffer());if(context)daylight();reset();resize();addEventListener('resize',resize)
 menu('SUNSTRIDE','◆  Lost kingdoms  ◆','Start run');play.disabled=false
 requestAnimationFrame(frame)
}catch(error){
 console.error(error);play.textContent='Reload game';play.disabled=false;play.onclick=()=>location.reload()
 $('#record').textContent='3D unavailable. Check WebGL and reload.'
}
