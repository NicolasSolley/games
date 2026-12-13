import * as T from './three.module.js'
const graphite=0x13192e,ice=0x71faff,purple=0xb052ff,gold=0xffb65b,coral=0xff3268
const cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,16),orb=new T.SphereGeometry(1,16,10),loop=new T.TorusGeometry(1,.045,6,32)
const mats=new Map()
function part(parent,g,c,x,y,z,w,h,d,rx=0,rz=0){
 if(typeof c==='number'){
 if(!mats.has(c))mats.set(c,[ice,purple,gold,coral].includes(c)?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.46,metalness:.21}))
 c=mats.get(c)
 }
 const o=new T.Mesh(g,c);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,0,rz);parent.add(o);return o
}
export function vehicle(id){
 const body=new T.Group(),bike=id==='Moto'||id==='Cycle',boat=id==='Skimmer',air=id==='Aero'
 const add=(...args)=>part(body,...args)
 const trim=boat?coral:air?purple:bike?gold:ice
 if(bike){
 const motor=id==='Moto'
 for(const s of [-1,1]){
 add(cylinder,graphite,0,.35,s*.76,motor?.18:.064,.7,.35,0,Math.PI/2).scale.set(.35,motor?.26:.095,.35)
 for(const q of [-1,1])add(loop,trim,q*(motor?.14:.055),.35,s*.76,.25,.25,.53).rotation.y=Math.PI/2
 add(cylinder,0x546784,0,.6,s*.55,.04,.79,.04,-s*.71)
 }
 add(cube,motor?0xb04729:0x386476,0,.66,0,motor?.42:.09,.25,1.03)
 add(cube,graphite,0,.89,.28,.33,.14,.51)
 add(cube,graphite,0,1.08,-.55,.78,.06,.11)
 add(cube,coral,0,.8,.56,.23,.062,.08)
 add(orb,0x234466,0,1.3,.07,.25,.46,.23,-.3)
 add(orb,graphite,0,1.82,-.08,.23,.25,.25)
 add(cube,trim,0,1.8,.146,.28,.047,.044)
 for(const s of [-1,1]){
 add(cylinder,0x293852,s*.217,1.28,-.28,.075,.7,.075,.91)
 add(cylinder,graphite,s*.17,.67,-.02,.101,.74,.1,.28)
 }
 }else{
 add(orb,0x26344c,0,.63,0,1.02,.47,2.02)
 add(orb,boat?0xe66b28:0x5d7398,0,.77,-.08,.99,.36,2.1)
 add(orb,0x081930,0,1.026,.03,.84,.49,1.25)
 add(cube,coral,0,.75,1.86,1.45,.081,.08)
 for(const s of [-1,1]){
 add(cube,trim,s*.93,.8,0,.065,.069,2.41)
 for(const f of [-1,1]){
 if(air||boat){
 add(orb,graphite,s*1.04,.5,f*1.11,.245,.29,.81)
 add(loop,trim,s*1.04,.48,f*1.11+.74,.173,.173,.43)
 }else{
 add(cylinder,0x080e18,s*.86,.361,f*1.18,.362,.327,.362,0,Math.PI/2)
 add(loop,trim,s*1.03,.36,f*1.18,.244,.244,.58).rotation.y=Math.PI/2
 }
 }
 }
 }
 return body
}
export function spaces({texture,windows}){
 const cache=new Map()
 function make(name,up){
 const key=name+up
 if(cache.has(key))return cache.get(key)
 const scene=new T.Scene(),metro=name==='Metro',water=name==='Harbor',pent=name==='Penthouse'
 scene.background=new T.Color(0x272349);scene.fog=new T.FogExp2(0x483774,water?.013:.022)
 scene.add(new T.HemisphereLight(0xcadfff,0xfaa3c4,1.75))
 const keylight=new T.DirectionalLight(0xffdec7,2.3);keylight.position.set(4,7,3);scene.add(keylight)
 const add=(...args)=>part(scene,...args),box=(...args)=>add(cube,...args)
 function sign(title,x,y,z,w,color){
 const map=texture(512,96,(c,W,H)=>{
 c.fillStyle='#101527';c.fillRect(0,0,W,H);c.font='900 54px sans-serif';c.textAlign='center';c.fillStyle=c.shadowColor=color;c.shadowBlur=10;c.fillText(title,256,68,476)
 })
 box(new T.MeshBasicMaterial({map}),x,y,z,w,w*.19,.08)
 }
 const prize=new T.Group();scene.add(prize)
 part(prize,new T.OctahedronGeometry(),gold,0,0,0,.4,.65,.4)
 part(prize,loop,ice,0,0,0,.81,.81,.81)
 if(!metro){
 for(let j=0;j<46;j++){
 const a=j*2.4,r=water?74+j%5*6:29+j%7*4,h=15+(j*23)%52
 box(windows[j%5],Math.cos(a)*r,h*.5-(water?7:34),Math.sin(a)*r,7,h,8)
 }
 add(orb,gold,-18,10,-61,6,6,6)
 }
 let train,sea
 if(water){
 sea=add(new T.PlaneGeometry(158,158,1,1),new T.ShaderMaterial({
 uniforms:{time:{value:0}},
 vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 p;uniform float time;void main(){
 float wave=sin(p.y*4.+sin(p.x*2.+time)*1.7+time*2.)+.34*sin(p.y*21.-time);
 vec3 color=mix(vec3(.02,.1,.22),vec3(.084,.38,.49),.5+.35*wave);
 color+=vec3(.8,.36,.26)*smoothstep(.2,1.3,wave)*exp(-abs(p.x+.27*p.y)*.21);
 gl_FragColor=vec4(color,1.);}`
 }),0,-.25,0,1,1,1,-Math.PI/2)
 for(let j=0;j<27;j++)box(0x714351,0,-.1,9-j*.54,5,.2,.51)
 for(const s of [-1,1])for(let j=0;j<5;j++){
 box(graphite,s*2.44,.2,8-j*3.22,.16,1.34,.16)
 box(ice,s*2.44,.92,8-j*3.22,.2,.13,.2)
 }
 for(let i=0;i<40;i++){
 const a=i*Math.PI/20
 add(cylinder,0x961d49,Math.cos(a)*55,0,Math.sin(a)*55,.41,1.5,.41)
 add(orb,gold,Math.cos(a)*55,.83,Math.sin(a)*55,.24,.23,.24)
 }
 prize.position.set(-16,1.5,-20)
 }else if(metro){
 box(0x293859,0,-.11,0,8,.2,42)
 box(graphite,0,5,0,20,.35,48)
 for(const s of [-1,1]){
 box(0x101324,s*8,1.5,0,.6,9,46)
 box(0x0c1422,s*5.7,-1.25,0,4,.2,44)
 box(gold,s*3.63,.01,0,.17,.02,42)
 box(ice,s*2.35,4.72,0,.14,.12,42)
 for(let i=-3;i<=3;i++){
 box(0x394364,s*2.44,2.45,i*6,.44,4.9,.44)
 box(purple,s*2.44,2.4,i*6+.24,.051,4.8,.04)
 }
 }
 sign('02    EMBER EXPRESS',0,3.24,-3,5,'#65ffeb')
 box(graphite,0,1.5,-21,16,8,1);box(graphite,0,1.5,21,16,8,1)
 train=new T.Group();scene.add(train)
 for(let i=0;i<5;i++){
 part(train,cube,0x6d7f96,0,1.2,i*6,2.8,3.8,5.8)
 part(train,cube,coral,-1.41,.7,i*6,.04,.16,5.8)
 for(let n=-1;n<=1;n++)part(train,cube,gold,-1.41,1.78,i*6+n*1.62,.06,.94,1.34)
 }
 prize.position.set(0,1.36,-16)
 }else{
 const r=pent?11:7
 box(0x392842,0,-.17,0,2*r,.34,16)
 box(0x181831,0,4.33,0,r*2,.26,16)
 box(graphite,0,2,8,r*2,4.4,.18)
 for(const s of [-1,1]){
 box(0x1f2239,s*r,2,0,.25,4.5,16)
 box(ice,s*(r-1),4.1,0,.069,.075,16)
 box(0x53506c,s*1.02,1.47,7.8,2,2.95,.1)
 }
 const exit=add(new T.PlaneGeometry(3,.64),new T.MeshBasicMaterial({map:texture(480,96,c=>{c.font='bold 64px sans-serif';c.fillStyle='#ffbc56';c.fillText('↓   LOBBY',80,72)})}),0,3.44,7.7,1,1,1);exit.rotation.y=Math.PI
 for(let i=-3;i<=3;i++)box(graphite,i*r/3,2,-7.86,.135,4.5,.19)
 box(purple,0,.22,-7.79,r*2,.087,.14)
 box(0x243d56,-3,.51,-2,2.4,1,4);box(0x2c4262,-4,1.12,-2,.51,1.6,4)
 for(let i=0;i<3;i++)box(0x755e91,-2.86,1,-3.28+i*1.28,1.62,.32,1.24)
 box(0x684753,3.7,.31,2,3,.62,4.4);box(0xe8dddf,3.7,.73,2,3,.38,4.4)
 box(0x318d9a,3.7,.95,1.35,3.05,.14,3.16)
 box(0xf8dcca,3.7,1.04,3.68,2.68,.29,.78)
 sign(pent?'PENTHOUSE  72':'STUDIO  18',0,3.72,-7.64,4.8,'#ffcb71')
 if(up||pent){
 box(0xa24574,0,.018,-1,4,.03,5)
 for(const s of [-1,1]){
 add(cylinder,0x8f6659,s*5,.53,-5.8,.56,1.1,.56)
 for(let j=0;j<7;j++)add(orb,0x138860,s*5+Math.sin(j)*.47,1.58,-5.8+Math.cos(j)*.4,.27,.96,.26,0,Math.sin(j)*.63)
 box(0x0d1222,s*2,1,-6.5,.78,2,.67)
 add(loop,ice,s*2,1.33,-6.14,.28,.28,.35)
 }
 sign('VESPER   ✦   FM',0,1.3,-6.45,3,'#bda1ff')
 }
 if(pent)for(let j=0;j<5;j++)add(orb,gold,-7,3.4,j*2-4,.37,.37,.37)
 }
 function open(x,z,boat){
 if(water)return boat?Math.hypot(x,z)<54&&!(Math.abs(x)<3.55&&z>-6.5&&z<10.6):Math.abs(x)<2.13&&z>-4.9&&z<9
 if(metro)return Math.abs(x)<3.43&&Math.abs(z)<20&&!(Math.abs(Math.abs(x)-2.44)<.55&&Math.abs(z-6*Math.round(z/6))<.56)
 return Math.abs(x)<(pent?10.5:6.5)&&Math.abs(z)<7.36&&!(x>1.87&&x<5.55&&z>-.5&&z<4.5)&&!(x< -1.53&&x> -4.6&&z> -4.36&&z<.36)&&!((up||pent)&&z< -5&&Math.abs(x)>1.25)
 }
 function tick(t,found){
 if(sea)sea.material.uniforms.time.value=t
 if(train)train.position.set(5.78,0,Math.max(-10,30-t*9%92)-Math.max(0,t*9%92-62))
 prize.rotation.y=t*1.6;prize.visible=(water||metro)&&!found
 }
 const result={scene,open,tick,prize}
 cache.set(key,result);return result
 }
 return make
}
