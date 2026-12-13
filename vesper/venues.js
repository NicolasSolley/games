import * as T from './three.module.js'

// Coordinates inside each shop are measured across the door and in from the curb.
export const venues=[
 {name:'Lantern Ramen',s:1,z:12,color:0xff863d,action:'Order ramen',title:'LANTERN',tag:'NOODLE BAR'},
 {name:'Pixel Palace',s:-1,z:12,color:0xff4db8,action:'Play Signal',title:'PIXEL PALACE',tag:'VIDEO ARCADE'},
 {name:'Fern Lab',s:1,z:-12,color:0x43ffc3,action:'Start bloom',title:'FERN LAB',tag:'BOTANICAL GALLERY'},
 {name:'Side B',s:-1,z:-12,color:0x84aeff,action:'Play a record',title:'SIDE B',tag:'LISTENING ROOM'}
]
export function inside(x,z){
 return venues.find(v=>x*v.s>=8&&x*v.s<18&&Math.abs(z-v.z)<4)
}
export function passage(x,z){
 const v=venues.find(v=>x*v.s>6.94&&x*v.s<17.6&&Math.abs(z-v.z)<3.6)
 if(!v)return false
 const d=x*v.s-8,u=Math.abs(z-v.z)
 if(d<.45)return u<1.44
 if(d>8.22||u>3.48)return false
 if(v===venues[0])return d<5.5&&(u<2.02||d<1.35)
 if(v===venues[1])return u<2.25||d<1.15
 if(v===venues[2])return (d<6.6||u>1.6)&&(u<1.91||d<1.2)
 return d<6.54&&(u<2.04||d<1.25)
}
export function makeVenues({part,texture,scene,flare,cube,rod,plane,solid,halo,leaf,shrub,glass}){
 const black=0x080d19,frame=0x223044,wood=0x87432b,ivory=0xffedb8
 const globe=new T.SphereGeometry(1,12,8),torus=new T.TorusGeometry(1,.043,5,36)
 const satin=new T.MeshLambertMaterial()
 const bowl=new T.CylinderGeometry(.27,.115,.23,20)
 const screens=[],effects=[]
 const paint=(w,h,fn)=>new T.MeshBasicMaterial({map:texture(w,h,fn)})
 const sign=(v,title,sub)=>paint(768,128,(c,w,h)=>{
 c.fillStyle='#080c15';c.fillRect(0,0,w,h)
 c.shadowColor=c.strokeStyle=c.fillStyle='#'+v.color.toString(16).padStart(6,'0')
 c.shadowBlur=15;c.textAlign='center';c.font='italic 900 78px sans-serif'
 c.fillText(title,384,78,710);c.fillText(title,384,78,710)
 c.font='bold 23px monospace';c.fillStyle='#fff8db';c.fillText(sub,384,113)
 c.lineWidth=4;c.strokeRect(5,4,758,120)
 })
 const game=paint(256,192,()=>{}),gameCanvas=game.map.image.getContext('2d')
 function display(text,color){
 const c=gameCanvas
 c.fillStyle='#080827';c.fillRect(0,0,256,192)
 c.strokeStyle=color;c.strokeRect(6,6,244,180)
 c.fillStyle=color;c.textAlign='center';c.font='bold 38px monospace';c.fillText(text,128,111,232)
 for(let j=0;j<7;j++){c.fillRect(31+j*29,30,18,9);c.fillRect(31+j*29,151,18,9)}
 game.map.needsUpdate=true
 }
 display('SIGNAL','#66ffff')
 for(const [index,v] of venues.entries()){
 const {s,z,color}=v
 const wall=sign(v,v.title,v.tag),entrance=sign(v,'OPEN','WALK IN')
 const tiles=paint(512,512,(c,w,h)=>{
 const g=c.createLinearGradient(0,0,0,512)
 g.addColorStop(0,'#121a2b');g.addColorStop(.5,index===0?'#733e2d':'#28304a');g.addColorStop(1,'#0c1020')
 c.fillStyle=g;c.fillRect(0,0,w,h)
 c.strokeStyle='#05091988';c.lineWidth=3
 for(let i=0;i<16;i++)for(let j=0;j<8;j++)c.strokeRect(i*32,j*64,32,64)
 })
 screens.push({wall,entrance,tiles})
 const group=new T.Group();group.position.set(s*8,0,z);group.rotation.y=-s*Math.PI/2;scene.add(group)
 const mesh=(g,m,u,y,d,w,h,l)=>{
 const obj=new T.Mesh(g,m);obj.position.set(u,y,-d);obj.scale.set(w,h,l);group.add(obj);return obj
 }
 const light=new T.MeshBasicMaterial({color})
 const mist=[]
 if(index===0){
 mesh(bowl,new T.MeshLambertMaterial({color:0xffe3bf}),0,1.234,6.78,1,1,1)
 mesh(rod,new T.MeshBasicMaterial({color:0xfd7421}),0,1.35,6.78,.25,.012,.25)
 for(let a=0;a<7;a++)mesh(globe,new T.MeshBasicMaterial({color:a%2?0x83bb4a:ivory}),Math.cos(a)*.148,1.369,6.78+Math.sin(a)*.14,.068,.026,.045)
 for(const u of [.17,.22])mesh(rod,light,u,1.52,6.76,.01,.52,.01).rotation.z=-.43
 for(let j=0;j<8;j++){
 const cloud=new T.Sprite(new T.SpriteMaterial({map:flare,transparent:true,opacity:.24,depthWrite:false}))
 group.add(cloud);mist.push(cloud)
 }
 }else if(index===2){
 for(let j=0;j<54;j++){
 const a=j*2.4,b=j*.061
 const petal=mesh(globe,j%2?light:new T.MeshBasicMaterial({color:0xff79b7}),Math.sin(a)*Math.sin(b)*1.36,2.12+Math.cos(b)*1.28,7.55+Math.cos(a)*Math.sin(b),.13,.073,.055)
 petal.rotation.z=a
 }
 }else if(index===3){
 for(let j=0;j<22;j++)mesh(cube,light,(j-10.5)*.215,1.56,9.18,.16,.24,.08)
 }
 effects.push({group,mist})
 }
 function build(){
 for(const [idx,v] of venues.entries()){
 const {s,z,color}=v,{wall,entrance,tiles}=screens[idx],angle=-s*Math.PI/2
 function put(u,y,d,w,h,l,c,m=solid,g=cube,rz=0,rx=0,ry=0){
 part(g,m,s*(8+d),y,z+s*u,w,h,l,c,angle+ry,rz,rx)
 }
 function panel(m,u,y,d,w,h,col=0xffffff){put(u,y,d,w,h,1,col,m,plane)}
 const disk=(u,y,d,r,h,c)=>put(u,y,d,r,h,r,c,satin,rod)
 put(0,.017,4.91,8,.034,9.82,0x171a2c)
 put(0,3.96,4.86,8,.12,9.8,black)
 put(0,2,9.7,8,4,.14,0xffffff,tiles)
 for(const a of [-1,1]){
 const facingStreet=a===-s*Math.sign(z)
 if(facingStreet){
 put(a*3.91,2,8.87,.15,4,1.74,0xffffff,tiles)
 put(a*3.9,3.56,4,.17,.97,8,frame)
 put(a*3.9,.26,4,.17,.5,8,frame)
 }else put(a*3.91,2,4.85,.15,4,9.7,0xffffff,tiles)
 put(a*2.91,.22,0,2.18,.44,.15,frame)
 put(a*2.91,1.68,0,2.18,2.62,1,0xffffff,glass,plane)
 put(a*2.91,.43,-.08,2.18,.044,.06,color)
 put(a*1.8,1.55,-.12,.08,3.1,.13,color)
 put(a*3.84,1.59,-.098,.2,2.97,.17,black)
 for(let k=0;k<3;k++)put(a*2.88,2.68+k*.113,-.15,1.88,.046,.12,frame)
 put(a*2.15,3.83,5,.092,.055,9,color)
 put(a*1.67,.044,4.82,.035,.01,9.64,color)
 for(let k=0;k<5;k++){
 put(a*3.76,2,k*1.92+1,.17,3.93,.16,black)
 put(a*3.6,2.21,k*1.92+1,.091,1.34,.046,color)
 }
 }
 put(0,3.52,0,8,.96,.25,black)
 panel(wall,0,3.51,-.143,6,.945)
 panel(wall,0,2.94,9.58,6.15,1.04)
 panel(halo,0,2.78,9.41,8,4,color)
 panel(entrance,0,2.79,-.12,2.66,.49)
 put(0,.04,-.46,3.36,.035,.076,color)
 for(let k=0;k<10;k++)put(0,.042,k,7.8,.008,.024,frame)
 for(let k=0;k<4;k++)put(0,3.77,1+k*2.4,7.86,.16,.23,frame)
 if(idx===0){
 put(0,.55,7.22,6.82,1.1,.97,wood,satin)
 put(0,1.075,7.11,7,.09,1.25,0xb86c40,satin)
 put(0,.94,6.705,6.8,.035,.028,color)
 for(let k=-3;k<=3;k++){
 disk(k,.36,6,.063,.72,frame);disk(k,.72,6,.26,.1,0xc03122)
 disk(k,3.45,6.9,.014,.81,frame);put(k,2.85,6.9,.23,.34,.23,0xff6426,solid,globe)
 panel(halo,k,2.81,6.68,1.87,2,0xff932a)
 for(let l=0;l<5;l++)disk(k+l*.18-.36,1.62,9,.068,.4,[ivory,wood,0x469388][l%3])
 }
 for(const a of [-1,1])for(let k=0;k<2;k++){
 put(a*3,.5,2.5+k*2,1.4,.92,1.36,wood,satin)
 put(a*3,1,2.5+k*2,1.45,.1,1.45,ivory,satin)
 }
 }else if(idx===1){
 for(let k=-2;k<=2;k++){
 const u=k*1.35,tone=[0x47ebff,color,0xffbd36,color,0x47ebff][k+2]
 put(u,1.21,9,1.22,2.4,.97,frame,satin)
 panel(game,u,1.62,8.493,1.01,.84)
 put(u,1.04,8.38,1.22,.143,.56,black)
 put(u,2.22,8.49,1.08,.123,.04,tone)
 disk(u-.32,1.194,8.29,.043,.22,tone)
 for(let n=0;n<3;n++)disk(u+.08+n*.139,1.12,8.27,.052,.048,tone)
 }
 for(const a of [-1,1])for(let n=0;n<4;n++){
 put(a*3.15,1.27,2+n*1.7,1.08,2.54,1.31,black)
 put(a*3.15,2.38,2+n*1.7,1.13,.12,1.36,n%2?color:0x51ffff)
 put(a*2.584,1.65,2+n*1.7,1.03,.88,1,0xffffff,game,plane,0,0,-a*Math.PI/2)
 }
 }else if(idx===2){
 disk(0,.48,7.68,1.23,.94,frame);put(0,.94,7.68,1.26,.07,1.26,color,solid,rod)
 for(const a of [-1,1])for(let n=0;n<5;n++){
 const u=a*2.93,d=2+n*1.5
 disk(u,.42,d,.59,.81,frame)
 for(let k=0;k<17;k++)put(u,.8,d,1.33,.7+(k*7%13)*.156,1.17,[0x118258,0x35c976,0x46a996][k%3],shrub,leaf,0,.14,k*2.4)
 }
 put(0,1.9,7.72,.05,2.12,.05,color,solid,rod)
 }else{
 put(0,.58,7.59,4,1.12,1.02,wood,satin)
 for(const a of [-1,1]){
 disk(a*.87,1.16,7.59,.43,.069,black);disk(a*.87,1.202,7.59,.139,.03,color)
 put(a*3,1.45,8.5,1.29,2.9,1.22,black)
 for(const y of [.74,2])put(a*3,y,7.87,.5,.5,.5,color,solid,torus)
 for(let n=0;n<3;n++){
 put(a*3,.46,2.23+n*1.71,1.2,.89,1.57,frame)
 for(let k=0;k<12;k++)put(a*3,.97,1.53+n*1.71+k*.12,1,.74,.075,[0xe94f64,color,0x946afc,0xf79134][k%4],satin,cube,0,-.26)
 }
 }
 }
 }
 }
 return {build,display,effects,screens}
}
