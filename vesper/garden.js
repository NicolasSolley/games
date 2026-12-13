import * as T from './three.module.js'
const $=id=>document.getElementById(id), V=T.Vector3, PI=Math.PI, tau=PI*2
let seed=1441
function rand(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
const renderer=new T.WebGLRenderer({canvas:$('view'),powerPreference:'high-performance'})
const scene=new T.Scene(),cam=new T.PerspectiveCamera(72,1,.06,420),mirror=cam.clone()
scene.fog=new T.FogExp2(0x514395,.012)
const basic=opts=>new T.MeshBasicMaterial(opts)
function put(g,m,x=0,y=0,z=0){
 const obj=new T.Mesh(g,m);obj.position.set(x,y,z);scene.add(obj);return obj
}
function texture(w,h,draw){
 const el=document.createElement('canvas');el.width=w;el.height=h
 draw(el.getContext('2d'),w,h)
 const t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;return t
}
const haze=new T.Color(0x514395),sunset=new T.Color(0xff816a)
const sky=put(new T.SphereGeometry(340,48,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{dusk:{value:0}},
 vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 v;uniform float dusk;
 void main(){
 vec3 d=normalize(v);float h=max(0.,d.y);
 vec3 col=mix(vec3(.39,.09,.4),vec3(.002,.006,.045),smoothstep(0.,.58,h));
 col=mix(col,mix(vec3(1.,.27,.11),vec3(.023,.042,.19),smoothstep(0.,.64,h)),dusk);
 float r=distance(d,normalize(vec3(.014,.199,-1.)));
 col+=vec3(1.,.1,.19)*(.32*exp(-6.*r)+.65*exp(-32.*abs(r-.097)));
 col=mix(col,mix(vec3(1.,.28,.28),vec3(1.,.95,.72),smoothstep(.13,.31,h)),1.-smoothstep(.095,.097,r));
 float stars=fract(sin(dot(floor(d.xy*470.),vec2(13.1,71.7)))*4938.);
 col+=step(.998,stars)*smoothstep(.28,.63,h)*.6;
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`
}))
sky.renderOrder=-1
// Batch static architecture by geometry and finish.
const cube=new T.BoxGeometry(),rod=new T.CylinderGeometry(1,1,1,10),gem=new T.IcosahedronGeometry(1,0)
const plain=basic({}),batches=new Map(),dummy=new T.Object3D()
function part(g,x,y,z,w,h,d,color,mat=plain,ry=0,rz=0,rx=0){
 if(!batches.has(mat))batches.set(mat,new Map())
 const set=batches.get(mat)
 if(!set.has(g))set.set(g,[])
 dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix()
 set.get(g).push([dummy.matrix.clone(),new T.Color(color)])
}
const box=(...a)=>part(cube,...a)
const cyan=0x67ffff,pink=0xff388f,gold=0xffad61,ink=0x101328,steel=0x232743
const flare=texture(128,128,c=>{
 const g=c.createRadialGradient(64,64,0,64,64,64)
 for(const [n,a] of [[0,1],[.12,.55],[.45,.13],[1,0]])g.addColorStop(n,'rgba(255,255,255,'+a+')')
 c.fillStyle=g;c.fillRect(0,0,128,128)
})
function glow(x,y,z,w,h,color,opacity=.48){
 const s=new T.Sprite(new T.SpriteMaterial({map:flare,color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}))
 s.position.set(x,y,z);s.scale.set(w,h,1);scene.add(s);return s
}
const windows=Array.from({length:5},(_,i)=>basic({map:texture(256,1024,(c,w,h)=>{
 c.fillStyle=['#10142e','#101533','#191539','#121934','#0c1426'][i];c.fillRect(0,0,w,h)
 for(let y=0;y<h;y+=14){
 const light=rand()
 for(let x=0;x<w;x+=8){
 c.fillStyle=rand()<light*.62?['#90ebff','#527efd','#f684ac','#ffe6aa','#6ebef3'][i]:'#212848'
 c.globalAlpha=.15+rand()*.85;c.fillRect(x,y,6,7)
 }
 if(y%98===0){c.fillStyle='#050924';c.fillRect(0,y,w,3)}
 }
})}))
function sign(x,y,z,w,h,label,color,angle=0){
 const vert=h>w
 const map=texture(vert?128:768,vert?768:128,(c,W,H)=>{
 c.fillStyle='#100c26';c.fillRect(0,0,W,H)
 c.strokeStyle=c.shadowColor=c.fillStyle='#'+color.toString(16).padStart(6,'0')
 c.shadowBlur=15;c.lineWidth=5;c.strokeRect(6,6,W-12,H-12)
 c.font='900 96px sans-serif';c.textAlign='center';c.textBaseline='middle'
 if(vert)[...label].forEach((l,i)=>c.fillText(l,W/2,(i+.55)*H/label.length,105))
 else c.fillText(label,W/2,H*.55,W-42)
 })
 const p=put(new T.PlaneGeometry(w,h),basic({map}),x,y,z);p.rotation.y=angle
}
seed=8217
for(const s of [-1,1]){
 for(let j=0;j<5;j++){
 const x=s*(16+j*.9),z=[15,7,-7,-15,-24][j],h=17+j*3,col=j%2?pink:cyan
 box(x,h/2-6,z,7,h+12,7,0xffffff,windows[(j+2)%5])
 for(let k=0;k<4;k++)box(x,h-k*4,z,7.2,.13,7.2,col)
 box(x-s*3.56,h*.5,z,.12,h,.22,col)
 sign(x-s*3.7,7+j,z,1.8,10,['NOVA','HOTEL','ECHO','LUNA','VISTA'][j],col,-s*PI/2)
 }
 const x=s*11
 box(x,5,-34,7,44,7,0xffffff,windows[s+1])
 for(let j=0;j<3;j++)box(x+s*(3-j*.4),9,-30.4,.12,23,.1,j===0?cyan:pink)
 sign(x,10,-30.35,2.25,12,s<0?'AURORA':'ORBIT',s<0?pink:cyan)
}
// Streets beneath the flight route. Keep these out of the mirror pass.
cam.layers.enable(1)
const streets=texture(1024,1024,(ctx,w,h)=>{
 ctx.fillStyle='#08091c';ctx.fillRect(0,0,w,h)
 for(let x=0;x<w;x+=64)for(let y=0;y<h;y+=64){
 ctx.fillStyle='#232047';ctx.fillRect(x,y,56,56)
 ctx.fillStyle='#10112a';ctx.fillRect(x+6,y+4,41,42)
 for(let k=0;k<9;k++){
 ctx.fillStyle=k%2?'#ff4577':'#55eaff'
 ctx.fillRect(x+58,y+rand()*60,1.4,3)
 ctx.fillRect(x+rand()*60,y+60,3,1.4)
 }
 }
})
const street=put(new T.PlaneGeometry(165,165),basic({map:streets}),0,-17,0)
street.rotation.x=-PI/2;street.layers.set(1)
const base=put(cube,windows[3],0,-9.02,0)
base.scale.set(20.3,18,32.3);base.layers.set(1)
// Rooftop promenade
const solids=[]
for(const s of [-1,1]){
 for(let i=-16;i<=16;i+=2)if(Math.abs(i)>2)box(s*10,.56,i,.09,1.12,.09,steel)
 for(let x=-10;x<=10;x+=2)if(Math.abs(x)>2)box(x,.56,s*16,.1,1.12,.1,steel)
 for(let i=-15;i<=15;i+=2){
 box(s*2,.012,i,.046,.02,1.8,s===1?pink:cyan)
 box(s*2.14,.01,i,.018,.02,1.8,gold)
 }
 for(const z of [-11,-3,9]){
 const x=s*6.6
 solids.push([x,z,2.05])
 part(rod,x,.34,z,1.7,.68,1.7,steel)
 part(rod,x,.62,z,1.72,.055,1.72,pink)
 part(rod,x,.69,z,1.64,.03,1.64,ink)
 part(rod,x,2,z,.24,3.4,.24,0x391737,plain,0,.09*s)
 for(let j=0;j<9;j++){
 const a=j*2.4,dx=Math.sin(a),dz=Math.cos(a),h=3.4+rand()*1.65
 part(rod,x+dx*.85,h-1,z+dz*.85,.102,2.9,.102,0x421d3c,plain,a,0,.95)
 for(let k=0;k<39;k++){
 const t=rand(),b=rand()*tau,r=rand()*1.45
 part(gem,x+dx*1.7+Math.sin(b)*r,h+t*.84-r*.36,z+dz*1.7+Math.cos(b)*r,.18+rand()*.46,.15+rand()*.35,.44,[0x792050,0xb02368,0xf34587,0xff80ae,0xffb0d2][Math.floor(t*5)],plain,b,t)
 }
 }
 glow(x,3.6,z+1,7,6,pink,.36)
 for(let j=-1;j<=1;j++){
 const px=x-s*(1.9+.47*j),pz=z+j*1.25
 const y=2.15+rand()*.65
 part(rod,px,y,pz,.18,.52,.18,0xff8054)
 for(const dy of [-.28,.28])part(rod,px,y+dy,pz,.15,.05,.15,ink)
 box(px,y+.69,pz,.014,.9,.014,ink)
 glow(px,y,pz+.08,1.9,2.2,0xff5025,.8)
 }
 }
 const x=s*3.35
 solids.push([x,2,.7])
 for(const [w,y,h,col] of [[.58,2.75,5.5,0x75183c],[.78,.47,.94,ink],[.82,.94,.08,gold],[.74,4.9,.28,ink]]){
 box(x,y,2,w,h,w,col)
 }
 box(x-s*.27,2.8,2.3,.055,3.6,.04,pink)
 glow(x,2.9,2.45,.85,5,pink)
}
box(0,4.6,2,8.65,.25,.36,0x9b204b)
box(0,5.36,2,9,.45,.74,0x801a3e)
box(0,5.63,2,9.45,.17,.95,ink)
box(0,5.48,2.48,9.4,.046,.05,pink)
for(const s of [-1,1]){
 box(s*5.17,5.77,2,1.1,.18,.95,ink,plain,0,s*.26)
 box(s*5.17,5.62,2.48,1.1,.045,.05,pink,plain,0,s*.26)
}
sign(0,5.02,2.51,2.9,.6,'VESPER',gold)
const stations=[[-2.42,3.5,'Shift sky',cyan],[2.42,3.5,'Fireworks',pink],[.98,-6,'Sky flight',gold]]
for(const [x,z,label,color] of stations){
 solids.push([x,z,.77])
 part(rod,x,.5,z,.45,1,.45,ink)
 for(let i=0;i<3;i++)part(rod,x,1-i*.11,z,.46,.035,.46,color)
 glow(x,1.4,z,1.75,1.8,color)
}
for(const [m,geos] of batches)for(const [g,list] of geos){
 const mesh=new T.InstancedMesh(g,m,list.length)
 list.forEach(([matrix,col],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,col)})
 scene.add(mesh)
}
batches.clear()
import folds from './crane.js'
function paper(name){
 const g=new T.BufferGeometry(),colors=[]
 const faces=folds[name]
 g.setAttribute('position',new T.Float32BufferAttribute(faces.flat(),3))
 faces.forEach((_,i)=>{
 const col=new T.Color([0xffb756,0xfff7c0,0xfa5364,0xff8c42][i%4])
 for(let k=0;k<3;k++)colors.push(...col.toArray())
 })
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 return new T.Mesh(g,basic({vertexColors:true,side:T.DoubleSide}))
}
const crane=paper('body'),wing=paper('wing'),other=wing.clone()
other.scale.x=-1;crane.add(wing,other);scene.add(crane)
const traffic=[]
for(let i=0;i<21;i++){
 const ship=new T.Group()
 for(const [w,h,d,y,col] of [[3,.41,.9,0,ink],[1.6,.24,.8,.3,steel],[3.1,.09,.95,-.08,i%2?cyan:pink]]){
 const o=new T.Mesh(cube,basic({color:col}));o.scale.set(w,h,d);o.position.y=y;ship.add(o)
 }
 const nose=new T.Mesh(new T.SphereGeometry(1,10,6),basic({color:0x42426e}))
 nose.scale.set(1.35,.32,.48);nose.position.y=.14;ship.add(nose)
 for(const side of [-1,1]){
 const light=new T.Mesh(cube,basic({color:side==1?gold:cyan}))
 light.scale.set(.16,.13,1);light.position.set(side*1.46,.11,0);ship.add(light)
 }
 ship.position.set(rand()*90-45,2+rand()*15,(i%4===0?1:-1)*(19+rand()*10));scene.add(ship);traffic.push(ship)
}
// Planar reflection with broken highlights and individual tile borders.
const target=new T.WebGLRenderTarget(256,256), clock={value:0}
const floor=put(new T.PlaneGeometry(240,280),new T.ShaderMaterial({
 uniforms:{reflection:{value:target.texture},clock},
 vertexShader:`varying vec4 screen;varying vec2 p;
 void main(){p=(modelMatrix*vec4(position,1.)).xz;screen=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=screen;}`,
 fragmentShader:`uniform sampler2D reflection;uniform float clock;varying vec4 screen;varying vec2 p;
 float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec2 local=abs(mod(p+vec2(24.,28.),vec2(48.,56.))-vec2(24.,28.));
 if(min(local.x,local.y)>2.5&&(local.x>10.1||local.y>16.1))discard;
 vec2 uv=screen.xy/screen.w*.5+.5;uv.y=1.-uv.y;
 float wet=noise(p*1.4);float grit=hash(floor(p*140.));
 vec2 tile=abs(fract(p*vec2(.5,1.))-.5);
 float joint=smoothstep(.491,.499,max(tile.x,tile.y));
 float ripple=noise(p*vec2(9.,45.)+clock*.43)-.5;
 uv+=vec2(.014,.038)*(ripple+.32*(grit-.5))*(1.3-wet);
 vec3 ref=texture2D(reflection,uv).rgb*.6+.2*(texture2D(reflection,uv+vec2(.003,.008)).rgb+texture2D(reflection,uv-vec2(.003,.008)).rgb);
 vec3 col=vec3(.009,.014,.037)+ref*(.14+.56*wet)+grit*.012;
 col+=mix(vec3(0.,.5,.9),vec3(.99,.01,.26),step(0.,p.x))*.33*exp(-6.*abs(min(local.x,local.y)-2.));
 gl_FragColor=vec4(col*(1.-joint*.74),1.);
 #include <colorspace_fragment>
 }`
}))
floor.rotation.x=-PI/2
let time=0,flight=-1,dusk=0,weather=0,yaw=0,pitch=.055,quality=1,burst=-10
const player=new V(0,1.68,12.8),keys=new Set(),stick=new T.Vector2(),look=new T.Vector2()
const points=(count,size,color)=>{
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3))
 const p=new T.Points(g,new T.PointsMaterial({color,size,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 p.frustumCulled=false;scene.add(p);return p
}
const petals=points(420,.054,0xff8aae),sparks=points(700,.12,0xffcb5a)
const motes=Array.from({length:700},()=>[rand(),rand(),rand()])
const rain=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xddfaff,transparent:true,opacity:.25,depthWrite:false}))
rain.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(motes.length*6),3))
rain.frustumCulled=false;scene.add(rain)
let audio,volume,ambience,stepTime=0
function tone(freq,duration,loud=.06){
 if(!audio)return
 const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime
 o.frequency.value=freq;v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(loud,t+.06);v.gain.exponentialRampToValueAtTime(.0001,t+duration)
 o.connect(v).connect(volume);o.start();o.stop(t+duration)
}
$('sound').onclick=()=>{
 if(!audio){
 audio=new AudioContext();volume=audio.createGain();volume.connect(audio.destination)
 for(const f of [82.41,123.47,164.83,246.94]){
 const o=audio.createOscillator(),v=audio.createGain()
 v.gain.value=.021;o.frequency.value=f;o.connect(v).connect(volume);o.start()
 }
 const buffer=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate)
 const data=buffer.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 const noise=audio.createBufferSource(),filter=audio.createBiquadFilter()
 noise.buffer=buffer;noise.loop=true;filter.type='lowpass';filter.frequency.value=2300
 ambience=audio.createGain();ambience.gain.value=0
 noise.connect(filter).connect(ambience).connect(volume);noise.start()
 volume.gain.value=0
 }
 audio.resume();const on=!volume.gain.value;volume.gain.value=on?1:0
 $('sound').setAttribute('aria-pressed',on);$('sound').style.color=on?'#63ffff':'white';tone(493,1)
}
const action=$('action'),hint=$('hint'),pad=$('pad')
const path=new T.CatmullRomCurve3([new V(),new V(0,10,6),new V(-4,11,-18),new V(-6,20,-25),new V(4,24,-23),new V(8,17,-10),new V(4,11,12),new V(0,10,13),new V()])
function land(){
 flight=-1;pad.hidden=false;action.hidden=true;yaw=0;pitch=.055;stick.set(0,0)
}
function activate(i){
 hint.hidden=true;tone([330,660,494][i],1.4)
 if(i===0){weather=1-weather;markers[0].textContent=weather?'☾':'☀︎'}
 if(i===1){yaw=0;pitch=.14;burst=time;sparks.material.color.set([0xffba55,0x44ffff,0xff55ae][Math.floor(rand()*3)])}
 if(i===2){
 if(!map.hidden)$('toggle').click()
 flight=0;path.points[0].copy(player);path.points[8].copy(player)
 for(const j of [1,7])path.points[j].set(player.x,10,player.z)
 // Lift clear of the gate before tracking over the rooftops.
 if(Math.abs(player.z-2)<1.3){
   path.points[1].z=path.points[7].z=player.z+(player.z>=2?4:-4)
 }
 yaw=0;pitch=0;pad.hidden=true;action.hidden=false;action.textContent='End flight';action.onclick=land
 }
}
const markers=stations.map(([x,z,label,color],i)=>{
 const b=document.createElement('button');b.setAttribute('aria-label',label);b.textContent=['☀︎','✧','◇'][i];b.dataset.label=label
 b.style.color='#'+color.toString(16).padStart(6,'0');b.onclick=()=>activate(i);$('markers').append(b)
 return b
})
let moveId=null,viewId=null,origin=new T.Vector2()
const canvas=$('view')
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId)
 if(e.clientX<innerWidth*.45&&e.clientY>innerHeight*.49&&moveId===null&&flight<0){
 moveId=e.pointerId;origin.set(e.clientX,e.clientY)
 }else if(viewId===null){viewId=e.pointerId;look.set(e.clientX,e.clientY)}
}
canvas.onpointermove=e=>{
 if(e.pointerId===moveId){
 stick.set(e.clientX-origin.x,e.clientY-origin.y).multiplyScalar(1/44).clampLength(0,1)
 pad.firstChild.style.transform='translate('+stick.x*26+'px,'+stick.y*26+'px)'
 }
 if(e.pointerId===viewId){
 yaw-=(e.clientX-look.x)*.005;pitch=T.MathUtils.clamp(pitch-(e.clientY-look.y)*.005,-1.42,1.42);look.set(e.clientX,e.clientY)
 }
}
function release(id){
 if(id===moveId){moveId=null;stick.set(0,0);pad.firstChild.style.transform=''}
 if(id===viewId)viewId=null
}
canvas.onlostpointercapture=e=>release(e.pointerId)
window.onblur=()=>{keys.clear();release(moveId);release(viewId)}
window.onkeydown=e=>{keys.add(e.code);if(!e.repeat&&e.code==='KeyE'&&!action.hidden)action.click()}
window.onkeyup=e=>keys.delete(e.code)
canvas.addEventListener('touchstart',e=>e.preventDefault(),{passive:false})
window.oncontextmenu=e=>e.preventDefault()
function resize(){
 const w=innerWidth,h=innerHeight
 cam.aspect=w/h;cam.fov=w>h?65:75;cam.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio*1.35,2,Math.sqrt(1350000/(w*h)))*quality)
 renderer.setSize(w,h,false)
 target.setSize(Math.round(renderer.domElement.width*.52),Math.round(renderer.domElement.height*.52))
}
window.onresize=resize;resize()
// Every address owns its layout. Recycle GPU buffers as the player crosses a bridge.
const pool=new Map(),nearSolids=[],discovered=new Set(),tint=new T.Color()
const ring=new T.TorusGeometry(1,.034,5,36)
const districtNames=['Halo Court','Glass Grove','Light Market','Spiral Park','Lunar Plaza']
let cellX=Infinity,cellZ=Infinity
function block(g,x,y,z,w,h,d,color,mat=plain,ry=0,rz=0,rx=0){
 const key=g.id+'-'+mat.id
 if(!pool.has(key)){
 const mesh=new T.InstancedMesh(g,mat,g===cube&&mat===plain?4200:g===gem?2800:g===ring?600:560)
 mesh.frustumCulled=false;scene.add(mesh);mesh.count=0;pool.set(key,mesh)
 }
 const m=pool.get(key)
 dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(w,h,d);dummy.updateMatrix()
 m.setMatrixAt(m.count,dummy.matrix);m.setColorAt(m.count++,tint.set(color))
}
function district(i,j){
 const x=48*i,z=56*j,home=!i&&!j
 seed=(Math.imul(i,73856093)^Math.imul(j,19349663)^0x938fe7)>>>0
 // Mix the grid coordinates before selecting a landmark.
 rand();rand();rand()
 const type=Math.floor(rand()*5),col=[cyan,0xff5fa6,gold,0x936aff,0x47ffc2][Math.floor(rand()*5)]
 const local=i===cellX&&j===cellZ
 if(local){
 $('district').textContent=home?'Sky Garden':districtNames[type]
 $('district').style.color=home?'':('#'+col.toString(16).padStart(6,'0'))
 }
 const tile=(a,b,c,w,h,d,k,m=plain,ry=0)=>block(cube,x+a,b,z+c,w,h,d,k,m,ry)
 // Some links are enclosed, others run beneath luminous ribs or open sky.
 if(!home){
 const variant=(type+Math.abs(i+j))%4
 for(let k=0;k<5;k++){
 const u=11+k*2.7,v=17+k*2.4
 if(variant===0)block(ring,x+u,1.4,z,3,3,3,k%2?steel:col,plain,PI/2)
 if(variant===1)block(ring,x,1.4,z+v,3,3,3,k%2?steel:col)
 if(variant===2){
 for(const s of [-1,1])tile(u,2.4,s*2.57,.22,4.8,.22,steel)
 tile(u,4.8,0,.26,.1,5.35,k%2?gold:col)
 }
 }
 }
 if(!home)tile(0,-9.04,0,20.2,18,32.2,0xffffff,windows[type])
 for(const s of [-1,1]){
 // Split the railing at the four bridge mouths.
 for(const q of [-1,1]){
 for(const h of [.18,1.06]){
 tile(s*10,h,q*9.25,.07,.065,13.5,h>1?col:steel)
 tile(q*6.25,h,s*16,7.5,.065,.07,h>1?col:steel)
 tile(s*2.5,h,q*22,.08,.06,12,h>1?col:steel)
 tile(q*17,h,s*2.5,14,.06,.08,h>1?col:steel)
 }
 for(let n=0;n<4;n++){
 tile(s*2.5,.52,q*(16+3*n),.12,1.08,.12,steel)
 tile(q*(10+3.5*n),.52,s*2.5,.12,1.08,.12,steel)
 }
 if(!home){
 tile(s*10,.53,q*9,.12,1.08,.12,steel)
 tile(s*6,.53,q*16,.12,1.08,.12,steel)
 const a=s*(4.8+rand()*2.3),b=q*(6+rand()*4),height=3+rand()*4
 if(local)nearSolids.push([x+a,z+b,2.1])
 block(rod,x+a,.32,z+b,1.75,.64,1.75,steel)
 block(rod,x+a,.6,z+b,1.77,.062,1.77,col)
 if(type===0){
 for(let k=0;k<3;k++)block(ring,x+a,3,z+b,2,2,2,k===1?gold:col,plain,k*1.05,.2,k*.4)
 block(gem,x+a,3,z+b,.78,1.4,.78,gold)
 }else if(type===1){
 block(rod,x+a,2,z+b,.18,4,.18,steel)
 for(let k=0;k<22;k++){
 const t=k*2.4,r=rand()*2
 block(gem,x+a+r*Math.sin(t),3.2+rand()*2,z+b+Math.cos(t)*r,.7,1.2,.7,[col,0x365698,0xe286fe][k%3],plain,t,.35)
 }
 }else if(type===2){
 tile(a,1.84,b,2.4,3,2.4,ink)
 tile(a,2,b,2.46,1.46,2.46,0xffffff,windows[3])
 for(let k=0;k<4;k++)tile(a,3.2+.27*k,b,3.85-k*.8,.22,3.85-k*.8,k%2?steel:col)
 }else if(type===3){
 for(let k=0;k<16;k++)tile(a,.84+k*height/16,b,3.1,.16,.66,k%3?col:0xffedda,plain,k*.27)
 }else{
 block(gem,x+a,2.4,z+b,1.44,1.44,1.44,col)
 block(ring,x+a,2.4,z+b,2.4,2.4,2.4,gold,plain,0,0,1.19)
 }
 }
 // Towers occupy only parcels between the pedestrian routes.
 for(let k=0;k<3;k++){
 const tx=s*(15+rand()*5),tz=q*(8+k*8),w=4+rand()*3,h=7+rand()*42
 if(home||(!i&&j===-1&&q===1))continue
 tile(tx,(h-18)/2,tz,w,h+18,w,0xffffff,windows[(k+type)%5])
 tile(tx,h,tz,w+.1,.13,w+.1,col)
 tile(tx-s*w*.51,h*.5,tz,.08,h,.18,k===1?pink:cyan)
 tile(tx,h+1,tz,w*.66,2,w*.66,ink)
 }
 }
 if(!home){
 tile(s*2,.012,0,.045,.02,31,col)
 tile(0,.014,s*2,19,.018,.045,col)
 }
 tile(s*2,.014,22,.045,.02,12,col)
 tile(s*2,.014,-22,.045,.02,12,col)
 tile(17,.014,s*2,14,.02,.045,col)
 tile(-17,.014,s*2,14,.02,.045,col)
 }
}
function stream(i,j){
 cellX=i;cellZ=j;nearSolids.length=0
 for(const mesh of pool.values())mesh.count=0
 for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)district(i+a,j+b)
 for(const m of pool.values()){
 if(m.count>m.instanceMatrix.count)throw Error('District capacity exceeded')
 m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true
 }
 floor.position.set(i*48,0,j*56);street.position.set(i*48,-17,j*56)
}
const map=$('atlas'),pen=map.getContext('2d')
$('toggle').onclick=()=>{
 map.hidden=!map.hidden;$('toggle').setAttribute('aria-expanded',!map.hidden)
}
$('toggle').onkeydown=e=>{if(e.key==='Enter')$('toggle').click()}
function drawMap(){
 if(map.hidden)return
 const dx=player.x/48,dz=player.z/56
 pen.clearRect(0,0,276,276);pen.save();pen.translate(138,138)
 const mx=Math.round(dx),mz=Math.round(dz)
 for(let a=mx-3;a<=mx+3;a++)for(let b=mz-3;b<=mz+3;b++){
 const x=(a-dx)*53,y=(b-dz)*53
 pen.fillStyle='#6589b8';pen.fillRect(x-27,y-1,54,2);pen.fillRect(x-1,y-27,2,54)
 pen.fillStyle=!a&&!b?'#ffbd54':(down?blocks:discovered).has(a+','+b)?'#4fdcd9':'#354572'
 if(down)pen.fillRect(x-4,y-4,8,8);else pen.fillRect(x-11,y-14,22,28)
 }
 if(down&&town.agents[stage]){
 const goal=town.agents[stage]
 pen.fillStyle='#ffd264';pen.beginPath();pen.arc((goal.x/48-dx)*53,(goal.z/56-dz)*53,7,0,Math.PI*2);pen.fill()
 }
 pen.rotate(-yaw);pen.fillStyle='#fff';pen.strokeStyle='#131339';pen.lineWidth=3
 pen.beginPath();pen.moveTo(0,-15);pen.lineTo(10,11);pen.lineTo(0,6);pen.lineTo(-10,11);pen.closePath();pen.stroke();pen.fill();pen.restore()
 pen.fillStyle='white';pen.font='bold 21px sans-serif';pen.fillText('N',130,22)
}
function walk(v,dt){
 // Use the same cross-shaped footprint as the wet pavement shader.
 const inside=(x,z)=>{
 const a=Math.abs(x-Math.round(x/48)*48),b=Math.abs(z-Math.round(z/56)*56)
 return a<2.14||b<2.14||(a<9.62&&b<15.62)
 }
 if(inside(player.x+v.x*dt,player.z))player.x+=v.x*dt
 if(inside(player.x,player.z+v.z*dt))player.z+=v.z*dt
 const i=Math.round(player.x/48),j=Math.round(player.z/56)
 if(i!==cellX||j!==cellZ)stream(i,j)
 const onDeck=Math.abs(player.x-i*48)<10&&Math.abs(player.z-j*56)<16
 if(onDeck&&!discovered.has(i+','+j)){
 discovered.add(i+','+j);if(i||j)tone(523,1.6)
 }
 const address=(onDeck?'':'Bridge · ')+i+' / '+(-j)+' · '+discovered.size+' visited'
 if($('address').textContent!==address)$('address').textContent=address
 $('home').hidden=!i&&!j;drawMap()
}
$('home').onclick=()=>{land();player.set(0,1.68,12.8);stream(0,0)}
import {city} from './streets.js?v=1'
let town,down=false,changing=false,tipTimer
const blocks=new Set(),lift=$('lift'),expand=$('expand')
function tip(message){
 clearTimeout(tipTimer);$('tip').textContent=message;$('tip').hidden=false
 tipTimer=setTimeout(()=>$('tip').hidden=true,4200)
}
const root=document.documentElement
const supported=!!(root.requestFullscreen||root.webkitRequestFullscreen)
let rotated=false
matchMedia('(orientation: landscape)').addEventListener('change',e=>{rotated=e.matches})
canvas.addEventListener('pointerup',()=>{
 if(rotated&&supported&&!document.fullscreenElement&&!document.webkitFullscreenElement&&!navigator.standalone)fullscreen()
 rotated=false
})
function screenState(){
 expand.hidden=!!(navigator.standalone||matchMedia('(display-mode: standalone)').matches)
 expand.textContent=document.fullscreenElement||document.webkitFullscreenElement?'↙':'⛶'
 resize()
}
async function fullscreen(){
 try{
 if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
 else if(supported)await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)
 else throw Error()
 }catch{tip('For full screen, use Safari → Share → Add to Home Screen, then open Vesper from its icon.')}
}
expand.onclick=()=>{rotated=false;fullscreen()}
for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,screenState)
window.addEventListener('orientationchange',()=>setTimeout(resize,300))
window.visualViewport?.addEventListener('resize',resize)
screenState()
lift.onclick=()=>{
 if(changing||flight>=0)return
 changing=true;release(viewId);release(moveId);keys.clear()
 const curtain=$('curtain')
 curtain.textContent=down?'↑   SKY DECK':'↓   STREET LEVEL'
 curtain.classList.add('active');tone(196,.85)
 setTimeout(()=>{
 if(!town)town=city({texture,windows,flare,target,clock,sky,cube,rod,rain})
 down=!down;mission.hidden=!down;closeTalk();if(stage===3)town.reward()
 const i=down?cellX:Math.round(player.x/48),j=down?cellZ:Math.round(player.z/56)
 player.set(i*48+(down?-1.58:0),1.68,j*56+(down?12.5:12.8))
 yaw=down?.014:0;pitch=down?.095:.055
 if(!down)stream(i,j)
 lift.textContent=down?'↑ Rooftops':'↓ Streets'
 $('markers').hidden=down;hint.hidden=true;action.hidden=true
 setTimeout(()=>{curtain.classList.remove('active');changing=false;tone(523,.8)},330)
 },250)
}
let stage=0,conversation=null
const mission=$('mission'),dialog=$('dialog')
try{stage=Math.max(0,Math.min(3,parseInt(localStorage.getItem('vesper-delivery'))||0))}catch{}
function closeTalk(){dialog.hidden=true;conversation=null}
dialog.onclick=closeTalk
function talk(person){
 if(conversation===person){closeTalk();return}
 conversation=person
 const index=town.agents.indexOf(person)
 let line=person.line
 if(index===stage){
 stage++
 try{localStorage.setItem('vesper-delivery',String(stage))}catch{}
 tone(740,.6)
 if(stage===3){town.reward();setTimeout(()=>tone(989,1.5),180)}
 }else if(stage===3)line='The nursery is glowing. Look for the green lanterns above the east junction.'
 else if(index>stage)line='Looking for a job? Find '+town.agents[stage].name+'. Follow the gold arrow.'
 dialog.innerHTML='<b>'+person.name.toUpperCase()+'</b><br>'+line
 dialog.hidden=false
}
function guide(){
 const goal=town.agents[stage]
 const distance=a=>Math.hypot(a.x-player.x,a.z-player.z)
 if(goal){
 const angle=Math.atan2(goal.x-player.x,player.z-goal.z)+yaw%tau
 const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(angle*4/Math.PI)+8)%8]
 const label=arrow+'  '+goal.name+' · '+Math.round(distance(goal))+' m'
 if(mission.textContent!==label)mission.textContent=label
 }else mission.textContent='✓  Seed run complete'
 const nearby=town.agents.find(a=>distance(a)<4.7)
 if(conversation&&nearby!==conversation)closeTalk()
 action.hidden=!nearby
 if(nearby){
 const label=conversation?'Close':'Talk to '+nearby.name
 if(action.textContent!==label){action.textContent=label;action.onclick=()=>talk(nearby)}
 }
}
function update(dt){
 petals.position.set(player.x,0,player.z);rain.position.copy(petals.position)
 if(audio)ambience.gain.setTargetAtTime(down?.073:weather?.043:0,audio.currentTime,.16)
 clock.value=time
 dusk+=(weather-dusk)*(1-Math.exp(-dt*1.4))
 sky.material.uniforms.dusk.value=dusk;scene.fog.color.copy(haze).lerp(sunset,dusk*.65)
 crane.position.set(Math.sin(time*.54)*1.3,2.65+Math.cos(time*1.6)*.22,-6+Math.sin(time*.5)*.8)
 crane.rotation.y=2.6+time*.6;wing.rotation.z=.51*Math.sin(time*2.9);other.rotation.z=-wing.rotation.z
 traffic.forEach((ship,i)=>{ship.position.x+=(i%2?-1:1)*(5+i%6)*dt;if(Math.abs(ship.position.x)>46)ship.position.x*=-.999})
 const p=petals.geometry.attributes.position
 for(let i=0;i<p.count;i++){
 const [a,b,c]=motes[i];p.setXYZ(i,a*20-10+Math.sin(time+i),((b*10+time*.55)%10)*(weather?1:-1)+(weather?0:10),c*32-16+Math.cos(time+i))
 }
 p.needsUpdate=true
 rain.visible=weather===1
 if(rain.visible){
 const drops=rain.geometry.attributes.position
 motes.forEach(([x,y,z],i)=>{
 const h=12-(y*12+time*9)%12
 drops.setXYZ(i*2,x*24-12,h,z*34-17)
 drops.setXYZ(i*2+1,x*24-11.98,h+.24,z*34-17)
 })
 drops.needsUpdate=true
 }
 const age=time-burst
 sparks.visible=age<4.6
 if(sparks.visible){
 const attr=sparks.geometry.attributes.position
 for(let i=0;i<attr.count;i++){
 const [a,b,c]=motes[i],j=i%4,t=Math.max(0,age-j*.55),r=(1-Math.exp(-t*1.6))*5*c
 attr.setXYZ(i,(j-1.5)*3+Math.cos(a*tau)*r,5+j*.9+Math.sin(a*tau)*r-t*t,(b-.5)*r-15)
 }
 attr.needsUpdate=true;sparks.material.opacity=Math.min(1,4.6-age)
 }
 const dir=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
 yaw+=dir('ArrowLeft','ArrowRight')*dt*1.8
 lift.hidden=flight>=0
 if(flight>=0){
 flight+=dt/20
 if(flight>=1)land()
 }
 if(flight>=0){
 path.getPoint(flight,cam.position)
 cam.rotation.set(pitch-Math.sin(PI*flight)*.51,yaw-tau*flight,0,'YXZ')
 }else{
 const v=new V(stick.x+dir('KeyD','KeyA'),0,stick.y+dir('KeyS','KeyW')+dir('ArrowDown','ArrowUp')).clampLength(0,1)
 v.applyAxisAngle(new V(0,1,0),yaw);if(down){
 if(v.lengthSq()>.1&&time>stepTime){
 stepTime=time+.34
 if(audio&&volume.gain.value)tone(82+Math.random()*14,.155,.032)
 }
 const step=dt*5.3
 if(town.open(player.x+v.x*step,player.z))player.x+=v.x*step
 if(town.open(player.x,player.z+v.z*step))player.z+=v.z*step
 }else{
 walk(v,dt*6.6)
 for(const [x,z,r] of solids.concat(nearSolids)){
 const dx=player.x-x,dz=player.z-z,len=Math.hypot(dx,dz)
 if(len<r&&len>0){player.x=x+dx*r/len;player.z=z+dz*r/len}
 }

 }
 cam.position.copy(player);cam.position.y+=Math.sin(time*9)*.035*v.length()
 cam.rotation.set(pitch,yaw,0,'YXZ')
 }
 sky.position.copy(cam.position);cam.updateMatrixWorld()
 if(down){
 const [i,j,label]=town.update(player,cam,time)
 guide();blocks.add(i+','+j)
 $('district').textContent=label;$('district').style.color='#87faff'
 $('address').textContent=i+' / '+(-j)+' · '+blocks.size+(blocks.size===1?' block':' blocks')
 $('home').hidden=true;drawMap()
 return
 }
 let near=-1;const visible=[]
 stations.forEach(([x,z,label],i)=>{
 const a=new V(x,1.55,z),d=a.distanceTo(player),b=markers[i]
 a.project(cam)
 b.hidden=d>26||flight>=0||a.z>1||a.z<0||Math.abs(a.x)>.91||Math.abs(a.y)>.73
 if(!b.hidden){
 const px=a.x*innerWidth/2,py=a.y*innerHeight/2
 if(visible.some(([x,y])=>Math.abs(x-px)<66&&Math.abs(y-py)<57))b.hidden=true
 else visible.push([px,py])
 b.style.left=(a.x+1)*50+'%';b.style.top=(1-a.y)*50+'%'}
 if(d<3.8)near=i
 })
 if(flight<0){
 action.hidden=near<0
 if(near>=0){hint.hidden=true;action.textContent=stations[near][2];action.onclick=()=>activate(near)}
 }
}
let last=0,frames=0,total=0
function loop(now){
 const elapsed=(now-last)/1000,dt=Math.min(.065,elapsed);last=now;time+=dt
 if(elapsed<.3&&frames++>8){
 total+=elapsed
 if(frames>=55){
 if(total>1.85&&quality>.62){quality*=.78;resize()}
 total=frames=0
 }
 }
 update(dt)
 mirror.copy(cam);mirror.layers.set(0);mirror.position.y*=-1;mirror.rotation.x*=-1
 const world=down?town.scene:scene,ground=down?town.road:floor
 ground.visible=false
 renderer.setRenderTarget(target);renderer.render(world,mirror)
 ground.visible=true
 renderer.setRenderTarget(null);renderer.render(world,cam)
 $('load').hidden=true
 requestAnimationFrame(loop)
}
if(matchMedia('(pointer:fine)').matches)hint.innerHTML='WASD to move · Drag to look<br>Click VESPER for map'
requestAnimationFrame(loop)
