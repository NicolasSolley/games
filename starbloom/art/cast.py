"""Rebuild with blender -b -t 7 -P art/cast.py from starbloom."""
import bpy as b, math,os
from math import sin,cos,pi
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene;s.render.engine='CYCLES';s.cycles.samples=20;s.cycles.max_bounces=3;s.cycles.use_denoising=False
s.render.film_transparent=True;s.render.image_settings.file_format='WEBP';s.render.image_settings.color_mode='RGBA';s.render.image_settings.quality=96
s.world=b.data.worlds.new('Aurora');s.world.color=(.55,.51,.82)
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Very High Contrast'
def aim(o):
 o.rotation_euler=(Vector((0,0,1.32))-o.location).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add(location=(3,-11,5.65));s.camera=b.context.object;s.camera.data.type='ORTHO';aim(s.camera)
for pos,pow,color in [((-4,-5,8),850,(1,.9,.69)),((3,3,5),1300,(.48,.83,1)),((4,-4,2),180,(1,.57,.76))]:
 b.ops.object.light_add(type='AREA',location=pos);o=b.context.object;o.data.energy=pow;o.data.size=4;o.data.color=color;aim(o)
def mat(c,e=0,m=0):
 col=tuple((int(c[j:j+2],16)/255)**2.2 for j in (0,2,4))
 a=b.data.materials.new(c);a.use_nodes=True;p=a.node_tree.nodes.get('Principled BSDF')
 for k,v in [('Base Color',(*col,1)),('Emission Color',(*col,1)),('Emission Strength',e),('Metallic',m),('Roughness',.31),('Coat Weight',.15)]:p.inputs[k].default_value=v
 return a
navy=mat('15102e');mask=mat('100d23');ice=mat('48fffe',2);gold=mat('ffa62c',0,.47);lemon=mat('ffec59',.52);rose=mat('ff3159',1.3);white=mat('fff4dc');pink=mat('ff6caa');jade=mat('00bca2');violet=mat('7635d9');blue=mat('2463e9');orange=mat('ef4320');plum=mat('5c215b');ink=mat('2e2448');mint=mat('6cff8b');lime=mat('9ee526')
def make(x,y,z,w,d,h,c,tilt=0,kind=0):
 if kind==0:b.ops.mesh.primitive_uv_sphere_add(segments=28,ring_count=16)
 elif kind==1:b.ops.mesh.primitive_cone_add(vertices=10,radius1=1,radius2=.06,depth=2)
 elif kind==2:b.ops.mesh.primitive_ico_sphere_add(subdivisions=1)
 else:b.ops.mesh.primitive_cube_add()
 o=b.context.object;o.location=(x,y,z);o.scale=(w,d,h);o.rotation_euler[1]=tilt;o.data.materials.append(c)
 if not kind:b.ops.object.shade_smooth()
 if kind in (1,3):
  b.ops.object.transform_apply(location=False,rotation=False,scale=True)
  q=o.modifiers.new('Soft edge','BEVEL');q.width=min(.065,w*.3);q.segments=3
 return o
def save(name,scale=3.9,res=320):
 s.camera.data.ortho_scale=scale;s.render.resolution_x=s.render.resolution_y=res
 s.render.filepath=os.path.abspath(name+'.webp');b.ops.render.render(write_still=True)
 for o in list(s.objects):
  if o.type=='MESH':b.data.objects.remove(o,do_unlink=True)
def face(y,z,c,bad=False):
 for a in (-1,1):
  make(a*.27,y,z,.08,.063,.19,c,a*(.38 if bad else 0))
  make(a*.26,y-.042,z+.085,.037,.03,.052,white)
  if not bad:make(a*.43,y+.062,z-.115,.076,.047,.046,pink)
def star(x,y,z):
 for a in range(5):
  t=a*2*pi/5
  make(x+.085*sin(t),y,z+.085*cos(t),.115,.083,.155,lemon,t,1)
for i,c in enumerate((jade,orange,violet)):
 for a in (-1,1):
  make(.31*a,-.09,.28,.26,.37,.23,navy)
  make(.31*a,-.11,.45,.244,.238,.08,gold)
  make(.38*a,.18,.96,.36,.26,.62,c,-a*.62)
 make(0,0,.83,.54,.44,.5,navy)
 make(0,-.05,1.14,.68,.59,.23,gold)
 make(0,-.05,1.25,.74,.63,.23,c)
 make(0,.02,1.92,1,.838,.876,c)
 make(0,-.41,1.81,.92,.54,.74,gold)
 make(0,-.508,1.812,.849,.53,.69,white)
 make(0,-.71,1.82,.748,.42,.594,mask)
 face(-1.106,1.85,ice if i==0 else lemon)
 for a in (-1,1):
  make(a*.585,0,2.746,.262,.27,.75 if not i else .56,c,a*.32,0 if not i else 1)
  make(a*.61,-.168,2.787,.148,.13,.54 if not i else .37,pink if not i else gold,a*.32,0 if not i else 1)
  make(.604*a,-.367,.96,.23,.25,.232,white)
  make(.666*a,-.465,1.114,.232,.21,.111,gold)
 star(0,-.847,2.522)
 make(.92,-.66,1.305,.231,.237,.235,ice if not i else rose)
 for j in range(6):make(.92+.264*cos(j*pi/3),-.66,1.3+.264*sin(j*pi/3),.075,.075,.075,gold,0,2)
 save('keeper'+str(i),4.5,480)
for i,c in enumerate([pink,orange,blue,plum]):
 make(0,0,1.27,1,.81,.89,c)
 make(0,-.43,1.195,.86,.48,.667,navy)
 face(-.894,1.2,rose if i!=2 else lemon,True)
 for a in [-1,1]:
  make(a*.56,-.14,.58,.34,.45,.249,ink)
  if i==2:
   for j in range(3):make(a*(1.02+j*.19),0,1.4+j*.16,.18,.169,.528,ice,a*.76)
  elif i==1:
   make(a*.864,-.2,1.52,.206,.316,.72,gold,a*.514,1)
   make(a*.899,-.34,1.02,.305,.29,.333,orange)
  else:make(a*.391,.02,2.21,.25,.185,.46,lime if i==0 else violet,a*.82)
 if i==3:
  make(0,.04,2.03,1.35,1.15,.633,violet)
  for j in range(5):make(.89*cos(j*1.3),.815*sin(j*1.3),2.42,.22,.21,.125,white)
 else:make(0,-.727,1.89,.16,.128,.238,gold,0,2)
 save('imp'+str(i),4.38 if i==2 else 3.62)
for i,c in enumerate((orange,violet,jade)):
 make(0,.1,1.28,1.18,.95,1.12,ink)
 make(0,-.45,1.44,1.14,.65,1.06,c)
 make(0,-.71,1.36,.97,.64,.85,gold)
 make(0,-.79,1.36,.88,.68,.756,mask)
 face(-1.44,1.47,rose,True)
 for a in [-1,1]:
  for j in range(3):
   make(a*(1.35+.19*j),.34,1.07+.49*j,.39,.42,.815,c,a*(.96-.19*j),2)
   make(a*(1.69+.19*j),.34,1.47+.49*j,.2,.22,.34,lemon,a*.76,2)
  make(a*1.22,-.5,.682,.49,.51,.46,c,0,2)
  make(a*.523,-.062,2.6,.31,.38,.55,gold,a*.36,1)
 make(0,0,2.38,.813,.72,.226,gold)
 make(0,-.13,2.924,.43,.49,.786,gold,0,1)
 make(0,-.68,2.657,.237,.17,.323,ice,0,2)
 save('elder'+str(i),5.55,448)
