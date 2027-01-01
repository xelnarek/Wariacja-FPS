import bpy, math, os, json
from array import array
from pathlib import Path
from mathutils import Vector
from math import sin, cos, pi

ROOT = Path(os.environ.get("WARIACJA_ROOT", Path.cwd()))
MODEL_DIR = ROOT / "src" / "assets" / "models"
SOURCE_DIR = ROOT / "art" / "blender" / "source"
PREVIEW_DIR = ROOT / "art" / "previews"
for folder in (MODEL_DIR, SOURCE_DIR, PREVIEW_DIR): folder.mkdir(parents=True, exist_ok=True)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.render.engine = "BLENDER_EEVEE_NEXT"
scene.render.resolution_x = 1200
scene.render.resolution_y = 1200
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.quality = 90
scene.render.film_transparent = False
scene.world.color = (0.012,0.008,0.014)
collection=bpy.data.collections.new("MEAT_COLOSSUS | Modular Boss Asset")
scene.collection.children.link(collection)
root=bpy.data.objects.new("Brute_MiesistyKolos_ROOT",None)
collection.objects.link(root)
root["asset_id"]="brute_miesisty_kolos"
root["art_direction"]="Hand Painted Dark Fantasy Horror"
root["forward"]="+Z"
root["ground_height"]=0.0
root.rotation_euler.x=pi/2

def link_obj(o,name,mat):
    o.name=name
    for c in list(o.users_collection): c.objects.unlink(o)
    collection.objects.link(o)
    if mat: o.data.materials.append(mat)
    o.parent=root
    return o

def paint_image(name,dark,light,seed,size=512):
    im=bpy.data.images.new(name+"_HandPainted_Albedo",width=size,height=size,alpha=False,float_buffer=False)
    px=array('f',[0.0])*(size*size*4)
    for y in range(size):
        v=y/size
        for x in range(size):
            u=x/size
            broad=.5+.2*sin(u*15+v*5+seed)+.13*sin(v*23-u*4+seed*.8)
            stroke=.5+.5*sin((u*70+sin(v*12+seed)*2.1)*pi)
            grain=sin((x+seed*19)*12.9898+(y+seed*7)*78.233)*43758.5453
            grain=(grain-math.floor(grain))-.5
            value=max(0,min(1,broad+(stroke-.5)*.11+grain*.07))
            off=(y*size+x)*4
            px[off]=dark[0]*(1-value)+light[0]*value
            px[off+1]=dark[1]*(1-value)+light[1]*value
            px[off+2]=dark[2]*(1-value)+light[2]*value
            px[off+3]=1
    im.pixels.foreach_set(px)
    im.pack()
    return im

def material(name,dark,light,rough,metal=0,emission=None,seed=5):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*dark,1); m.use_nodes=True
    nt=m.node_tree; bs=nt.nodes.get("Principled BSDF")
    bs.inputs["Roughness"].default_value=rough
    bs.inputs["Metallic"].default_value=metal
    if emission:
        try:
            bs.inputs["Emission Color"].default_value=(*emission,1)
            bs.inputs["Emission Strength"].default_value=2.0
        except: pass
    im=paint_image(name,dark,light,seed)
    tex=nt.nodes.new("ShaderNodeTexImage")
    tex.name=name+"_Albedo"; tex.label="Hand-painted albedo"; tex.image=im
    tex.location=(-420,240)
    nt.links.new(tex.outputs["Color"],bs.inputs["Base Color"])
    m["hand_painted_albedo"]=im.name
    noise=nt.nodes.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value=7; noise.inputs["Detail"].default_value=4
    bump=nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value=.08; bump.inputs["Distance"].default_value=.025
    nt.links.new(noise.outputs["Fac"],bump.inputs["Height"]); nt.links.new(bump.outputs["Normal"],bs.inputs["Normal"])
    return m

flesh=material("PAINT_Sinew_Bruised_Flesh",(.08,.009,.021),(.52,.095,.105),.74,seed=11)
muscle=material("PAINT_Bulging_Muscle",(.16,.018,.028),(.67,.14,.12),.65,seed=23)
bone=material("PAINT_Old_Bone",(.25,.16,.09),(.84,.68,.46),.48,.06,seed=31)
iron=material("PAINT_Blackened_Iron",(.018,.021,.027),(.26,.22,.20),.31,.78,seed=41)
bronze=material("PAINT_Oxidised_Bronze",(.08,.036,.018),(.54,.30,.12),.39,.7,seed=53)
heartmat=material("WEAKPOINT_Living_Heart",(.23,.012,.02),(.95,.12,.17),.2,0,(.72,.025,.04),67)
dark=material("PAINT_Obsidian_Sockets",(.001,.001,.003),(.035,.012,.018),.18,.16,seed=79)

def uv(name,loc,scale,mat,ico=False,sub=2):
    if ico: bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1,location=loc)
    else: bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,radius=1,location=loc)
    o=link_obj(bpy.context.object,name,mat); o.scale=scale
    bpy.ops.object.shade_smooth()
    return o

def cone(name,a,b,r1,r2,mat,verts=10):
    a=Vector(a); b=Vector(b); d=b-a
    bpy.ops.mesh.primitive_cone_add(vertices=verts,radius1=r1,radius2=r2,depth=d.length,location=(a+b)*.5)
    o=link_obj(bpy.context.object,name,mat); o.rotation_mode="QUATERNION"; o.rotation_quaternion=d.to_track_quat("Z","Y")
    bpy.ops.object.shade_smooth(); return o

def tube(name,pts,r,mat):
    cu=bpy.data.curves.new(name+"_Curve","CURVE"); cu.dimensions="3D"; cu.resolution_u=16; cu.bevel_depth=r; cu.bevel_resolution=4
    sp=cu.splines.new("BEZIER"); sp.bezier_points.add(len(pts)-1)
    for p,co in zip(sp.bezier_points,pts): p.co=co; p.handle_left_type="AUTO"; p.handle_right_type="AUTO"
    o=bpy.data.objects.new(name,cu); collection.objects.link(o); cu.materials.append(mat); o.parent=root
    return o

def torus(name,loc,major,minor,mat,rotation=(pi/2,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=major,minor_radius=minor,major_segments=32,minor_segments=10,location=loc,rotation=rotation)
    o=link_obj(bpy.context.object,name,mat); bpy.ops.object.shade_smooth(); return o

# Heavy, asymmetric torso. The exposed heart is intentionally on the +Z front plane.
torso=uv("BODY_Main_AbdominalMass",(0,1.58,0),(.98,1.15,.82),flesh,True,3)
torso["body_component"]="main"
uv("BODY_Chest_Mass_Left",(-.45,2.1,.03),(.67,.68,.68),muscle,True,3)
uv("BODY_Chest_Mass_Right",(.50,2.03,.12),(.72,.79,.62),flesh,True,3)
uv("BODY_Pelvis",(0,.72,-.03),(.74,.58,.68),muscle,True,2)

# Layered muscle bundles / sinew on the chest and abdomen.
for side in (-1,1):
    for j in range(3):
        x=side*(.29+j*.12)
        y=1.98-j*.34
        z=.57-.04*j
        uv(f"Muscle_Bundle_{side}_{j}",(x,y,z),(.23,.34,.15),muscle,True,2)
    tube(f"Rib_Sinew_{side}",[(side*.74,2.48,.12),(side*.84,1.86,.52),(side*.60,1.24,.64)],.075,bone)
    # asymmetrical shoulder and bone spurs
    uv(f"Shoulder_Muscle_{side}",(side*.86,2.48,0),(.56,.46,.56),muscle,True,2)
    for k in range(3):
        cone(f"Shoulder_Spur_{side}_{k}",(side*(.92+k*.1),2.65-k*.18,.12),(side*(1.28+k*.12),3.12-k*.12,.3),.12,.006,bone,8)

# Skull fused into the upper chest; no ordinary human face.
uv("HEAD_Cracked_Skull",(0,2.94,.26),(.42,.51,.43),bone,True,3)
uv("HEAD_Brow_Carapace",(0,3.18,.43),(.49,.19,.32),iron,True,2)
for side in (-1,1):
    uv(f"HEAD_EyeSocket_{side}",(side*.19,2.99,.60),(.14,.16,.08),dark,True,2)
    uv(f"HEAD_GlowEye_{side}",(side*.19,3.0,.675),(.075,.085,.045),heartmat)
    cone(f"HEAD_JawFang_{side}",(side*.15,2.72,.54),(side*.20,2.49,.78),.115,.005,bone,8)
# Jaw and tusk ridge
tube("HEAD_LowerJaw",[(-.30,2.67,.43),(0,2.53,.76),(.3,2.67,.43)],.10,bone)

# Iron pauldron on the left shoulder only, with rivets and broken edges.
uv("ARMOR_Left_Pauldron",(-.92,2.54,.05),(.69,.46,.62),iron,True,3)
for i in range(9):
    a=i*2*pi/9
    uv(f"ARMOR_Pauldron_Rivet_{i}",(-.92+cos(a)*.55,2.54+sin(a)*.31,.48),(.055,.055,.06),bronze,True,1)
for i in range(4):
    cone(f"ARMOR_Pauldron_Spike_{i}",(-1.18+i*.18,2.83,.1),(-1.32+i*.22,3.19+(i%2)*.12,.25),.11,.005,bone,7)

# Exposed heart is large, front-facing and clearly readable as the weak point.
torus("WEAKPOINT_Heart_Rib_Ring",(.12,1.82,.82),.43,.075,bone)
heart=uv("WEAKPOINT_HEART",(.12,1.82,.92),(.34,.43,.20),heartmat,True,3)
heart.rotation_euler[2]=-.12
uv("Heart_Aortic_Node",(.12,2.19,.93),(.12,.21,.10),muscle)
for side in (-1,1):
    tube(f"Heart_Vein_{side}",[(.12,2.12,.87),(side*.24,2.34,.66),(side*.36,2.56,.42)],.05,muscle)

# Left arm: thick, exposed muscle with an iron cuff.
tube("ARM_Left_Biceps",[(-.83,2.28,0),(-1.12,1.9,.12),(-1.18,1.31,.30)],.23,muscle)
uv("ARM_Left_Elbow",(-1.18,1.35,.30),(.29,.30,.28),bone,True,2)
tube("ARM_Left_Forearm",[(-1.18,1.34,.30),(-1.12,.93,.58),(-.98,.61,.72)],.19,flesh)
torus("ARM_Left_Cuff",(-1.14,1.04,.45),.23,.055,iron,rotation=(0,0,0))
for i in range(3):
    cone(f"ARM_Left_Knuckle_{i}",(-1.08+i*.1,.66,.68),(-1.11+i*.1,.44,.82),.055,.005,bone,7)

# Right arm has a dedicated pivot group; its local rotation is driven by the existing game attack code.
club=bpy.data.objects.new("CLUB_ARM_RIG",None)
collection.objects.link(club); club.parent=root
club.location=(1.03,2.12,.12)
def parent_to_club(o):
    world=o.matrix_world.copy()
    o.parent=club
    o.matrix_parent_inverse=club.matrix_world.inverted()
    o.matrix_world=world
    return o
def club_uv(name,loc,scale,mat,ico=False):
    o=uv(name,loc,scale,mat,ico,2); return parent_to_club(o)
def club_cone(name,a,b,r1,r2,mat):
    o=cone(name,a,b,r1,r2,mat,9); return parent_to_club(o)
# Shoulder-to-wrist flesh
arm=uv("CLUB_Arm_Sinew",(1.30,1.75,.12),(.38,.72,.36),flesh,True,2); parent_to_club(arm)
cuff=torus("CLUB_Wrist_Cuff",(1.32,1.18,.25),.33,.075,bronze); parent_to_club(cuff)
# Heavy mace head at the lower end
mace=uv("CLUB_Head_IronMass",(1.37,.78,.28),(.55,.53,.53),iron,True,3); parent_to_club(mace)
for i in range(8):
    a=i*2*pi/8
    start=(1.37+cos(a)*.43,.78+sin(a)*.43,.28)
    end=(1.37+cos(a)*.82, .78+sin(a)*.82, .28+sin(a*2)*.15)
    club_cone(f"CLUB_Spike_{i}",start,end,.14,.004,bone)

# Chest bones and scattered embedded studs
for i in range(7):
    x=-.48+i*.16
    uv(f"RibStud_{i}",(x,1.50,.70),(.055,.045,.045),bone,True,1)

# Separate runtime collision anchors (not used as mesh colliders; metadata only)
for name,loc,kind in [
    ("RUNTIME_BRUTE_CHEST_ANCHOR",(0,1.75,0),"body"),
    ("RUNTIME_BRUTE_HEART_ANCHOR",(.12,1.82,.92),"weakpoint"),
    ("RUNTIME_BRUTE_CLUB_PIVOT",(1.03,2.12,.12),"animation")
]:
    e=bpy.data.objects.new(name,None); collection.objects.link(e); e.parent=root; e.location=loc
    e.empty_display_type="SPHERE"; e.empty_display_size=.07; e.hide_render=True; e["role"]=kind

# Studio material / floor and lighting are excluded from export.
studio=material("STUDIO_Charcoal",(0.008,.006,.012),(.035,.025,.04),.9,seed=101)
bpy.ops.mesh.primitive_plane_add(size=24,location=(0,0,-.045))
floor=bpy.context.object; floor.name="STUDIO_FLOOR"; floor.data.materials.append(studio)
bpy.ops.object.camera_add(location=(6.1,-8.8,4.4))
cam=bpy.context.object
target=Vector((0,1.65,0))-cam.location
cam.rotation_euler=target.to_track_quat("-Z","Y").to_euler()
cam.data.type="ORTHO"; cam.data.ortho_scale=6.9; scene.camera=cam

def area(name,loc,energy,color,size):
    bpy.ops.object.light_add(type="AREA",location=loc)
    l=bpy.context.object; l.name=name; l.data.energy=energy; l.data.color=color; l.data.shape="DISK"; l.data.size=size
    l.rotation_euler=(Vector((0,1.6,0))-l.location).to_track_quat("-Z","Y").to_euler()
area("Key_Warm_Bone",(4,-4,7),1500,(1,.72,.49),5)
area("Rim_Cold_Teal",(-5,3,3),1600,(.2,.56,.58),4)
area("Fill_Crimson",(2,5,-4),850,(.65,.08,.12),3)
scene.view_settings.view_transform="AgX"
scene.render.filepath=str(PREVIEW_DIR/"brute_miesisty_kolos_preview.jpg")

# Export the game-only collection as Draco GLB.
bpy.ops.object.select_all(action="DESELECT")
export_objs=[o for o in collection.objects if o.type in {"MESH","CURVE","EMPTY"}]
export_objs += [root,club]
for o in export_objs: o.select_set(True)
bpy.context.view_layer.objects.active=root
bpy.ops.export_scene.gltf(
    filepath=str(MODEL_DIR/"brute_miesisty_kolos.glb"),export_format="GLB",
    use_selection=True,export_apply=True,export_materials="EXPORT",
    export_cameras=False,export_lights=False,export_image_format="JPEG",export_image_quality=75,
    export_draco_mesh_compression_enable=True,export_draco_mesh_compression_level=6,
    export_draco_position_quantization=14,export_draco_normal_quantization=10,
    export_draco_texcoord_quantization=12,export_draco_color_quantization=8,
    export_draco_generic_quantization=12
)
bpy.ops.object.select_all(action="SELECT"); bpy.context.view_layer.objects.active=root
bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE_DIR/"brute_miesisty_kolos.blend"))
bpy.ops.render.render(write_still=True)
manifest={
 "asset_id":"brute_miesisty_kolos","style":"Hand Painted Dark Fantasy Horror","format":"GLB",
 "forward":"+Z","ground_height":0,"runtime_pivots":["CLUB_ARM_RIG","RUNTIME_BRUTE_HEART_ANCHOR"],
 "weakpoint":"WEAKPOINT_HEART","albedo_textures":6,"texture_resolution":512,
 "albedo_format":"JPEG quality 75","geometry_compression":"Draco level 6",
 "source_blend":"art/blender/source/brute_miesisty_kolos.blend",
 "preview":"art/previews/brute_miesisty_kolos_preview.jpg",
 "notes":"Runtime boss archetype adapter must bind the heart weakpoint and club pivot while retaining current 1.3 group scale and telegraph behavior."
}
with open(MODEL_DIR/"brute_miesisty_kolos.manifest.json","w") as f: json.dump(manifest,f,indent=2)
print("BRUTE_ASSET_DONE",json.dumps(manifest))

