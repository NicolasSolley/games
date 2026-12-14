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
# Cross sections in centimetres, from the bottom to the top of each joint.
def form(c,sections,n=14):
    vs=[];fs=[]
    for row in sections:
        y,w,d,z,*shift=row
        x=shift[0] if shift else 0
        for i in range(n):
            a=i*2*pi/n
            vs.append(((x+w*cos(a))*.01,-(z+d*sin(a))*.01,y*.01))
    for i in range(len(vs)-n):
        j=i+1 if (i+1)%n else i+1-n
        fs.append((i,i+n,j+n,j))
    fs.extend([tuple(range(n)),tuple(reversed(range(len(vs)-n,len(vs))))])
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vs,[],fs);mesh.update()
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
    parts.setdefault(name,[]).append((obj,c))
skin='b46842';cloth='124a58';pants='273044';trim='f4b95a';hide='592d21';hair='301a20'
name='torso'
form(pants,[(-9,12,9,1),(-5,17,12,1),(2,17,12,1),(9,14,10,0)])
form(cloth,[(4,16,11,0),(13,13.5,10,0),(20,13,9,0),(30,16,11,-.4),(38,18,12,-1),(43,19.5,10.7,0),(47,20,9,1),(50,14,8,0),(53,6,6,0)],20)
form(hide,[(4,17,12,1),(9,16,11,0)])
form(trim,[(8.3,16.3,11.4,0),(9,16.3,11.4,0)])
form(skin,[(48,7,7,0),(54,5.7,6,0),(62,6.3,6,-1)])
for s in [-1,1]:
    form(hide,[(9,2,1.4,5,-s*12),(18,2.1,1,8.3,-s*7),(29,2.1,1.15,10.6,0),(40,2.1,1.45,10,s*8),(48,2,1.24,7,s*13),(49,2,1,0,s*14)],8)
    box(trim,.088*s,.41,.112,.046,.029,.011,s*.57)
    ball('82412a',.148*s,.039,.061,.096,.137,.082,n=2)
    box(trim,.148*s,.041,.102,.022,.022,.008)
    form('d69b47',[(10,1,1,2,s*14),(18,1,1,2,s*12.4),(35,1,1,2,s*17.4),(46,1,1,2,s*19)],8)
for r,col in [(.079,trim),(.052,'20d6b9')]:box(col,0,.297,.12+(r<.06)*.007,r,r,.022,.785)
for i in range(3):
    form(['a72214','ec4321','ff6934'][i],[(46+i*2,11-i,9-i,0),(49+i*2,12-i,10-i,0),(51+i*2,9-i,8-i,0)])
name='head'
form(skin,[(-3,4,5,-5),(0,6,8,-3),(5,8.1,9,-2),(10,8.6,10,-1),(16,8.1,9,0),(19,5,6,0)])
form(hair,[(0,6,4,5),(5,8.4,7,4),(10,9.5,9.3,2),(14,9.6,11.7,0),(18,8.7,10,0),(21,6,7,0),(22.3,2,2,0)],18)
for s in [-1,1]:
    ball(skin,.082*s,.06,-.015,.03,.058,.04,n=2)
    ball(trim,.085*s,.033,-.015,.019,.024,.019)
    for i in range(3):
        ball('472626',s*(.04+i*.019),.108,.083-i*.021,.043,.163,.054,s*.27,n=2)
ball('24151b',0,.127,.109,.12,.118,.099,n=2)
ball(trim,0,.128,.146,.089,.093,.042,n=2)
name='tail'
form('402326',[(-32,.3,.4,12),(-26,2.3,2.5,10),(-18,4.2,3.9,7),(-9,5,4,6),(-4,5,4,4),(0,3.7,3,0)])
name='scarf'
form('ec3916',[(-41,4,.36,0,3),(-29,3.7,.61,2,0),(-14,3.8,.65,0,-2),(0,3.2,1,0)],8)
name='arm'
form(skin,[(-34,3.4,3.3,0),(-31,4,4,0),(-25,4.2,4.8,0),(-18,5,5.65,0),(-12,5.1,5.9,0),(-7,6.3,6.7,0),(-1,6.7,7,0),(3,5.2,5,0),(5,2,2,0)])
form(hide,[(-19,5.1,5.8,0),(-14,5.35,6,0)])
form(trim,[(-16,5.4,6.15,0),(-15,5.4,6.15,0)])
name='forearm'
form(skin,[(-25,2.6,3,0),(-17,3,3.5,0),(-9,4.5,4.7,.12),(-4,4.5,4.4,0),(0,4,4,0),(3,2,2,0)])
form(hide,[(-26,3.49,3.6,0),(-21,3.8,4,0),(-13,4.5,4.8,0)])
for y,r in [(-24,3.8),(-15,4.5)]:form(trim,[(y,r,r+.39,0),(y+1.4,r,r+.39,0)])
form('362226',[(-35,2,2,0),(-33,3.8,4.3,-1),(-28,3.6,4.2,0),(-24,3.2,3.3,0)])
ball(skin,0,-.326,-.035,.059,.056,.051,n=2)
name='thigh'
form(pants,[(-44,5.1,5,0),(-39,5.7,6,0),(-33,6.49,7,-.9),(-25,7.3,8.3,-.5),(-14,8.7,9.8,0),(-6,9,11,.6),(0,8.59,10.6,1),(5,6,7,1)],16)
form(hide,[(-25,7.7,8.7,-.5),(-21,8.28,9.47,-.34)])
form('161e30',[(-46,4,4,0),(-42,5.7,6,0),(-39,5.9,6.3,0)])
name='boot'
form(pants,[(-33,3.8,4,0),(-26,4.5,4.8,1),(-17,5.6,6.4,1.6),(-11,6.3,6.7,1.5),(-6,5.9,6,1),(0,5.4,5.6,0),(4,3,3,0)])
form(hide,[(-42,3.8,4,0),(-37,4.3,5.4,.4),(-30,4.75,5.3,1),(-20,6.25,6.8,1)])

for y,r in [(-38,5),(-34,5),(-22,6.5)]:form('b87136',[(y,r,r+1,.4),(y+2,r,r+1,.4)])
name='shoe'
form(hide,[(-9,5.3,12,-5),(-6,5.5,13,-5),(-2,5.1,8,-2),(2,4.3,5.4,.4),(4,3.8,4,.4)])
form('161623',[(-11,5.5,13,-5),(-8,5.6,13.5,-5)])
for i in range(4):box('704033',0,-.112,.025-.05*i,.082,.006,.024)
name='braid'
# A recessed medallion with hammered outer bands for the path edges.
for r,h,c in [(.38,.035,dark),(.33,.05,gold),(.265,.06,leather)]:
    cone(1,c,0,h/2,0,r,h,r,n=10)
box(blue,0,.064,0,.13,.02,.13)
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
def frond(a,z,length,reach,col,origin=0,leaflets=8):
    pts=[];faces=[]
    def node(r,y,d):
        pts.append(((r+origin)*cos(a)-d*sin(a),(r+origin)*sin(a)+d*cos(a),y))
        return len(pts)-1
    def height(t):return z+reach*t+length*.29*sin(pi*t)
    for j in range(leaflets):
        t=j/leaflets;v=(j+1)/leaflets
        w=length*(.022+.128*sin(pi*(.06+.92*t))**.6)
        left=node(t*length,height(t),0);right=node(v*length,height(v),0)
        for sign in [-1,1]:
            tip=node((t+.17)*length,height(t+.12)-.74*w,w*sign)
            end=node((t+.21)*length,height(t+.16)-.82*w,w*sign*.92)
            faces.append((left,right,end,tip) if sign==1 else (tip,end,right,left))
    mesh=bpy.data.meshes.new('frond')
    mesh.from_pydata(pts,[],faces);mesh.update()
    obj=bpy.data.objects.new('frond',mesh);bpy.context.collection.objects.link(obj)
    parts.setdefault(name,[]).append((obj,col))
for i in range(13):
    frond(i*2.4,4,2.45+.45*cos(i),-.93+(i%5)*.59,['1c5131','548927','246537','759733'][i%4])
for j in range(5):ball('623712',cos(j*2.4)*.23,3.79,sin(j*2.4)*.23,.32,.4,.32)
name='fern'
for i in range(9):
    frond(i*2.4,0,.78+.28*sin(i),.15+.2*(i%4),['18492c','407b36','719342'][i%3],leaflets=5)
name='pine'
cone(.65,leather,0,1,0,.51,2,.51)
for j in range(4):
    for i in range(8):frond(i*2.4+j,2.1+j,1.61-j*.31,-.83,'204153' if i%3 else 'c7eaf2',leaflets=4)
    w=2.6-j*.55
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
