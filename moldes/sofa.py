import sys,time;sys.path.insert(0,'b3');from lib import *
t0=time.time();limpia();FO=[];T=lambda *a:print(*a,round(time.time()-t0,1),flush=True)
mt=mat_tela('lino',[(.3,'#b9b5a2'),(.45,'#c8c4b3'),(.6,'#d3d0c1'),(.75,'#dddacd')],16,.1,500,.25);mr=mat_tela('rosa',[(.35,'#b98577'),(.65,'#cf9d8e')],60,.1,600,.4);md=mat('pino','#c9995c',.45);O=[]
def fin(o,m=mt):o.data.materials.clear();o.data.materials.append(m);liso(o);O.append(o);return o
# brazo: cara de frente que se angosta abajo
P=curva([(65,12),(65,40),(65.3,61),(68,63.2),(76,61),(80.5,57),(80.5,40),(79,25),(74.5,12.5),(70,10.5)],8)
br=remalla(extruye('Funda de brazo',P,72,'z'),1.15,1.6,5);FO.append(espuma(br,'Espuma de brazo',(0,0,4.4)));V=verts(br);q=np.min(np.hypot(V[:,None,0]-P[None,::2,0],V[:,None,1]-P[None,::2,1]),1);c=(abs(abs(V[:,2])-34.9)<.9)&(q<.9)
ini=V-normales(br)*np.where(c,.1,0)[:,None];tela(br,c|((V[:,0]<66)&(V[:,1]<40)),ini,1.003,.2,12,flex=6);suaviza(br,8,.5);mueve(br,(0,0,4.4));fin(br);fin(espejo(br,'Funda de brazo 2'));T('brazo')
a=capitone('Funda de asiento',129.5,64,15.5,[],[],0,1.3,bisel=3,canto=True,holg=1.006,pres=.12,flex=6,cuadros=18);mueve(a,(0,39.3,8.3));fin(a);T('asiento')
# frente del carrito con canales verticales
n=9;f=remalla(extruye('Frente de carrito',[(-65,-9),(65,-9),(65,9),(-65,9)],5,'z'),.95,1.2,3);V=verts(f);xs=np.linspace(-65,65,n+1)[1:-1];d=np.min(abs(V[:,None,0]-xs[None]),1);l=(d<.5)&(V[:,2]>1.5)
ini=V.copy();ini[:,2]-=np.where(V[:,2]>0,.45*np.exp(-(d/.8)**2),0);tela(f,l|(V[:,2]<-1.5),ini,1.003,.12,10,flex=4);suaviza(f,1);mueve(f,(0,20,37));fin(f);T('frente')
# cojines de espaldar
for s in(-1,1):
    e=capitone('Cojín de espaldar' if s<0 else 'Cojín de espaldar 2',64,45,15,[],[],0,1.1,bisel=4,canto=True,holg=1.01,pres=.35,flex=4,cuadros=20);mueve(e,(0,0,0),80);mueve(e,(s*32.4,67,-21.5));fin(e)
T('espaldar')
t=remalla(extruye('Tapa trasera de espaldar',[(-65,0),(65,0),(65,76),(-65,76)],7,'z'),1.6,2.5,4);mueve(t,(0,0,0),-8);mueve(t,(0,11,-25));fin(t)
for s in(-1,1):
    k=38;P=[(-k/2,-k/2),(k/2,-k/2),(k/2,k/2),(-k/2,k/2)];o=remalla(extruye('Cojín decorativo',P,2.4,'z'),.8,.8,2);V=verts(o);b=np.minimum(k/2-abs(V[:,0]),k/2-abs(V[:,1]));tela(o,(abs(V[:,0])+abs(V[:,1])>k-3),None,1.03,5,18,flex=.6);mueve(o,(0,0,0),0);V=verts(o);r=math.radians(45);x,y=V[:,0].copy(),V[:,1].copy();V[:,0]=(x-y)*math.cos(r);V[:,1]=(x+y)*math.cos(r);pon(o,V);mueve(o,(s*34,69,-5),-20);fin(o,mr)
T('cojines')
for s in(-1,1):
    for z in(36,-26):
        bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=4,radius1=3.4/100,radius2=5/100,depth=.12);me=bpy.data.meshes.new('Pata');bm.to_mesh(me);o=bpy.data.objects.new('Pata',me);bpy.context.collection.objects.link(o);V=verts(o);a=math.radians(45);x,z0=V[:,0].copy(),V[:,2].copy();V[:,0]=(x-z0)*math.cos(a);V[:,2]=(x+z0)*math.cos(a);pon(o,V+np.array([s*69,6,z]));b=o.modifiers.new('b','BEVEL');b.width=.004;b.segments=2;aplica(o);o.data.materials.append(md);O.append(o)
bpy.ops.wm.save_as_mainfile(filepath=sys.path[0]and'b3/sofa.blend')
if len(sys.argv)>1:toma('b3/s1.png',cam=(-60,85,330),mira=(0,42,0),px=800,mu=24);T('toma')

g=lambda n:bpy.data.objects[n]
exporta('b3/alemana-sofa.bin',[(O[1],'Funda de brazo',3600,.12),(g('Funda de asiento'),'Funda de asiento',4800,.12),(g('Frente de carrito'),'Frente de carrito',4200,.12),(O[4],'Funda de cojín de espaldar',3400,.12),(O[5],'Funda de cojín de espaldar 2',3400,.12),(g('Tapa trasera de espaldar'),'Funda de espaldar',1600,.12),(O[7],'Cojín decorativo',2400,.05),(O[8],'Cojín decorativo 2',2400,.05),(O[-1],'Pata',200,0),(FO[0],'Espuma de brazo',1200,0)]);T('exporta')
