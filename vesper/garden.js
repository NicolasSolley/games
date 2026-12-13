import * as T from './three.module.js'
const $=id=>document.getElementById(id), V=T.Vector3, PI=Math.PI, tau=PI*2
let seed=1441
function rand(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
const renderer=new T.WebGLRenderer({canvas:$('view'),powerPreference:'high-performance'})
const cam=new T.PerspectiveCamera(72,1,.06,420),mirror=cam.clone()

const basic=opts=>new T.MeshBasicMaterial(opts)
function put(g,m,x=0,y=0,z=0){
 const obj=new T.Mesh(g,m);obj.position.set(x,y,z);return obj
}
function texture(w,h,draw){
 const el=document.createElement('canvas');el.width=w;el.height=h
 draw(el.getContext('2d'),w,h)
 const t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;return t
}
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
const cube=new T.BoxGeometry(),rod=new T.CylinderGeometry(1,1,1,10),gem=new T.IcosahedronGeometry(1,0)
const flare=texture(128,128,c=>{
 const g=c.createRadialGradient(64,64,0,64,64,64)
 for(const [n,a] of [[0,1],[.12,.55],[.45,.13],[1,0]])g.addColorStop(n,'rgba(255,255,255,'+a+')')
 c.fillStyle=g;c.fillRect(0,0,128,128)
})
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
const target=new T.WebGLRenderTarget(256,256), clock={value:0}
let time=0,yaw=.014,pitch=.095,quality=1
const player=new V(-1.58,1.68,12.5),keys=new Set(),stick=new T.Vector2(),look=new T.Vector2()
const motes=Array.from({length:700},()=>[rand(),rand(),rand()])
const rain=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xddfaff,transparent:true,opacity:.25,depthWrite:false}))
rain.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(motes.length*6),3))
rain.frustumCulled=false;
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
let moveId=null,viewId=null,origin=new T.Vector2()
const canvas=$('view')
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId)
 if(e.clientX<innerWidth*.45&&e.clientY>innerHeight*.49&&moveId===null){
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
 pen.fillStyle=!a&&!b?'#ffbd54':blocks.has(a+','+b)?'#4fdcd9':'#354572'
 pen.fillRect(x-4,y-4,8,8)
 }
 if(waypoint||town.agents[stage]){
 const goal=waypoint||town.agents[stage]
 pen.fillStyle='#ffd264';pen.beginPath();pen.arc((goal.x/48-dx)*53,(goal.z/56-dz)*53,7,0,Math.PI*2);pen.fill()
 }
 pen.rotate(-yaw);pen.fillStyle='#fff';pen.strokeStyle='#131339';pen.lineWidth=3
 pen.beginPath();pen.moveTo(0,-15);pen.lineTo(10,11);pen.lineTo(0,6);pen.lineTo(-10,11);pen.closePath();pen.stroke();pen.fill();pen.restore()
 pen.fillStyle='white';pen.font='bold 21px sans-serif';pen.fillText('N',130,22)
}
import {city} from './streets.js?v=2'
const town=city({texture,windows,flare,target,clock,sky,cube,rod,rain})
let tipTimer
const blocks=new Set(),expand=$('expand')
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
import {venues,inside} from './venues.js?v=1'
if(stage===3)town.reward()
const places=$('places'),directory=$('directory'),visited=new Set()
let room=null,waypoint=null,served=false,bloom=false,playing=false,beat=-1
let signal=0,goAt=0,record=Infinity
function menu(open){
 directory.hidden=!open;places.setAttribute('aria-expanded',open)
}
places.onclick=()=>menu(directory.hidden)
canvas.addEventListener('pointerdown',()=>menu(false))
for(const v of venues){
 v.x=v.s*8
 const b=document.createElement('button')
 b.textContent=v.name
 const badge=document.createElement('span');badge.style.color='#'+v.color.toString(16);badge.textContent='↗'
 b.append(badge);directory.append(b);v.badge=badge
 b.onclick=()=>{waypoint=v;menu(false);tip('Follow the arrow to the OPEN sign and walk in.')}
}
const clear=document.createElement('button')
clear.textContent='Show courier route';clear.onclick=()=>{waypoint=null;menu(false)};directory.append(clear)
function activateVenue(){
 const id=venues.indexOf(room)
 if(id===0){
 served=!served;tone(660,.45);tip(served?'Your ramen is on the counter.':'Bowl returned.')
 }else if(id===1){
 if(!signal){signal=1;goAt=performance.now()+1300+Math.random()*2300;town.rooms.display('WAIT','#ff685d')}
 else{
 const delay=Math.max(0,Math.round(performance.now()-goAt))
 if(signal===2){record=Math.min(record,delay);tip('Best reaction · '+record+' ms')}
 town.rooms.display(signal===2?delay+' ms':'EARLY',signal===2?'#64ffba':'#ff635e')
 signal=0
 }
 }else if(id===2){bloom=!bloom;tone(bloom?784:392,1.3)}
 else{
 playing=!playing
 if(playing&&(!audio||!volume.gain.value))$('sound').click()
 beat=-1
 }
}
function explore(){
 const next=inside(player.x,player.z)
 if(next!==room){
 room=next;playing=false;signal=0;town.rooms.display('SIGNAL','#66ffff')
 if(room){
 visited.add(room);room.badge.textContent='✓';waypoint=null;closeTalk();menu(false)
 tip(room.name+' · '+visited.size+' of 4 explored')
 }
 }
 const [cafe,arcade,lab,studio]=town.rooms.effects
 cafe.group.visible=served&&Math.abs(player.x-8)<34&&Math.abs(player.z-12)<34
 cafe.mist.forEach((m,i)=>{
 const f=(time*.64+i/8)%1
 m.position.set(Math.sin(i+f*5)*.11,1.34+f*.66,-6.78);m.scale.setScalar(.26+.5*f);m.material.opacity=.42*(1-f)
 })
 if(signal===1&&performance.now()>=goAt){
 signal=2;goAt=performance.now();town.rooms.display('NOW!','#66ffaa');tone(988,.2)
 }
 lab.group.visible=bloom&&Math.abs(player.x-8)<34&&Math.abs(player.z+12)<34
 lab.group.children.forEach((o,i)=>{o.position.y=2.08+Math.cos(i*.061)*1.25+.17*Math.sin(time*2+i)})
 const tick=Math.floor(time*4)
 if(playing&&tick!==beat){
 beat=tick
 tone([220,329.63,440,293.66,392,329.63,246.94,293.66][beat%8],.64,.077)
 if(beat%4===0)tone(beat%8?98:110,1.2,.085)
 }
 studio.group.children.forEach((o,i)=>{
 o.scale.y=playing?.25+Math.abs(Math.sin(time*5+i*.45)*Math.cos(time*2+i))*.95:.16
 o.position.y=1.38+o.scale.y/2
 })
 if(!room)return false
 mission.textContent=room.name+' · '+visited.size+'/4'
 action.hidden=false;action.onclick=activateVenue
 const label=served&&room===venues[0]?'Return bowl':signal?'Tap on green':bloom&&room===venues[2]?'Dim bloom':playing?'Stop record':room.action
 if(action.textContent!==label)action.textContent=label
 return true
}
function guide(){
 if(explore())return
 action.onclick=null
 const goal=waypoint||town.agents[stage]
 const distance=a=>Math.hypot(a.x-player.x,a.z-player.z)
 if(goal){
 // Guide along the street grid before turning toward the destination.
 let aim=goal
 const lane=Math.round(player.x/48)*48,cross=Math.round(player.z/56)*56
 const targetLane=Math.round(goal.x/48)*48
 if(lane!==targetLane){
 aim=Math.abs(player.z-cross)>2.1?{x:lane,z:cross}:{x:targetLane,z:cross}
 }else if(Math.abs(player.z-goal.z)>3)aim={x:lane,z:goal.z}
 const angle=Math.atan2(aim.x-player.x,player.z-aim.z)+yaw%tau
 const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(angle*4/Math.PI)+8)%8]
 const label=arrow+'  '+goal.name+' · '+Math.round(distance(goal))+' m'
 if(mission.textContent!==label)mission.textContent=label
 }else mission.textContent='✓  Seed run complete'
 const nearby=!waypoint&&town.agents.find(a=>distance(a)<4.7)
 if(conversation&&nearby!==conversation)closeTalk()
 action.hidden=!nearby
 if(nearby){
 const label=conversation?'Close':'Talk to '+nearby.name
 if(action.textContent!==label)action.textContent=label
 action.onclick=()=>talk(nearby)
 }
}
function update(dt){
 if(audio)ambience.gain.setTargetAtTime(room?.009:.073,audio.currentTime,.16)
 clock.value=time
 const drops=rain.geometry.attributes.position
 motes.forEach(([x,y,z],i)=>{
 const h=12-(y*12+time*9)%12
 if(Math.abs(player.x+x*24-12)>7.95&&Math.abs(player.x+x*24-12)<18&&Math.abs(player.z+z*34-17)>8&&Math.abs(player.z+z*34-17)<16){drops.setXYZ(i*2,0,0,0);drops.setXYZ(i*2+1,0,0,0);return}
 drops.setXYZ(i*2,x*24-12,h,z*34-17)
 drops.setXYZ(i*2+1,x*24-11.98,h+.24,z*34-17)
 })
 drops.needsUpdate=true
 const dir=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
 yaw+=dir('ArrowLeft','ArrowRight')*dt*1.8
 const v=new V(stick.x+dir('KeyD','KeyA'),0,stick.y+dir('KeyS','KeyW')+dir('ArrowDown','ArrowUp')).clampLength(0,1)
 v.applyAxisAngle(new V(0,1,0),yaw);
 if(v.lengthSq()>.1&&time>stepTime){
 stepTime=time+.34
 if(audio&&volume.gain.value)tone(82+Math.random()*14,.155,.032)
 }
 const step=dt*5.3
 if(town.open(player.x+v.x*step,player.z))player.x+=v.x*step
 if(town.open(player.x,player.z+v.z*step))player.z+=v.z*step
 cam.position.copy(player);cam.position.y+=Math.sin(time*9)*.035*v.length()
 cam.rotation.set(pitch,yaw,0,'YXZ')
 cam.updateMatrixWorld()
 const [i,j,label]=town.update(player,cam,time)
 guide();hint.hidden=!action.hidden||time>7;blocks.add(i+','+j)
 const district=room?.name||label
 if($('district').textContent!==district)$('district').textContent=district
 $('district').style.color='#87faff'
 const address=i+' / '+(-j)+' · '+blocks.size+(blocks.size===1?' block':' blocks')
 if($('address').textContent!==address)$('address').textContent=address
 drawMap()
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
 const world=town.scene,ground=town.road
 ground.visible=false
 renderer.setRenderTarget(target);renderer.render(world,mirror)
 ground.visible=true
 renderer.setRenderTarget(null);renderer.render(world,cam)
 $('load').hidden=true
 requestAnimationFrame(loop)
}

requestAnimationFrame(loop)
