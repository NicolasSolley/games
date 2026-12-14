// Fixed-resolution CPU rasterizer for browsers without a WebGL context.
import * as T from '../vesper/three.module.js'
export function software(canvas){
 const ctx=canvas.getContext('2d'),world=new T.Matrix4(),view=new T.Matrix4(),local=new T.Matrix4()
 const {min,max,ceil,sqrt}=Math
 let w,h,image,pixels,depth,focal,fogFactor,fogR,fogG,fogB
 let texture,shade,uv
 const pts=new Float32Array(16000),tint=new T.Color(),white=new T.Color()
 function setSize(width,height){
  const k=min(1,sqrt(205000/(width*height)))
  w=canvas.width=Math.round(width*k);h=canvas.height=Math.round(height*k)
  image=ctx.createImageData(w,h);pixels=new Uint32Array(image.data.buffer);depth=new Float32Array(w*h)
 }
 function face(i,j,k,color,light,flat){
  if(pts[i+2]<=0||pts[j+2]<=0||pts[k+2]<=0)return
  const x=pts[i],y=pts[i+1],u=pts[j]-x,v=pts[j+1]-y,a=pts[k]-x,b=pts[k+1]-y
  const area=u*b-a*v
  if(area>-.12)return
  const first=max(0,ceil(y+min(0,v,b))),last=min(h-1,y+max(0,v,b))
  if(first>last||x+min(0,u,a)>=w||x+max(0,u,a)<0)return
  const z=pts[i+2],dz1=pts[j+2]-z,dz2=pts[k+2]-z
  const dx=(dz1*b-dz2*v)/area,dy=(dz2*u-dz1*a)/area
  const nx=-dx*focal,ny=-dy*focal,nz=z-dx*(x-w*.5)-dy*(y-h*.5)
  const sun=flat?1:.77+.52*max(0,(-.5*nx-.73*ny+.48*nz)/sqrt(nx*nx+ny*ny+nz*nz))
  let r=color.r,g=color.g,bl=color.b
  if(light){const ix=i/3*3;r*=light[ix];g*=light[ix+1];bl*=light[ix+2]}
  const f=1-Math.exp(-fogFactor/((3*z+dz1+dz2)**2)),l=255*sun*(1-f)
  const rgb=0xff000000|min(255,l*sqrt(r)+fogR*f)|min(255,l*sqrt(g)+fogG*f)<<8|min(255,l*sqrt(bl)+fogB*f)<<16
  let ux,uy,vx,vy,u0,v0
  if(texture||shade){
   const ai=i/3*2,aj=j/3*2,ak=k/3*2
   u0=uv[ai]*z;v0=uv[ai+1]*z
   const u1=uv[aj]*(z+dz1)-u0,u2=uv[ak]*(z+dz2)-u0
   const v1=uv[aj+1]*(z+dz1)-v0,v2=uv[ak+1]*(z+dz2)-v0
   ux=(u1*b-u2*v)/area;uy=(u2*u-u1*a)/area
   vx=(v1*b-v2*v)/area;vy=(v2*u-v1*a)/area
  }
  const p=pts[j],q=pts[j+1],m=pts[k],n=pts[k+1]
  for(let line=first;line<=last;line++){
   let l1=Infinity,l2=-Infinity
   if((line<y)!==(line<q))l1=l2=x+(line-y)*u/v
   if((line<y)!==(line<n)){const s=x+(line-y)*a/b;l1=min(l1,s);l2=max(l2,s)}
   if((line<q)!==(line<n)){const s=p+(line-q)*(m-p)/(n-q);l1=min(l1,s);l2=max(l2,s)}
   const x0=max(0,ceil(l1)),x1=min(w-1,l2)
   let zz=z+dx*(x0-x)+dy*(line-y),at=line*w+x0
   if(!texture&&!shade){
    for(let xx=x0;xx<=x1;xx++,at++,zz+=dx)if(zz>depth[at]){depth[at]=zz;pixels[at]=rgb}
    continue
   }
   let uu=u0+ux*(x0-x)+uy*(line-y),vv=v0+vx*(x0-x)+vy*(line-y)
   for(let xx=x0;xx<=x1;xx++,at++,zz+=dx,uu+=ux,vv+=vx)if(zz>depth[at]){
    const U=uu/zz,V=vv/zz
    if(shade){
     const q=pixels[at],s=1-shade*max(0,1-4*((U-.5)**2+(V-.5)**2))**2
     pixels[at]=0xff000000|((q&255)*s)|((q>>8&255)*s)<<8|((q>>16&255)*s)<<16
    }else{
     const k=texture[((V*256&255)<<8)|(U*256&255)]
     const lightness=.88+(k-200)*min(.0035,zz*.022)
     pixels[at]=0xff000000|min(255,(rgb&255)*lightness)|min(255,(rgb>>8&255)*lightness)<<8|min(255,(rgb>>16&255)*lightness)<<16
     depth[at]=zz
    }
   }
  }
 }
 function mesh(o){
  if(!o.isMesh)return
  const geo=o.geometry,verts=geo.attributes.position.array,idx=geo.index?.array,colors=geo.attributes.color?.array
  texture=o.material.userData.gray;uv=geo.attributes.uv?.array
  shade=o.material.transparent?o.material.opacity:0
  if(!geo.boundingSphere)geo.computeBoundingSphere()
  const inst=o.isInstancedMesh
  for(let i=0;i<(inst?o.count:1);i++){
   if(inst){o.getMatrixAt(i,local);world.multiplyMatrices(o.matrixWorld,local)}
   else world.copy(o.matrixWorld)
   view.multiplyMatrices(camera.matrixWorldInverse,world)
   const m=view.elements,r=geo.boundingSphere.radius*world.getMaxScaleOnAxis()+geo.boundingSphere.center.length()*world.getMaxScaleOnAxis()
   if(m[14]>r||m[14]<-63-r||Math.abs(m[12])>(r-m[14])*w/(2*focal)+r||Math.abs(m[13])>(r-m[14])*h/(2*focal)+r)continue
   for(let j=0;j<verts.length;j+=3){
    const x=verts[j],y=verts[j+1],z=verts[j+2],d=-(x*m[2]+y*m[6]+z*m[10]+m[14])
    const inv=d>.08?1/d:0
    pts[j]=w*.5+focal*inv*(x*m[0]+y*m[4]+z*m[8]+m[12])
    pts[j+1]=h*.5-focal*inv*(x*m[1]+y*m[5]+z*m[9]+m[13]);pts[j+2]=inv
   }
   if(o.instanceColor)o.getColorAt(i,tint)
   else tint.copy(o.material.color||white)
   const basic=!!o.material.isMeshBasicMaterial
   if(idx)for(let j=0;j<idx.length;j+=3)face(idx[j]*3,idx[j+1]*3,idx[j+2]*3,tint,colors,basic)
   else for(let j=0;j<verts.length;j+=9)face(j,j+3,j+6,tint,colors,basic)
  }
 }
 let camera
 function render(scene,cam){
  camera=cam;camera.updateMatrixWorld();scene.updateMatrixWorld()
  focal=camera.projectionMatrix.elements[5]*h*.5
  fogFactor=9*scene.fog.density**2;const c=scene.fog.color.getHex();fogR=c>>16;fogG=c>>8&255;fogB=c&255
  pixels.fill(0);depth.fill(0);let shadow
  scene.traverseVisible(o=>{if(o.isMesh&&o.material.transparent)shadow=o;else mesh(o)})
  if(shadow)mesh(shadow)
  ctx.putImageData(image,0,0)
 }
 return {setSize,render,setPixelRatio(){}}
}
