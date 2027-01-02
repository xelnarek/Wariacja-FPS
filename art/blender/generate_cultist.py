import bpy, math, os, json
from array import array
from pathlib import Path
import sys
from mathutils import Vector
from math import sin, cos, pi

ROOT = Path(os.environ.get("WARIACJA_ROOT", Path.cwd()))
MODEL_DIR = ROOT / "src/assets/models"
SOURCE_DIR = ROOT / "art/blender/source"
PREVIEW_DIR = ROOT / "art/previews"
# Debian Blender builds can use the runner's distro Python packages (notably
# numpy required by the bundled glTF exporter).
SYSTEM_PYTHON_PACKAGES = Path("/usr/lib/python3/dist-packages")
if SYSTEM_PYTHON_PACKAGES.is_dir() and str(SYSTEM_PYTHON_PACKAGES) not in sys.path:
    sys.path.append(str(SYSTEM_PYTHON_PACKAGES))

for folder in (MODEL_DIR, SOURCE_DIR, PREVIEW_DIR):
    folder.mkdir(parents=True, exist_ok=True)

# Fully deterministic Blender source. The root is Y-up in model space; the
# 90-degree root conversion matches the other authored enemy assets.
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
available_engines = scene.render.bl_rna.properties["engine"].enum_items.keys()
scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in available_engines else "BLENDER_EEVEE"
scene.render.resolution_x = 960
scene.render.resolution_y = 960
scene.render.resolution_percentage = 100
scene.world.color = (0.004, 0.003, 0.006)
scene.view_settings.view_transform = "AgX"

collection = bpy.data.collections.new("CULTIST | Ossuary Apostate")
scene.collection.children.link(collection)
root = bpy.data.objects.new("Cultist_OssuaryAdept_ROOT", None)
collection.objects.link(root)
root["asset_id"] = "cultist_ossuary_adept"
root["art_direction"] = "Hand-painted eldritch ossuary horror"
root["forward"] = "+Z"
root["target_height_m"] = 2.45
root["combat_visual_only"] = True

def link_object(obj, parent=root):
    for old in list(obj.users_collection):
        old.objects.unlink(obj)
    collection.objects.link(obj)
    if parent:
        obj.parent = parent
        obj.matrix_parent_inverse = parent.matrix_world.inverted()
    return obj

def parent_keep_world(obj, parent):
    world = obj.matrix_world.copy()
    obj.parent = parent
    obj.matrix_parent_inverse = parent.matrix_world.inverted()
    obj.matrix_world = world
    return obj

def painted_image(name, dark, light, seed, size=512):
    image = bpy.data.images.new(name + "_Albedo", width=size, height=size,
                                alpha=False, float_buffer=False)
    pixels = array("f", [0.0]) * (size * size * 4)
    for y in range(size):
        v = y / size
        for x in range(size):
            u = x / size
            broad = .50 + .18*sin(u*13.0 + seed) + .13*sin(v*21.0-u*4.2+seed*.7)
            brush = .5 + .5*sin((u*67.0 + sin(v*9.0+seed)*1.8)*pi)
            grain = sin((x+seed*17)*12.9898 + (y+seed*29)*78.233)*43758.5453
            grain -= math.floor(grain)
            scratches = max(0.0, sin((u*43.0 + sin(v*15.0+seed)*1.4)*pi))**18
            value = max(0.0, min(1.0, broad + (brush-.5)*.11 + (grain-.5)*.055 - scratches*.10))
            idx = (y*size+x)*4
            pixels[idx] = dark[0]*(1-value) + light[0]*value
            pixels[idx+1] = dark[1]*(1-value) + light[1]*value
            pixels[idx+2] = dark[2]*(1-value) + light[2]*value
            pixels[idx+3] = 1.0
    image.pixels.foreach_set(pixels)
    image.pack()
    return image

def make_material(name, dark, light, roughness, metallic=0.0, emission=None, seed=3):
    material = bpy.data.materials.new(name)
    material.diffuse_color = (*dark, 1)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metallic
    image = painted_image(name, dark, light, seed)
    tex = nodes.new("ShaderNodeTexImage")
    tex.name = name + "_Painted_Albedo"
    tex.label = "Packed hand-painted albedo"
    tex.image = image
    tex.location = (-520, 220)
    links.new(tex.outputs["Color"], shader.inputs["Base Color"])
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 17.0
    noise.inputs["Detail"].default_value = 4.0
    noise.inputs["Roughness"].default_value = .78
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = .12
    bump.inputs["Distance"].default_value = .018
    links.new(noise.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    if emission:
        socket = shader.inputs.get("Emission Color") or shader.inputs.get("Emission")
        if socket:
            socket.default_value = (*emission, 1)
        strength = shader.inputs.get("Emission Strength")
        if strength:
            strength.default_value = 2.4
    material["hand_painted_albedo"] = image.name
    return material

flesh = make_material("Cultist_Flesh_Wet_Burgundy", (.025,.004,.009), (.34,.065,.075), .63, .01, seed=13)
robe = make_material("Cultist_Robe_Charcoal_Wine", (.009,.006,.012), (.16,.045,.058), .88, .02, seed=27)
bone = make_material("Cultist_Ossuary_Aged_Ivory", (.12,.075,.038), (.72,.53,.31), .54, .08, seed=39)
iron = make_material("Cultist_Blackened_Iron", (.008,.012,.018), (.28,.29,.30), .31, .82, seed=51)
bronze = make_material("Cultist_Ritual_Bronze", (.045,.014,.006), (.52,.24,.075), .39, .78, seed=63)
core_mat = make_material("WEAKPOINT_Cultist_Living_Crux", (.10,.003,.006), (.72,.025,.018), .28, .02, (.42,.006,.003), 75)
socket = make_material("Cultist_Deep_Eye_Socket", (.001,.001,.002), (.018,.004,.009), .3, .12, seed=87)

def smooth(obj):
    if obj.type == "MESH":
        for face in obj.data.polygons:
            face.use_smooth = True
    return obj

def sphere(name, location, scale, material, segments=48, rings=32, parent=root, deform=0.0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=1, location=location)
    obj = link_object(bpy.context.object, parent)
    obj.name = name
    obj.scale = scale
    if deform:
        for vertex in obj.data.vertices:
            p = vertex.co
            p += vertex.normal * (sin(p.x*17+p.y*5)*sin(p.z*13-p.x*4)*deform)
    obj.data.materials.append(material)
    return smooth(obj)

def cone_between(name, start, end, radius1, radius2, material, parent=root, vertices=18):
    a, b = Vector(start), Vector(end)
    direction = b-a
    bpy.ops.mesh.primitive_cone_add(vertices=vertices, radius1=radius1, radius2=radius2,
                                    depth=direction.length, location=(a+b)*.5)
    obj = link_object(bpy.context.object, parent)
    obj.name = name
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = direction.to_track_quat("Z", "Y")
    obj.data.materials.append(material)
    return smooth(obj)

def cylinder(name, location, radius1, radius2, depth, material, parent=root, vertices=24, rotation=None):
    bpy.ops.mesh.primitive_cone_add(vertices=vertices, radius1=radius1, radius2=radius2,
                                    depth=depth, location=location)
    obj = link_object(bpy.context.object, parent)
    obj.name = name
    if rotation:
        obj.rotation_euler = rotation
    obj.data.materials.append(material)
    return smooth(obj)

def torus(name, location, major, minor, material, parent=root, rotation=None, major_segments=40):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor,
        major_segments=major_segments, minor_segments=10, location=location)
    obj = link_object(bpy.context.object, parent)
    obj.name = name
    if rotation:
        obj.rotation_euler = rotation
    obj.data.materials.append(material)
    return smooth(obj)

def tube(name, points, radius, material, parent=root, bevel=5):
    curve = bpy.data.curves.new(name + "_Curve", "CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 18
    curve.bevel_depth = radius
    curve.bevel_resolution = bevel
    spline = curve.splines.new("BEZIER")
    spline.bezier_points.add(len(points)-1)
    for point, co in zip(spline.bezier_points, points):
        point.co = co
        point.handle_left_type = "AUTO"
        point.handle_right_type = "AUTO"
    obj = bpy.data.objects.new(name, curve)
    collection.objects.link(obj)
    obj.parent = parent
    curve.materials.append(material)
    return obj

def mesh_object(name, vertices, faces, material, parent=root):
    data = bpy.data.meshes.new(name + "_Mesh")
    data.from_pydata(vertices, [], faces)
    data.materials.append(material)
    data.update()
    obj = bpy.data.objects.new(name, data)
    collection.objects.link(obj)
    obj.parent = parent
    return smooth(obj)

def create_robe():
    # One continuous, folded shell with an uneven shredded hem and a subtle
    # asymmetrical forward split; shell thickness is baked before export.
    vertices, faces = [], []
    rings, sides = 26, 64
    for j in range(rings+1):
        t = j/rings
        y = .12 + t*1.37
        radius = .78 - .40*t + .035*sin(t*pi*3)
        for i in range(sides):
            a = i/sides*2*pi
            fold = 1 + .075*sin(a*8+t*4) + .026*sin(a*17-t*7)
            hem = (1-t)**5 * (.12*abs(sin(a*5+.7)) + .05*sin(a*11))
            split = .13*max(0.0, sin(a))**10*(1-t)**2
            r = radius*fold + hem
            x = r*cos(a)
            z = r*sin(a)*.70 + .035*sin(a*3+t*4)
            if sin(a) > .75:
                z += split
            vertices.append((x,y-hem*.18,z))
    for j in range(rings):
        for i in range(sides):
            a=j*sides+i
            b=j*sides+(i+1)%sides
            c=(j+1)*sides+(i+1)%sides
            d=(j+1)*sides+i
            faces.append((a,b,c,d))
    obj = mesh_object("CULTIST_Tattered_Ritual_Robe", vertices, faces, robe)
    solid = obj.modifiers.new("Cloth_Thickness", "SOLIDIFY")
    solid.thickness = .035
    solid.offset = 0
    bevel = obj.modifiers.new("Worn_Cloth_Edges", "BEVEL")
    bevel.width = .012
    bevel.segments = 2
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=solid.name)
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    return obj

create_robe()

# Hunched anatomy visible through the torn robe.
sphere("TORSO_Lean_Abdominal_Core", (0,1.12,-.005), (.34,.52,.31), flesh, 64,44,root,.018)
sphere("TORSO_Exposed_Rib_Mass", (0,1.43,.035), (.49,.43,.37), flesh, 64,44,root,.022)
sphere("TORSO_Left_Pectoral", (-.24,1.51,.25), (.31,.28,.22), flesh, 48,32,root,.018)
sphere("TORSO_Right_Pectoral", (.26,1.48,.24), (.33,.29,.23), flesh, 48,32,root,.018)
sphere("TORSO_Hunched_Trapezius", (0,1.76,-.07), (.42,.25,.32), robe, 48,32,root,.015)
sphere("TORSO_Pelvis", (0,.72,-.025), (.37,.28,.31), flesh, 48,32,root,.012)

# Skeletal lower limbs terminate in long forward hooks visible below the torn
# robe. These are part of the authored silhouette, not new collision parts.
for side in (-1,1):
    sphere("LEG_Knee_Ossicle_%s"%side,(side*.23,.55,.13),(.13,.14,.14),flesh,32,22,root,.012)
    cone_between("LEG_Tibia_Bone_%s"%side,(side*.23,.52,.10),(side*.24,.24,.18),.072,.048,bone,vertices=18)
    tube("LEG_Fibula_Tendon_%s"%side,[
        (side*.30,.49,.11),(side*.31,.36,.19),(side*.30,.23,.22)
    ],.025,flesh,bevel=4)
    sphere("LEG_Ankle_Iron_Cuff_%s"%side,(side*.24,.19,.24),(.105,.11,.12),iron,28,18)
    sphere("FOOT_Keratin_Pad_%s"%side,(side*.24,.105,.39),(.15,.075,.22),bone,32,20,root,.012)
    for toe in range(3):
        spread=(toe-1)*.075
        fx=side*.24+spread
        sphere("FOOT_Toe_Knuckle_%s_%d"%(side,toe),(fx,.095,.48+(.025 if toe==1 else 0)),(.043,.047,.09),iron,20,14)
        cone_between("FOOT_Hooked_Talon_%s_%d"%(side,toe),
            (fx,.085,.51),(fx+spread*.18,.035,.68-(abs(toe-1)*.06)),.038,.001,bone,vertices=12)
    cone_between("FOOT_Outer_Spur_%s"%side,(side*.33,.15,.29),(side*.48,.18,.39),.045,.001,iron,vertices=12)
sphere("NECK_Twisted_Tendon", (0,1.79,.16), (.20,.29,.21), flesh, 40,28,root,.012)

# Rib cage: five asymmetric bone arcs sit over the flesh and converge toward
# the existing eye/weakpoint zone without changing its location.
for row in range(5):
    y = 1.49-row*.115
    width = .30-row*.018
    for side in (-1,1):
        tube("RIB_%02d_%s"%(row,"L" if side<0 else "R"), [
            (0,y+.045,.31), (side*width*.55,y+.02,.43),
            (side*width,y-.055,.35), (side*width*.84,y-.115,.23)
        ], .027 if row%2 else .034, bone, bevel=4)
for i in range(7):
    y=.78+i*.145
    sphere("SPINE_Knot_%02d"%i,(0,y,-.31),(.105,.09,.075),bone,24,16)
    cone_between("SPINE_Dorsal_Shard_%02d"%i,(0,y,-.34),(0,y+.11,-.66-.03*(i%3)),.075,.001,iron,vertices=12)
    if i in (1,3,5):
        for side in (-1,1):
            cone_between("RIB_Back_Spur_%02d_%s"%(i,side),(side*.28,y,-.20),(side*.48,y+.08,-.43),.055,.001,bone,vertices=12)

# Skull mask, collapsed jaw, deep sockets and split bone mitre.
sphere("HEAD_Ossuary_Cranium",(0,1.94,.11),(.255,.31,.25),bone,64,44,root,.018)
sphere("HEAD_Mandible",(0,1.70,.23),(.22,.105,.16),flesh,48,32,root,.012)
for side in (-1,1):
    sphere("HEAD_Cheek_Bone_%s"%side,(side*.19,1.82,.235),(.095,.16,.12),bone,32,22)
    sphere("HEAD_Eye_Socket_%s"%side,(side*.086,1.965,.337),(.078,.062,.025),socket,28,18)
    sphere("HEAD_Eye_Glow_%s"%side,(side*.086,1.965,.361),(.038,.027,.018),core_mat,24,16)
    # The right eye is the unchanged authoritative critical-point location.
    if side > 0:
        weak = sphere("WEAKPOINT_CULTIST_CORE",(.086,1.78,.418),(.034,.034,.022),core_mat,32,22)
        weak["role"] = "authoritative_visual_weakpoint"
    cone_between("HEAD_Fang_%s"%side,(side*.14,1.72,.34),(side*.10,1.61,.39),.045,.001,bone,vertices=12)
    tube("MITRE_Horn_Main_%s"%side,[
        (side*.18,2.13,.02),(side*.26,2.28,-.04),(side*.39,2.39,-.10),
        (side*.43,2.55,-.16)
    ],.062,bone,bevel=5)
    tube("MITRE_Horn_Branch_%s"%side,[
        (side*.29,2.31,-.07),(side*.43,2.36,-.02),(side*.52,2.49,.02)
    ],.034,iron,bevel=4)
# Brow and jaw details.
tube("HEAD_Forehead_Brow_Bone",[(-.22,2.06,.31),(-.08,2.11,.37),(.06,2.08,.38),(.23,2.02,.29)],.042,bone)
for i in range(7):
    x=-.15+i*.05
    cone_between("HEAD_Teeth_%02d"%i,(x,1.76,.34),(x+.012,1.68,.37),.023,.001,bone,vertices=10)
# Torn skin strips descend from the skull mask and shoulder line.
for i in range(6):
    side=-1 if i%2==0 else 1
    x=side*(.14+(i//2)*.07)
    tube("NECK_Tendon_Strand_%02d"%i,[(x,1.91,.20),(x+side*.04,1.77,.31),(x-side*.015,1.59,.36)],.018,flesh,bevel=3)

# Ritual hardware, belt talismans and layered shoulder ossuaries.
torus("COLLAR_Ossuary_Halo",(0,1.61,-.03),.34,.044,bronze,rotation=(pi/2-.2,0,0))
for i in range(9):
    a=i/9*2*pi
    x=.40*cos(a); z=.28*sin(a)
    sphere("COLLAR_Rivet_%02d"%i,(x,1.60,z),(.035,.035,.03),iron,20,14)
for side in (-1,1):
    sphere("SHOULDER_Scapula_%s"%side,(side*.48,1.65,-.04),(.28,.28,.31),robe,40,28,root,.025)
    for i in range(4):
        cone_between("SHOULDER_Bone_Shard_%s_%d"%(side,i),
            (side*(.47+i*.045),1.75+i*.045,-.12),
            (side*(.66+i*.06),1.92+i*.08,-.24),.075,.001,bone,vertices=12)
# Reliquary suspended from a chain down the spine, readable in silhouette.
for i in range(7):
    torus("RELIQUARY_Chain_%02d"%i,(.15,1.12-i*.075,-.25),.07,.012,iron,rotation=(pi/2,0,0),major_segments=20)
sphere("RELIQUARY_Bone_Capsule",(.15,.55,-.29),(.12,.20,.09),bone,32,22)
torus("RELIQUARY_Bronze_Rim",(.15,.55,-.19),.115,.018,bronze,rotation=(pi/2,0,0),major_segments=28)
sphere("RELIQUARY_Sealed_Eye",(.15,.55,-.185),(.052,.073,.02),core_mat,24,16)

# Two independently animated attack arms. Their pivots stay separate; the
# meshes under each pivot are batched by material before GLB export.
attack_pivots=[]
attack_arm_sources=[]
for index,side in enumerate((-1,1)):
    pivot=bpy.data.objects.new("RUNTIME_CULTIST_ATTACK_ARM_%d"%index,None)
    collection.objects.link(pivot)
    pivot.parent=root
    pivot.location=(side*.39,1.44,.02)
    attack_pivots.append(pivot)
    arm_objects=[]
    def add_arm(obj):
        # Keep pieces under the common root until joined. Parenting individual
        # scaled primitives before Join makes Blender carry misleading parent
        # inverse transforms into the exported mesh.
        arm_objects.append(obj)
        return obj
    add_arm(sphere("ARM_%d_Upper_Sinew"%index,(side*.53,1.44,.06),(.19,.34,.19),flesh,40,28,root,.014))
    add_arm(sphere("ARM_%d_Elbow_Ossicle"%index,(side*.60,1.18,.20),(.13,.14,.13),bone,32,22))
    add_arm(tube("ARM_%d_Forearm_Tendon"%index,[
        (side*.60,1.18,.20),(side*.56,.99,.31),(side*.51,.84,.42)
    ],.105,flesh,bevel=4))
    add_arm(sphere("ARM_%d_Forearm_Guard"%index,(side*.51,.90,.41),(.15,.24,.15),iron,32,22))
    for j in range(3):
        add_arm(torus("ARM_%d_Wrist_Ring_%d"%(index,j),(side*.51,.79+j*.055,.43),.12-j*.008,.018,bronze,rotation=(pi/2,0,0),major_segments=24))
    add_arm(sphere("ARM_%d_Palm"%index,(side*.50,.69,.49),(.14,.12,.13),flesh,32,22))
    # Three hooked talons; each one has an ivory core and dark hardened tip.
    for claw_index in range(3):
        fx=side*.50+(claw_index-1)*.075
        add_arm(tube("ARM_%d_Talon_%d"%(index,claw_index),[
            (fx,.69,.55),(fx+(claw_index-1)*.025,.58,.65),
            (fx+(claw_index-1)*.045,.45,.69),(fx+(claw_index-1)*.035,.39,.62)
        ],.035,bone,bevel=4))
        add_arm(cone_between("ARM_%d_Talon_Tip_%d"%(index,claw_index),
            (fx+(claw_index-1)*.035,.43,.67),(fx+(claw_index-1)*.035,.35,.60),.023,.001,iron,vertices=10))
    for j in range(3):
        add_arm(cone_between("ARM_%d_Forearm_Spur_%d"%(index,j),
            (side*.59,.97-j*.08,.32),(side*.72,.99-j*.08,.24),.045,.001,bone,vertices=10))
    attack_arm_sources.append(arm_objects)

# Forehead relic spikes and small engraved ribs add irregular highlights.
for i in range(5):
    x=(i-2)*.085
    tube("MITRE_Engraving_%02d"%i,[(x,2.18,.08),(x*.95,2.05,.26),(x*.8,1.98,.32)],.009,bronze,bevel=3)
for i in range(12):
    a=i/12*2*pi
    x=.22*cos(a); z=.16*sin(a)
    sphere("ROBE_Bone_Stitch_%02d"%i,(x,.48,z+.02),(.025,.045,.018),bone,16,12)

# Runtime semantic anchors. The visible critical eye is aligned to the
# existing Three.js weakpoint by the adapter, never used for collision.
body_anchor=bpy.data.objects.new("CULTIST_BODY_ANCHOR",None)
collection.objects.link(body_anchor); body_anchor.parent=root
body_anchor.location=(0,1.15,0); body_anchor.empty_display_type="SPHERE"
body_anchor.empty_display_size=.055; body_anchor.hide_render=True
body_anchor["role"]="body"
weak_anchor=bpy.data.objects.new("CULTIST_WEAKPOINT_ANCHOR",None)
collection.objects.link(weak_anchor); weak_anchor.parent=root
weak_anchor.location=(.086,1.78,.418); weak_anchor.empty_display_type="SPHERE"
weak_anchor.empty_display_size=.045; weak_anchor.hide_render=True
weak_anchor["role"]="weakpoint"

# Studio objects stay outside the exported selection but are retained in .blend.
studio=bpy.data.collections.new("STUDIO | preview only")
scene.collection.children.link(studio)
studio_mat=bpy.data.materials.new("STUDIO_Matte_Charcoal")
studio_mat.diffuse_color=(.006,.005,.008,1)
bpy.ops.mesh.primitive_plane_add(size=10, location=(0,0,-.045))
floor=bpy.context.object; floor.name="STUDIO_FLOOR"; floor.data.materials.append(studio_mat)
for old in list(floor.users_collection): old.objects.unlink(floor)
studio.objects.link(floor)
bpy.ops.object.camera_add(location=(0,-7.2,1.25))
camera=bpy.context.object
camera.rotation_euler=(pi/2,0,0)  # local -Z faces world +Y; local Y remains world Z
camera.data.type="ORTHO"; camera.data.ortho_scale=3.7; scene.camera=camera
for old in list(camera.users_collection): old.objects.unlink(camera)
studio.objects.link(camera)
def area_light(name, location, energy, color, size):
    bpy.ops.object.light_add(type="AREA", location=location)
    light=bpy.context.object; light.name=name; light.data.energy=energy
    light.data.color=color; light.data.shape="DISK"; light.data.size=size
    light.rotation_euler=(Vector((0,0,1.25))-light.location).to_track_quat("-Z","Y").to_euler()
    for old in list(light.users_collection): old.objects.unlink(light)
    studio.objects.link(light)
area_light("Key_Blood_Moon",(3,3,4),1050,(.78,.20,.18),3)
area_light("Rim_Cold_Blue",(-4,1,2),1300,(.12,.28,.56),2.6)
area_light("Low_Fire_Fill",(1,-3,.8),350,(.55,.12,.07),2)

# Convert all authored curves to meshes while keeping their parent pivots.
curves=[o for o in collection.objects if o.type=="CURVE"]
if curves:
    bpy.ops.object.select_all(action="DESELECT")
    for obj in curves: obj.select_set(True)
    bpy.context.view_layer.objects.active=curves[0]
    bpy.ops.object.convert(target="MESH")

def join_group(objects, name):
    objects=[o for o in objects if o and o.type=="MESH"]
    if not objects: raise RuntimeError("Missing geometry group: "+name)
    if len(objects)==1:
        objects[0].name=name
        return objects[0]
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects: obj.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]
    bpy.ops.object.join()
    result=bpy.context.view_layer.objects.active
    result.name=name
    return result

# Static body becomes one multi-material mesh; eyes/critical core and arm
# pivots remain independently addressable to the runtime animation layer.
arm_source_ptrs={obj.as_pointer() for group in attack_arm_sources for obj in group}
static_body=[o for o in list(collection.objects)
             if o.type=="MESH" and o.parent==root
             and o.name!="WEAKPOINT_CULTIST_CORE"
             and o.as_pointer() not in arm_source_ptrs]
body_mesh=join_group(static_body,"CULTIST_BODY_RUNTIME")
arm_meshes=[]
for i,(pivot,source_objects) in enumerate(zip(attack_pivots,attack_arm_sources)):
    arm_mesh=join_group(source_objects,"CULTIST_ATTACK_ARM_%d_GEOMETRY"%i)
    # Join while all pieces share the model root, bake the active piece's
    # scale/rotation, then attach the complete mesh to the attack pivot.
    bpy.ops.object.select_all(action="DESELECT")
    arm_mesh.select_set(True)
    bpy.context.view_layer.objects.active=arm_mesh
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    parent_keep_world(arm_mesh,pivot)
    dimensions=tuple(float(v) for v in arm_mesh.dimensions)
    print("CULTIST_ARM_BAKED_DIMENSIONS",i,dimensions)
    if max(dimensions)>1.65:
        raise RuntimeError("Cultist attack arm %d exceeds 1.65m bounding dimension: %r"%(i,dimensions))
    arm_meshes.append(arm_mesh)

# Assign semantic anchor names after geometry batching.
body_anchor.name="CULTIST_BODY_ANCHOR"
weak_anchor.name="CULTIST_WEAKPOINT_ANCHOR"
# Ensure every exported mesh has UVs and corrected normals.
for obj in [body_mesh, *arm_meshes, weak]:
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True); bpy.context.view_layer.objects.active=obj
    # Rebuild UVs for the joined multi-material mesh so converted curves and
    # primitive meshes all receive valid texture coordinates.
    while obj.data.uv_layers:
        obj.data.uv_layers.remove(obj.data.uv_layers[0])
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(island_margin=.012)
    bpy.ops.object.mode_set(mode="OBJECT")
    for poly in obj.data.polygons:
        poly.use_smooth=True
    obj.data.update()
    if obj.name=="CULTIST_BODY_RUNTIME":
        bevel=obj.modifiers.new("Micro_Edge_Wear","BEVEL")
        bevel.width=.004; bevel.segments=2
        bpy.ops.object.modifier_apply(modifier=bevel.name)
    obj["lod_role"]="runtime_lod0"

# Preserve the editable high-poly source hierarchy. The game receives a
# separate runtime copy with a strict triangle budget and clean pivot nodes.
source_highpoly_triangles=sum(max(0,len(poly.vertices)-2)
                              for obj in [body_mesh,*arm_meshes,weak]
                              for poly in obj.data.polygons)

export_collection=bpy.data.collections.new("CULTIST_RUNTIME_LOD0 | Export")
scene.collection.children.link(export_collection)
runtime_root=root.copy()
runtime_root.name="Cultist_OssuaryAdept_RUNTIME_ROOT"
runtime_root.parent=None
export_collection.objects.link(runtime_root)
runtime_root.location=root.location.copy()
runtime_root.rotation_euler=(pi/2,0,0)
runtime_root.scale=root.scale.copy()
runtime_root["role"]="runtime_lod0"

def clone_for_runtime(source,parent):
    clone=source.copy()
    if source.data is not None:
        clone.data=source.data.copy()
    export_collection.objects.link(clone)
    clone.parent=parent
    clone.matrix_parent_inverse=source.matrix_parent_inverse.copy()
    clone.matrix_basis=source.matrix_basis.copy()
    return clone

body_export=clone_for_runtime(body_mesh,runtime_root)
body_mesh.name="SOURCE_HIGH_POLY_CULTIST_BODY"
body_export.name="CULTIST_BODY_RUNTIME"
weak_export=clone_for_runtime(weak,runtime_root)
weak.name="SOURCE_HIGH_POLY_CULTIST_WEAKPOINT"
weak_export.name="WEAKPOINT_CULTIST_CORE"
body_anchor_export=clone_for_runtime(body_anchor,runtime_root)
body_anchor.name="SOURCE_CULTIST_BODY_ANCHOR"
body_anchor_export.name="CULTIST_BODY_ANCHOR"
weak_anchor_export=clone_for_runtime(weak_anchor,runtime_root)
weak_anchor.name="SOURCE_CULTIST_WEAKPOINT_ANCHOR"
weak_anchor_export.name="CULTIST_WEAKPOINT_ANCHOR"
pivot_exports=[]
arm_exports=[]
for i,(pivot,arm_mesh) in enumerate(zip(attack_pivots,arm_meshes)):
    pivot_export=clone_for_runtime(pivot,runtime_root)
    pivot.name="SOURCE_CULTIST_ATTACK_ARM_%d"%i
    pivot_export.name="RUNTIME_CULTIST_ATTACK_ARM_%d"%i
    arm_export=clone_for_runtime(arm_mesh,pivot_export)
    arm_mesh.name="SOURCE_CULTIST_ATTACK_ARM_%d_GEOMETRY"%i
    arm_export.name="CULTIST_ATTACK_ARM_%d_GEOMETRY"%i
    pivot_exports.append(pivot_export)
    arm_exports.append(arm_export)

def triangle_count_of(obj):
    return sum(max(0,len(poly.vertices)-2) for poly in obj.data.polygons)

def decimate_to(obj,target):
    before=triangle_count_of(obj)
    if before<=target:
        return before
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active=obj
    modifier=obj.modifiers.new("Runtime_LOD0_Decimation","DECIMATE")
    modifier.decimate_type="COLLAPSE"
    modifier.ratio=max(.025,min(1.0,(target/before)*.86))
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    after=triangle_count_of(obj)
    if after>target*1.12:
        modifier=obj.modifiers.new("Runtime_LOD0_Decimation_Pass2","DECIMATE")
        modifier.decimate_type="COLLAPSE"
        modifier.ratio=max(.02,min(1.0,(target/after)*.84))
        bpy.ops.object.modifier_apply(modifier=modifier.name)
        after=triangle_count_of(obj)
    return after

# Preserve more polygons for the torso silhouette than for tiny accessories.
# Source .blend stays full-detail; only these export duplicates are reduced.
runtime_parts=[
    (body_export,24500),
    (arm_exports[0],3800),
    (arm_exports[1],3800),
    (weak_export,900),
]
for obj,target in runtime_parts:
    decimate_to(obj,target)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active=obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    obj.data.update()
    obj["lod_role"]="runtime_lod0"

root.location=(0,0,0)
root.rotation_euler=(pi/2,0,0)
root.scale=(1,1,1)
runtime_triangle_count=sum(triangle_count_of(obj) for obj,_ in runtime_parts)
if runtime_triangle_count>36000:
    raise RuntimeError("Cultist runtime triangle budget exceeded after LOD: %d"%runtime_triangle_count)
if runtime_triangle_count<2500:
    raise RuntimeError("Cultist runtime model is unexpectedly sparse: %d"%runtime_triangle_count)

export_objects=[runtime_root,body_export,weak_export,body_anchor_export,weak_anchor_export,
                *pivot_exports,*arm_exports]
bpy.ops.object.select_all(action="DESELECT")
for obj in export_objects:
    obj.select_set(True)
bpy.context.view_layer.objects.active=runtime_root
output=MODEL_DIR/"cultist_ossuary_adept.glb"
bpy.ops.export_scene.gltf(
    filepath=str(output), export_format="GLB", use_selection=True,
    export_apply=True, export_materials="EXPORT", export_cameras=False,
    export_lights=False, export_image_format="JPEG", export_image_quality=78,
    export_draco_mesh_compression_enable=False
)
if not output.exists() or output.stat().st_size<20000:
    raise RuntimeError("Cultist GLB export missing or suspiciously small")

# Hide the reduced export in the editable source scene; it remains available
# as a separate collection for future GLB regeneration or inspection.
export_collection.hide_viewport=True
export_collection.hide_render=True
manifest={
    "asset_id":"cultist_ossuary_adept",
    "enemy_kind":"cultist",
    "style":"Hand-painted eldritch ossuary horror",
    "format":"GLB",
    "forward":"+Z",
    "target_height_m":2.45,
    "runtime_lod0_triangles":runtime_triangle_count,
    "source_highpoly_triangles":source_highpoly_triangles,
    "materials":["Cultist_Flesh_Wet_Burgundy","Cultist_Robe_Charcoal_Wine",
                 "Cultist_Ossuary_Aged_Ivory","Cultist_Blackened_Iron",
                 "Cultist_Ritual_Bronze","WEAKPOINT_Cultist_Living_Crux"],
    "texture_resolution":512,
    "weakpoint":"WEAKPOINT_CULTIST_CORE",
    "weakpoint_world_local":[0.086,1.78,0.418],
    "attack_pivots":["RUNTIME_CULTIST_ATTACK_ARM_0","RUNTIME_CULTIST_ATTACK_ARM_1"],
    "body_mesh":"CULTIST_BODY_RUNTIME",
    "source_blend":"art/blender/source/cultist_ossuary_adept.blend",
    "notes":"Hunched apostate with torn ritual robe, exposed rib cage, split ossuary mitre, asymmetrical horns, reliquary chains and twin articulated hooked-claw arms. Visual replacement only: preserve current Cultist HP, speed, hitbox, weakpoint, attacks and RNG."
}
with open(MODEL_DIR/"cultist_ossuary_adept.manifest.json","w",encoding="utf-8") as handle:
    json.dump(manifest,handle,indent=2,ensure_ascii=False)

if os.getenv("WARIACJA_RUNTIME_ONLY","0") != "1":
    bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE_DIR/"cultist_ossuary_adept.blend"))
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 90
    scene.render.filepath = str(PREVIEW_DIR / "cultist_ossuary_adept_preview.jpg")
    bpy.ops.render.render(write_still=True)
print("CULTIST_ASSET_DONE "+json.dumps(manifest,ensure_ascii=False))
