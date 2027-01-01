import bpy, math, os, json
from array import array
from pathlib import Path
from mathutils import Vector
from math import sin, cos, pi

ROOT=Path(os.environ.get("WARIACJA_ROOT",Path.cwd()))
MD=ROOT/"src/assets/models"; SD=ROOT/"art/blender/source"; PD=ROOT/"art/previews"
for d in (MD,SD,PD): d.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete(use_global=False)
sc=bpy.context.scene
sc.unit_settings.system="METRIC"; sc.render.engine="BLENDER_EEVEE_NEXT"
sc.render.resolution_x=1200; sc.render.resolution_y=1200; sc.render.resolution_percentage=100
sc.render.image_settings.file_format="JPEG"; sc.render.image_settings.color_mode="RGB"; sc.render.image_settings.quality=92
sc.world.color=(.006,.004,.008)
col=bpy.data.collections.new("SHADOW_HOUND | Predatory High Poly Bestiary")
sc.collection.children.link(col)
root=bpy.data.objects.new("Hound_ShadowPredator_ROOT",None); col.objects.link(root)
root["asset_id"]="hound_shadow_predator"; root["art_direction"]="Hand Painted Grimdark Predatory Realism"
root["forward"]="+Z"; root["target_height"]=1.25; root["target_radius"]=.9
root["geometry_target"]="high-poly anatomical mesh; retain silhouette detail, do not decimate before runtime LOD pass"
root.rotation_euler.x=pi/2

def paint(n,d,l,seed,size=512):
    im=bpy.data.images.new(n+"_HandPainted_Albedo",width=size,height=size,alpha=False,float_buffer=False)
    px=array('f',[0.0])*(size*size*4)
    for y in range(size):
        v=y/size
        for x in range(size):
            u=x/size
            broad=.5+.2*sin(u*15+v*5+seed)+.12*sin(v*27-u*4.8+seed*.8)
            strokes=.5+.5*sin((u*81+sin(v*14+seed)*2.1)*pi)
            grain=sin((x+seed*19)*12.9898+(y+seed*7)*78.233)*43758.5453
            grain=(grain-math.floor(grain))-.5
            scratches=max(0.0,sin((u*45+sin(v*9+seed)*1.5)*pi))**15
            value=max(0,min(1,broad+(strokes-.5)*.11+grain*.065-scratches*.075))
            j=(y*size+x)*4
            px[j]=d[0]*(1-value)+l[0]*value
            px[j+1]=d[1]*(1-value)+l[1]*value
            px[j+2]=d[2]*(1-value)+l[2]*value
            px[j+3]=1
    im.pixels.foreach_set(px); im.pack(); return im

def mat(n,d,l,r,metal=0,emit=None,seed=5):
    m=bpy.data.materials.new(n); m.diffuse_color=(*d,1); m.use_nodes=True
    nt=m.node_tree; bs=nt.nodes.get("Principled BSDF")
    bs.inputs["Roughness"].default_value=r; bs.inputs["Metallic"].default_value=metal
    if emit:
        try: bs.inputs["Emission Color"].default_value=(*emit,1); bs.inputs["Emission Strength"].default_value=2.2
        except: pass
    image=paint(n,d,l,seed)
    tex=nt.nodes.new("ShaderNodeTexImage"); tex.name=n+"_Albedo"; tex.label="Hand-painted albedo"; tex.image=image; tex.location=(-460,260)
    nt.links.new(tex.outputs["Color"],bs.inputs["Base Color"])
    noise=nt.nodes.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value=13; noise.inputs["Detail"].default_value=5; noise.inputs["Roughness"].default_value=.8
    bump=nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value=.12; bump.inputs["Distance"].default_value=.025
    nt.links.new(noise.outputs["Fac"],bump.inputs["Height"]); nt.links.new(bump.outputs["Normal"],bs.inputs["Normal"])
    m["hand_painted_albedo"]=image.name
    return m

hide=mat("PAINT_Scarred_BlackHide",(.012,.008,.014),(.17,.052,.059),.64,.04,seed=11)
muscle=mat("PAINT_Exposed_Burgundy_Muscle",(.075,.006,.016),(.48,.068,.071),.58,.02,seed=23)
chitin=mat("PAINT_Obsidian_Dorsal_Chitin",(.008,.012,.017),(.24,.18,.17),.31,.32,seed=31)
bone=mat("PAINT_Yellowed_Split_Bone",(.19,.13,.075),(.78,.61,.39),.47,.07,seed=41)
iron=mat("PAINT_Black_Iron_Keratin",(.008,.009,.014),(.20,.19,.21),.28,.72,seed=53)
weak=mat("WEAKPOINT_Crimson_Spine_Core",(.19,.004,.012),(.96,.055,.08),.18,.0,(.72,.012,.03),seed=67)
fang=mat("PAINT_Blood_Stained_Ivory",(.28,.18,.11),(.92,.72,.48),.24,.04,seed=79)

def link(o,n,m,p=root):
    o.name=n
    for c in list(o.users_collection): c.objects.unlink(o)
    col.objects.link(o)
    if m: o.data.materials.append(m)
    o.parent=p
    return o

def smooth(o):
    if o.type=="MESH":
        for f in o.data.polygons: f.use_smooth=True
    return o

def uv(n,loc,scale,m,p=root,segments=72,rings=48,ico=False,subdiv=0,deform=0):
    if ico: bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4,radius=1,location=loc)
    else: bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,radius=1,location=loc)
    o=link(bpy.context.object,n,m,p); o.scale=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if deform:
        for v in o.data.vertices:
            co=v.co
            noise=sin(co.x*13+co.y*5)*sin(co.z*16+co.x*4)*deform
            v.co += v.normal*noise
    if subdiv:
        mod=o.modifiers.new("Anatomical_HighPoly_Subdivision","SUBSURF"); mod.levels=subdiv; mod.render_levels=subdiv
        bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier=mod.name)
    smooth(o)
    return o

def cone(n,a,b,r1,r2,m,p=root,verts=20):
    a=Vector(a); b=Vector(b); d=b-a
    bpy.ops.mesh.primitive_cone_add(vertices=verts,radius1=r1,radius2=r2,depth=d.length,location=(a+b)*.5)
    o=link(bpy.context.object,n,m,p); o.rotation_mode="QUATERNION"; o.rotation_quaternion=d.to_track_quat("Z","Y")
    smooth(o); return o

def tube(n,pts,r,m,p=root,res=24,bev=8):
    cu=bpy.data.curves.new(n+"_Curve","CURVE"); cu.dimensions="3D"; cu.resolution_u=res; cu.bevel_depth=r; cu.bevel_resolution=bev
    sp=cu.splines.new("BEZIER"); sp.bezier_points.add(len(pts)-1)
    for v,co in zip(sp.bezier_points,pts): v.co=co; v.handle_left_type="AUTO"; v.handle_right_type="AUTO"
    o=bpy.data.objects.new(n,cu); col.objects.link(o); cu.materials.append(m); o.parent=p
    return o

def tor(n,loc,major,minor,m,p=root):
    bpy.ops.mesh.primitive_torus_add(major_radius=major,minor_radius=minor,major_segments=64,minor_segments=16,location=loc)
    o=link(bpy.context.object,n,m,p); smooth(o); return o

def join_meshes(objs,name):
    objs=[o for o in objs if o and o.type=="MESH"]
    if len(objs)<2: return objs[0] if objs else None
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    bpy.ops.object.join()
    out=bpy.context.view_layer.objects.active; out.name=name
    return out

# Main body: narrow waist, deep ribcage, high shoulder hump and powerful haunches.
body_parts=[]
body_parts.append(uv("BODY_Torso_Long_Muscle",(0,.61,-.02),(.39,.34,.82),hide,segments=96,rings=64,subdiv=1,deform=.025))
body_parts.append(uv("BODY_Chest_Deep_Ribcage",(0,.67,.40),(.48,.43,.49),muscle,segments=96,rings=64,subdiv=1,deform=.022))
body_parts.append(uv("BODY_Hunched_Shoulder_Mass",(0,.91,.62),(.49,.43,.38),hide,segments=96,rings=64,subdiv=1,deform=.018))
body_parts.append(uv("BODY_Haunch_Left",(-.27,.64,-.52),(.36,.39,.45),muscle,segments=72,rings=48,subdiv=1))
body_parts.append(uv("BODY_Haunch_Right",(.27,.64,-.52),(.36,.39,.45),hide,segments=72,rings=48,subdiv=1))
body_parts.append(uv("BODY_Neck_Tendon",(0,.79,.83),(.31,.31,.36),muscle,segments=64,rings=48,subdiv=1))
body_parts.append(uv("BODY_Belly_Sinew",(0,.37,-.04),(.32,.23,.69),muscle,segments=64,rings=48,subdiv=1))
# Thick muscle bundles visible under torn hide.
for s in (-1,1):
    for j in range(4):
        body_parts.append(uv(f"Muscle_Fiber_{s}_{j}",(s*(.24+j*.025),.64-j*.075,.42-j*.28),(.16,.18,.33-j*.025),muscle,segments=48,rings=32,subdiv=1,deform=.01))
    tube(f"Shoulder_Tendon_{s}",[(s*.30,.87,.84),(s*.48,.78,.54),(s*.39,.51,.20)],.045,bone)
# Exposed rib cage and sternum.
for i in range(5):
    z=.52-i*.20
    for s in (-1,1):
        tube(f"Exposed_Rib_{i}_{s}",[(s*.08,.79,z),(s*.28,.83,z-.02),(s*.47,.65,z-.11),(s*.34,.43,z-.18)],.034,bone,res=18,bev=5)
# Vertebral ridge and overlapping dorsal armor plates.
for i in range(8):
    z=.82-i*.205
    taper=1.0-i*.045
    plate=uv(f"Dorsal_Chitin_Plate_{i}",(0,.99-i*.012,z),(.32*taper,.16*taper,.17),chitin,segments=64,rings=40,subdiv=1,deform=.018)
    plate.rotation_euler.x=.1*sin(i*.7)
    cone(f"Dorsal_Knife_Spine_{i}",(0,1.09-i*.01,z),(0,1.29-i*.012,z-.105),.105*taper,.004,bone,verts=16)
    for s in (-1,1):
        cone(f"Shoulder_Razor_{i}_{s}",(s*.25,.93,z),(s*(.46+.025*i),1.0,z-.12),.075*taper,.002,chitin,verts=14)
# Torn hide edges and scarred flank plates.
for s in (-1,1):
    for i in range(3):
        uv(f"Flank_Armour_{s}_{i}",(s*.37,.55-i*.085,.42-i*.34),(.105,.18,.24),chitin,segments=48,rings=32,subdiv=1)
    for i in range(6):
        z=.53-i*.17
        tube(f"Scar_Gash_{s}_{i}",[(s*.405,.68,z),(s*.46,.65,z-.045),(s*.405,.61,z-.10)],.008,fang,res=10,bev=3)

# Skull and jaws; front is +Z.
uv("HEAD_Cranium",(0,.94,1.02),(.30,.29,.34),bone,segments=96,rings=64,subdiv=1,deform=.012)
uv("HEAD_Brow_Armour",(0,1.13,1.15),(.34,.16,.22),chitin,segments=64,rings=48,subdiv=1)
uv("HEAD_Snout_Mass",(0,.82,1.28),(.205,.17,.34),hide,segments=80,rings=56,subdiv=1)
uv("HEAD_Nose_Pad",(0,.84,1.56),(.14,.11,.11),iron,segments=64,rings=48,subdiv=1)
for s in (-1,1):
    # eye sockets and predatory amber-red eyes
    uv(f"HEAD_EyeSocket_{s}",(s*.205,1.01,1.235),(.095,.10,.08),iron,segments=48,rings=32,subdiv=1)
    uv(f"HEAD_Eyeball_{s}",(s*.205,1.015,1.30),(.052,.055,.04),weak,segments=48,rings=32,subdiv=1)
    uv(f"HEAD_Pupil_{s}",(s*.205,1.015,1.337),(.016,.038,.012),iron,segments=32,rings=24)
    # swept-back ears/horns
    cone(f"HEAD_EarBlade_{s}",(s*.22,1.12,1.0),(s*.36,1.45,.64),.13,.004,bone,verts=24)
    cone(f"HEAD_CheekFang_{s}",(s*.21,.80,1.36),(s*.17,.66,1.56),.07,.002,fang,verts=20)
# Jaw pivot at the original bite region; animated by parts.jaw.rotation.x.
jaw=bpy.data.objects.new("HOUND_JAW_PIVOT",None); col.objects.link(jaw); jaw.parent=root; jaw.location=(0,.72,1.18)
jaw_parts=[]
jaw_parts.append(uv("JAW_LowerMandible",(0,-.045,.16),(.23,.095,.34),bone,jaw,segments=72,rings=48,subdiv=1))
jaw_parts.append(uv("JAW_FleshyInner",(0,-.025,.18),(.18,.045,.27),muscle,jaw,segments=64,rings=40,subdiv=1))
for s in (-1,1):
    for i in range(4):
        z=.02+i*.105
        cone(f"JAW_LowerTooth_{s}_{i}",(s*(.12-i*.018),-.01,z),(s*(.11-i*.018),-.15,z+.035),.035,.001,fang,jaw,verts=16)
    tube(f"JAW_Tendon_{s}",[(s*.19,.01,.04),(s*.25,-.04,-.10),(s*.17,-.10,-.18)],.03,muscle,jaw)
for s in (-1,1):
    for i in range(4):
        cone(f"HEAD_UpperFang_{s}_{i}",(s*(.12-i*.015),.76,1.38+i*.055),(s*(.115-i*.015),.60,1.40+i*.055),.035,.001,fang,verts=16)
# Saliva strands around the open muzzle.
for i in range(4):
    x=-.13+i*.085
    tube(f"Saliva_Thread_{i}",[(x,.73,1.48),(x+.018,.58,1.43),(x+.03,.53,1.35)],.004,weak,res=12,bev=3)
# Weak point: exposed spinal knot at the existing gameplay coordinate.
tor("WEAKPOINT_Rib_Ring",(0,1.025,.16),.14,.026,bone)
uv("WEAKPOINT_SPINE_CORE",(0,1.03,.16),(.105,.085,.075),weak,segments=64,rings=48,subdiv=1)
uv("WEAKPOINT_Core_Pupil",(0,1.03,.227),(.028,.03,.018),iron,segments=40,rings=28)

# Four articulated digitigrade legs match the existing 4 leg animation indices.
leg_pivots=[]
for idx,(sx,sz) in enumerate([(-1,1),(1,1),(-1,-1),(1,-1)]):
    pivot=bpy.data.objects.new(f"RUNTIME_HOUND_LEG_{idx}",None); col.objects.link(pivot); pivot.parent=root
    pivot.location=(sx*.28,.66,sz*.50); pivot["leg_index"]=idx; pivot["role"]="animatable_hip"
    leg_pivots.append(pivot)
    # upper leg muscles sweep backward on the rear pair
    hip=(0,0,0)
    knee=(sx*.08,-.24,-.05 if sz>0 else -.10)
    ankle=(sx*.04,-.52,.11 if sz>0 else -.06)
    uv(f"LEG_{idx}_Hip_Muscle",hip,(.205,.22,.25),muscle,pivot,segments=64,rings=48,subdiv=1)
    cone(f"LEG_{idx}_Femur",hip,knee,.16,.105,hide,pivot,verts=24)
    uv(f"LEG_{idx}_Knee",knee,(.12,.13,.14),chitin,pivot,segments=48,rings=32,subdiv=1)
    cone(f"LEG_{idx}_Digitigrade_Shin",knee,ankle,.095,.068,bone,pivot,verts=20)
    uv(f"LEG_{idx}_Paw",(ankle[0],ankle[1]-.055,ankle[2]+.08),(.17,.09,.19),hide,pivot,segments=64,rings=40,subdiv=1)
    for claw in range(3):
        cx=ankle[0]+(claw-1)*.095
        uv(f"LEG_{idx}_Toe_{claw}",(cx,ankle[1]-.07,ankle[2]+.19),(.064,.055,.11),muscle,pivot,segments=40,rings=28,subdiv=1)
        cone(f"LEG_{idx}_HookClaw_{claw}",(cx,ankle[1]-.075,ankle[2]+.255),(cx,ankle[1]-.13,ankle[2]+.36),.042,.001,iron,pivot,verts=20)
    # rear dewclaw / spur
    if sz<0:
        cone(f"LEG_{idx}_HockSpur",(sx*.07,-.29,-.08),(sx*.12,-.17,-.23),.065,.002,bone,pivot,verts=18)

# Secondary surface detail: keratin nodules, scar pits and bone fragments.
for i in range(24):
    z=.72-(i%8)*.19
    s=-1 if i%2 else 1
    x=s*(.31+.02*(i%3))
    y=.89+.04*sin(i*1.7)
    uv(f"Keratin_Nodule_{i}",(x,y,z),(.035,.045,.055),iron,segments=24,rings=16,ico=True)
for i in range(12):
    x=(-.32+(i%4)*.21)
    z=.34-(i//4)*.27
    cone(f"RibSplinter_{i}",(x,.39,z),(x*.95,.52,z-.07),.035,.001,bone,verts=12)

# Rig metadata used by Three.js.
for name,loc,role in [
    ("RUNTIME_HOUND_BODY_ANCHOR",(0,.62,0),"body"),
    ("RUNTIME_HOUND_WEAKPOINT_ANCHOR",(0,1.03,.16),"weakpoint"),
]:
    e=bpy.data.objects.new(name,None); col.objects.link(e); e.parent=root; e.location=loc
    e.empty_display_type="SPHERE"; e.empty_display_size=.055; e.hide_render=True; e["role"]=role

# Studio.
studio=mat("STUDIO_Charcoal",(.004,.003,.006),(.025,.018,.024),.9,seed=91)
bpy.ops.mesh.primitive_plane_add(size=12,location=(0,0,-.04)); floor=bpy.context.object; floor.name="STUDIO_FLOOR"; floor.data.materials.append(studio)
bpy.ops.object.camera_add(location=(4.8,-6.8,3.3)); cam=bpy.context.object
cam.rotation_euler=(Vector((0,.72,.18))-cam.location).to_track_quat("-Z","Y").to_euler()
cam.data.type="ORTHO"; cam.data.ortho_scale=3.45; sc.camera=cam
def light(n,pos,power,color,size):
    bpy.ops.object.light_add(type="AREA",location=pos); l=bpy.context.object; l.name=n; l.data.energy=power; l.data.color=color; l.data.shape="DISK"; l.data.size=size
    l.rotation_euler=(Vector((0,.75,.2))-l.location).to_track_quat("-Z","Y").to_euler()
light("Key_Blood_Moon",(3,-3,4),1250,(.78,.26,.25),3.0)
light("Rim_Cold_Blue",(-4,1,2),1550,(.12,.32,.54),2.5)
light("Low_Fire_Fill",(1,4,-2),500,(.55,.12,.08),2.0)
sc.view_settings.view_transform="AgX"
sc.render.filepath=str(PD/"hound_shadow_predator_preview.jpg")

# Join the large torso anatomy into multi-material body geometry; source remains full high-poly.
join_meshes(body_parts,"HOUND_BODY_HIGH_POLY")

# Build a separate optimized runtime export collection. The editable .blend keeps
# the complete sculpt-detail source; only the exported copy receives decimation.
export_col=bpy.data.collections.new("HOUND_RUNTIME_LOD0 | Optimized GLB")
sc.collection.children.link(export_col)
source_objects=list(col.objects)
clone_map={}
for source in source_objects:
    if source.type not in {"MESH","CURVE","EMPTY"}: continue
    clone=source.copy()
    if source.data is not None: clone.data=source.data.copy()
    export_col.objects.link(clone)
    clone_map[source]=clone
for source,clone in clone_map.items():
    world=source.matrix_world.copy()
    if source.parent in clone_map: clone.parent=clone_map[source.parent]
    clone.matrix_world=world

# Convert exported curves to meshes, then batch static geometry by rig parent.
curve_clones=[obj for obj in clone_map.values() if obj.type=="CURVE"]
if curve_clones:
    bpy.ops.object.select_all(action="DESELECT")
    for obj in curve_clones: obj.select_set(True)
    bpy.context.view_layer.objects.active=curve_clones[0]
    bpy.ops.object.convert(target="MESH")

export_root=clone_map[root]
weakpoint_names={"WEAKPOINT_Rib_Ring","WEAKPOINT_SPINE_CORE","WEAKPOINT_Core_Pupil"}
static_meshes=[obj for obj in export_col.objects if obj.type=="MESH" and obj.parent==export_root and obj.name.split(".")[0] not in weakpoint_names]
if len(static_meshes)>1:
    join_meshes(static_meshes,"HOUND_BODY_RUNTIME")
for leg_index in range(4):
    leg_pivot=next((obj for obj in export_col.objects if obj.name.startswith(f"RUNTIME_HOUND_LEG_{leg_index}")),None)
    if leg_pivot:
        leg_meshes=[obj for obj in list(leg_pivot.children) if obj.type=="MESH"]
        if len(leg_meshes)>1: join_meshes(leg_meshes,f"HOUND_LEG_{leg_index}_GEOMETRY")
jaw_pivot=next((obj for obj in export_col.objects if obj.name.startswith("HOUND_JAW_PIVOT")),None)
if jaw_pivot:
    jaw_meshes=[obj for obj in list(jaw_pivot.children) if obj.type=="MESH"]
    if len(jaw_meshes)>1: join_meshes(jaw_meshes,"HOUND_JAW_GEOMETRY")

lod0_triangles_before=0
for obj in list(export_col.objects):
    if obj.type!="MESH": continue
    faces=len(obj.data.polygons)
    lod0_triangles_before += sum(len(poly.vertices)-2 for poly in obj.data.polygons)
    if faces > 25000: ratio=0.12
    elif faces > 10000: ratio=0.18
    elif faces > 5000: ratio=0.28
    elif faces > 2000: ratio=0.65
    else: ratio=1.0
    if ratio < 1.0:
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True); bpy.context.view_layer.objects.active=obj
        dec=obj.modifiers.new("Runtime_LOD0_DetailPreserving_Decimate","DECIMATE")
        dec.decimate_type="COLLAPSE"; dec.ratio=ratio; dec.use_collapse_triangulate=False
        bpy.ops.object.modifier_apply(modifier=dec.name)

lod0_triangles=sum(sum(len(poly.vertices)-2 for poly in obj.data.polygons) for obj in list(export_col.objects) if obj.type=="MESH")
# Export only duplicated runtime objects. Full high-poly editable source remains untouched.
bpy.ops.object.select_all(action="DESELECT")
for obj in list(export_col.objects): obj.select_set(True)
bpy.context.view_layer.objects.active=export_root
bpy.ops.export_scene.gltf(
    filepath=str(MD/"hound_shadow_predator.glb"),export_format="GLB",
    use_selection=True,export_apply=True,export_materials="EXPORT",
    export_cameras=False,export_lights=False,export_image_format="JPEG",export_image_quality=72,
    export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=8,
    export_draco_position_quantization=15,export_draco_normal_quantization=12,
    export_draco_texcoord_quantization=12,export_draco_color_quantization=8,
    export_draco_generic_quantization=12
)
bpy.ops.object.select_all(action="SELECT"); bpy.context.view_layer.objects.active=root
bpy.ops.wm.save_as_mainfile(filepath=str(SD/"hound_shadow_predator.blend"))
print("PREVIEW_RENDER_SKIPPED_AFTER_TEXTURE_COMPRESSION_UPDATE")

# Audit polycount and rig names directly from the generated scene.
meshes=[o for o in col.objects if o.type=="MESH"]
verts=sum(len(o.data.vertices) for o in meshes); faces=sum(len(o.data.polygons) for o in meshes)
manifest={
 "asset_id":"hound_shadow_predator","style":"Hand Painted Grimdark Predatory Realism","format":"GLB",
 "forward":"+Z","target_height":1.25,"target_radius":.9,"mesh_objects":len(meshes),
 "vertices":verts,"faces":faces,"triangles":sum(len(p.vertices)-2 for o in meshes for p in o.data.polygons),
 "albedo_textures":7,"texture_resolution":512,"albedo_format":"JPEG quality 72",
 "geometry_compression":"Draco level 8",
 "runtime_lod0_triangles":lod0_triangles, "runtime_lod0_triangles_before":lod0_triangles_before,
 "source_highpoly_triangles":sum(len(poly.vertices)-2 for obj in col.objects if obj.type=="MESH" for poly in obj.data.polygons),"weakpoint":"WEAKPOINT_SPINE_CORE",
 "runtime_batching":"static anatomy + four leg meshes + jaw mesh; weak point separate",
 "leg_pivots":[f"RUNTIME_HOUND_LEG_{i}" for i in range(4)],"jaw_pivot":"HOUND_JAW_PIVOT",
 "source_blend":"art/blender/source/hound_shadow_predator.blend",
 "preview":"art/previews/hound_shadow_predator_preview.jpg",
 "notes":"High-poly anatomical Hound with scarred hide, deep rib cage, layered chitin plates, swept horns, exposed fangs, saliva, dorsal weak point and four animated digitigrade leg pivots. Preserve current ENEMY_INFO gameplay stats."
}
with open(MD/"hound_shadow_predator.manifest.json","w") as f:json.dump(manifest,f,indent=2)
print("HOUND_ASSET_DONE",json.dumps(manifest))

