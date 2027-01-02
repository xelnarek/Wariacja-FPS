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
sc.world.color=(.005,.003,.006)
col=bpy.data.collections.new("BONE_RIPPER | Grimdark Executioner")
sc.collection.children.link(col)
root=bpy.data.objects.new("Ripper_BoneExecutioner_ROOT",None); col.objects.link(root)
root["asset_id"]="ripper_bone_executioner"; root["art_direction"]="Hand Painted Grimdark Predatory Realism"
root["forward"]="+Z"; root["target_height"]=2.6; root["target_radius"]=1.15
root.rotation_euler.x=pi/2

def paint(n,d,l,seed,size=512):
    im=bpy.data.images.new(n+"_HandPainted_Albedo",width=size,height=size,alpha=False,float_buffer=False)
    px=array('f',[0.0])*(size*size*4)
    for y in range(size):
        v=y/size
        for x in range(size):
            u=x/size
            broad=.5+.19*sin(u*16+v*5+seed)+.13*sin(v*25-u*4.5+seed*.8)
            strokes=.5+.5*sin((u*79+sin(v*13+seed)*2.1)*pi)
            grain=sin((x+seed*19)*12.9898+(y+seed*7)*78.233)*43758.5453
            grain=(grain-math.floor(grain))-.5
            scratches=max(0.0,sin((u*48+sin(v*11+seed)*1.7)*pi))**15
            value=max(0,min(1,broad+(strokes-.5)*.11+grain*.065-scratches*.08))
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
    noise=nt.nodes.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value=11; noise.inputs["Detail"].default_value=5; noise.inputs["Roughness"].default_value=.82
    bump=nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value=.11; bump.inputs["Distance"].default_value=.025
    nt.links.new(noise.outputs["Fac"],bump.inputs["Height"]); nt.links.new(bump.outputs["Normal"],bs.inputs["Normal"])
    m["hand_painted_albedo"]=image.name
    return m

hide=mat("PAINT_Ripper_Scarred_Flesh_Hide",(.018,.006,.012),(.22,.055,.063),.62,.02,seed=11)
muscle=mat("PAINT_Ripper_Exposed_Burgundy_Muscle",(.034,.009,.014),(.24,.065,.060),.78,.01,seed=23)
iron=mat("PAINT_Ripper_Blackened_Iron",(.008,.01,.015),(.25,.22,.21),.29,.82,seed=31)
rust=mat("PAINT_Ripper_Rusted_Blood_Bronze",(.055,.016,.009),(.49,.19,.075),.42,.73,seed=41)
bone=mat("PAINT_Ripper_Aged_Bone",(.19,.12,.068),(.78,.60,.39),.47,.07,seed=53)
leather=mat("PAINT_Ripper_Old_Blood_Leather",(.035,.008,.013),(.27,.055,.058),.78,.02,seed=61)
weak=mat("WEAKPOINT_Ripper_Heart_Core",(.085,.005,.009),(.52,.026,.021),.46,0,(.28,.010,.006),67)
edge=mat("PAINT_Ripper_Blade_Edge",(.12,.14,.15),(.72,.76,.74),.23,.94,seed=79)
black=mat("PAINT_Ripper_Visor_Shadow",(.001,.001,.002),(.025,.008,.012),.22,.25,seed=89)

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

def uv(n,loc,scale,m,p=root,segments=72,rings=48,subdiv=0,ico=False,deform=0):
    if ico: bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=1,location=loc)
    else: bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,radius=1,location=loc)
    o=link(bpy.context.object,n,m,p); o.scale=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if deform:
        for v in o.data.vertices:
            co=v.co; v.co+=v.normal*(sin(co.x*13+co.y*5)*sin(co.z*16+co.x*4)*deform)
    if subdiv:
        mod=o.modifiers.new("Anatomical_HighPoly_Subdivision","SUBSURF"); mod.levels=subdiv; mod.render_levels=subdiv
        bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier=mod.name)
    smooth(o); return o

def cone(n,a,b,r1,r2,m,p=root,verts=20):
    a=Vector(a); b=Vector(b); d=b-a
    bpy.ops.mesh.primitive_cone_add(vertices=verts,radius1=r1,radius2=r2,depth=d.length,location=(a+b)*.5)
    o=link(bpy.context.object,n,m,p); o.rotation_mode="QUATERNION"; o.rotation_quaternion=d.to_track_quat("Z","Y")
    smooth(o); return o

def tube(n,pts,r,m,p=root,res=24,bev=8):
    cu=bpy.data.curves.new(n+"_Curve","CURVE"); cu.dimensions="3D"; cu.resolution_u=res; cu.bevel_depth=r; cu.bevel_resolution=bev
    sp=cu.splines.new("BEZIER"); sp.bezier_points.add(len(pts)-1)
    for v,co in zip(sp.bezier_points,pts): v.co=co; v.handle_left_type="AUTO"; v.handle_right_type="AUTO"
    o=bpy.data.objects.new(n,cu); col.objects.link(o); cu.materials.append(m); o.parent=p; return o

def tor(n,loc,major,minor,m,p=root):
    bpy.ops.mesh.primitive_torus_add(major_radius=major,minor_radius=minor,major_segments=56,minor_segments=14,location=loc)
    o=link(bpy.context.object,n,m,p); smooth(o); return o

def box(n,loc,dim,m,p=root,bevel=.02):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
    o=link(bpy.context.object,n,m,p); o.dimensions=dim
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel:
        b=o.modifiers.new("Forged_Edge_Bevel","BEVEL"); b.width=bevel; b.segments=3
        o.modifiers.new("Weighted_Corner_Normals","WEIGHTED_NORMAL")
    return o

def join_meshes(objs,name):
    objs=[o for o in objs if o and o.type=="MESH"]
    if len(objs)<2: return objs[0] if objs else None
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    bpy.ops.object.join()
    out=bpy.context.view_layer.objects.active; out.name=name; return out

# Main body: broad butcher torso with a narrow scarred waist, hunched neck and powerful legs.
body_parts=[]
body_parts.append(uv("TORSO_Abdominal_Mass",(0,1.18,0),(.58,.68,.48),hide,segments=96,rings=64,subdiv=1,deform=.025))
body_parts.append(uv("TORSO_Upper_Ribcage",(0,1.53,.04),(.70,.62,.56),muscle,segments=96,rings=64,subdiv=1,deform=.025))
body_parts.append(uv("TORSO_Left_Pectoral",(-.34,1.58,.38),(.42,.43,.27),hide,segments=72,rings=48,subdiv=1,deform=.018))
body_parts.append(uv("TORSO_Right_Pectoral",(.36,1.54,.34),(.45,.44,.28),muscle,segments=72,rings=48,subdiv=1,deform=.018))
body_parts.append(uv("TORSO_Hunched_Trapezius",(0,1.91,-.02),(.58,.38,.43),hide,segments=72,rings=48,subdiv=1))
body_parts.append(uv("TORSO_Pelvis",(0,.66,-.02),(.48,.43,.44),muscle,segments=72,rings=48,subdiv=1))
body_parts.append(uv("TORSO_Neck_Tendon",(0,1.98,.28),(.31,.36,.33),muscle,segments=64,rings=48,subdiv=1))
# Thick muscle bundles and torn flesh around exposed ribs.
for side in (-1,1):
    for i in range(4):
        body_parts.append(uv(f"Muscle_Bundle_{side}_{i}",(side*(.28+i*.025),1.48-i*.16,.47-i*.095),(.17,.21,.17),muscle,segments=48,rings=32,subdiv=1,deform=.012))
    tube(f"Rib_Tendon_{side}",[(side*.34,1.78,.34),(side*.56,1.45,.50),(side*.46,1.06,.40)],.06,bone)
    uv(f"Shoulder_Mass_{side}",(side*.70,1.92,-.02),(.45,.43,.49),muscle if side>0 else hide,segments=72,rings=48,subdiv=1,deform=.02)
# Distinct torn sinews on the exposed shoulder, contrasting dark scar seams.
for i in range(6):
    y=2.12-i*.105
    tube(f"Right_Shoulder_Scar_{i}",[(.54,y,.38),(.76,y-.07,.48),(.99,y-.16,.35)],.018 if i%2 else .025,black,res=12,bev=4)
    if i%2==0:
        tube(f"Right_Shoulder_Sinew_{i}",[(.66,y+.06,.40),(.83,y,.46),(.97,y-.10,.35)],.017,leather,res=12,bev=4)
for i in range(4):
    x=.34+i*.09
    tube(f"Torso_Scar_Seam_{i}",[(x,1.86,.48),(x+.065,1.56,.58),(x-.04,1.27,.50)],.015,black,res=12,bev=4)
# Exposed rib cage around the existing gameplay weakpoint (0,1.34,0.62).
for i in range(5):
    y=1.69-i*.16
    for side in (-1,1):
        tube(f"Exposed_Rib_{i}_{side}",[(side*.09,y,.43),(side*.31,y+.035,.59),(side*.52,y-.035,.51),(side*.44,y-.11,.28)],.043,bone,res=18,bev=5)
# Broken spine plates and jagged back spurs.
for i in range(7):
    y=.86+i*.17
    uv(f"Back_Armor_Plate_{i}",(0,y,-.43),(.36,.13,.12),iron,segments=48,rings=32,subdiv=1,deform=.012)
    cone(f"Back_Spine_{i}",(0,y,-.48),(0,y+.13,-.78),.09,.002,bone,verts=18)
    for side in (-1,1):
        cone(f"Shoulder_Razor_{i}_{side}",(side*.58,y+.10,-.18),(side*(.85+.015*i),y+.21,-.38),.10,.002,iron,verts=16)
# Skull under a split iron executioner's helm.
uv("HEAD_Crushed_Cranium",(0,2.28,.14),(.31,.32,.30),bone,segments=96,rings=64,subdiv=1,deform=.018)
uv("HEAD_Iron_Helm_Crown",(0,2.48,.04),(.40,.20,.38),iron,segments=72,rings=48,subdiv=1,deform=.012)
box("HEAD_Forehead_Brow",(0,2.32,.42),(.48,.15,.13),rust,bevel=.045)
# Split vertical visor with deep black recesses, narrow crimson eye-slit.
for side in (-1,1):
    box(f"HEAD_Visor_Cheek_{side}",(side*.19,2.18,.40),(.13,.34,.12),iron,bevel=.04)
    uv(f"HEAD_EyeSocket_{side}",(side*.12,2.29,.485),(.075,.06,.025),black,segments=48,rings=32,subdiv=1)
    uv(f"HEAD_EyeGlow_{side}",(side*.12,2.29,.51),(.04,.027,.02),weak,segments=40,rings=28,subdiv=1)
    cone(f"HEAD_Helm_Horn_{side}",(side*.29,2.46,.08),(side*.53,2.78,-.22),.12,.002,bone,verts=20)
    cone(f"HEAD_Jaw_Fang_{side}",(side*.16,2.06,.45),(side*.12,1.89,.57),.065,.001,bone,verts=18)
# Lower jaw and jagged teeth.
jaw=uv("HEAD_Lower_Jaw",(0,2.00,.38),(.23,.12,.22),muscle,segments=64,rings=48,subdiv=1)
for side in (-1,1):
    for i in range(3):
        x=side*(.08+i*.045)
        cone(f"HEAD_Tooth_{side}_{i}",(x,2.10,.49),(x,2.00,.57),.03,.001,bone,verts=14)
# Asymmetric left pauldron; layered plates and rivets.
pauldron=uv("ARMOR_Left_Pauldron",(-.75,2.02,.04),(.55,.41,.58),iron,segments=72,rings=48,subdiv=1,deform=.018)
for i in range(8):
    a=i*2*pi/8
    uv(f"ARMOR_Pauldron_Rivet_{i}",(-.75+cos(a)*.42,2.02+sin(a)*.27,.48),(.045,.045,.04),rust,segments=24,rings=16,subdiv=1)
for i in range(5):
    cone(f"ARMOR_Pauldron_Spike_{i}",(-.98+i*.12,2.23,.10),(-1.16+i*.18,2.52+(i%2)*.08,.18),.09,.002,bone,verts=16)
# Ragged executioner's apron with torn hem and stitched edges.
verts=[]; faces=[]; uvs=[]
nx,ny=18,22
for j in range(ny+1):
    v=j/ny
    for i in range(nx+1):
        u=i/nx
        x=(u-.5)*.84
        y=1.35-v*.96 + .055*sin(u*8*pi+v*4)
        z=.45+.075*sin(u*4*pi+v*2)+.04*cos(u*9*pi)
        if j==ny: y-=.10*abs(sin(u*7*pi))
        verts.append((x,y,z)); uvs.append((u,v))
for j in range(ny):
    for i in range(nx):
        a=j*(nx+1)+i; b=a+1; c=a+(nx+1)+1; d=a+(nx+1)
        faces.append((a,b,c,d))
mesh=bpy.data.meshes.new("APR0N_Torn_Grid_HighPoly"); mesh.from_pydata(verts,[],faces); mesh.update()
apron=bpy.data.objects.new("APRON_Bloodstained_Leather",mesh); col.objects.link(apron); apron.data.materials.append(leather); apron.parent=root
uvlayer=mesh.uv_layers.new(name="PaintUV")
for poly in mesh.polygons:
    for li in poly.loop_indices:
        vi=mesh.loops[li].vertex_index; uvs0=uvs[vi]; uvlayer.data[li].uv=uvs0
for side in (-1,1):
    tube(f"APRON_Stitched_Edge_{side}",[(side*.42,1.32,.54),(side*.40,.94,.55),(side*.36,.56,.52),(side*.32,.39,.51)],.012,bone,res=16,bev=4)
for i in range(9):
    x=-.34+i*.085
    tube(f"APRON_Stitch_{i}",[(x,1.22,.545),(x+.018,1.16,.552),(x,1.10,.545)],.006,rust,res=8,bev=3)
# Left arm ends in a hooked hand with bony claws.
left_arm=uv("ARM_Left_Biceps",(-.84,1.70,.03),(.25,.42,.29),muscle,segments=64,rings=48,subdiv=1)
uv("ARM_Left_Elbow",(-.93,1.34,.16),(.23,.23,.22),bone,segments=48,rings=32,subdiv=1)
tube("ARM_Left_Forearm",[(-.93,1.34,.16),(-.86,1.10,.36),(-.76,.92,.50)],.17,hide)
uv("ARM_Left_Palm",(-.76,.87,.54),(.18,.16,.16),hide,segments=48,rings=32,subdiv=1)
for i in range(4):
    x=-.89+i*.085
    cone(f"ARM_Left_Finger_{i}",(x,.84,.60),(x+.015,.66,.72),.045,.012,bone,verts=16)
    cone(f"ARM_Left_Fingertip_{i}",(x+.015,.66,.72),(x+.025,.59,.79),.027,.001,iron,verts=16)

# Two articulated, sculpted legs support the body. The separate hip pivots
# are kept in the exported GLB for the existing animation presentation layer.
leg_pivots=[]
for side in (-1,1):
    pivot=bpy.data.objects.new(f"RUNTIME_RIPPER_LEG_{len(leg_pivots)}",None)
    col.objects.link(pivot); pivot.parent=root; pivot.location=(side*.28,.69,-.02)
    leg_pivots.append(pivot)
    leg_parts=[
      uv(f"LEG_{side}_Thigh",(side*.28,.53,-.01),(.22,.30,.23),muscle,segments=40,rings=28,subdiv=1,deform=.011),
      uv(f"LEG_{side}_Knee",(side*.32,.34,.12),(.18,.16,.18),bone,segments=40,rings=28),
      uv(f"LEG_{side}_Shin",(side*.32,.20,.02),(.145,.21,.15),hide,segments=40,rings=28,deform=.01),
      uv(f"LEG_{side}_Boot",(side*.33,.105,.15),(.20,.105,.29),iron,segments=40,rings=28),
      box(f"LEG_{side}_Greave",(side*.32,.235,.12),(.24,.30,.10),rust,bevel=.035),
      box(f"LEG_{side}_Heel",(side*.33,.045,-.045),(.31,.09,.22),leather,bevel=.022)]
    for i in range(3):
        leg_parts.append(cone(f"LEG_{side}_Toe_Claw_{i}",(side*.33+(i-1)*.095,.075,.32),(side*.33+(i-1)*.095,.025,.46),.048,.001,bone,verts=12))
    bpy.context.view_layer.update()
    for part in leg_parts:
        world=part.matrix_world.copy(); part.parent=pivot; part.matrix_world=world
# Right arm has a dedicated wind-up / swing pivot, preserving the original attack telegraph.
weaponArm=bpy.data.objects.new("RUNTIME_RIPPER_WEAPON_ARM",None); col.objects.link(weaponArm); weaponArm.parent=root
weaponArm.location=(.76,1.40,.22)
def parent_to_arm(o):
    world=o.matrix_world.copy(); o.parent=weaponArm; o.matrix_parent_inverse=weaponArm.matrix_world.inverted(); o.matrix_world=world
    return o
# Large sinew upper arm and plated forearm.
upper=uv("WEAPON_ARM_Upper_Muscle",(.98,1.58,.18),(.30,.48,.31),muscle,segments=72,rings=48,subdiv=1); parent_to_arm(upper)
fore=uv("WEAPON_ARM_Forearm_Guard",(1.04,1.17,.43),(.25,.42,.26),hide,segments=64,rings=48,subdiv=1); parent_to_arm(fore)
for i in range(5):
    z=.22+i*.105
    rib=tor(f"WEAPON_ARM_Bone_Ridge_{i}",(1.04,1.16,z),.18,.025,bone); parent_to_arm(rib)
# Heavy cleaver handle and wrapped chain.
handle=cone("CLEAVER_Handle",(1.08,.98,.50),(1.13,.14,.76),.08,.065,rust,verts=28); parent_to_arm(handle)
for i in range(8):
    y=.28+i*.085
    linkObj=tor(f"CLEAVER_Handle_Wrap_{i}",(1.10,y,.63+i*.018),.076,.012,leather)
    parent_to_arm(linkObj)
# Double-rivet guard.
guard=tor("CLEAVER_Guard",(1.12,.11,.76),.19,.035,iron); parent_to_arm(guard)
# Custom crescent butcher blade profile (front-facing +Z), solid extruded mesh.
profile=[
    (1.13,.18),(1.38,.05),(1.68,.04),(1.91,.16),(2.02,.39),
    (1.94,.61),(1.78,.79),(1.70,.66),(1.59,.48),(1.43,.43),
    (1.30,.55),(1.20,.46),(1.31,.31)
]
blade_z=.76; thick=.065
n=len(profile); verts=[]
for z in (blade_z-thick/2,blade_z+thick/2):
    verts.extend([(x,y,z) for x,y in profile])
faces=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]
for i in range(n):
    j=(i+1)%n; faces.append((i,j,n+j,n+i))
bm=bpy.data.meshes.new("CLEAVER_Crescent_Blade_HighPoly"); bm.from_pydata(verts,[],faces); bm.materials.append(iron); bm.materials.append(edge); bm.update()
blade_uv=bm.uv_layers.new(name="BladeUV")
for poly in bm.polygons:
    if poly.index>=2: poly.material_index=1
    for li in poly.loop_indices:
        v=bm.vertices[bm.loops[li].vertex_index].co
        blade_uv.data[li].uv=((v.x-1.10)/.95,(v.y-.02)/.80)
blade=bpy.data.objects.new("CLEAVER_Crescent_Blade",bm); col.objects.link(blade); blade.parent=root
bev=blade.modifiers.new("Razor_Blade_Bevel","BEVEL"); bev.width=.018; bev.segments=3
blade.modifiers.new("Blade_Weighted_Normals","WEIGHTED_NORMAL")
parent_to_arm(blade)
# Blade spine reinforcement and bone engravings.
tube("CLEAVER_Blade_Spine",[(1.20,.40,.81),(1.48,.38,.81),(1.74,.46,.81),(1.90,.32,.81)],.025,rust,weaponArm)
for i in range(7):
    x=1.33+i*.075
    cone(f"CLEAVER_Serration_{i}",(x,.16,.80),(x+.045,.10,.80),.035,.001,bone,weaponArm,verts=12)
# Hanging chain links from the blade heel.
for i in range(7):
    y=.34-i*.07
    ch=tor(f"CLEAVER_Chain_Link_{i}",(1.25+i*.009,y,.83+i*.008),.055,.012,iron)
    ch.rotation_euler.x=(i%2)*pi/2; parent_to_arm(ch)
# Small embedded bone talismans.
for i in range(12):
    x=-.42+(i%4)*.26; y=.92-(i//4)*.17
    uv(f"Torso_Bone_Shards_{i}",(x,y,.46),(.045,.065,.028),bone,segments=24,rings=16)
# Existing chest weakpoint coordinate retained exactly.
tor("WEAKPOINT_Chest_Iron_Rib_Ring",(0,1.34,.62),.34,.055,iron)
uv("WEAKPOINT_CHEST_CORE",(0,1.34,.62),(.26,.26,.18),weak,segments=72,rings=48,subdiv=1)
uv("WEAKPOINT_Core_Pupil",(0,1.34,.79),(.065,.065,.025),black,segments=48,rings=32,subdiv=1)
# Runtime metadata nodes.
for name,loc,role in [
    ("RUNTIME_RIPPER_BODY_ANCHOR",(0,1.25,0),"body"),
    ("RUNTIME_RIPPER_WEAKPOINT_ANCHOR",(0,1.34,.62),"weakpoint"),
]:
    e=bpy.data.objects.new(name,None); col.objects.link(e); e.parent=root; e.location=loc
    e.empty_display_type="SPHERE"; e.empty_display_size=.06; e.hide_render=True; e["role"]=role

# Studio.
studio=mat("STUDIO_Charcoal",(.004,.003,.006),(.025,.018,.024),.9,seed=101)
bpy.ops.mesh.primitive_plane_add(size=12,location=(0,0,-.045)); floor=bpy.context.object; floor.name="STUDIO_FLOOR"; floor.data.materials.append(studio)
bpy.ops.object.camera_add(location=(4.8,-7.2,3.8)); cam=bpy.context.object
cam.rotation_euler=(Vector((0,1.35,.1))-cam.location).to_track_quat("-Z","Y").to_euler()
cam.data.type="ORTHO"; cam.data.ortho_scale=3.55; sc.camera=cam
def light(n,pos,power,color,size):
    bpy.ops.object.light_add(type="AREA",location=pos); l=bpy.context.object; l.name=n; l.data.energy=power; l.data.color=color; l.data.shape="DISK"; l.data.size=size
    l.rotation_euler=(Vector((0,1.35,.15))-l.location).to_track_quat("-Z","Y").to_euler()
light("Key_Blood_Moon",(3,-3,4),1250,(.78,.22,.20),3)
light("Rim_Cold_Blue",(-4,1,2),1500,(.12,.30,.55),2.6)
light("Low_Fire_Fill",(1,4,-2),450,(.52,.11,.07),2)
sc.view_settings.view_transform="AgX"; sc.render.filepath=str(PD/"ripper_bone_executioner_preview.jpg")

# Join static anatomy, while preserving the dedicated weapon-arm pivot and weakpoint.
join_meshes(body_parts,"RIPPER_BODY_HIGH_POLY")
export_col=bpy.data.collections.new("RIPPER_RUNTIME_LOD0 | Optimized GLB"); sc.collection.children.link(export_col)
source_objects=list(col.objects); clone_map={}
for source in source_objects:
    if source.type not in {"MESH","CURVE","EMPTY"}: continue
    clone=source.copy()
    if source.data is not None: clone.data=source.data.copy()
    export_col.objects.link(clone); clone_map[source]=clone
for source,clone in clone_map.items():
    world=source.matrix_world.copy()
    if source.parent in clone_map: clone.parent=clone_map[source.parent]
    clone.matrix_world=world
curve_clones=[o for o in clone_map.values() if o.type=="CURVE"]
if curve_clones:
    bpy.ops.object.select_all(action="DESELECT")
    for o in curve_clones:o.select_set(True)
    bpy.context.view_layer.objects.active=curve_clones[0]; bpy.ops.object.convert(target="MESH")
# Body batches, but keep the chest core separate for hit detection / emissive pulse.
export_root=clone_map[root]
for parent,name in [(export_root,"RIPPER_BODY_RUNTIME"),(clone_map.get(weaponArm),"RIPPER_WEAPON_ARM_GEOMETRY")]+[(clone_map.get(p),f"RIPPER_LEG_{i}_GEOMETRY") for i,p in enumerate(leg_pivots)]:
    if parent is None: continue
    meshes=[o for o in list(export_col.objects) if o.type=="MESH" and o.parent==parent and not o.name.startswith("WEAKPOINT_")]
    if len(meshes)>1: join_meshes(meshes,name)
for obj in list(export_col.objects):
    if obj.type!="MESH": continue
    facesN=len(obj.data.polygons)
    if facesN>25000: ratio=.13
    elif facesN>10000: ratio=.18
    elif facesN>5000: ratio=.28
    elif facesN>2000: ratio=.65
    else: ratio=1.0
    if ratio<1:
        bpy.ops.object.select_all(action="DESELECT"); obj.select_set(True); bpy.context.view_layer.objects.active=obj
        dec=obj.modifiers.new("Runtime_LOD0_DetailPreserving","DECIMATE"); dec.decimate_type="COLLAPSE"; dec.ratio=ratio
        bpy.ops.object.modifier_apply(modifier=dec.name)
runtime_triangles=sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in list(export_col.objects) if o.type=="MESH")
source_triangles=sum(len(p.vertices)-2 for o in col.objects if o.type=="MESH" for p in o.data.polygons)
bpy.ops.object.select_all(action="DESELECT")
for o in list(export_col.objects):o.select_set(True)
bpy.context.view_layer.objects.active=export_root
bpy.ops.export_scene.gltf(
    filepath=str(MD/"ripper_bone_executioner.glb"),export_format="GLB",
    use_selection=True,export_apply=True,export_materials="EXPORT",
    export_cameras=False,export_lights=False,export_image_format="JPEG",export_image_quality=72,
    export_draco_mesh_compression_enable=os.getenv("WARIACJA_DRACO","0")=="1",export_draco_mesh_compression_level=8,
    export_draco_position_quantization=15,export_draco_normal_quantization=12,
    export_draco_texcoord_quantization=12,export_draco_color_quantization=8,
    export_draco_generic_quantization=12
)
bpy.ops.object.select_all(action="SELECT"); bpy.context.view_layer.objects.active=root
if os.getenv("WARIACJA_RUNTIME_ONLY","0") != "1":
    bpy.ops.wm.save_as_mainfile(filepath=str(SD/"ripper_bone_executioner.blend"))
    bpy.ops.render.render(write_still=True)
manifest={
 "asset_id":"ripper_bone_executioner","style":"Hand Painted Grimdark Predatory Realism","format":"GLB",
 "forward":"+Z","target_height":2.6,"target_radius":1.15,"source_highpoly_triangles":source_triangles,
 "runtime_lod0_triangles":runtime_triangles,"albedo_textures":9,"texture_resolution":512,
 "albedo_format":"JPEG quality 72","geometry_compression":"Draco level 8" if os.getenv("WARIACJA_DRACO","0")=="1" else "Uncompressed source GLB",
 "weakpoint":"WEAKPOINT_CHEST_CORE","weakpoint_world_local":[0,1.34,.62],
 "weapon_arm_pivot":"RUNTIME_RIPPER_WEAPON_ARM",
 "source_blend":None if os.getenv("WARIACJA_RUNTIME_ONLY","0")=="1" else "art/blender/source/ripper_bone_executioner.blend",
 "preview":None if os.getenv("WARIACJA_RUNTIME_ONLY","0")=="1" else "art/previews/ripper_bone_executioner_preview.jpg",
 "notes":"Asymmetric executioner with split iron helm, exposed ribs, torn blood leather apron, serrated crescent cleaver and articulated weapon arm. Preserve existing Ripper HP, speed, radius, damage and 4.6s charge sequence."
}
with open(MD/"ripper_bone_executioner.manifest.json","w") as f:json.dump(manifest,f,indent=2)
print("RIPPER_ASSET_DONE",json.dumps(manifest))
