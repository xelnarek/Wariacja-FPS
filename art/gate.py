"""Generate the Eye of the Ferryman. blender -b -t 2 -P art/gate.py -- gate.glb"""
from math import sin, cos, pi
from pathlib import Path
import sys
import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 24
scene.frame_end = 145

def material(name, color, metallic, roughness, emission=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = roughness
    b.inputs['Metallic'].default_value = metallic
    if emission:
        b.inputs['Emission Color'].default_value = (*color, 1)
        b.inputs['Emission Strength'].default_value = emission
    return m

bronze = material('Patina', (.43,.18,.048), .73, .41)
bone = material('Ivory', (.65,.47,.25), .2, .55)
stone = material('Slate', (.15,.12,.16), .17, .68)
iris = material('Verdigris', (.055,.75,.49), .3, .25, 2.4)
pupil = material('Pupil', (.004,.002,.006), .1, .17)
meshes = {}

# Elliptical sections swept along a path in the front plane. Preserve a UV
# seam on each hidden inner edge; accumulate by material for efficient drawing.
def sweep(mat, points, sides=8, moving=False):
    key = 'Watcher' if moving else 'Arch'
    verts, faces, slots, uv = meshes.setdefault(key, ([], [], [], []))
    offset = len(verts)
    for i, (x,z,y,r,depth) in enumerate(points):
        prev, nxt = points[max(0,i-1)], points[min(i+1,len(points)-1)]
        d = Vector((nxt[0]-prev[0],nxt[1]-prev[1])).normalized()
        for j in range(sides+1):
            a = 2*pi*j/sides
            verts.append((x-d.y*r*cos(a), y+depth*sin(a), z+d.x*r*cos(a)))
            uv.append((j/sides, i/(len(points)-1)))
            if i and j:
                k = offset+i*(sides+1)+j
                faces.append((k-sides-2,k-1,k,k-sides-1))
                slots.append(mat)

def generate(detail):
    meshes.clear()
    n = 64 if detail else 32
    for radius, y, thick, mat in [(2.17,0,.24,stone),(1.96,-.13,.052,bronze),(2.32,-.11,.05,bronze),(1.88,0,.025,iris)]:
        sweep(mat,[(radius*cos(i*2*pi/n),radius*sin(i*2*pi/n),y,thick,thick) for i in range(n+1)])
    for side in (-1,1):
        for j in range(3 if detail else 1):
            x = side*(2.27+j*.34)
            h = 2.55-j*.5
            profile = [(-2.2,.01),(-2.18,.34),(-1.9,.34),(-1.8,.22),(-1.7,.26),(-1.59,.18),
                       (h-.48,.16),(h-.38,.25),(h-.25,.25),(h-.21,.14),(h,.2),(h+1,.002)]
            sweep(stone if j!=1 else bronze,[(x,z,.02,r,r) for z,r in profile])
        for j in range(3 if detail else 1):
            def arch(t):
                x = side*(2.22+.12*j)*(1-t**1.65)
                z = 0.13+3.89*t-.32*j*t+.45*sin(pi*t)
                return (x,z,-.12,.11 if j==0 else .045,.15)
            sweep(bronze if j else stone,[arch(i/24) for i in range(25)])
        for k in range(1,9 if detail else 5):
            a = (k-1)*pi/(8 if detail else 4)
            x,z = side*cos(a),sin(a)
            sweep(bone,[(x*r,z*r,-.22+.065*sin(t*pi),w,w*.7)
                        for t,r,w in [(0,2.38,.01),(.2,2.21,.1),(.4,2.1,.11),(.65,1.98,.058),(1,1.77,.002)]])
        for j in range(3 if detail else 1):
            sweep(bronze,[(side*(.83*t),2.87+(.34-.08*j)*sin(t*pi)+.04*j,-.23,.035,.04)
                          for t in [i/16 for i in range(17)]])
            sweep(bronze,[(side*(.83*t),2.87-(.34-.08*j)*sin(t*pi)-.04*j,-.23,.035,.04)
                          for t in [i/16 for i in range(17)]])
    for m,x,w,h,y in [(iris,0,.33,.32,-.24),(pupil,0,.065,.285,-.39)]:
        sweep(m, [(x,h*sin(a),y,w*max(.001,cos(a)),w*.6*max(.001,cos(a)))
                  for a in [pi*(i/16-.5) for i in range(17)]], 16, True)
    for name,(verts,faces,slots,uv) in meshes.items():
        data=bpy.data.meshes.new(name)
        data.from_pydata(verts,[],faces)
        mats=list(dict.fromkeys(slots))
        for m in mats: data.materials.append(m)
        layer=data.uv_layers.new()
        for loop in data.loops: layer.data[loop.index].uv=uv[loop.vertex_index]
        for face,m in zip(data.polygons,slots):
            face.material_index=mats.index(m)
            face.use_smooth=True
        data.update()
        obj=bpy.data.objects.new(name, data)
        scene.collection.objects.link(obj)
        if name=='Watcher':
            for frame,x,blink in [(1,0,1),(37,.23,1),(72,-.21,1),(100,0,1),(103,0,.055),(106,0,1),(145,0,1)]:
                obj.location=(x,0,2.87)
                obj.scale.z=blink
                obj.keyframe_insert(data_path='location',frame=frame)
                obj.keyframe_insert(data_path='scale',frame=frame)
    scene.frame_set(1)

path = Path(sys.argv[-1]).resolve()
for detail in [True,False]:
    generate(detail)
    out = path if detail else path.with_name(path.stem+'-low.glb')
    bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True, export_animations=True)
    for obj in list(bpy.data.objects): bpy.data.objects.remove(obj,do_unlink=True)
