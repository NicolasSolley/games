"""blender -b --factory-startup -P art/hulls.py from neon-wake"""
import struct
from pathlib import Path
def export(skin,root):
    b.context.view_layer.update()
    dg=b.context.evaluated_depsgraph_get()
    vertices={};indices=[]
    for part in root.children:
        obj=part.evaluated_get(dg)
        mesh=obj.to_mesh()
        mesh.calc_loop_triangles()
        mat=part.data.materials[0]
        node=mat.node_tree.nodes.get('Principled BSDF')
        rgb=bytes(round(255*v**(1/2.2)) for v in node.inputs['Base Color'].default_value[:3])
        finish={'Cobalt glass':1,'Titanium':2,'Plasma':3,'Stop lamp':3,'Graphite':4}.get(mat.name,0)
        for face in mesh.loop_triangles:
            for loop in face.loops:
                pos=obj.matrix_world @ mesh.vertices[mesh.loops[loop].vertex_index].co
                norm=(obj.matrix_world.to_3x3().inverted().transposed() @ mesh.corner_normals[loop].vector).normalized()
                key=struct.pack('<3h3b3sB',*[round(f*8000) for f in pos],*[round(f*127) for f in norm],rgb,finish)
                indices.append(vertices.setdefault(key,len(vertices)))
        obj.to_mesh_clear()
    print(skin,len(vertices),len(indices))
    Path('hull%d.bin'%skin).write_bytes(struct.pack('<I',len(vertices))+b''.join(vertices)+struct.pack('<%dH'%len(indices),*indices))
source=Path('art/fleet.py').read_text()
source=source[:source.index('    for frame,angle')]+"""    export(skin,root)
    for o in list(root.children)+[root]:b.data.objects.remove(o,do_unlink=True)
"""
exec(source.replace('mod.segments=3','mod.segments=2'))
