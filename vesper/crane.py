# blender -b --factory-startup -P crane.py
import bpy,json,os
parts={}
def fold(name,vertices,faces):
    m=bpy.data.meshes.new(name)
    m.from_pydata(vertices,[],faces)
    m.update()
    m.calc_loop_triangles()
    parts[name]=[[round(v,3) for i in f.vertices for v in m.vertices[i].co] for f in m.loop_triangles]
fold('body',[(0,0,-.59),(.29,.07,0),(0,.36,0),(-.29,.07,0),(0,0,.51),(0,-.2,0),(0,.56,1.4),(.12,.15,.57),(-.12,.15,.57),(.09,.77,-.89),(-.09,.77,-.89),(0,.91,-.93),(0,.73,-1.26),(0,.67,-.83)],[(0,1,2),(0,2,3),(1,4,2),(3,2,4),(0,5,1),(0,3,5),(5,4,1),(5,3,4),(4,7,6),(4,6,8),(7,8,6),(0,9,11),(0,11,10),(0,13,9),(0,10,13),(9,12,11),(10,11,12)])
fold('wing',[(.11,.12,-.41),(.15,.16,.41),(.63,.08,.35),(1.72,.5,-.4),(.56,.26,-.08)],[(0,4,3),(4,2,3),(1,2,4),(0,1,4)])
with open(os.path.join(os.path.dirname(__file__),'crane.js'),'w') as out:out.write('export default '+json.dumps(parts))
