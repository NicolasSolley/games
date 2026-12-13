import {makeVenues,passage} from './venues.js?v=1'
import {populate} from './life.js?v=2'
import * as T from './three.module.js'

// A street cell is addressed by its northwest junction.
export function city({texture,windows,flare,target,clock,sky,cube,rod,rain}){
 const scene=new T.Scene()
 scene.fog=new T.FogExp2(0x244567,.0145)
 const horizon=sky.clone()
 horizon.material=sky.material.clone()
 horizon.material.fragmentShader=horizon.material.fragmentShader.replace('vec3(.39,.09,.4)','vec3(.048,.135,.22)').replace('vec3(.002,.006,.045)','vec3(.002,.006,.026)')
 horizon.material.fragmentShader=horizon.material.fragmentShader.replace('gl_FragColor=vec4(col,1.);','gl_FragColor=vec4(mix(vec3(.01764,.05951,.13563),col,smoothstep(.013,.127,h)),1.);')
 const shower=rain.clone()
 shower.visible=true;scene.add(horizon,shower)
 const palette=[0xff384e,0x38efff,0xff8c35,0xff469d,0x65ffce,0x949aff]
 const titles=['KAIRO','NIMBUS','UDON','ELECTRA','METRO','ASTRA']
 const names=['Ember Row','Ion Heights','Lantern Ward','Pulse Square','Jade Canal','Violet Mile']
 const basic=opts=>new T.MeshBasicMaterial(opts)
 const ink=0x070c17,metal=0x172331,white=0xffffff
 const solid=basic({}),plane=new T.PlaneGeometry()
 let state
 const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const css=n=>'#'+n.toString(16).padStart(6,'0')
 // The glass is a separate surface. Facades, shelves and goods sit at different
 // depths so that the view changes continuously when passing a storefront.
 const glass=new T.ShaderMaterial({
 transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:`varying vec2 st;varying vec3 ray;varying vec3 normalW;
 void main(){
 vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
 normalW=normalize(mat3(modelMatrix*instanceMatrix)*normal);
 ray=cameraPosition-world.xyz;st=uv;
 gl_Position=projectionMatrix*viewMatrix*world;}`,
 fragmentShader:`varying vec2 st;varying vec3 ray;varying vec3 normalW;
 void main(){
 vec3 v=normalize(ray);vec3 r=reflect(-v,normalW);
 float fres=pow(1.-abs(dot(v,normalW)),3.);
 float stripe=fract((r.x+r.z)*3.+r.y*.85);
 float sheen=smoothstep(.82,.99,stripe)*.16;
 vec3 color=mix(vec3(.14,.39,.68),vec3(.98,.38,.18),smoothstep(-.4,.6,r.x));
 gl_FragColor=vec4(color,.047+fres*.34+sheen+.1*smoothstep(.83,1.,st.y));
 #include <colorspace_fragment>
 }`
 })
 const stock=new T.MeshLambertMaterial()
 const orb=new T.SphereGeometry(1,10,6)
 const lacquer=new T.MeshBasicMaterial()
 const signs=palette.map((color,i)=>basic({map:texture(768,112,(c,w,h)=>{
 c.fillStyle='#070c15';c.fillRect(0,0,w,h)
 c.shadowColor=c.fillStyle=css(color);c.shadowBlur=15;c.textAlign='center'
 c.font='italic 900 71px sans-serif';c.fillText(titles[i],384,80);c.fillText(titles[i],384,80)
 c.fillRect(0,106,w,3);c.fillStyle='#fff8de';c.font='bold 16px monospace'
 c.fillText('0'+(i+1)+'   /   24H',90,63)
 c.fillText(['NIGHT BAR','ROBOTICS','NOODLES','ARCADE','TRANSIT','OPTICS'][i],672,63)
 })}))
 const interiors=palette.map((color,i)=>basic({map:texture(512,256,(c,w,h)=>{
 const g=c.createRadialGradient(255,72,2,255,89,288)
 g.addColorStop(0,i%2?'#9ddfff':'#ffb464');g.addColorStop(.48,css(color));g.addColorStop(1,'#101225')
 c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#09122587';c.fillRect(0,0,w,h)
 c.fillStyle='#0a1222';for(let j=0;j<512;j+=32)c.fillRect(j,0,3,256)
 c.font='900 46px sans-serif';c.textAlign='center';c.fillStyle='#fff2d2';c.fillText(titles[i],256,67)
 for(let j=0;j<3;j++){
 c.fillStyle='#090e19';c.fillRect(0,120+43*j,w,6)
 for(let k=0;k<30;k++){
 c.fillStyle=['#101825','#bc7b44','#26394c','#cee9ea'][((k*3+j*i)%7)%4]
 c.fillRect(6+k*17,119+43*j,11,-(13+(k*71+j*13)%22))
 }
 }
 })}))
 const games=basic({map:texture(168,128,c=>{
 c.fillStyle='#18092e';c.fillRect(0,0,168,128)
 c.fillStyle='#fc57ff';for(let u=0;u<6;u++)for(let j=0;j<3;j++)c.fillRect(12+u*25,15+j*14,18,8)
 c.fillStyle='#58ffed';c.fillRect(85,103,47,6);c.fillRect(65,72,7,7)
 })})
 function windowBay(index,color,at,panel,detail,corner,sideWindow){
 const hot=index%2?0xaff8ff:0xffc070
 at(0,3.56,.093,7.96,.98,.32,ink)
 panel(sideWindow?rooms.screens[sideWindow-1].wall:signs[index],0,3.56,.26,7.82,.95)
 at(0,.16,.034,7.98,.32,.17,metal)
 at(0,.33,.09,7.95,.044,.11,color)
 panel(glass,0,1.71,.046,7.91,2.76)
 for(const u of [-3.95,-1.12,1.12,3.95])at(u,1.67,.082,.082,2.99,.14,ink)
 if(sideWindow)return
 // Leave a common corner display instead of intersecting two sets of shelves.
 const center=Math.sign(corner)*1.58,width=corner?4.8:7.96
 at(center,1.96,-3.47,width,3.94,.15,frameColor)
 panel(interiors[index],center,1.64,-3.38,width,3.1)
 at(center,.057,-1.77,width,.082,3.6,0x213041)
 at(center,.56,-1.75,width*.79,1.01,.7,0x1c2334,stock)
 at(center,1.1,-1.75,width*.83,.1,.84,hot,stock)
 at(center,.94,-1.386,width*.79,.036,.034,color)
 if(!detail)return
 if(Math.abs(corner)===1&&index%2){
 at(-corner*2.38,.055,-1.6,3.2,.09,3.2,0x172739)
 const end=-corner*2.48
 at(end,.45,-1.38,1.68,.86,1.63,metal)
 at(end,.91,-1.38,1.7,.044,1.65,color)
 for(let r=0;r<3;r++){
 const dy=r*.48
 at(end,1.27+dy,-1.38,.69,.073,.69,color,lacquer,rod)
 at(end,1.51+dy,-1.38,.42,.41,.42,hot,stock,orb)
 }
 }
 at(center,3.05,-1.7,width,.11,3.5,frameColor)
 at(center,2.92,-2.95,width*.81,.048,.14,hot)
 at(0,1.66,.09,.051,2.76,.1,ink)
 for(const s of [-1,1]){
 at(s*.16,1.31,.19,.033,.51,.061,0xd3bb8b)
 at(s*1.12,2.55,.166,.038,.43,.055,color)
 if(Math.sign(corner)!==-s)at(s*3.91,1.64,-1.67,.15,3.27,3.32,metal)
 }
 const place=(u,y,z,w,h,l,k,g=cube,m=stock,rz=0)=>at(center+u,y,-z,w,h,l,k,m,g,rz)
 const pole=(u,y,z,w,h,k)=>place(u,y,z,w,h,w,k,rod)
 const count=corner?3:5
 for(let j=0;j<count;j++){
 const u=(j-(count-1)*.5)*1.18
 if(index===0||index===2){
 pole(u,2.77,1.52,.014,.58,ink)
 place(u,2.43,1.52,.175,.25,.175,hot,index?rod:orb,lacquer)
 panel(halo,u+center,2.4,-1.31,1.54,1.5,color)
 pole(u,.48,.79,.048,.75,ink);pole(u,.84,.79,.26,.13,index?0xd45432:0x923555)
 if(index===0){
 for(let n=0;n<3;n++){
 const dx=u-.25+n*.25
 pole(dx,1.31,1.78,.075,.31,[0x137756,0xb36336,0x3a9fc3][n])
 pole(dx,1.52,1.78,.034,.11,0xc3aa72)
 pole(dx,1.31,1.78,.077,.091,ivory)
 }
 }else{
 place(u,1.22,1.71,.237,.121,.237,ivory,orb)
 pole(u,1.317,1.71,.17,.02,0xf87426)
 place(u+.14,1.52,1.73,.013,.56,.012,0xf7cc75,rod,stock,-.35)
 }
 }else if(index===1){
 place(u,1.44,1.81,.48,.49,.35,0xa9cada)
 place(u,1.92,1.81,.34,.255,.29,0xe5f3ff,orb)
 place(u,1.91,1.57,.275,.126,.094,ink,orb)
 for(const q of [-1,1]){
 place(u+q*.114,1.922,1.483,.034,.037,.02,color,orb,lacquer)
 pole(u+q*.34,1.51,1.81,.069,.35,metal)
 }
 }else if(index===3||index===4){
 place(u,1.57,1.71,.93,.91,.53,metal)
 panel(index===3?games:ads[(j+index)%6],u+center,1.66,-1.435,.79,.599)
 place(u,1.29,1.33,.95,.074,.33,color,cube,lacquer)
 place(u,2.14,1.71,.89,.089,.51,hot,cube,lacquer)
 if(index===3)pole(u-.23,1.41,1.24,.043,.16,0xff2478)
 else place(u,.59,.73,.46,1,.37,frameColor)
 }else{
 pole(u,1.32,1.71,.198,.37,0x1f2638)
 place(u,1.76,1.71,.295,.359,.27,0xb3c6cf,orb)
 place(u,1.81,1.51,.334,.145,.173,ink,orb)
 place(u,1.81,1.34,.24,.02,.016,palette[j],cube,lacquer)
 }
 }
 }
 const frameColor=0x111829,ivory=0xffe4bd
 const ads=palette.map((col,i)=>basic({map:texture(192,768,(c,w,h)=>{
 c.fillStyle='#070c19';c.fillRect(0,0,w,h)
 c.strokeStyle=c.shadowColor=c.fillStyle=css(col);c.shadowBlur=16;c.lineWidth=4;c.strokeRect(6,6,180,756)
 c.textAlign='center';c.font='900 110px sans-serif'
 const text=['HOTEL','SYNC','FOOD','CLUB','RAIL','EYE'][i]
 ;[...text].forEach((letter,k)=>c.fillText(letter,96,116+k*544/text.length))
 c.fillRect(18,628,156,114);c.shadowBlur=0;c.fillStyle='#090e21';c.font='900 68px monospace';c.fillText('0'+(i+1),96,710)
 for(let j=0;j<h;j+=5){c.fillStyle='#04092150';c.fillRect(0,j,w,2)}
 })}))
 const halo=basic({map:flare,depthWrite:false,transparent:true,blending:T.AdditiveBlending,opacity:.58})
 const pools=new Map(),d=new T.Object3D(),tint=new T.Color()
 function part(g,m,x,y,z,w,h,l,col,ry=0,rz=0,rx=0){
 const key=g.id+':'+m.id
 let mesh=pools.get(key)
 if(!mesh){
 mesh=new T.InstancedMesh(g,m,m===solid?14600:m===shrub?3200:m===stock?3800:m===lacquer?1200:900)
 mesh.count=0;mesh.frustumCulled=false;pools.set(key,mesh);scene.add(mesh)
 }
 d.position.set(x,y,z);d.scale.set(w,h,l);d.rotation.set(rx,ry,rz,'YXZ');d.updateMatrix()
 mesh.setMatrixAt(mesh.count,d.matrix);mesh.setColorAt(mesh.count++,tint.set(col))
 }
 const box=(x,y,z,w,h,l,color,m=solid,ry=0)=>part(cube,m,x,y,z,w,h,l,color,ry)
 const face=(m,x,y,z,w,h,angle,col=white)=>part(plane,m,x,y,z,w,h,1,col,angle)
 const life=populate(scene,flare)
 const shrub=new T.MeshLambertMaterial({side:T.DoubleSide})
 const leaf=new T.BufferGeometry()
 leaf.setAttribute('position',new T.Float32BufferAttribute([
 0,0,0, -.13,.52,.18, 0,.59,.1, 0,0,0, 0,.59,.1, .13,.52,.18,
 -.13,.52,.18,0,.88,.66,0,.59,.1, .13,.52,.18,0,.59,.1,0,.88,.66],3))
 leaf.computeVertexNormals()
 function garden(x,z,a,k){
 const s=Math.sin(a),c=Math.cos(a)
 box(x,.32,z,2.85,.64,1,0x223446,solid,a)
 box(x,.64,z,2.93,.087,1.08,ink,solid,a)
 box(x,.5,z,2.92,.035,1.04,palette[k],solid,a)
 for(let l=-1;l<=1;l++)for(let b=0;b<12;b++){
 const h=.52+rnd()*1.12
 part(leaf,shrub,x+.89*c*l,.65,z-.89*s*l,.95,h,h*.81,[0x147351,0x229e71,0x67bb83,0x146659][b%4],b*2.4,0,rnd()*.27)
 }
 }
 const rooms=makeVenues({part,texture,scene,flare,cube,rod,plane,solid,halo,leaf,shrub,glass})
 function parcel(i,j,far){
 state=(Math.imul(i,7433971)^Math.imul(j,8950129)^1337)>>>0
 rnd();rnd()
 const x=48*i+24,z=56*j+28,style=Math.floor(rnd()*6),col=palette[style],height=23+rnd()*54
 const close=Math.abs(x-cx*48)<50&&Math.abs(z-cz*56)<60
 const central=Math.abs(x)===24&&Math.abs(z)===28
 if(far){
 // Keep the exact same tower footprints as the near pass at each handoff.
 box(x,4,z,32,8,40,metal)
 for(let n=0;n<4;n++){
 const h=height*(.46+rnd()*.64)
 box(x+(n%2?8:-8),8+h*.5,z+(n<2?10:-10),15.8,h,19.8,0xadbcd4,windows[(n+style)%5])
 }
 return
 }
 box(x,6,z,32,4,40,metal)
 for(let t=0;t<4;t++){
 const a=x+(t%2?8:-8),b=z+(t<2?10:-10),h=height*(.46+rnd()*.64)
 box(a,8+h/2,b,15.8,h,19.8,0xadbcd4,windows[(t+style)%5])
 for(let l=0;l<4;l++)box(a,8+h*(l+.6)/4,b,16,.38,20,ink)
 box(a,8+h,b,16,.16,20,col)
 box(a,9+h,b,12,2,15,metal)
 box(a,12+h,b,.1,7,.1,metal);box(a,15.5+h,b,.23,.3,.23,0xff1133)
 }
 for(let side=0;side<4;side++){
 const angle=side*Math.PI/2,nx=Math.round(Math.sin(angle)),nz=Math.round(Math.cos(angle)),depth=nx?16:20,count=nx?5:4
 function at(u,y,v,w,h,l,k,m=solid,g=cube,rz=0){
 part(g,m,x+nx*(depth+v)+nz*u,y,z+nz*(depth+v)-nx*u,w,h,l,k,angle,rz)
 }
 function panel(m,u,y,v,w,h,k=white){
 face(m,x+nx*(depth+v)+nz*u,y,z+nz*(depth+v)-nx*u,w,h,angle,k)
 }
 at(0,5.9,.05,count*8,2.9,.3,ink)
 at(0,7.9,.16,count*8,.32,.48,0x314059)
 at(0,7.72,.34,count*8,.07,.18,col)
 for(let l=0;l<count;l++){
 const u=(l-(count-1)/2)*8,index=(l+style+side)%6,c=palette[index]
 if(central&&nx===-Math.sign(x)&&Math.abs(z-nx*u)===12)continue
 const sideWindow=central&&nz===-Math.sign(z)&&Math.abs(x+nz*u)===12
 // The corner venue wraps two meters around the next window.
 const adjacent=central&&nz===-Math.sign(z)&&Math.abs(x+nz*u)===20
 const corner=adjacent?2*nz*Math.sign(x):l===0?1:l===count-1?-1:0
 const detail=close&&Math.abs(x+nx*depth+nz*u-cx*48)<43&&Math.abs(z+nz*depth-nx*u-cz*56)<50
 const venueIndex=(x>0?0:1)+(z<0?2:0)
 windowBay(index,c,(a,...args)=>at(a+u,...args),(m,a,...args)=>panel(m,a+u,...args),detail,corner,sideWindow?venueIndex+1:0)
 at(u,4.13,.52,8,.27,1.4,ink)
 at(u,4.02,1.21,7.86,.074,.06,c)
 if(close){
 panel(halo,u,3.42,1.3,9,5,c)
 at(u-3.96,2,.17,.29,4,.46,metal)
 at(u,5.8,.24,7.7,2.16,.24,0x738da1,windows[index%5])
 for(let n=0;n<3;n++)at(u,5.2+n*.53,.45,8,.11,.24,ink)
 at(u-3.73,6.1,.52,.12,3.9,.13,0x465264)
 if(index%2&&!sideWindow){
 at(u+2.72,1,.36,1,2,.68,0x162035)
 panel(ads[index],u+2.72,1.1,.72,.78,1.64)
 }
 }
 }
 for(const s of [-1,1]){
 const u=s*(count*4-2.2),idx=(style+side+(s>0?3:0))%6
 at(u,12,.58,2.57,10.6,.89,ink)
 panel(ads[idx],u,12,1.05,2.42,10.4)
 panel(halo,u,12,1.14,6,17,palette[idx])
 at(u-s*1.75,13,.31,.15,10,.38,palette[idx])
 }
 }
 }
 // Shop lots use local coordinates, with the open side facing the road.
 const furniture=[],tyre=new T.TorusGeometry(.318,.078,6,18)
 function lot(x,z,angle,kind,k){
 const c=Math.cos(angle),s=Math.sin(angle),neon=palette[k],paint=0x344459
 const half=[2.3,2.45,1.28,1.74,2.18,1.44][kind],depth=[.96,1.18,.51,.83,1.04,.86][kind]
 furniture.push([x,z,Math.abs(c)*half+Math.abs(s)*depth+.3,Math.abs(s)*half+Math.abs(c)*depth+.3])
 function add(u,h,v,w,y,d,color,m=solid,g=cube,rz=0,rx=0){
 part(g,m,x+c*u+s*v,h,z-s*u+c*v,w,y,d,color,angle,rz,rx)
 }
 const disc=(u,h,v,r,y,col)=>add(u,h,v,r,y,r,col,solid,rod)
 const tube=(u,h,v,r,y,col)=>add(u,h,v,r,y,r,col,solid,rod,0,Math.PI/2)
 const rim=(u,h,v,r,col)=>add(u,h,v,r,r,r,col,solid,tyre)
 const board=(u,h,v,w,y,mat)=>add(u,h,v,w,y,1,white,mat,plane)
 if(kind===0){
 // Late-night food counter, suspended lanterns and stools.
 add(0,.52,0,4.45,1,.88,metal)
 add(0,1.05,0,4.58,.12,1.09,0xb56c40)
 add(0,.77,.46,4.38,.035,.06,neon)
 add(0,1.7,-.53,4.25,1.2,.16,ink)
 for(const a of [-1,1]){
 disc(a*2.08,1.25,-.32,.059,2.5,paint)
 for(let n=0;n<3;n++){
 const u=a*(.45+.67*n)
 disc(u,1.22,-.12,.101,.25,[0xffce56,0xae3435,0x61bbae][n])
 disc(u,1.37,-.12,.107,.05,ink)
 disc(u,2.09,.5,.135,.34,0xff6729)
 disc(u,1.9,.5,.084,.038,ink)
 board(u,2.12,.68,.95,1.2,halo)
 }
 }
 add(0,2.43,0,4.72,.18,1.72,neon)
 add(0,2.6,0,4.3,.18,1.43,ink)
 for(const u of [-1.45,0,1.45]){
 disc(u,.36,.81,.069,.72,paint);disc(u,.68,.81,.217,.09,0x8d2429)
 disc(u,.055,.81,.21,.074,ink)
 }
 }else if(kind===1){
 // Night bus shelter with route board, seats and a ribbed canopy.
 add(0,1.42,-.62,4.4,2.63,.12,ink)
 add(0,2.85,0,4.9,.17,2.28,paint)
 add(0,2.74,.92,4.74,.052,.1,iceBlue)
 board(-1.53,1.46,-.51,.98,2.22,ads[k])
 for(let n=0;n<4;n++){
 const u=-.47+n*.71
 add(u,.51,0,.66,.09,.82,0x596072)
 add(u,.85,-.35,.66,.67,.088,paint)
 add(u,.26,0,.13,.51,.5,ink)
 add(u,1.99,-.51,.56,.058,.03,n===0?neon:0x506789)
 add(u,1.86,-.51,.56,.026,.03,0xb6c9cd)
 }
 for(const a of [-1,1])add(a*2.14,1.42,.52,.09,2.84,.095,metal)
 }else if(kind===2){
 // Compact parked electric motorcycle.
 for(const a of [-1,1]){
 rim(a*.79,.41,0,1,ink);rim(a*.79,.41,.016,.72,paint)
 tube(a*.79,.41,0,.119,.3,metal)
 add(a*.64,.68,.09,.095,.78,.12,paint,solid,cube,a*.46)
 }
 add(0,.58,0,1.46,.26,.51,metal)
 add(.18,.88,0,.94,.39,.61,neon,solid,cube,.22)
 add(-.43,.92,0,.65,.14,.46,ink)
 add(.61,1.1,0,.14,.44,.13,ink)
 add(.61,1.26,0,.08,.07,.8,paint)
 add(.79,1.02,0,.06,.13,.35,0xc6faff)
 add(-.78,.95,0,.12,.067,.32,redLight)
 }else if(kind===3){
 // HVAC units, conduit and two recycling bins.
 add(-.54,.91,-.24,1.87,1.82,.89,paint)
 for(let l=0;l<2;l++){
 tube(-.54,.5+l*.83,.225,.395,.12,ink)
 rim(-.54,.5+l*.83,.31,1,0x475566)
 for(let n=0;n<5;n++)add(-.54,.5+l*.83,.315,.045,.63,.023,metal,solid,cube,n*.63)
 }
 for(const a of [.78,1.38]){
 disc(a,.48,.1,.271,.91,metal);disc(a,.97,.1,.29,.14,ink)
 disc(a,.83,.1,.28,.039,a<1?neon:0x5dcfb1)
 }
 }else if(kind===4){
 // Low-slung curbside coupe with wraparound lights.
 add(0,.53,0,4.32,.51,1.87,paint)
 add(0,.82,0,4.04,.21,1.84,metal)
 add(-.18,1.09,0,2.19,.5,1.67,0x071324)
 add(-.18,1.36,0,2.27,.097,1.74,paint)
 for(const a of [-1,1]){
 add(a*1.1-.18,1.093,0,.18,.589,1.69,paint,solid,cube,a*.44)
 add(a*2.16,.67,0,.063,.096,1.77,a===1?0xfff2bc:redLight)
 tube(a*1.43,.387,0,.382,1.964,ink)
 tube(a*1.43,.387,0,.247,1.99,paint)
 rim(a*1.43,.387,1,.64,neon)
 }
 add(0,.36,.958,1.97,.043,.031,neon)
 add(-.19,1.086,.856,.073,.48,.032,paint)
 }else{
 add(0,.3,0,2.65,.58,1.41,metal)
 for(let u=-1;u<=1;u++){
 add(u*.84,1.28,0,.78,1.97,1.14,paint)
 board(u*.84,1.44,.588,.71,1.56,ads[(k+u+6)%6])
 add(u*.84,.52,.59,.52,.13,.064,ink)
 }
 add(0,2.32,0,2.86,.15,1.72,neon)
 }
 }
 const iceBlue=0x8aeaff,redLight=0xff2040
 function junction(i,j){
 const x=i*48,z=j*56
 for(const a of [-1,1])for(const b of [-1,1]){
 garden(x+a*11,z+b*6.21,0,Math.abs(i+j)%6)
 if(i||j)garden(x+a*6.22,z+b*13,Math.PI/2,Math.abs(i+j+2)%6)
 const variant=Math.abs(i*7+j*13+(a>0?1:0)+(b>0?3:0))%6
 lot(x+a*17,z+b*6.1,b===1?Math.PI:0,variant,(variant+3)%6)
 lot(x+a*5.92,z+b*17,a===1?-Math.PI/2:Math.PI/2,(variant+2)%6,variant)
 const X=x+a*5.8,Z=z+b*6
 part(rod,solid,X,2.8,Z,.075,5.6,.075,0x2c3d4e)
 part(rod,solid,X,.41,Z,.17,.82,.17,ink)
 box(X-a*.95,5.51,Z,2,.11,.14,metal)
 box(X-a*1.74,5.42,Z,.95,.11,.36,0xffefd8)
 face(halo,X-a*1.74,5.39,Z+.2,5,5,0,0xffbd6a)
 face(halo,X-a*1.74,5.39,Z-.2,5,5,Math.PI,0xffbd6a)
 box(X,3.67,Z,.49,1.23,.36,ink)
 for(let k=0;k<3;k++)box(X,4.04-k*.38,Z,.25,.23,.38,k===0?0xff1631:0x222737)
 box(X,2.74,Z,.78,.34,.15,0x144473)
 for(let k=0;k<4;k++){
 if(!i&&!j&&k===1)continue
 const B=z+b*(10+k*2)
 part(rod,solid,x+a*4.6,.36,B,.084,.72,.084,metal)
 part(rod,solid,x+a*4.6,.58,B,.086,.09,.086,0xffbc60)
 }
 }
 // Tensioned overhead lines and guideway with lit fascia.
 for(let k=0;k<3;k++)for(let n=0;n<8;n++){
 const t=(n+.5)/8
 part(cube,solid,x+16*t-8,7.4+2.9*(t-.5)**2+k*.19,z-11-k*.42,2.05,.038,.039,ink,0,Math.atan((t-.5)*5.8/16))
 }
 for(const b of [-1,1]){
 box(x,8.3,z-21+b*1.35,48,.6,.35,metal)
 box(x,8.44,z-21+b*1.56,48,.07,.07,0xff7744)
 }
 box(x,8.16,z-21,48,.36,3,ink)
 for(let n=-7;n<=7;n+=2)box(x+n,7.93,z-21,.28,.28,3,metal)
 for(const a of [-1,1]){
 box(x+a*6,4,z-21,.65,8,.8,0x283445)
 box(x+a*6,3,z-20.58,.06,5,.04,0x75dfff)
 for(let k=0;k<3;k++){
 const c=(Math.abs(i*7+j*3+k)+(a<0?2:0))%6
 const X=x+a*6.3,Z=z-14-k*9
 box(X,7.6,Z,2.1,6.3,.25,ink)
 for(const s of [-1,1]){
 face(ads[c],X,7.6,Z+.14*s,1.9,6.1,s>0?0:Math.PI)
 face(halo,X,7.6,Z+.19*s,5.5,11,s>0?0:Math.PI,palette[c])
 }
 }
 }
 }
 let cx=Infinity,cz=Infinity
 function stream(i,j){
 cx=i;cz=j;furniture.length=0
 for(const mesh of pools.values())mesh.count=0
 for(let a=i-4;a<i+4;a++)for(let b=j-4;b<j+4;b++)parcel(a,b,a<i-2||a>=i+2||b<j-2||b>=j+2)
 if(Math.abs(i)<3&&Math.abs(j)<3)rooms.build()
 for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)junction(a,b)
 for(const m of pools.values()){
 if(m.count>m.instanceMatrix.count)throw Error('Street instance capacity '+m.count)
 m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true
 }
 road.position.set(i*48,0,j*56)
 }
 const road=new T.Mesh(new T.PlaneGeometry(640,640),new T.ShaderMaterial({
 uniforms:{reflection:{value:target.texture},clock},
 vertexShader:`varying vec4 screen;varying vec2 p;
 void main(){p=(modelMatrix*vec4(position,1.)).xz;screen=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=screen;}`,
 fragmentShader:`uniform sampler2D reflection;uniform float clock;varying vec4 screen;varying vec2 p;
 float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec2 a=abs(mod(p+vec2(24.,28.),vec2(48.,56.))-vec2(24.,28.));
 float across=min(a.x,a.y),along=max(a.x,a.y);
 vec2 uv=screen.xy/screen.w*.5+.5;uv.y=1.-uv.y;
 float sand=hash(floor(p*176.)),puddle=noise(p*.8)+.32*noise(p*3.);
 float wet=smoothstep(.35,.84,puddle);
 float curb=smoothstep(4.14,4.2,across);
 float grit=(noise(p*38.)-.5)*.8+(sand-.5)*.32;
 vec2 offset=vec2(grit*.022,(grit+.2*noise(p*vec2(7.,98.)+clock))*.048)*(1.-wet*.78);
 uv+=offset;
 vec3 ref=.48*texture2D(reflection,uv).rgb;
 for(int k=1;k<=2;k++){
 vec2 blur=vec2(.002,.006)*float(k)*(1.25-wet);
 ref+=.13*(texture2D(reflection,uv+blur).rgb+texture2D(reflection,uv-blur).rgb);
 }
 vec3 col=vec3(.006,.011,.021)+vec3(.017,.021,.032)*curb;
 float border=max(abs(fract(p.x)-.5),abs(fract(p.y)-.5));
 if(curb>.5&&border>.48)col*=.1;
 if(along>8.&&abs(across-.11)<.046)col+=vec3(.54,.21,.018);
 if(along>7.&&abs(across-3.85)<.053)col+=vec3(.32);
 if(along>5.&&along<7.&&across<3.76&&fract(across*1.65)>.38)col+=vec3(.38,.42,.43);
 if(abs(across-4.17)<.08)col*=.02;
 float reach=length(p-cameraPosition.xz);
 col=col*(.31+.6*sand)*(.4+puddle)+ref*(.19+.57*wet)*(1.-.4*curb);
 col*=1.-smoothstep(6.4,8.,across)*.74;
 col=mix(col,vec3(.01764,.05951,.13563),1.-exp(-.00021*reach*reach));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`
 }))
 road.rotation.x=-Math.PI/2;scene.add(road)
 const train=new T.Group();scene.add(train)
 function piece(parent,g,m,x,y,z,w,h,l){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(w,h,l);parent.add(o);return o
 }
 const siding=basic({map:texture(768,128,c=>{
 c.fillStyle='#253240';c.fillRect(0,0,768,128)
 c.fillStyle='#ff7226';c.fillRect(0,91,768,8)
 for(let k=0;k<12;k++){
 c.fillStyle='#050b13';c.fillRect(k*64,19,60,61)
 c.fillStyle='#ffdfaf';c.fillRect(k*64+4,23,52,51)
 c.fillStyle='#725e57';c.fillRect(k*64+8,55,18,19);c.fillRect(k*64+39,46,10,28)
 }
 })})
 for(let k=0;k<4;k++){
 piece(train,cube,siding,k*11,0,0,10.72,2.15,2.22)
 piece(train,cube,solid,k*11,-1.14,0,10.3,.15,2.24).material=basic({color:ink})
 }
 // Soft steam from the curb drains.
 const vapor=Array.from({length:20},()=>{
 const s=new T.Sprite(new T.SpriteMaterial({map:flare,color:0x94dfff,depthWrite:false,transparent:true,opacity:.17,blending:T.AdditiveBlending}))
 scene.add(s);return s
 })
 function open(x,z){
 const a=Math.abs(x-48*Math.round(x/48)),b=Math.abs(z-56*Math.round(z/56))
 if(furniture.some(([u,v,w,d])=>Math.abs(x-u)<w&&Math.abs(z-v)<d))return false
 if(Math.min(a,b)>6.94)return passage(x,z)
 if(agents.some(n=>Math.hypot(x-n.x,z-n.z)<.62))return false
 if(Math.abs(a-11)<1.75&&Math.abs(b-6.21)<.86)return false
 if((Math.abs(x)>24||Math.abs(z)>28)&&Math.abs(a-6.22)<.86&&Math.abs(b-13)<1.75)return false
 if(!(Math.abs(x)<24&&Math.abs(Math.abs(z)-12)<.4)&&Math.abs(a-4.6)<.32&&b>9.7&&b<16.32&&Math.abs(b-Math.round(b/2)*2)<.32)return false
 if(Math.abs(a-5.8)<.43&&Math.abs(b-6)<.43)return false
 const track=Math.abs(z+21-56*Math.round((z+21)/56))
 if(Math.abs(a-6)<.67&&track<.74)return false
 return true
 }
 function update(player,cam,time,{hour,weather}){
 const day=Math.max(0,Math.sin((hour-6)*Math.PI/12))
 const storm=weather==='Storm',flash=storm&&time%9<.105
 horizon.material.uniforms.dusk.value=flash?1:day*(storm?.32:1)
 scene.fog.color.set(0x244567).lerp(new T.Color(0x92c6eb),day*.84)
 scene.fog.density=weather==='Fog'?.042:storm?.024:.0145
 shower.visible=weather==='Rain'||storm
 life.lighting(day,flash)

 const i=Math.round(player.x/48),j=Math.round(player.z/56)
 if(cx!==i||cz!==j)stream(i,j)
 life.update(player.x,player.z,time,hour,shower.visible)
 for(const agent of agents)if(Math.hypot(player.x-agent.x,player.z-agent.z)<68)
 life.person(agent.x,agent.z,Math.atan2(player.x-agent.x,player.z-agent.z),agent.k,time,true)
 life.finish()
 horizon.position.copy(cam.position)
 shower.position.set(player.x,0,player.z)
 train.position.set(Math.floor((player.x+96)/192)*192+((time*14+94)%240)-140,9.76,Math.round((player.z+4)/56)*56-21)
 vapor.forEach((s,k)=>{
 const t=(time*.35+k*.14)%1
 s.position.set((k%2?1:-1)*4.06+i*48+.46*Math.sin(k+t*4),t*2.7,j*56-9-k%2*5+Math.sin(k)*.5)
 s.scale.setScalar(1.5+t*3);s.material.opacity=.16*(1-t)
 })
 return [i,j,names[Math.abs(i*13+j*7)%6]]
 }
 const agents=[
 {x:-2.36,z:8.55,k:0,name:'Mira',line:'A courier left a seed capsule here. Take it one block north to Sol. Look for the gold ring.'},
 {x:2.9,z:-52,k:2,name:'Sol',line:'The seedlings made it. I grew these for Ivo’s nursery, one block east.'},
 {x:45,z:-53,k:4,name:'Ivo',line:'Perfect. These will be the first living trees in my courtyard. I’ve lit the lanterns over this junction.'}]
 let lit=false
 function reward(){
 if(lit)return
 lit=true
 const bulb=new T.SphereGeometry(.23,10,8),light=basic({color:0x73ffd1})
 for(let k=0;k<16;k++){
 const x=40.5+k,y=6.8+.032*(k-7.5)**2
 piece(scene,bulb,light,x,y,-56,1,1.3,1)
 const glow=new T.Sprite(new T.SpriteMaterial({map:flare,color:0x28ffa8,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
 glow.position.set(x,y,-56);glow.scale.set(2,2,1);scene.add(glow)
 }
 }
 return {scene,road,rooms,open,update,agents,reward}
}
