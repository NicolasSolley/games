// Blender coordinates: X starboard, Y bow, Z up. The stern stays near the wake origin.
const vesselVertex=`#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 finish;
uniform vec3 attitude;
out vec3 N;
out vec4 paint;
mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
vec3 view(vec3 p){
 p.xz=rot(-attitude.z)*p.xz;
 p.yz=rot(attitude.y)*p.yz;
 p.xy=rot(-attitude.x)*p.xy;
 p.yz=rot(-.89)*p.yz;
 return p;
}
void main(){
 vec3 p=view(position);
 gl_Position=vec4(p.xy/2.47,-p.z/4.,1.);
 N=view(normal);
 paint=finish;
}`
const vesselFragment=`#version 300 es
precision highp float;
in vec3 N;
in vec4 paint;
uniform vec3 sky;
uniform vec3 water;
uniform float day;
out vec4 frag;
void main(){
 vec3 n=normalize(N);
 vec3 v=vec3(0.,0.,1.),r=reflect(-v,n),sun=normalize(vec3(.63,.38,.72));
 float h=dot(r,vec3(0.,.777,.63));
 float f=pow(1.-clamp(n.z,0.,1.),4.);
 vec3 env=mix(water*.66,sky,smoothstep(-.1,.06,h));
 env+=vec3(.94,1.,1.)*(.42*exp(-abs(h)*8.)+.54*smoothstep(.83,.89,h));
 float spec=max(0.,dot(sun,r));
 float gloss=pow(spec,86.)*1.8+pow(spec,9.)*.23;
 float kind=paint.w;
 float shine=kind==1.?.34:kind==2.?.8:kind==4.?.19:.14;
 vec3 body=paint.rgb*(.58+.41*max(dot(n,sun),0.)+.14*n.y);
 vec3 color=mix(body,env,shine+(.86-shine)*f)+gloss*vec3(1.,.94,.86);
 color*=mix(vec3(.51,.62,.85),vec3(1.),day);
 if(kind==3.)color=paint.rgb*1.3+vec3(.16);
 frag=vec4(color,1.);
}`
function makeVessel(){
 const canvas=document.createElement('canvas')
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true})
 if(!gl)return
 const program=gl.createProgram()
 for(const [type,source] of [[gl.VERTEX_SHADER,vesselVertex],[gl.FRAGMENT_SHADER,vesselFragment]]){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,source);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(program,shader)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST)
 const loc=name=>gl.getUniformLocation(program,name)
 const angles=loc('attitude'),sky=loc('sky'),water=loc('water'),day=loc('day')
 const models=[]
 function upload(data){
  const d=new DataView(data),n=d.getUint32(0,true),verts=new Float32Array(n*10)
  for(let i=0;i<n;i++){
   const o=i*13+4,k=i*10
   for(let j=0;j<3;j++){
    verts[k+j]=d.getInt16(o+j*2,true)/8000
    verts[k+3+j]=d.getInt8(o+6+j)/127
    verts[k+6+j]=d.getUint8(o+9+j)/255
   }
   verts[k+9]=d.getUint8(o+12)
  }
  const indices=new Uint16Array(data.slice(n*13+4))
  const vao=gl.createVertexArray()
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,verts,gl.STATIC_DRAW)
  for(let i=0;i<3;i++){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===2?4:3,gl.FLOAT,false,40,i*12)
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
  return {vao,count:indices.length}
 }
 return (skin,size,yaw,pitch,bank,colors,light)=>{
  if(gl.isContextLost())return
  if(!models[skin]){
   models[skin]={}
   fetch('hull'+skin+'.bin?v=1').then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()})
    .then(data=>{models[skin]=upload(data)}).catch(()=>{})
  }
  const {vao,count}=models[skin]
  if(!vao)return
  if(canvas.width!==size||canvas.height!==size){
   canvas.width=canvas.height=size
   gl.viewport(0,0,size,size)
  }
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform3f(angles,yaw,pitch,bank)
  gl.uniform3fv(sky,colors[1].map(v=>v/255));gl.uniform3fv(water,colors[3].map(v=>v/255))
  gl.uniform1f(day,light)
  gl.bindVertexArray(vao);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0)
  return canvas
 }
}
