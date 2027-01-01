"""Original ornamental fantasy props; export quantized render-only geometry from Blender.
Run: blender -b -t 2 -P art/weapon_ornaments.py -- src/assets/models/weapon-ornaments.json
Coordinates match the existing stylized game rig's local space, not real equipment.
"""
import bpy, math, sys, json
from pathlib import Path
from mathutils import Vector
from math import sin,cos,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
parts={}
active=''
# Palettes: aged bronze, dark iron, pale patina. Vertex colors are assigned in Three.
def add(obj,mat):
    parts.setdefault(active,[]).append((obj,mat))
    return obj

def tube(points,thickness=.004,mat=0,closed=False):
    cu=bpy.data.curves.new('Engraved relief','CURVE');cu.dimensions='3D';cu.resolution_u=1;cu.bevel_depth=thickness;cu.bevel_resolution=1
    p=cu.splines.new('POLY');p.points.add(len(points)-1)
    for i,pt in enumerate(points):p.points[i].co=(*pt,1)
    p.use_cyclic_u=closed
    obj=bpy.data.objects.new('Relief',cu);bpy.context.collection.objects.link(obj);return add(obj,mat)

def stud(center,scale=(.006,.006,.006),mat=0):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1,location=center);o=bpy.context.object;o.scale=scale;return add(o,mat)

def ring(center,r,plane='xz',thickness=.003,mat=0,segments=16):
    cx,cy,cz=center
    if plane=='xz':pts=[(cx+r*cos(i*2*pi/segments),cy,cz+r*sin(i*2*pi/segments)) for i in range(segments)]
    elif plane=='yz':pts=[(cx,cy+r*cos(i*2*pi/segments),cz+r*sin(i*2*pi/segments)) for i in range(segments)]
    else:pts=[(cx+r*cos(i*2*pi/segments),cy+r*sin(i*2*pi/segments),cz) for i in range(segments)]
    return tube(pts,thickness,mat,True)

def flower(center,r,plane='xz',mat=0):
    cx,cy,cz=center;pts=[]
    for i in range(36):
        a=i*2*pi/36;rr=r*(.72+.28*cos(a*6));u=rr*cos(a);v=rr*sin(a)
        pts.append((cx+u,cy,cz+v) if plane=='xz' else (cx,cy+u,cz+v) if plane=='yz' else (cx+u,cy+v,cz))
    tube(pts,.0026,mat,True);stud(center,(.005,.005,.005),2)

def side_plate(x,y,z,r):
    ring((x,y,z),r,'yz',.0025,1,18);flower((x,y,z),r*.78,'yz');
    for dz in [-.043,.043]:stud((x,y,z+dz),(.0035,.006,.006),0)

# 1. Bone relic: engraved lock plates, segmented bronze inlay and rivets.
active='revolver'
for side in [-1,1]:
    side_plate(side*.032,.017,.005,.026)
    tube([(side*.026,.022,-.19),(side*.027,.033,-.26),(side*.022,.028,-.35)],.0032,0)
    for z in [-.17,-.28,-.35]:stud((side*.025,.026,z),(.004,.004,.004),2)
# 2. Salt reliquary: fluted bands and cast leaves on its moving sleeve.
active='blunder'
for z,r in [(-.14,.043),(-.28,.044),(-.43,.059)]:ring((0,.014,z),r,'xy',.004,0,20)
for i in range(6):
    a=i*2*pi/6; tube([(.044*cos(a),.014+.044*sin(a),-.25),(.049*cos(a+.1),.014+.049*sin(a+.1),-.34),(.061*cos(a),.014+.061*sin(a),-.43)],.003,2)
# 3. Crossbow: stylized ivory leaf-scrolls on both limbs and a raised central crest.
active='crossbow'
for side in [-1,1]:
    tube([(side*.04,.036,-.32),(side*.12,.036,-.35),(side*.22,.035,-.32),(side*.28,.032,-.27)],.005,0)
    for i in range(3):stud((side*(.08+i*.065),.039,-.34+i*.018),(.012,.003,.008),2)
flower((0,.025,-.035),.025,'xz')
# 4. Censer: asymmetric gothic ribs and tiny inset jewels, attached to rotating cage.
active='censer'
for i in range(8):
    a=i*2*pi/8; u=cos(a);v=sin(a)
    tube([(.086*u,-.064,.086*v),(.096*u,-.023,.096*v),(.081*u,.053,.081*v),(.046*u,.094,.046*v)],.0038,0)
    stud((.104*u,-.015,.104*v),(.007,.005,.007),2)
ring((0,-.045,0),.088,'xz',.004,1,24)
# 5. Grimoire: raised manuscript ornaments and wax seals on the opening page group.
active='tome'
for side in [-1,1]:
    for z in [-.066,.066]:
        tube([(side*.10,.027,z),(side*.10,.03,z*.66),(side*.076,.039,z*.84)],.003,0)
    flower((side*.061,.034,0),.019,'xz',2)
    stud((side*.104,.027,.05),(.009,.004,.009),0)
# 6. Halberd: patinated collar ribs and etched spine motif, entirely ornamental.
active='halberd'
for z in [-.33,-.36,-.395]:ring((0,.006,z),.039,'xy',.0035,0,16)
for side in [-1,1]:
    flower((side*.022,.029,-.445),.029,'yz',0)
    tube([(side*.025,.06,-.39),(side*.025,.08,-.43),(side*.025,.04,-.48)],.003,2)
# 7. Mercury pair: asymmetric tiny crests on each existing animated pistol.
for name,sx in [('mercuryLeft',-.11),('mercuryRight',.09)]:
    active=name
    for side in [-1,1]:
        side_plate(sx+side*.024,.013,-.095,.019)
        tube([(sx+side*.021,.021,-.20),(sx+side*.022,.025,-.29),(sx+side*.022,.021,-.36)],.0024,2)
# 8. Plague bell: small arch-shaped cast reliefs around the rim, not a neon halo.
active='bell'
for i in range(8):
    a=i*2*pi/8;u=cos(a);v=sin(a)
    tube([(.095*u,-.057,-.26+.095*v),(.079*u,-.024,-.26+.079*v),(.064*u,.025,-.26+.064*v)],.004,0)
    stud((.116*u,-.082,-.26+.116*v),(.008,.006,.008),2)
ring((0,-.074,-.26),.113,'xz',.004,1,32)

# Bake Blender-evaluated mesh into compact integers. Runtime recomputes vertex normals;
# no new draw per rivet, texture dependency, or asynchronous asset load.
deps=bpy.context.evaluated_depsgraph_get();output={}
for key,objects in parts.items():
    verts=[];indices=[];palette=[]
    for obj,mat in objects:
        eo=obj.evaluated_get(deps);mesh=eo.to_mesh();mesh.calc_loop_triangles();offset=len(verts)//3
        for v in mesh.vertices:
            p=eo.matrix_world@v.co;verts.extend(round(c*10000) for c in p);palette.append(mat)
        for tri in mesh.loop_triangles:indices.extend(offset+i for i in tri.vertices)
        eo.to_mesh_clear()
    assert len(verts)//3<5000 and len(indices)//3<10000
    output[key]={'p':verts,'i':indices,'c':palette}
    print(key,len(verts)//3,'verts',len(indices)//3,'tris')
path=Path(sys.argv[sys.argv.index('--')+1]);path.parent.mkdir(parents=True,exist_ok=True);path.write_text(json.dumps(output,separators=(',',':'))+'\n')
print('WROTE',path,path.stat().st_size)
