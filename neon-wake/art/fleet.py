"""Run blender -b -t 6 -P art/fleet.py from neon-wake to rebuild transparent boat frames."""
import bpy as b, math, os
from mathutils import Vector
from math import pi
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=64
sc.cycles.use_denoising=False
sc.cycles.max_bounces=3
sc.render.film_transparent=True
sc.render.resolution_x=sc.render.resolution_y=480
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='WEBP'
sc.render.image_settings.color_mode='RGBA'
sc.render.image_settings.quality=92
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Very High Contrast'
sc.world=b.data.worlds.new('Dusk')
sc.world.color=(.28,.23,.52)
def mat(name,col,metal=.3,rough=.23,glow=0):
    m=b.data.materials.new(name);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*col,1)
    p.inputs['Metallic'].default_value=metal
    p.inputs['Roughness'].default_value=rough
    p.inputs['Coat Weight'].default_value=.55
    p.inputs['Emission Color'].default_value=(*col,1)
    p.inputs['Emission Strength'].default_value=glow
    return m
black=mat('Graphite',(.012,.017,.04),.74)
glass=mat('Cobalt glass',(.012,.055,.19),.65,.115)
steel=mat('Titanium',(.36,.42,.59),.89)
ice=mat('Plasma',(.02,.83,1),.2,.25,5)
white=mat('Porcelain',(.96,.98,1),.37)
tail=mat('Stop lamp',(1,.015,.06),.2,.25,4)
def aim(o,target=(0,0,0)):
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def light(pos,color,power,size,length):
    b.ops.object.light_add(type='AREA',location=pos);o=b.context.object;aim(o)
    o.data.shape='RECTANGLE';o.data.size=size;o.data.size_y=length
    o.data.energy=power;o.data.color=color
light((-3,-3,6),(1,.86,.8),455,4,1.5)
light((4,2,3),(.3,.8,1),860,1,5)
light((-4,3,1),(1,.1,.35),900,1,5)
light((0,6,4),(1,.7,.35),540,8,.5)
light((1,-4,1),(.4,.55,1),200,3,2)
b.ops.object.camera_add(location=(0,-8,6.45))
cam=b.context.object;sc.camera=cam;aim(cam,(0,0,.18));cam.data.type='ORTHO';cam.data.ortho_scale=3.86
def finish(o,m,bevel=.025):
    o.data.materials.append(m)
    if bevel:
        mod=o.modifiers.new('Machined edge','BEVEL');mod.width=bevel;mod.segments=3
        o.modifiers.new('Normals','WEIGHTED_NORMAL')
    o.parent=root
    return o
def box(pos,dims,m,r=.018):
    b.ops.mesh.primitive_cube_add(location=pos,size=1)
    o=b.context.object;o.dimensions=dims;b.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return finish(o,m,r)
def turbine(pos,r,len,m):
    b.ops.mesh.primitive_cylinder_add(vertices=32,radius=r,depth=len,location=pos,rotation=(pi/2,0,0))
    return finish(b.context.object,m,.012)
def shell(sections,m,r=.022):
    # Loft eight-sided cross-sections from transom to bow.
    verts=[];faces=[list(range(8))]
    for j,(x,y,w,lo,hi) in enumerate(sections):
        for a,z in [(-.66,0),(.66,0),(1,.46),(.98,.76),(.69,1),(-.69,1),(-.98,.76),(-1,.46)]:
            verts.append((x+a*w,y,lo+z*(hi-lo)))
        if j:
            for k in range(8):
                i=(j-1)*8+k;n=(j-1)*8+(k+1)%8
                faces.append((i,i+8,n+8,n))
    faces.append(list(reversed(range(len(verts)-8,len(verts)))))
    mesh=b.data.meshes.new('Loft');mesh.from_pydata(verts,[],faces);mesh.update()
    o=b.data.objects.new('Fairing',mesh);sc.collection.objects.link(o);return finish(o,m,r)
for skin,col in enumerate([(1,.024,.002),(.008,.74,.81),(.74,.017,.52),(1,.48,.008)]):
    b.ops.object.empty_add();root=b.context.object
    paint=mat('Enamel',col,.42,.2,.12)
    trim=[white,ice,white,black][skin]
    shell([(0,-1.79,.94,-.26,.15),(0,-.43,1,-.36,.29),(0,1.22,.54,-.12,.27),(0,2.39,.024,.18,.24)],black)
    shell([(0,-1.75,.9,.05,.31),(0,-.2,.94,.1,.39),(0,1.28,.5,.12,.37),(0,2.39,.016,.22,.28)],paint)
    shell([(0,-1.18,.43,.24,.53),(0,-.38,.515,.25,.65),(0,.76,.36,.27,.51),(0,1.48,.058,.26,.36)],trim)
    shell([(0,-.97,.354,.32,.55),(0,-.42,.448,.34,.84),(0,.21,.4,.37,.8),(0,.97,.224,.33,.49),(0,1.21,.06,.33,.38)],glass,.085)
    for d in [-1,1]:
        side=lambda a:d*a
        w=[1.03,1.08,.99,1.12][skin]
        shell([(side(w),-1.83,.155,-.24,.25),(side(.945),-.77,.255,-.18,.46),(side(.75),.47,.18,.02,.44),(side(.225),1.97,.03,.23,.31)],paint)
        shell([(side(w),-1.8,.041,.2,.267),(side(.945),-.77,.071,.41,.48),(side(.75),.47,.06,.4,.46),(side(.225),1.97,.013,.299,.32)],trim,.009)
        shell([(side(.65),-1.65,.199,.21,.32),(side(.65),-.55,.174,.32,.43),(side(.535),.42,.062,.32,.412)],black)
        for j in range(6):
            box((side(.652-j*.01),-1.48+j*.139,.35+j*.016),(.28-j*.014,.053,.045),steel,.008).rotation_euler.z=d*.13
        fin=[(-1.46,.6),(-.45,.62),(-1.65,.82),(-1.34,.69)][skin]
        y,z=fin
        shell([(side(w+.06),y-.27,.035,.155,z),(side(w-.03),y+.09,.063,.22,z*.82),(side(w-.16),y+.59,.04,.24,.35)],paint)
        box((side(.643),-1.795,.16),(.46,.06,.078),tail)
        box((side(.395),-1.49,.355),(.075,.65,.07),trim)
        for radius,Y,length,m in [(.292,-1.76,.56,black),(.258,-2.04,.08,steel),(.221,-2.087,.07,black),(.17,-2.13,.035,ice),(.108,-2.155,.035,glass),(.065,-2.18,.04,ice)]:
            turbine((side(.446),Y,-.057),radius,length,m)
        for j in range(3):box((side(.723),-1.35+j*.162,.294),(.035,.086,.23),black)
    box((0,-1.56,.334),(.48,.52,.1),black)
    for j in range(4):box((0,-1.74+.115*j,.395),(.36,.037,.032),ice if j==0 else steel,.006)
    if skin in [2,3]:
        for d in [-1,1]:box((d*.8,-1.47,.503),(.06,.27,.39),black)
        box((0,-1.49,.727),(2.37,.28,.092),paint,.039)
        box((0,-1.632,.717),(2.29,.023,.035),ice,.008)
    for frame,angle in enumerate([0,7,15,30]):
        root.rotation_euler=(0,-angle*.42*pi/180,-angle*pi/180)
        sc.render.filepath=os.path.abspath(f'boat-{skin}-{frame}.webp')
        b.ops.render.render(write_still=True)
    for o in list(root.children)+[root]:b.data.objects.remove(o,do_unlink=True)
