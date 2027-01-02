"""Original Arachnid for Wariacja-FPS, generated deterministically in Blender 4.x.
Runtime game coordinates are metres, X sideways, Y up, Z forward. Blender
coordinates are transformed once to preserve exact authored suspension pivots.
Run: blender -b -t 4 --python art/blender/generate_arachnid.py
Set WARIACJA_RUNTIME_ONLY=1 to skip the preview / editable .blend.
"""
import bpy, math, os, json
from pathlib import Path
from mathutils import Vector
import numpy as np
from math import sin, cos, pi

rootdir=Path(os.environ.get('WARIACJA_ROOT',Path.cwd()))
models=rootdir/'src/assets/models'; previews=rootdir/'art/previews'; src=rootdir/'art/blender/source'
for d in (models,previews,src): d.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
sc=bpy.context.scene
sc.unit_settings.system='METRIC'
col=bpy.data.collections.new('OSSUARY ARACHNID — venom hunter');sc.collection.children.link(col)

def to_bl(v):return (v[0],-v[2],v[1])

def empty(name,pos=(0,0,0),parent=None):
    obj=bpy.data.objects.new(name,None);col.objects.link(obj);obj.parent=parent;obj.location=to_bl(pos);return obj
root=empty('ARACHNID_ROOT');root['asset_id']='arachnid_ossuary';root['source']='Original procedural sculpture; no third party art.'

# Painted albedo and normal detail. All maps are actual embedded glTF image textures.
def maps(name,dark,light,seed,size=512):
    rng=np.random.default_rng(seed)
    t=np.linspace(0,1,size,endpoint=False,dtype=np.float32);u,v=np.meshgrid(t,t)
    g=rng.normal(0,.045,(size,size)).astype(np.float32)
    broad=.5+.16*np.sin(u*19+v*11+seed)+.10*np.sin(v*41-u*6+seed)
    scale=(.5+.5*np.sin((u*33+np.sin(v*45+seed)*.45)*2*pi))**8
    strata=.5+.5*np.sin((v*20+np.sin(u*17+seed)*1.25)*2*pi)
    seams=(.5+.5*np.cos((u*11+np.sin(v*15+seed)*.70)*2*pi))**21
    h=np.clip(broad+strata*.12+g*.35-seams*.2+scale*.06,0,1)
    f=np.clip(h+g-.09*seams,0,1)[...,None]
    rgb=np.array(dark,dtype=np.float32)*(1-f)+np.array(light,dtype=np.float32)*f
    def image(n,pix,linear=False):
        i=bpy.data.images.new(n,width=size,height=size,alpha=False,float_buffer=False)
        if linear:i.colorspace_settings.name='Non-Color'
        rgba=np.concatenate([pix,np.ones((size,size,1),dtype=np.float32)],axis=2).astype(np.float32)
        i.pixels.foreach_set(rgba.ravel());i.pack();return i
    dy,dx=np.gradient(h); normal=np.stack([-dx*3.4,-dy*3.4,np.ones_like(h)],axis=-1)
    normal=normal/np.linalg.norm(normal,axis=-1,keepdims=True)
    return image(name+'_BC',rgb),image(name+'_N',normal*.5+.5,True)

def material(name,dark,light,rough,seed,emission=None,normal_strength=.55):
    m=bpy.data.materials.new(name);m.use_nodes=True;m.use_backface_culling=True;m.diffuse_color=(*light,1)
    bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=0.0
    bc,n=maps(name,dark,light,seed)
    for i,typ in [(bc,'Base Color'),(n,'Normal')]:
        it=m.node_tree.nodes.new('ShaderNodeTexImage');it.image=i
        if typ=='Normal':
            nm=m.node_tree.nodes.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=normal_strength
            m.node_tree.links.new(it.outputs['Color'],nm.inputs['Color']);m.node_tree.links.new(nm.outputs['Normal'],bs.inputs[typ])
        else:m.node_tree.links.new(it.outputs['Color'],bs.inputs[typ])
    if emission:
        bs.inputs['Emission Color'].default_value=(*emission,1);bs.inputs['Emission Strength'].default_value=.7
    return m
shell=material('Arachnid_Chitin_Obsidian',(.013,.025,.02),(.22,.31,.24),.69,23)
plate=material('Arachnid_Weathered_Carapace',(.027,.032,.025),(.35,.38,.26),.64,43)
membrane=material('Arachnid_Venom_Membrane',(.095,.12,.021),(.42,.64,.12),.51,63,(.08,.16,.012),.38)
flesh=material('Arachnid_Exposed_Maroon_Sinew',(.032,.009,.009),(.25,.075,.045),.76,81)
bone=material('Arachnid_Old_Ivory',(.095,.07,.029),(.68,.57,.30),.53,97)
eye=material('Arachnid_Amber_Ocellus',(.09,.021,.006),(.47,.19,.021),.37,111,(.45,.09,.007),.19)

# A lightweight mesh builder lets each limb retain articulation and minimizes draw calls.
class Geometry:
    def __init__(self):self.meshes={}
    def add(self,mat,verts,uv,faces,flip=False):
        V,U,F=self.meshes.setdefault(mat,([],[],[]));offset=len(V)
        V.extend(verts);U.extend(uv);F.extend(tuple(offset+i for i in (f[::-1] if flip else f)) for f in faces)
    def ellipsoid(self,mat,c,r,segments=32,rings=20,ridge=0,seed=0,axis=None):
        c=Vector(c);verts=[];uv=[];faces=[]
        for j in range(rings+1):
            theta=pi*j/rings
            for i in range(segments+1):
                phi=2*pi*i/segments;rr=1+ridge*(sin(7*phi+seed)*sin(theta)**2*.52+cos(8*theta+3*phi+seed)*sin(theta)*.48)
                p=Vector((sin(theta)*cos(phi)*r[0]*rr,cos(theta)*r[1]*rr,sin(theta)*sin(phi)*r[2]*rr))
                if axis is not None:p=axis@p
                verts.append(c+p);uv.append((i/segments,j/rings))
        for j in range(rings):
            for i in range(segments):
                a=j*(segments+1)+i;b=a+segments+1
                if j!=0:faces.append((a,a+1,b))
                if j!=rings-1:faces.append((a+1,b+1,b))
        self.add(mat,verts,uv,faces)
    def sweep(self,mat,points,radii,sides=12,ridges=0):
        pts=[Vector(p) for p in points];verts=[];uv=[];faces=[]
        for j,p in enumerate(pts):
            direction=(pts[min(j+1,len(pts)-1)]-pts[max(j-1,0)]).normalized()
            ref=Vector((0,1,0)) if abs(direction.y)<.9 else Vector((1,0,0))
            normal=direction.cross(ref).normalized();binormal=direction.cross(normal)
            rad=radii[j]
            for i in range(sides+1):
                ang=2*pi*i/sides;rr=rad*(1+ridges*cos(ang*5+j*.35))
                verts.append(p+(normal*cos(ang)+binormal*sin(ang))*rr);uv.append((i/sides,j/(len(pts)-1)))
        for j in range(len(pts)-1):
            for i in range(sides):
                a=j*(sides+1)+i;b=a+sides+1;faces.extend([(a,a+1,b),(a+1,b+1,b)])
        # closed tip ends, with actual cap faces
        verts.extend([pts[0],pts[-1]]);uv.extend([(.5,0),(.5,1)])
        for i in range(sides):faces.extend([(len(verts)-2,i+1,i),(len(verts)-1,(len(pts)-1)*(sides+1)+i,(len(pts)-1)*(sides+1)+i+1)])
        self.add(mat,verts,uv,faces)
    def build(self,name,pivot=(0,0,0),parent=root):
        pivot=Vector(pivot);V=[];UV=[];faces=[];mat_indexes=[];materials=list(self.meshes)
        for idx,m in enumerate(materials):
            verts,uv,fac=self.meshes[m];off=len(V);V.extend(to_bl(v-pivot) for v in verts);UV.extend(uv);faces.extend(tuple(off+k for k in f) for f in fac);mat_indexes.extend([idx]*len(fac))
        mesh=bpy.data.meshes.new(name+'_Geometry');mesh.from_pydata(V,[],faces);mesh.update()
        ob=bpy.data.objects.new(name,mesh);col.objects.link(ob);ob.parent=parent;ob.location=to_bl(pivot)
        for m in materials:mesh.materials.append(m)
        for f,idx in zip(mesh.polygons,mat_indexes):f.material_index=idx;f.use_smooth=True
        uvl=mesh.uv_layers.new(name='SurfaceUV')
        for loop in mesh.loops:uvl.data[loop.index].uv=UV[loop.vertex_index]
        # Geometry was constructed manifold by parametric rings; fix winding consistently.
        bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob
        bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
        return ob

def smooth_path(a,b,c,steps=9):
    a,b,c=Vector(a),Vector(b),Vector(c)
    return [(1-t)**2*a+2*t*(1-t)*b+t*t*c for t in (i/(steps-1) for i in range(steps))]

# Cephalothorax and tapered serrated plate; original weakpoint is (0,.88,-.7).
body=Geometry()
body.ellipsoid(shell,(0,.68,.13),(.44,.35,.60),40,23,.09,2)
body.ellipsoid(plate,(0,.77,.24),(.48,.25,.5),40,18,.12,3)
body.ellipsoid(flesh,(0,.49,.40),(.31,.22,.35),24,16,.07,2)
body.ellipsoid(shell,(0,.72,.59),(.30,.23,.24),28,18,.10,1)
body.ellipsoid(flesh,(0,.64,-.25),(.23,.18,.32),24,14,.08,4)
# Four overlapping shell plates, articulated-looking but grouped with the thorax.
for side in (-1,1):
    for i in range(4):
        z=.53-i*.21
        body.ellipsoid(plate,(side*.29,.88-i*.026,z),(.20,.15,.22),22,14,.16,i+side)
        body.sweep(shell,[(side*.34,.86,z-.08),(side*.46,.95,z-.15),(side*.55,.85,z-.20)],[.095,.055,.006],10,.08)
    body.sweep(bone,[(side*.13,.88,.62),(side*.22,1.05,.64),(side*.35,1.12,.52)],[.055,.035,.005],12,.04)
# Eight amber ocelli in a realistic irregular double row. Socket lips are chitin.
for side in (-1,1):
    for idx,(x,y,z,sz) in enumerate([(.095,.84,.78,.062),(.21,.82,.71,.043),(.13,.96,.68,.049),(.25,.90,.63,.033)]):
        body.ellipsoid(shell,(side*x,y,z+.018),(sz*1.35,sz*1.3,sz*.65),18,12,.06,idx)
        body.ellipsoid(eye,(side*x,y,z+.046),(sz,sz*.85,sz*.72),20,14,.025,idx)
body.build('ARACHNID_BODY_RUNTIME')
# Vulnerable distended abdomen: visibly toxic core, bruised patches and split shell ribs.
abd=Geometry();anchor=(0,.88,-.7)
abd.ellipsoid(membrane,anchor,(.48,.46,.64),48,28,.08,3)
for i in range(6):
    z=-.30-i*.135; width=.45*(1-.05*i)
    # segmented outer dorsal plates leave belly and rear lumen exposed
    abd.ellipsoid(plate,(0,1.18-i*.014,z), (width,.13,.14),28,14,.17,i)
    for side in (-1,1):
        points=smooth_path((side*.04,1.25-i*.015,z),(side*.56,1.3-i*.03,z-.02),(side*width,.88,z-.03),7)
        abd.sweep(shell,points,[.04+.012*sin(pi*j/6) for j in range(7)],10,.08)
for side in (-1,1):
    for i in range(4):
        z=-.52-i*.16; x=side*(.35-.035*i)
        abd.sweep(flesh,smooth_path((x,1.02,z+.08),(side*.55,.85,z),(side*.18,.58,z-.09),7),[.024,.03,.032,.029,.026,.018,.009],10)
# Put the actual weakpoint pivot exactly at the authored neutral abdomen center.
abd.build('WEAKPOINT_ARACHNID_ABDOMEN',anchor)
# Venom mouth: independent paired scything chelicerae, ivory hook and blood-dark muscle.
for s,i in [(-1,0),(1,1)]:
    p=(s*.16,.56,.63);jaw=Geometry()
    jaw.ellipsoid(flesh,(s*.18,.54,.75),(.13,.15,.19),24,16,.10,i)
    jaw.ellipsoid(flesh,(s*.21,.59,.78),(.10,.12,.12),20,12,.12,i)
    points=smooth_path((s*.19,.52,.78),(s*.31,.31,1.03),(s*.06,.24,.99),13)
    jaw.sweep(bone,points,[.09*(1-j/12)**.65+.005 for j in range(13)],16,.08)
    jaw.sweep(bone,smooth_path((s*.26,.48,.80),(s*.39,.40,.92),(s*.34,.30,.96),8),[.04*(1-j/7)+.004 for j in range(8)],10,.06)
    jaw.build('ARACHNID_MANDIBLE_'+str(i),p)
# Eight articulated legs with fluted, asymmetric chitin exoskeletons and sharply angled tarsi.
# Their high knee silhouette identifies the species from any direction.
for side in (-1,1):
    for i in range(4):
        k=(0 if side==-1 else 4)+i
        hip=Vector((side*.34,.66,.42-i*.25))
        knee=Vector((side*(.70+.08*sin(pi*i/3)),1.02+.1*(1-i/3),.64-i*.39))
        ankle=Vector((side*(.89+.10*sin(pi*i/3)),.19,.7-i*.49))
        toe=Vector((side*(1.01+.08*sin(pi*i/3)),.018,.94-i*.62))
        leg=Geometry();leg.ellipsoid(shell,hip,(.135,.145,.135),24,17,.10,k)
        leg.sweep(shell,smooth_path(hip,knee+Vector((side*-.13,.03,0)),knee,11),[.108-.033*j/10+.018*sin(pi*j/10) for j in range(11)],16,.10)
        leg.ellipsoid(shell,knee,(.113,.13,.11),24,16,.13,k)
        leg.sweep(shell,smooth_path(knee,knee.lerp(ankle,.46)+Vector((side*.06,.04,0)),ankle,13),[.088-.057*j/12+.015*sin(pi*j/12) for j in range(13)],16,.12)
        leg.sweep(bone,smooth_path(ankle,ankle.lerp(toe,.65)+Vector((0,.025,0)),toe,9),[.049*(1-j/8)**.8+.003 for j in range(9)],12,.08)
        # Serrated edges and hooked knee spines, integrated with shell geometry.
        for j in range(3):
            a=knee.lerp(ankle,.16+j*.21)
            leg.sweep(shell,[a,a+Vector((side*.09,.016,.045)),a+Vector((side*.12,-.06,.08))],[.038,.023,.003],9,.10)
        leg.sweep(bone,[knee+Vector((0,.035,0)),knee+Vector((side*.04,.17,-.03)),knee+Vector((side*.09,.23,-.09))],[.055,.027,.003],11,.07)
        leg.build('ARACHNID_LEG_'+str(k),hip)

# Export conventional Y-up binary without Blender's optional Draco binary. Build
# optimization and deterministic Draco high/low products use derive_arachnid_runtime.mjs.
bpy.ops.object.select_all(action='DESELECT')
for o in col.objects:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(models/'arachnid_ossuary_source.glb'),export_format='GLB',use_selection=True,export_yup=True,export_apply=True,export_texcoords=True,export_normals=True,export_materials='EXPORT',export_draco_mesh_compression_enable=False)
if not os.environ.get('WARIACJA_RUNTIME_ONLY'):
    bpy.ops.wm.save_as_mainfile(filepath=str(src/'arachnid_ossuary.blend'))
    # Studio preview: dark basalt-colored ground, three contrasting low-key lights.
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.01));floor=bpy.context.object
    fm=bpy.data.materials.new('Backdrop');fm.diffuse_color=(.033,.036,.028,1);floor.data.materials.append(fm)
    def point_at(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
    for name,power,color,pos,size in [('key',800,(.95,.72,.43),(3.1,-4,4.7),4),('rim',620,(.38,.67,.91),(-3.4,2.4,3.8),3),('fill',280,(.85,.94,.75),(1.2,2,2.8),4)]:
        bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.color=color;o.data.shape='DISK';o.data.size=size;point_at(o,(0,0,.7))
    bpy.ops.object.camera_add(location=(3.35,-4.75,2.45));cam=bpy.context.object;point_at(cam,(0,.20,.64));cam.data.lens=57;sc.camera=cam
    sc.world.color=(.04,.04,.04);sc.render.engine='CYCLES';sc.cycles.samples=40;sc.cycles.use_denoising=False
    sc.render.resolution_x=1000;sc.render.resolution_y=820;sc.render.resolution_percentage=100
    sc.render.image_settings.file_format='PNG';sc.render.filepath=str(previews/'arachnid_ossuary.png');bpy.ops.render.render(write_still=True)
