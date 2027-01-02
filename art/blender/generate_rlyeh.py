"""Original R'lyeh abyssal heavy infantry, authored directly at game scale.

Run: blender -b --python art/blender/generate_rlyeh.py
The mesh is intentionally runtime-budgeted at source, so no geometry loss through
automatic decimation. All shape coordinates use game Y-up; exported glTF is +Z forward.
"""
import bpy, bmesh, math, os, json
from pathlib import Path
import numpy as np
from mathutils import Vector
from math import sin, cos, pi

ROOT=Path(os.environ.get("WARIACJA_ROOT",Path.cwd()))
OUT=ROOT/"src/assets/models"; OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.unit_settings.system="METRIC"
col=bpy.data.collections.new("RLYEH | Abyssal Sentinel"); scene.collection.children.link(col)
root=bpy.data.objects.new("RLYEH_ROOT",None); col.objects.link(root)
root["gameForward"]="+Z"; root["radius"]=1.1; root["height"]=2.5
root["weakpoint"]="0,1.26,0.756"; root["originalArt"]="Chitinous amphibian revenant"
rnd=np.random.default_rng(20270102)
def to_b(p): return (p[0],-p[2],p[1])
def empty(n,p,parent=root):
    o=bpy.data.objects.new(n,None); col.objects.link(o); o.parent=parent; o.location=to_b(p); return o
def image(n,rgb,normal=False):
    a=np.ones((rgb.shape[0],rgb.shape[1],4),np.float32); a[:,:,:3]=rgb
    im=bpy.data.images.new(n,width=rgb.shape[1],height=rgb.shape[0],alpha=False)
    if normal: im.colorspace_settings.name="Non-Color"
    im.pixels.foreach_set(a.ravel()); im.pack(); return im
# Authored PBR texels: elongated striations, fine sea-scouring, pits and mineral veins.
sz=512
u,v=np.meshgrid(np.linspace(0,1,sz,endpoint=False),np.linspace(0,1,sz,endpoint=False))
def maps(n,d,l,seed,style):
    rand=np.random.default_rng(seed); grain=rand.random((sz,sz))-.5
    warp=np.sin(u*19+v*9+seed)*.8+np.cos(v*17-u*26)*.5
    waves=np.sin((u*22+warp)*2*pi)
    veins=np.exp(-np.abs(np.sin((u*6+v*2+warp*.25)*pi))*17)
    pits=np.maximum(0,np.sin(u*190+v*95)*np.sin(v*201-u*81))**8
    broad=.5+.2*np.sin(u*14+v*19+seed)+.16*np.cos(v*22-u*11)+.09*waves-.12*pits
    if style=="shell": h=.35*waves+.08*veins+.13*grain-.35*pits
    elif style=="flesh": h=.43*np.sin((v*39+warp)*2*pi)+.12*grain-.18*veins
    else: h=.3*waves+.11*grain-.23*pits
    t=np.clip(broad+grain*.07-veins*.07,0,1)
    color=np.array(d)[None,None,:]*(1-t[:,:,None])+np.array(l)[None,None,:]*t[:,:,None]
    dy,dx=np.gradient(h); normal=np.stack([-dx*1.35,-dy*1.35,np.ones_like(h)],axis=-1)
    normal=normal/np.linalg.norm(normal,axis=-1,keepdims=True)*.5+.5
    return image(n+"_BaseColor",color), image(n+"_Normal",normal,True)
def mat(n,d,l,rough,metal,seed,style,emit=None):
    m=bpy.data.materials.new(n); m.diffuse_color=(*l,1); m.use_nodes=True
    nt=m.node_tree; bs=nt.nodes.get("Principled BSDF")
    bs.inputs["Roughness"].default_value=rough; bs.inputs["Metallic"].default_value=metal
    a,normal=maps(n,d,l,seed,style)
    tex=nt.nodes.new("ShaderNodeTexImage"); tex.image=a; nt.links.new(tex.outputs["Color"],bs.inputs["Base Color"])
    im=nt.nodes.new("ShaderNodeTexImage"); im.image=normal
    norm=nt.nodes.new("ShaderNodeNormalMap"); norm.inputs["Strength"].default_value=.55; nt.links.new(im.outputs["Color"],norm.inputs["Color"]); nt.links.new(norm.outputs["Normal"],bs.inputs["Normal"])
    if emit: bs.inputs["Emission Color"].default_value=(*emit,1); bs.inputs["Emission Strength"].default_value=.60
    return m
shell=mat("Rlyeh_SaltScoured_Chitin",(.014,.028,.034),(.08,.22,.21),.57,.14,11,"shell")
bone=mat("Rlyeh_Fossilised_Spines",(.095,.092,.081),(.52,.51,.43),.71,.04,23,"bone")
flesh=mat("Rlyeh_Mottled_Tendons",(.019,.006,.02),(.18,.062,.105),.65,.02,32,"flesh")
ink=mat("Rlyeh_Black_Maw",(.006,.008,.01),(.035,.045,.04),.82,0,41,"flesh")
eye=mat("Rlyeh_Amber_Weakpoint",(.12,.020,.004),(.64,.26,.025),.24,.05,47,"flesh",(.65,.075,.004))
# Aggregate each material per articulation, with proper UVs & welded seam-free rings.
class MeshBatch:
    def __init__(self,parent,origin):self.parent=parent;self.origin=Vector(origin);self.batches={}
    def add(self,m,verts,faces,uvs):
        v,f,u=self.batches.setdefault(m,([],[],[])); off=len(v)
        v.extend([to_b(Vector(p)-self.origin) for p in verts]); f.extend([tuple(off+j for j in q) for q in faces]);u.extend(uvs)
    def mesh(self,name):
        out=[]
        for m,(v,f,u) in self.batches.items():
            me=bpy.data.meshes.new(name+"_"+m.name); me.from_pydata(v,[],f); me.update()
            # Each polygon's U crosses the cylindrical seam correctly.
            uv=me.uv_layers.new(name="UVMap")
            for poly in me.polygons:
                poly.use_smooth=True
                us=[u[me.loops[l].vertex_index][0] for l in poly.loop_indices]
                seam=max(us)-min(us)>.55
                for l in poly.loop_indices:
                    a,b=u[me.loops[l].vertex_index];uv.data[l].uv=(a+1 if seam and a<.45 else a,b)
            bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(me);bm.free()
            ob=bpy.data.objects.new(name+"_"+m.name,me);col.objects.link(ob);ob.parent=self.parent;me.materials.append(m);out.append(ob)
        return out
def surface(batch,m,nr,ns,pos):
    verts=[]; uv=[]; faces=[]
    for i in range(nr+1):
        for j in range(ns):
            verts.append(pos(i/nr,j/ns*2*pi))
            uv.append((j/ns,i/nr))
    for i in range(nr):
        for j in range(ns):
            a=i*ns+j; b=i*ns+(j+1)%ns;faces.append((a,b,b+ns,a+ns))
    # Closed ends; avoid spurious n-gon normals from coincident zero-radius rings.
    faces.append(tuple(reversed(range(ns))));faces.append(tuple(range(nr*ns,(nr+1)*ns)))
    batch.add(m,verts,faces,uv)
def ellipsoid(b,m,p,s,ns=18,nr=12,rib=0):
    def pos(t,a):
        phi=(t-.5)*pi*.9995; w=cos(phi)
        mod=1+rib*(sin(a*5+phi*2)*.65+sin(a*11+phi*5)*.35)
        return (p[0]+s[0]*w*cos(a)*mod,p[1]+s[1]*sin(phi),p[2]+s[2]*w*sin(a)*mod)
    surface(b,m,nr,ns,pos)
def catmull(points,t):
    z=t*(len(points)-1);i=min(int(z),len(points)-2);q=z-i
    p0=points[max(0,i-1)];p1=points[i];p2=points[i+1];p3=points[min(len(points)-1,i+2)]
    return .5*((2*p1)+(-p0+p2)*q+(2*p0-5*p1+4*p2-p3)*q*q+(-p0+3*p1-3*p2+p3)*q*q*q)
def tube(b,m,pts,r0,r1,steps=20,sides=10,flutes=0,oval=1):
    P=list(map(Vector,pts))
    def pos(t,a):
        p=catmull(P,t); tang=(catmull(P,min(1,t+.001))-catmull(P,max(0,t-.001))).normalized()
        side=tang.cross(Vector((0,0,1)))
        if side.length<.05:side=tang.cross(Vector((0,1,0)))
        side.normalize(); front=tang.cross(side).normalized()
        r=max(.003,r0*(1-t)**.81+r1*t)
        r*=1+flutes*sin(a*5+t*9)
        return p+side*(r*cos(a)*oval)+front*(r*sin(a)/oval)
    surface(b,m,steps,sides,pos)
def ring(b,m,p,rx,ry,r,ns=28,nr=7):
    vs=[];uv=[];fs=[]
    for i in range(ns):
        a=i/ns*2*pi
        for j in range(nr):
            z=j/nr*2*pi
            vs.append((p[0]+(rx+r*cos(z))*cos(a),p[1]+(ry+r*cos(z))*sin(a),p[2]+r*sin(z)));uv.append((i/ns,j/nr))
    for i in range(ns):
        for j in range(nr):fs.append((i*nr+j,((i+1)%ns)*nr+j,((i+1)%ns)*nr+(j+1)%nr,i*nr+(j+1)%nr))
    b.add(m,vs,fs,uv)
# Distinct hunched, tapered carapace with split facial plates and two armored stilt legs.
body=MeshBatch(root,(0,0,0))
profile=[Vector(x) for x in [(0.01,.26,.01),(.40,.48,.31),(.49,.86,.37),(.66,1.16,.52),(.72,1.53,.48),(.55,1.86,.42),(.38,2.1,.37),(.10,2.27,.12),(.01,2.31,.01)]]
def mantle_pos(t,a):
    rx,y,rz=catmull(profile,t);flute=1+.075*cos(a*7+t*6)+.035*sin(a*13+t*12)
    return (rx*cos(a)*flute,y,rz*sin(a)*flute-.10*t)
surface(body,shell,26,32,mantle_pos)
# Collar and muscular shoulders, not a featureless sphere.
for side in [-1,1]:
    ellipsoid(body,flesh,(side*.54,1.49,.12),(.28,.29,.26),18,12,.09)
    # Layered chitin plates overlap along each shoulder.
    for i in range(3):
        y=1.84-i*.24; x=side*(.42+.065*i)
        tube(body,shell,[(x*.55,y,.22),(x,y+.05,.37),(side*(.78+i*.035),y-.07,.20),(side*(.82+i*.02),y-.19,-.10)],.15,.025,13,12,.18,.72)
    # Rib crescents sweep around the chest-eye without obscuring it.
    for i in range(5):
        y=1.72-i*.176
        tube(body,bone,[(side*.22,y,.47),(side*.46,y-.04,.46),(side*.65,y-.11,.28),(side*.45,y-.12,-.14)],.072,.022,10,9,.09)
        tube(body,ink,[(side*.38,y-.085,.44),(side*.58,y-.15,.34),(side*.6,y-.18,.10)],.033,.014,7,8)
    # Crown horns and asymmetric cheek-fins
    tube(body,bone,[(side*.23,2.06,-.06),(side*.50,2.23,-.16),(side*.54,2.42,-.33),(side*.40,2.50,-.49)],.16,.008,17,12,.13)
    for i in range(4):
        tube(body,shell,[(side*.33,2.03-i*.11,.14),(side*(.45+i*.034),2.02-i*.12,.34),(side*(.30+i*.05),1.85-i*.13,.43)],.10,.01,9,10,.12,.62)
# Scowling eyeless cranial visor; nightmare mouth & uneven teeth.
ellipsoid(body,ink,(0,1.99,.31),(.27,.29,.21),24,14)
for side in [-1,1]:
    tube(body,shell,[(side*.04,2.28,.15),(side*.26,2.21,.38),(side*.31,2.05,.44),(side*.17,1.93,.53)],.15,.023,16,12,.16,.72)
    for i in range(4):
        x=side*(.052+i*.05)
        tube(body,bone,[(x,2.09,.49),(x+side*.014,2.03,.54),(x+side*.023,1.94+(i%2)*.034,.58)],.029,.003,7,7,.07)
for side in [-1,1]:
    # Dried ridges of split shell, raw tendons under each fractured shoulder.
    for j in range(3):
        y=1.72-j*.21
        tube(body,flesh,[(side*.46,y,.43),(side*.56,y-.01,.48),(side*.62,y-.09,.39)],.027,.012,9,7)
        tube(body,bone,[(side*.61,y+.04,-.20),(side*(.78+(side>0)*.06),y+.08,-.37),(side*.73,y+.20,-.52)],.069,.004,10,9,.12,.65)
    for j in range(2):
        x=side*(.13+j*.10)
        tube(body,flesh,[(x,2.24,.32),(x+side*.04,2.15,.42),(x+side*.025,2.07,.46)],.024,.008,8,7)
for k in range(5):
    y=.67+k*.31
    tube(body,shell,[(0,y,-.37),(0,y+.14,-.60),(0,y+.32,-.61-.03*k),(0,y+.37,-.48)],.16,.01,10,10,.17,.48)
# Real chest socket with annular bony ridges and orange vertical pupil.
center=(0,1.26,.756)
ellipsoid(body,ink,(0,1.26,.61),(.39,.40,.16),24,14)
ring(body,flesh,(0,1.26,.66),.34,.35,.066)
ring(body,bone,(0,1.26,.69),.38,.40,.034)
for i in range(12):
    a=i*2*pi/12
    tube(body,bone,[(cos(a)*.38,1.26+sin(a)*.395,.68),(cos(a)*.405,1.26+sin(a)*.42,.73),(cos(a)*.34,1.26+sin(a)*.34,.76)],.032,.006,5,7)
# Non-deforming authoritative alignment marker at the exact original sclera centre.
body.mesh("RLYEH_ARMOR")
mark=empty("WEAKPOINT_CHEST",center)
core=MeshBatch(root,(0,0,0))
ellipsoid(core,eye,center,(.274,.28,.11),30,18,.025)
ellipsoid(core,ink,(0,1.26,.858),(.066,.218,.019),16,14)
for y in [1.13,1.38]:
    # restrained scar-dark pupil-edge detail, not another weak point.
    tube(core,flesh,[(-.07,y,.85),(.0,y+.02,.87),(.07,y,.85)],.009,.006,6,6)
core.mesh("RLYEH_OCULUS")
# Separate articulated tentacles attached at actual hips/shoulders. Four thick
# feeding arms and two smaller throat tendrils, with rows of suckers.
tentacle_specs=[
    ((-.64,1.65,.04),[(-.64,1.65,.04),(-.91,1.41,.22),(-1.04,1.08,.56),(-.88,.75,.80),(-.70,.94,1.01)],.18),
    ((.65,1.68,.02),[(.65,1.68,.02),(.97,1.45,.16),(1.01,1.11,.48),(.86,.95,.79),(.70,1.19,.97)],.19),
    ((-.40,.92,.19),[(-.40,.92,.19),(-.68,.73,.39),(-.72,.59,.64),(-.55,.72,.92),(-.34,.89,1.01)],.145),
    ((.44,.95,.16),[(.44,.95,.16),(.74,.73,.42),(.78,.62,.65),(.64,.74,.85),(.42,.93,1.02)],.16),
    ((-.15,1.96,.43),[(-.15,1.96,.43),(-.25,1.80,.52),(-.34,1.70,.78),(-.24,1.53,.93)],.075),
    ((.17,1.94,.45),[(.17,1.94,.45),(.28,1.79,.55),(.39,1.68,.78),(.33,1.55,.86)],.078),
]
for i,(origin,pts,r) in enumerate(tentacle_specs):
    part=empty("RLYEH_TENTACLE_"+str(i),origin);b=MeshBatch(part,origin)
    tube(b,shell,pts,r,.013,24 if i<4 else 16,14 if i<4 else 10,.13)
    P=list(map(Vector,pts))
    for j in range(2,7 if i<4 else 5):
        t=j/8;pos=catmull(P,t);rr=r*(1-t)**.81+.013*t
        # Fleshy longitudinal suction cups on the facing surface of the arm.
        for side in (-1,1) if i<4 else (0,):
            p=(pos.x+side*rr*.48,pos.y,pos.z+rr*.66); s=rr*.47
            ring(b,flesh,p,s,s*.86,max(.006,s*.25),12,5)
            ellipsoid(b,ink,(p[0],p[1],p[2]-.008),(s*.60,s*.5,.014),10,6)
    b.mesh("RLYEH_APPENDAGE_"+str(i))
# Two digitigrade legs have genuine caudal ankles and three talons, grounded
# near y=0. No visual floor wobble is introduced in gameplay.
for i,side in enumerate((-1,1)):
    origin=(side*.32,.72,-.09);part=empty("RLYEH_LEG_"+str(i),origin);b=MeshBatch(part,origin)
    tube(b,flesh,[origin,(side*.49,.56,-.27),(side*.38,.31,-.26),(side*.40,.12,.00)],.22,.13,19,14,.12)
    tube(b,shell,[(side*.4,.66,-.08),(side*.53,.49,-.13),(side*.45,.28,.00),(side*.46,.15,.13)],.19,.078,16,12,.16,.70)
    for j in range(3):
        x=side*.43+(j-1)*.12
        tube(b,bone,[(x,.14,.08),(x,.085,.24),(x,.045,.34),(x,.029,.42)],.066,.007,11,9,.1)
    b.mesh("RLYEH_DIGIT_"+str(i))
# Export clean Y-up root and packed PBR materials.
bpy.ops.object.select_all(action="DESELECT")
for o in col.objects:o.select_set(True)
bpy.context.view_layer.objects.active=root
asset=OUT/"rlyeh_abyssal_sentinel.raw.glb"
bpy.ops.export_scene.gltf(filepath=str(asset),export_format="GLB",use_selection=True,export_yup=True,export_apply=True,export_image_format="AUTO")
tri=sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in col.objects if o.type=="MESH")
draws=sum(o.type=="MESH" for o in col.objects)
manifest={"asset":"rlyeh_abyssal_sentinel","authoring":"Original Blender procedural mesh, no third-party art","triangleCountSource":tri,"draws":draws,"textureResolution":512,"textureMaps":10,"root":"RLYEH_ROOT","weakPoint":[0,1.26,.756],"tentaclePivots":6,"legPivots":2,"gameHeight":2.5,"gameRadius":1.1}
(OUT/"rlyeh_abyssal_sentinel.manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
print("RLYEH_MANIFEST",manifest)
if os.environ.get("WARIACJA_RENDER_PREVIEW")=="1":
    scene.render.engine="BLENDER_EEVEE_NEXT";scene.eevee.taa_render_samples=24
    scene.render.resolution_x=900;scene.render.resolution_y=900;scene.render.resolution_percentage=100
    scene.world.color=(.055,.065,.09)
    def aim(o,target):o.rotation_euler=(Vector(to_b(target))-o.location).to_track_quat("-Z","Y").to_euler()
    def light(n,loc,color,power,size):
        l=bpy.data.lights.new(n,"AREA"); l.color=color;l.energy=power;l.shape="DISK";l.size=size
        ob=bpy.data.objects.new(n,l);scene.collection.objects.link(ob);ob.location=to_b(loc);aim(ob,(0,1.2,0))
    light("Key",(-3,4,4),(1,.79,.53),600,3);light("Rim",(3,4,-3),(.25,.68,.85),900,2);light("Fill",(2,1.8,4),(.45,.55,.72),200,3)
    cam=bpy.data.cameras.new("PreviewCamera");ob=bpy.data.objects.new("PreviewCamera",cam);scene.collection.objects.link(ob);ob.location=to_b((3,1.55,5));aim(ob,(0,1.23,.1));scene.camera=ob;cam.type="ORTHO";cam.ortho_scale=3.3
    scene.render.film_transparent=False;scene.render.image_settings.file_format="PNG";scene.render.filepath=str(ROOT/"qa-rlyeh-blender.png");bpy.ops.render.render(write_still=True)
