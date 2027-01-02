# Unidades: cm, ejes del taller (x ancho, y alto, z al frente). En Blender: (x,-z,y)/100
import bpy,bmesh,math,time,numpy as np
from mathutils import Matrix,Vector
def limpia():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def B(v):v=np.asarray(v,float);return np.stack([v[...,0],-v[...,2],v[...,1]],-1)/100
def A(v):v=np.asarray(v,float);return np.stack([v[...,0],v[...,2],-v[...,1]],-1)*100
def obj(n,V,F):
    m=bpy.data.meshes.new(n);m.from_pydata(B(V).tolist(),[],[list(map(int,f)) for f in F]);m.update();o=bpy.data.objects.new(n,m);bpy.context.collection.objects.link(o);return o
def verts(o):
    a=np.empty(len(o.data.vertices)*3);o.data.vertices.foreach_get('co',a);return A(a.reshape(-1,3))
def pon(o,V):o.data.vertices.foreach_set('co',B(V).ravel());o.data.update()
def normales(o):
    a=np.empty(len(o.data.vertices)*3);o.data.vertices.foreach_get('normal',a);a=a.reshape(-1,3);return np.stack([a[:,0],a[:,2],-a[:,1]],-1)
def aplica(o):
    d=bpy.context.evaluated_depsgraph_get();m=bpy.data.meshes.new_from_object(o.evaluated_get(d));o.modifiers.clear();o.data=m;return o
def curva(P,n=12):
    P=np.array(P,float);R=[]
    for i in range(len(P)):
        a,b,c,d=P[i-1],P[i],P[(i+1)%len(P)],P[(i+2)%len(P)]
        for t in np.arange(n)/n:R.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.array(R)
def extruye(n,pol,g,eje='x'):
    """pol en (z,y) si eje x; en (x,y) si eje z; en (x,z) si eje y"""
    k=len(pol);V=[]
    for s in(-1,1):
        for a,b in pol:V.append({'x':(s*g/2,b,a),'z':(a,b,s*g/2),'y':(a,s*g/2,b)}[eje])
    F=[[i,(i+1)%k,(i+1)%k+k,i+k] for i in range(k)]+[list(range(k))[::-1],list(range(k,2*k))]
    o=obj(n,V,F);bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(o.data);bm.free();return o
def remalla(o,vox,bisel=0,suave=4):
    if bisel:
        b=o.modifiers.new('b','BEVEL');b.width=bisel/100;b.segments=5;b.limit_method='ANGLE';b.angle_limit=math.radians(40)
    r=o.modifiers.new('r','REMESH');r.mode='VOXEL';r.voxel_size=vox/100
    if suave:s=o.modifiers.new('s','SMOOTH');s.factor=.5;s.iterations=suave
    return aplica(o)
def tela(o,fijo,ini=None,holgura=1.03,presion=3,cuadros=30,rig=15,flex=.5,masa=.25,grav=0):
    """Simula la tela: fijo = vértices cosidos; ini = posición inicial; holgura = tela de más"""
    H=float(np.mean(holgura))
    if ini is not None:pon(o,ini)
    g=o.vertex_groups.new(name='pin');g.add(np.nonzero(fijo)[0].tolist(),1.,'REPLACE')
    m=o.modifiers.new('c','CLOTH');s=m.settings;s.quality=6;s.mass=masa;s.tension_stiffness=s.compression_stiffness=rig;s.shear_stiffness=rig*.5;s.bending_stiffness=flex;s.air_damping=6;s.tension_damping=s.compression_damping=15
    s.vertex_group_mass='pin';s.shrink_min=1-H;s.use_pressure=True;s.uniform_pressure_force=presion;s.effector_weights.gravity=grav
    m.collision_settings.use_collision=False;m.point_cache.frame_end=cuadros;E=bpy.context.scene
    for f in range(1,cuadros+1):E.frame_set(f)
    d=bpy.context.evaluated_depsgraph_get();n=bpy.data.meshes.new_from_object(o.evaluated_get(d));o.modifiers.clear();o.data=n;o.vertex_groups.clear();E.frame_set(1);return o
def suaviza(o,n=2,f=.4):s=o.modifiers.new('s','SMOOTH');s.factor=f;s.iterations=n;return aplica(o)
def mueve(o,p=(0,0,0),rx=0,ry=0):
    V=verts(o);a=math.radians(rx);c,s=math.cos(a),math.sin(a);y,z=V[:,1].copy(),V[:,2].copy();V[:,1]=c*y-s*z;V[:,2]=s*y+c*z
    a=math.radians(ry);c,s=math.cos(a),math.sin(a);x,z=V[:,0].copy(),V[:,2].copy();V[:,0]=c*x+s*z;V[:,2]=-s*x+c*z;pon(o,V+np.array(p));return o
def espejo(o,n):
    V=verts(o);V[:,0]*=-1;F=[list(p.vertices)[::-1] for p in o.data.polygons];return obj(n,V,F)
def liso(o):o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons));return o
def capitone(n,w,h,g,cols,filas,hondo=4,vox=.9,bota=5.5,holg=1.05,pres=4,frunce=False,forma=None,hl=.45,bisel=4,marc=1.,corto=False,canto=False,fila=1.,**k):
    """Cojín acostado: x ancho, z largo, y grueso (cara buena arriba). cols/filas: posición de las costuras"""
    pol=forma or [(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)];o=remalla(extruye(n,pol,g,'y'),vox,bisel);V=verts(o);x,y,z=V.T;arr=(y>g*.5-1.2)
    bor=np.minimum(w/2-abs(x),h/2-abs(z));fd=np.clip((bor-1)/6,0,1);ini=V.copy();fijo=y<-g*.5+1.5;hun=np.zeros(len(V))
    dc=np.min([abs(x-c) for c in cols],0) if cols else np.full(len(V),99.);dc=np.where(z<filas[0]-vox,99.,dc) if corto else dc;df=np.min([abs(z-f) for f in filas],0) if filas else np.full(len(V),99.)
    db=np.hypot(dc,df);lin=np.minimum(dc,df)
    pr=hl*hondo*fd*marc+(1-hl)*hondo*np.exp(-(db/bota)**2);hun=pr*np.exp(-(lin/2.2)**2)+(1-hl)*hondo*np.exp(-(db/4)**2)*.25
    if fila<1: # costuras horizontales suaves: solo se cose cerca del botón
        q=(df<dc)&(db>2.2);hun=np.where(df<dc,hun*(fila+(1-fila)*np.exp(-(db/4)**2)),hun);lin=np.where(q,99.,lin)
    ini[:,1]-=np.where(y>0,hun*np.clip(y/(g/2),0,1),0);fijo|=arr&(lin<vox*.55)&(bor>3.5)
    if canto:fijo|=(bor<vox*.8)&(abs(y)<vox*.8) # costura del canto
    if frunce: # esquinas recogidas con elástico
        for sx in(-1,1):
            d=np.hypot(x-sx*w/2,z-h/2);q=np.exp(-(d/9)**2);ini[:,0]-=sx*q*2.2;ini[:,2]-=q*2.2
    tela(o,fijo,ini,holg,pres,**k);return o
# ---- materiales y toma
def rampa(t,n,cs):
    r=t.nodes.new('ShaderNodeValToRGB');e=r.color_ramp.elements
    while len(e)<len(cs):e.new(.5)
    for i,(p,c) in enumerate(cs):e[i].position=p;e[i].color=(*[((int(c[j:j+2],16)/255+.055)/1.055)**2.4 for j in(1,3,5)],1)
    t.links.new(n,r.inputs[0]);return r.outputs[0]
def mat_tela(n,cs,esc=9,brillo=.5,hilo=700,rel=.15):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];N=t.nodes.new;L=t.links.new;c=N('ShaderNodeTexCoord')
    a=N('ShaderNodeTexNoise');a.inputs['Scale'].default_value=esc;a.inputs['Detail'].default_value=9;a.inputs['Roughness'].default_value=.62;a.inputs['Distortion'].default_value=.15;L(c.outputs['Object'],a.inputs['Vector']);L(rampa(t,a.outputs[0],cs),b.inputs['Base Color'])
    f=N('ShaderNodeTexNoise');f.inputs['Scale'].default_value=hilo;L(c.outputs['Object'],f.inputs['Vector']);u=N('ShaderNodeBump');u.inputs['Strength'].default_value=rel;u.inputs['Distance'].default_value=.001;L(f.outputs[0],u.inputs['Height']);L(u.outputs[0],b.inputs['Normal'])
    b.inputs['Roughness'].default_value=.85;b.inputs['Sheen Weight'].default_value=brillo;b.inputs['Sheen Roughness'].default_value=.35;return m
def mat(n,c,r=.5):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*[((int(c[j:j+2],16)/255+.055)/1.055)**2.4 for j in(1,3,5)],1);b.inputs['Roughness'].default_value=r;return m
def toma(f,cam=(130,105,190),mira=(0,42,4),foco=50,px=900,mu=48,fondo='#e4e8ef'):
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=mu;s.cycles.use_denoising=True;s.render.resolution_x=s.render.resolution_y=px;s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.render.filepath=f
    w=s.world or bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.8,.87,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.32
    if not s.camera:
        c=bpy.data.objects.new('cam',bpy.data.cameras.new('cam'));s.collection.objects.link(c);s.camera=c
        for p,e,t in(((-180,230,160),55,1.2),((220,140,120),18,1.6),((60,170,-220),30,1)):
            l=bpy.data.lights.new('l','AREA');l.energy=e;l.size=t;q=bpy.data.objects.new('l',l);s.collection.objects.link(q);q.location=B(p);q.rotation_euler=(Vector(B((0,40,0)))-q.location).to_track_quat('-Z','Y').to_euler()
        bpy.ops.mesh.primitive_plane_add(size=60);bpy.context.object.data.materials.append(mat('piso',fondo,.9))
    c=s.camera;c.location=B(cam);c.data.lens=foco;c.rotation_euler=(Vector(B(mira))-c.location).to_track_quat('-Z','Y').to_euler();bpy.ops.render.render(write_still=True)

def espuma(o,n,p):
    c=bpy.data.objects.new(n,o.data.copy());bpy.context.collection.objects.link(c);N=normales(c);V=verts(c);pon(c,V-N*1.1);suaviza(c,6,.5);V=verts(c);V[:,0]+=(V[:,1]-38)*.1*(p[0]!=0);pon(c,V+np.array(p));return liso(c)
def exporta(f,L):
    """L: (objeto, nombre, vértices deseados, manchas). Posiciones int16 (0,005 cm) centradas, normal int8, tono uint8, eje de textura uint8"""
    import json,struct
    from mathutils import noise
    from mathutils.kdtree import KDTree
    H=[];D=b''
    for o,n,meta,mancha in L:
        H0=verts(o);N0=normales(o);K=KDTree(len(H0));[K.insert(v,i) for i,v in enumerate(H0)];K.balance()
        # sombra propia de costuras y pliegues: qué tan hundido está cada punto frente a su entorno
        k=max(1,int(1));A0=np.zeros(len(H0));E=np.empty(len(o.data.edges)*2,int);o.data.edges.foreach_get('vertices',E);E=E.reshape(-1,2);S=H0.copy();g=np.bincount(E.ravel(),minlength=len(H0))[:,None].clip(1)
        for _ in range(9):
            q=np.zeros_like(S);np.add.at(q,E[:,0],S[E[:,1]]);np.add.at(q,E[:,1],S[E[:,0]]);S=.3*S+.7*q/g
        cav=np.clip(((H0-S)*N0).sum(1)/.9,-1,.5)
        c=bpy.data.objects.new('x',o.data.copy());bpy.context.collection.objects.link(c);t=c.modifiers.new('t','TRIANGULATE')
        if len(H0)>meta:d=c.modifiers.new('d','DECIMATE');d.ratio=meta/len(H0);d.use_collapse_triangulate=True
        aplica(c);V=verts(c);F=np.array([list(p.vertices) for p in c.data.polygons]);ix=[K.find(v)[1] for v in V];N=N0[ix];cv=cav[ix]
        lo,hi=V.min(0),V.max(0);C=(lo+hi)/2
        ton=np.array([1+.30*min(0,k)+.1*max(0,k) for k in cv])
        if mancha:ton*=np.array([1+mancha*max(-1,min(1,2.4*noise.fractal(Vector(v/11),.9,2.,4))) for v in V])
        fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);ax=abs(fn).argmax(1);cl=F*3+ax[:,None];u,inv=np.unique(cl,return_inverse=True);inv=inv.reshape(-1,3);vi=u//3
        p=np.round((V[vi]-C)*200).astype('<i2');nn=np.round(N[vi]*127).clip(-127,127).astype('i1');tt=np.round(ton[vi]*170).clip(0,255).astype('u1');assert len(u)<65536
        H.append(dict(n=n,v=len(u),t=len(F),c=[round(float(x),2) for x in C],s=[round(float(x),2) for x in hi-lo]));b=p.tobytes()+inv.astype('<u2').tobytes()+nn.tobytes()+tt.tobytes()+(u%3).astype('u1').tobytes();D+=b+b'\0'*(-len(b)%4);print(n,len(V),len(F))
    h=json.dumps(H,ensure_ascii=False).encode();h+=b' '*(-len(h)%4);open(f,'wb').write(struct.pack('<I',len(h))+h+D);json.dump(H,open(f[:-4]+'.json','w'));print(f,(4+len(h)+len(D))//1024,'KB')

def fruncido(o,w,h,g,alto=.55,paso=2.7,largo=10):
    """Pliegues cortos del elástico en las dos puntas de adelante"""
    V=verts(o);N=normales(o);x,y,z=V.T;lado=np.clip(1-abs(N[:,1])*1.15,0,1)
    fx=w/2-abs(x);fz=h/2-z;s=np.where(abs(N[:,2])>abs(N[:,0]),fx,-fz);e=np.exp(-(np.hypot(np.clip(fx,0,None),np.clip(fz,0,None))/largo)**4)
    a=alto*e*lado*np.clip(1.25-abs(y+1)/(g*.62),0,1);pon(o,V+N*(a*np.cos(2*math.pi*s/paso))[:,None]-N*(a*.5)[:,None]);return o
def parte(o,m,n):
    """Saca a otro objeto las caras cuyos vértices cumplen m"""
    P=[list(p.vertices) for p in o.data.polygons];V=verts(o);A=[p for p in P if all(m[i] for i in p)];Z=[p for p in P if not all(m[i] for i in p)]
    def hace(n,F):
        u=sorted({i for p in F for i in p});k={v:i for i,v in enumerate(u)};return liso(obj(n,V[u],[[k[i] for i in p] for p in F]))
    a,b=hace(o.name,Z),hace(n,A);bpy.data.objects.remove(o);return a,b
