import bpy, math, os, json
from pathlib import Path
from mathutils import Vector
from math import sin, cos, pi

ROOT = Path(os.environ.get("WARIACJA_ROOT", Path.cwd()))
MODEL_DIR = ROOT / "src" / "assets" / "models"
SOURCE_DIR = ROOT / "art" / "blender" / "source"
PREVIEW_DIR = ROOT / "art" / "previews"
for folder in (MODEL_DIR, SOURCE_DIR, PREVIEW_DIR): folder.mkdir(parents=True, exist_ok=True)
OUT = str(MODEL_DIR)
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
collection = bpy.data.collections.new("OSSUARIUM_CENTIPEDE | Modular Asset")
scene.collection.children.link(collection)
root = bpy.data.objects.new("Centipede_Ossuarium_ROOT", None)
collection.objects.link(root)
root["asset_id"] = "centipede_ossuarium"
root["art_direction"] = "Hand Painted Dark Fantasy Horror"
root["forward"] = "+Z"
root["ground_height"] = 0.0
# Source meshes use Y-up coordinates; rotate the root so Blender uses Z-up.
root.rotation_euler.x = math.pi / 2

def link_obj(o, name, material):
    o.name = name
    for c in list(o.users_collection): c.objects.unlink(o)
    collection.objects.link(o)
    if material: o.data.materials.append(material)
    o.parent = root
    return o

def material(name, dark, light, rough, metallic=0, emission=None, scale=6):
    m=bpy.data.materials.new(name); m.diffuse_color=(*dark,1); m.use_nodes=True
    nt=m.node_tree; bs=nt.nodes.get("Principled BSDF")
    bs.inputs["Roughness"].default_value=rough; bs.inputs["Metallic"].default_value=metallic
    if emission:
        try: bs.inputs["Emission Color"].default_value=(*emission,1); bs.inputs["Emission Strength"].default_value=1.8
        except: pass
    noise=nt.nodes.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value=scale; noise.inputs["Detail"].default_value=5
    ramp=nt.nodes.new("ShaderNodeValToRGB"); ramp.color_ramp.elements[0].color=(*dark,1); ramp.color_ramp.elements[1].color=(*light,1)
    nt.links.new(noise.outputs["Fac"],ramp.inputs["Fac"]); nt.links.new(ramp.outputs["Color"],bs.inputs["Base Color"])
    bump=nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value=.16; bump.inputs["Distance"].default_value=.035
    nt.links.new(noise.outputs["Fac"],bump.inputs["Height"]); nt.links.new(bump.outputs["Normal"],bs.inputs["Normal"])
    return m

chitin=material("PAINT_Chitin_Ash_Oil",(0.018,.012,.02),(.18,.09,.11),.32,.28,scale=7)
flesh=material("PAINT_Bruised_Flesh",(.08,.008,.02),(.42,.055,.075),.72,scale=9)
bone=material("PAINT_Old_Bone",(.22,.14,.08),(.82,.66,.45),.48,.06,scale=10)
bronze=material("PAINT_Corroded_Bronze",(.075,.035,.02),(.48,.25,.095),.38,.72,scale=5)
eye=material("WEAKPOINT_Amber_Living_Eye",(.28,.025,.002),(1,.42,.025),.2,0,(1,.15,.008),6)
black=material("PUPIL_Obsidian",(.001,.001,.002),(.025,.008,.016),.12,.2)

def uv(name, loc, scale, mat, ico=False):
    if ico: bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=loc)
    else: bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,radius=1,location=loc)
    o=link_obj(bpy.context.object,name,mat); o.scale=scale; bpy.ops.object.shade_smooth()
    return o

def cone(name,a,b,r1,r2,mat,verts=10):
    a=Vector(a); b=Vector(b); d=b-a
    bpy.ops.mesh.primitive_cone_add(vertices=verts,radius1=r1,radius2=r2,depth=d.length,location=(a+b)*.5)
    o=link_obj(bpy.context.object,name,mat); o.rotation_mode="QUATERNION"; o.rotation_quaternion=d.to_track_quat("Z","Y")
    bpy.ops.object.shade_smooth(); return o

def tube(name,pts,r,mat):
    cu=bpy.data.curves.new(name+"_Curve","CURVE"); cu.dimensions="3D"; cu.resolution_u=16; cu.bevel_depth=r; cu.bevel_resolution=3
    sp=cu.splines.new("BEZIER"); sp.bezier_points.add(len(pts)-1)
    for p,co in zip(sp.bezier_points,pts): p.co=co; p.handle_left_type="AUTO"; p.handle_right_type="AUTO"
    o=bpy.data.objects.new(name,cu); collection.objects.link(o); cu.materials.append(mat); o.parent=root
    return o

def torus(name,loc,major,minor,mat):
    bpy.ops.mesh.primitive_torus_add(major_radius=major,minor_radius=minor,major_segments=24,minor_segments=8,location=loc,rotation=(pi/2,0,0))
    o=link_obj(bpy.context.object,name,mat); bpy.ops.object.shade_smooth(); return o

# Skull-like head, local forward +Z (matches the game group.lookAt convention)
uv("Head_Skull",(0,.72,.05),(.72,.48,.82),chitin)
uv("Head_Forehead_BonePlate",(0,1.02,-.23),(.62,.26,.48),bone)
for s in (-1,1):
    uv("Head_Cheek_%s"%s,(s*.53,.58,-.1),(.24,.26,.42),bronze)
    cone("Head_TempleHorn_%s"%s,(s*.43,.96,.25),(s*.76,1.48,.72),.2,.018,bone)
    tube("Head_Antenna_%s"%s,[(s*.27,1.06,.2),(s*.42,1.44,.45),(s*.35,1.65,.78)],.055,chitin)
    tube("Head_Mandible_%s"%s,[(s*.28,.38,.38),(s*.52,.18,.72),(s*.30,.1,.98)],.105,bone)
    cone("Head_Fang_%s"%s,(s*.3,.1,.96),(s*.26,.32,1.25),.09,.005,bone)
uv("WEAKPOINT_EYE",(0,.88,.70),(.28,.25,.17),eye)
uv("Weakpoint_Pupil",(0,.89,.845),(.055,.13,.032),black)

# Twenty separate, named, articulated shell sections
COUNT=9
for i in range(COUNT):
    t=i/(COUNT-1); z=-.78-i*.68; x=.12*sin(i*.46)*(.45+t); y=.44-.03*sin(i*.55); taper=1-.30*t
    uv("Segment_%02d_FleshCore"%i,(x,y,z),(.44*taper,.32*taper,.42),flesh)
    shell=uv("Segment_%02d_DorsalShell"%i,(x,y+.19,z-.045),(.52*taper,.41*taper,.50),chitin,True)
    shell.rotation_euler[1]=.04*sin(i*.8)
    uv("Segment_%02d_Ridge"%i,(x,y+.47*taper,z-.06),(.12*taper,.10*taper,.29),bone,True)
    torus("Segment_%02d_ArmourSeam"%i,(x,y,z+.17),.32*taper,.035,bronze)
    for s in (-1,1):
        uv("Segment_%02d_Flank_%s"%(i,s),(x+s*.31*taper,y+.02,z),(.18*taper,.20*taper,.27),bronze,True)
        hip=(x+s*.35*taper,y-.04,z); knee=(x+s*.72*taper,y-.25,z-.12); ankle=(x+s*(.79+.06*sin(i))*taper,.12,z-.25)
        uv("Segment_%02d_LegJoint_%s"%(i,s),hip,(.105*taper,.11*taper,.12),bone)
        cone("Segment_%02d_Femur_%s"%(i,s),hip,knee,.095*taper,.065*taper,chitin,8)
        uv("Segment_%02d_Knee_%s"%(i,s),knee,(.075*taper,.075*taper,.085),bronze,True)
        cone("Segment_%02d_Tibia_%s"%(i,s),knee,ankle,.062*taper,.035*taper,bone,7)
        end=(ankle[0]+s*.07,.055,ankle[2]-.18)
        cone("Segment_%02d_Claw_%s"%(i,s),ankle,end,.042*taper,.002,bone,7)
    if i%2==0:
        cone("Segment_%02d_DorsalSpine"%i,(x,y+.48*taper,z),(x+.03*sin(i),y+.82*taper,z-.11),.11*taper,.005,bone,8)
tail=-.78-COUNT*.68
for s in (-1,1):
    tube("Tail_Pincer_%s"%s,[(0,.45,tail),(s*.22,.34,tail-.28),(s*.36,.15,tail-.48)],.09,bone)
    cone("Tail_PincerTip_%s"%s,(s*.36,.15,tail-.48),(s*.19,.06,tail-.70),.07,.001,bone)
uv("Tail_Terminal_Abdomen",(0,.34,tail-.18),(.28,.24,.44),chitin)

# Runtime anchors: preserve all dynamic segment regions as separate named points
for i in range(COUNT):
    z=-.78-i*.68; x=.12*sin(i*.46)*(.45+i/(COUNT-1)*.55)
    m=bpy.data.objects.new("RUNTIME_SEGMENT_ANCHOR_%02d"%i,None); collection.objects.link(m); m.parent=root
    m.location=(x,.44,z); m.empty_display_type="SPHERE"; m.empty_display_size=.06; m.hide_render=True
    m["segment_index"]=i; m["hit_region"]="shell"

# Non-exported studio floor and lights
floor_mat=material("STUDIO_Charcoal",(.008,.006,.012),(.035,.025,.04),.9)
bpy.ops.mesh.primitive_plane_add(size=40,location=(0,0,0))
floor=bpy.context.object; floor.name="STUDIO_FLOOR"; floor.data.materials.append(floor_mat)

bpy.ops.object.camera_add(location=(7.8,-1.8,4.0))
cam=bpy.context.object; direction=Vector((0,0,-4.4))-cam.location; cam.rotation_euler=direction.to_track_quat("-Z","Y").to_euler()
cam.data.type="ORTHO"; cam.data.ortho_scale=15.8; scene.camera=cam

def area(name,loc,energy,color,size):
    bpy.ops.object.light_add(type="AREA",location=loc); l=bpy.context.object; l.name=name; l.data.energy=energy; l.data.color=color; l.data.shape="DISK"; l.data.size=size
    l.rotation_euler=(Vector((0,3.3,.55))-l.location).to_track_quat("-Z","Y").to_euler()
area("Key_Warm_Bone",(3,-1.0,6.0),1700,(1,.72,.48),7)
area("Rim_Cold_Teal",(-5,6,3),2100,(.22,.58,.62),6)
area("Fill_Crimson",(1,8,2),900,(.62,.1,.12),5)
scene.view_settings.view_transform="AgX"
scene.render.filepath=str(PREVIEW_DIR / "centipede_ossuarium_preview.jpg")

# Consolidate each articulated section into one multi-material mesh.
# This preserves its pivot while reducing the number of draw calls dramatically.
for i in range(COUNT):
    prefix = "Segment_%02d_" % i
    pieces = [o for o in collection.objects if o.type == "MESH" and o.name.startswith(prefix)]
    anchor = bpy.data.objects.get("RUNTIME_SEGMENT_ANCHOR_%02d" % i)
    if pieces and anchor:
        bpy.ops.object.select_all(action="DESELECT")
        for obj in pieces: obj.select_set(True)
        bpy.context.view_layer.objects.active = pieces[0]
        bpy.ops.object.join()
        combined = bpy.context.view_layer.objects.active
        combined.name = "SEGMENT_%02d_RUNTIME_MESH" % i
        bpy.context.scene.cursor.location = anchor.matrix_world.translation
        bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
        world_matrix = combined.matrix_world.copy()
        combined.parent = anchor
        combined.matrix_parent_inverse = anchor.matrix_world.inverted()
        combined.matrix_world = world_matrix

# Export only the modular game model. Studio elements remain in .blend only.
bpy.ops.object.select_all(action="DESELECT")
export_objs=[o for o in collection.objects if o.type in {"MESH","CURVE","EMPTY"}]
for o in export_objs: o.select_set(True)
bpy.context.view_layer.objects.active=root
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,"centipede_ossuarium.glb"),export_format="GLB",use_selection=True,export_apply=True,export_materials="EXPORT",export_cameras=False,export_lights=False,
    export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6,
    export_draco_position_quantization=14,
    export_draco_normal_quantization=10,
    export_draco_texcoord_quantization=12,
    export_draco_color_quantization=8,
    export_draco_generic_quantization=12)
bpy.ops.object.select_all(action="SELECT"); bpy.context.view_layer.objects.active=root
bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE_DIR / "centipede_ossuarium.blend"))
bpy.ops.render.render(write_still=True)
manifest={"asset_id":"centipede_ossuarium","style":"Hand Painted Dark Fantasy Horror","format":"GLB","forward":"+Z","ground_height":0,"modular_segments":COUNT,"separate_parts":True,"runtime_anchors":COUNT,"weakpoint":"WEAKPOINT_EYE","source_blend":"art/blender/source/centipede_ossuarium.blend","preview":"art/previews/centipede_ossuarium_preview.jpg","notes":"Blender modular model; nine runtime pivots are driven by the existing checkpointed spine adapter. Draco-compressed GLB uses the locally vendored Three.js r176 decoder."}
with open(os.path.join(OUT,"centipede_ossuarium.manifest.json"),"w") as f: json.dump(manifest,f,indent=2)
print("ASSET_DONE",json.dumps(manifest))

