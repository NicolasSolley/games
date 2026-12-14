# blender -b --factory-startup -P sculpt.py
import bpy,os,random,struct
from math import sin,cos,pi
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(13)
parts={}
def piece(kind,c,x,y,z,w,h,d,angle=0,tilt=0,n=8):
    if kind=='b': bpy.ops.mesh.primitive_cube_add(size=1)
    elif kind=='s': bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=n,radius=.5)
    else: bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=.5,radius2=kind*.5,depth=1)
    obj=bpy.context.object
    obj.name=name
    obj.scale=(w,d,h)
    obj.location=(x,-z,y)
    obj.rotation_euler=(tilt,angle,0)
    obj.color=(*[v/255 for v in bytes.fromhex(c)],1)
    parts.setdefault(name,[]).append((obj,c))
def box(*a):piece('b',*a)
def ball(*a,n=1):piece('s',*a,n=n)
def cone(*a,**k):piece(*a,**k)
gold,light,dark,leather,skin,red,blue='f6af34','ffea91','241d34','6d3923','bb643b','ed321b','127e89'
name='torso'
ball(blue,0,.31,0,.58,.77,.41,n=2)
cone(.86,dark,0,.04,0,.52,.25,.4)
cone(1,leather,0,.12,0,.56,.12,.45)
for s in [-1,1]:
    box(leather,s*.188,.38,.08,.075,.53,.25,s*.17)
    box(gold,s*.188,.41,.192,.084,.08,.03)
    box('a86130',s*.255,.087,.05,.13,.155,.23)
box('9b5223',0,.36,.207,.38,.4,.2)
box('532630',0,.39,.31,.33,.28,.028)
box(gold,0,.4,.33,.175,.175,.03,.785)
box('28e8cf',0,.4,.36,.105,.105,.025,.785)
for z in [.14,.18]:ball(red,0,.615,z-.15,.71,.205,.55,n=2)
ball(skin,0,.89,-.035,.49,.57,.49,n=2)
ball('331d22',0,.96,.015,.54,.52,.54,n=2)
for s in [-1,1]:
    ball(skin,.247*s,.86,-.04,.1,.15,.09)
    box(dark,.085*s,.91,-.262,.052,.048,.025)
    for j in range(3):ball('472327',s*(.11+.055*j),.87+j*.03,.19-j*.03,.15,.31,.16,-s*.22)
cone(1,'c3803b',0,1.055,.01,.835,.058,.755,n=16)
cone(.71,'d89649',0,1.153,.01,.568,.212,.561,n=12)
cone(.95,leather,0,1.105,.01,.583,.08,.576,n=12)
box(gold,0,1.104,.304,.084,.08,.022)
name='scarf'
box(red,0,0,.32,.165,.045,.68)
box(gold,0,0,.58,.168,.05,.05)
name='arm'
ball(blue,0,-.095,0,.225,.36,.245,n=2)
cone(1,gold,0,-.205,0,.202,.055,.215)
ball(skin,0,-.29,0,.166,.226,.165)
name='forearm'
cone(1.34,skin,0,-.117,0,.123,.26,.125)
cone(1,leather,0,-.192,0,.156,.147,.16)
cone(1,gold,0,-.174,0,.161,.036,.164)
ball(dark,0,-.311,0,.162,.196,.19)
name='thigh'
ball('363347',0,-.18,0,.26,.55,.285,n=2)
cone(1,leather,0,-.145,0,.264,.069,.284)
ball(dark,0,-.392,0,.22,.23,.241)
name='boot'
cone(1.24,leather,0,-.195,0,.173,.38,.192)
cone(1,'ab5627',0,-.149,0,.243,.122,.244)
cone(1,gold,0,-.097,0,.244,.036,.247)
ball('412536',0,-.37,-.054,.234,.22,.415,n=2)
box('211729',0,-.437,-.055,.207,.045,.34)
stone,shadow,moss='807864','403d46','6c9930'
name='idol'
for y,w,h,c in [(.14,1.68,.28,shadow),(.36,1.5,.21,stone),(.53,1.37,.12,gold),(1.6,1.16,2.1,shadow),(2.66,1.4,.2,stone),(2.8,1.58,.11,gold),(3.02,1.76,.32,shadow),(3.22,1.88,.14,moss)]:
    box(c,0,y,0,w,h,w)
for i in [-1,1]:
    box(stone,.48*i,1.56,.54,.23,1.87,.26)
    box(gold,.56*i,1.41,.68,.18,.185,.08,.78)
    box('29283b',.24*i,1.89,.67,.49,.31,.17)
    box('ffcd3b',.24*i,1.89,.769,.255,.086,.036,-.22*i)
    box('ad9d73',.26*i,2.092,.77,.648,.198,.21,.23*i)
    cone(.1,light,.24*i,1.265,.74,.14,.4,.15)
    for j in range(5):ball(moss,i*.73,3.21-j*.17,.79,.22,.37,.23,.21*sin(j))
box(stone,0,1.63,.73,.26,.52,.3)
box(shadow,0,1.27,.54,.68,.28,.11)
for y in [1.05,1.49]:box(stone,0,y,.68,.73,.195,.256)
box(gold,0,2.41,.702,.325,.325,.09,.785)
box('27dec1',0,2.41,.77,.2,.2,.08,.785)
name='spire'
for j in range(5):
    w=6-j
    cone(.82,stone,0,j*1.5+.66,0,w,1.4,w,n=4)
    for i in [-1,1]:
        box(shadow,i*w*.24,j*1.5+.66,0,.39,1.28,w*.52)
    cone(.86,shadow,0,j*1.5+1.32,0,w*1.15,.34,w*1.15,n=4)
    cone(1,gold,0,j*1.5+1.48,0,w,.074,w,n=4)
cone(0,gold,0,8.3,0,1.35,2,1.35)
name='palm'
for j in range(7):cone(.74,'72402b',.28*sin(j*.45),.315+j*.585,0,.52-j*.028,.65,.51-j*.027, .11*sin(j-.9))
for i in range(11):
    a=i*2.4
    vs=[(0,0,4),(.86,-.47,4.42),(.86,.47,4.42),(1.3,0,4.73),(2,-.32,4.24),(2,.32,4.24),(2.8,0,3.33)]
    mesh=bpy.data.meshes.new('leaf')
    mesh.from_pydata([(x*cos(a)-y*sin(a),y*cos(a)+x*sin(a),z+(i%3)*x*.22) for x,y,z in vs],[],[(0,1,3),(0,3,2),(1,4,3),(3,5,2),(4,6,3),(3,6,5)])
    obj=bpy.data.objects.new('leaf',mesh);bpy.context.collection.objects.link(obj)
    parts[name].append((obj,['28743a','76b730','319544','a0cc41'][i%4]))
name='pine'
cone(.65,leather,0,1,0,.51,2,.51)
for j in range(4):
    w=3.7-j*.65
    cone(0,'175568',0,j+2,0,w,2.87,w)
    cone(0,'ccf8f5',0,j+2.26,0,w*.88,2.52,w*.88)
name='crystal'
for j in range(7):
    x=sin(j*5)
    cone(.83,['a83c36','6b263b','fc692a'][j%3],x,1.13+cos(j)*.4,cos(j*5),.82,3+cos(j),.86,x*.55,n=5)
    cone(0,'ffb03a',x*1.86,2.92+cos(j)*.8,cos(j*5),.68,.86,.72,x*.55,n=5)
bpy.context.view_layer.update()
# Per-piece quantized positions, sRGB and triangle indices for instanced browser meshes.
with open(os.path.join(os.path.dirname(__file__),'relic.bin'),'wb') as f:
    for label,objects in parts.items():
        vertices=[];indices=[]
        for obj,color in objects:
            m=obj.data;m.calc_loop_triangles()
            off=len(vertices)
            for v in m.vertices:
                x,y,z=obj.matrix_world@v.co
                vertices.append(struct.pack('<hhh3s',round(x*3000),round(z*3000),round(-y*3000),bytes.fromhex(color)))
            indices.extend(i+off for face in m.loop_triangles for i in face.vertices)
        f.write(struct.pack('<12sHH',label.encode(),len(vertices),len(indices)))
        f.write(b''.join(vertices));f.write(struct.pack('<%dH'%len(indices),*indices))
