import * as T from './three.module.js'

// Articulated figures and traffic share instance buffers, even across different outfits.
export function populate(scene,flare){
 const pi=Math.PI, TAU=pi*2
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,12,8),rod=new T.CylinderGeometry(1,1,1,10)
 const skirt=new T.CylinderGeometry(.69,1,1,12),dome=new T.SphereGeometry(1,16,5,0,TAU,0,1.37)
 const oval=new T.PlaneGeometry(),hoop=new T.TorusGeometry(1,.105,6,24)
 const coat=new T.MeshStandardMaterial({roughness:.52,metalness:.21})
 const light=new T.MeshBasicMaterial()
 const blur=new T.MeshBasicMaterial({map:flare,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 const shade=new T.MeshBasicMaterial({map:flare,color:0x000000,transparent:true,opacity:.95,depthWrite:false})
 scene.add(new T.HemisphereLight(0xccdaff,0x714560,1.9))
 const sun=new T.DirectionalLight(0xffb785,2.7);sun.position.set(2,6,-4);scene.add(sun)
 const rim=new T.DirectionalLight(0x49caff,2.3);rim.position.set(-4,2,2);scene.add(rim)
 const pools=new Map(),o=new T.Object3D(),tint=new T.Color(),basis=new T.Object3D()
 const dark=0x0b1220,steel=0x344254,amber=0xffad42,ice=0x66ffff,red=0xff1749
 function origin(x,y,z,rot){
 basis.position.set(x,y,z);basis.rotation.set(0,rot,0);basis.updateMatrix()
 }
 function draw(g,m,x,y,z,w,h,d,c,rx=0,ry=0,rz=0){
 const id=g.id*100000+m.id
 let mesh=pools.get(id)
 if(!mesh){
 mesh=new T.InstancedMesh(g,m,600);mesh.frustumCulled=false;mesh.count=0;pools.set(id,mesh);scene.add(mesh)
 }
 o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz,'YXZ');o.updateMatrix()
 o.matrix.premultiply(basis.matrix)
 mesh.setMatrixAt(mesh.count,o.matrix);mesh.setColorAt(mesh.count++,tint.set(c))
 }
 function limb(x,a,b,r,c){
 const [y,z]=a,[v,w]=b
 draw(rod,coat,x,(y+v)/2,(z+w)/2,r,Math.hypot(y-v,z-w),r,c,Math.atan2(z-w,y-v))
 }
 let raining=true
 function person(x,z,a,k,t,still=false){
 origin(x,0,z,a)
 const phase=t*5.6+k*2,dip=still?.008*Math.sin(t*2):Math.abs(Math.sin(phase))*.043
 const skin=[0xc87954,0x915838,0xeab28b,0x603b34][k%4]
 const color=[0xec762b,0x1e344d,0x501539,0x3a4846,0x2c1b49,0x151928][k%6]
 const accent=still?amber:[ice,red,0xa490ff][k%3],umbrella=raining&&!still&&k%3!==1
 draw(oval,shade,0,.019,0,1.48,1.1,1,0xffffff,-pi/2)
 const hip=.91+dip
 for(const s of [-1,1]){
 const stride=still?.047*s:s*Math.sin(phase)*.34
 const lift=still?0:Math.max(0,s*Math.cos(phase))*.15
 const knee=[.51+lift*.64,stride*.48+.07+lift*.62],foot=[.115+lift,stride]
 limb(s*.108,[hip,0],knee,.103,0x202337)
 limb(s*.108,knee,foot,.079,dark)
 draw(ball,coat,s*.108,...knee,.103,.12,.1,0x1b2231)
 draw(ball,coat,s*.108,foot[0]-.023,foot[1]+.042,.09,.083,.167,dark)
 draw(cube,coat,s*.108,foot[0]-.071,foot[1]+.04,.15,.041,.276,steel)
 const elbow=[1.156+dip,-stride*.51-.05],hand=umbrella&&s>0?[1.38+dip,.19]:[.914+dip,-stride*.96+.09]
 limb(s*.215,[1.38+dip,0],elbow,.092,color)
 limb(s*.215,elbow,hand,.076,color)
 draw(ball,coat,s*.215,...hand,.063,.088,.061,dark)
 draw(ball,coat,s*.189,1.384+dip,0,.106,.109,.127,color)
 }
 draw(skirt,coat,0,1.12+dip,0,.234,.59,.164,color)
 draw(ball,coat,0,1.31+dip,0,.228,.235,.17,color)
 draw(rod,coat,0,1.478+dip,0,.188,.12,.18,dark)
 draw(cube,coat,0,1.26+dip,-.176,.35,.475,.175,dark)
 draw(cube,light,0,1.36+dip,-.269,.208,.022,.012,accent)
 draw(cube,light,0,1.32+dip,.178,.021,.2,.012,accent)
 draw(ball,coat,0,1.645+dip,.03,.125,.162,.132,skin)
 draw(ball,coat,0,1.702+dip,-.016,.144,.143,.146,dark)
 draw(ball,coat,0,1.587+dip,.112,.118,.085,.08,steel)
 draw(ball,coat,0,1.672+dip,.1,.142,.058,.09,dark)
 draw(ball,light,0,1.679+dip,.18,.114,.012,.012,accent)
 for(const s of [-1,1])draw(ball,coat,.136*s,1.667+dip,0,.028,.075,.07,steel)
 if(umbrella){
 draw(rod,coat,.24,1.81+dip,.19,.014,.96,.014,steel)
 draw(dome,coat,.12,2+dip,.1,.81,.31,.8,color)
 draw(hoop,light,.12,2.065+dip,.1,.78,.78,.09,accent,pi/2)
 }
 if(still){
 for(const side of [-1,1]){
 draw(cube,coat,side*.125,1.29+dip,.149,.061,.386,.041,dark,0,0,-side*.13)
 draw(cube,coat,side*.107,1.18+dip,.17,.109,.122,.042,steel)
 draw(cube,light,side*.107,1.21+dip,.195,.071,.008,.006,accent)
 draw(ball,coat,side*.215,1.414+dip,0,.113,.058,.143,steel)
 draw(cube,coat,side*.122,.907+dip,.163,.117,.128,.073,dark)
 draw(cube,coat,side*.122,.923+dip,.206,.06,.033,.01,steel)
 draw(rod,coat,side*.216,1.052+dip,.012,.086,.12,.085,steel)
 draw(cube,light,side*.136,1.659+dip,.04,.019,.067,.079,accent)
 }
 draw(rod,coat,0,1.012+dip,0,.227,.067,.165,dark)
 draw(ball,coat,0,1.735+dip,-.022,.152,.133,.157,k===0?0x471f34:dark)
 draw(cube,coat,0,1.565+dip,.18,.09,.079,.034,dark)
 for(let j=-1;j<=1;j++)draw(cube,coat,j*.023,1.567+dip,.201,.008,.051,.006,steel)
 draw(hoop,light,0,2.18+.08*Math.sin(t*2),0,.139,.139,.16,amber)
 draw(oval,blur,0,2.18,0,.95,.95,1,amber)
 }
 }
 function taxi(x,y,z,a,k){
 origin(x,y,z,a)
 const trim=[0xff8736,0x506481,0xac1847,0xf3efe2][k%4],lamp=k%2?ice:amber
 draw(oval,shade,0,.023-y,0,4.8,8,1,0xffffff,-pi/2)
 draw(ball,coat,0,0,0,1.13,.48,2.86,steel)
 draw(ball,coat,0,.26,.1,1.055,.32,2.54,trim)
 draw(ball,coat,0,.58,-.04,.94,.54,1.71,0x0d2239)
 draw(ball,coat,0,.92,-.32,.75,.21,1.02,trim)
 draw(cube,light,0,1.128,-.23,.63,.11,.29,lamp)
 for(const s of [-1,1]){
 draw(cube,coat,s*.902,.52,-.21,.12,.74,.12,dark,0,0,s*.27)
 draw(cube,light,s*1.1,.073,0,.056,.059,3.8,lamp)
 draw(ball,light,s*.53,.085,2.537,.35,.063,.18,0xe7fcff)
 draw(oval,blur,s*.53,.085,2.74,2.35,1.35,1,ice)
 draw(cube,light,s*.55,.12,-2.49,.62,.1,.23,red)
 for(const f of [-1,1]){
 const X=s*1.17,Z=f*1.52
 draw(ball,coat,X,-.07,Z,.423,.47,.91,trim)
 draw(rod,coat,X,-.165,Z,.34,1.88,.34,steel,pi/2)
 draw(hoop,light,X,-.16,Z-.949,.298,.298,.3,ice)
 draw(hoop,coat,X,-.16,Z+.95,.278,.278,.38,dark)
 draw(oval,blur,X,-.16,Z-1,2,2,1,ice,0,pi)
 }
 }
 }
 // Heavy cargo shuttle on a separate high-altitude route.
 function freighter(x,y,z){
 origin(x,y,z,Math.PI)
 draw(ball,coat,0,0,0,2.17,1.25,6.5,steel)
 draw(ball,coat,0,.19,4.14,1.72,.94,2.68,dark)
 draw(ball,light,0,.17,6.33,1.12,.094,.54,ice)
 for(const s of [-1,1]){
 draw(cube,coat,s*2.15,.11,-1.1,3.4,.6,4.4,steel,0,s*.36)
 draw(cube,coat,s*1.36,1.12,-4.68,.17,2.75,2.09,dark,0,0,-s*.29)
 draw(cube,light,s*1.74,2.43,-4.67,.21,.086,2.1,red)
 for(let n=0;n<5;n++){
 draw(cube,coat,s*1.48,-.7,2.51-n*1.56,1.18,1.34,1.49,n%2?0x7b482e:0x465264)
 draw(cube,light,s*2.081,-.96,2.51-n*1.56,.04,.089,.91,amber)
 }
 for(const f of [-1,1]){
 const X=s*3.41,Z=f*2.34-1
 draw(rod,coat,X,.026,Z,1,2.68,1,steel,pi/2)
 draw(rod,coat,X,.026,Z,.83,2.83,.83,dark,pi/2)
 draw(hoop,light,X,.026,Z-1.44,.71,.71,.7,ice)
 draw(hoop,coat,X,.026,Z+1.44,.76,.76,.61,steel)
 draw(oval,blur,X,.026,Z-1.54,4.6,4.6,1,ice,0,pi)
 }
 }
 }
 function update(x,z,time,hour,wet){
 raining=wet
 for(const m of pools.values())m.count=0
 const i=Math.round(x/48),j=Math.round(z/56),wrap=(x,w)=>T.MathUtils.euclideanModulo(x+w/2,w)-w/2
 for(let k=0;k<(hour<6?6:hour<10?20:hour<16?12:16);k++){
 const sign=k%2?1:-1,off=(k%3)*.34+4.86
 // Commuters stop to browse, then rejoin the sidewalk stream.
 const clock=time+k*4.36,period=clock%28
 const distance=(Math.floor(clock/28)*23+Math.min(23,period))*1.24
 const u=wrap(distance*sign+13*k-(k<8?z:x),92)
 const look=period>23?sign*pi/2:0
 if(k<8)person(i*48+off*sign,z+u,(sign>0?0:pi)+look,k,period>23?0:time)
 else person(x+u,j*56+off*sign,sign*pi/2+look,k,period>23?0:time)
 }
 freighter(i*48,17.25,z+wrap(26-time*5-z,170))
 taxi(i*48+2.63,4.45+.13*Math.sin(time),z+wrap(time*8-19-z,112),0,0)
 taxi(i*48-2.55,5.78+.14*Math.cos(time),z+wrap(29-time*10-z,112),pi,1)
 taxi(x+wrap(time*8.5-23-x,96),10.6,j*56+1,pi/2,2)
 taxi(x+wrap(33-time*11-x,96),13,j*56-2,-pi/2,3)
 }
 function finish(){
 for(const m of pools.values()){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
 }
 function lighting(day,flash){
 sun.intensity=flash?11:2.7+day*2.6
 rim.intensity=2.3-day*1.23
 }
 return {update,person,finish,lighting}
}
