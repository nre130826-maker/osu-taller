import sys,time;sys.path.insert(0,'b3');from lib import *
t0=time.time();limpia();FO=[];T=lambda *a:print(*a,round(time.time()-t0,1),flush=True)
AZ=[(.3,'#04293a'),(.5,'#06404f'),(.62,'#0b5660'),(.78,'#1c7472')]
mt=mat_tela('gamuza',AZ,13,.05);md=mat('pino','#e0bd80',.45)
# brazo: una sola pieza tipo huevo, con costura entre la franja y la tapa
P=curva([(-31,30),(-32,45),(-26,55),(-10,60),(10,58.5),(27,51.5),(38,40),(41,27),(36,16),(22,10.5),(0,10.5),(-20,13),(-28,20)],10);g=18
br=remalla(extruye('Funda de brazo',P,g),.95,3.2,6);FO.append(espuma(br,'Espuma de brazo',(31,0,0)));V=verts(br)
d=np.min(np.hypot(V[:,None,2]-P[None,::3,0],V[:,None,1]-P[None,::3,1]),1);cos=(d<3.6)&(abs(abs(V[:,0])-g/2)<1.1)&(d>2.5)
ini=V-normales(br)*np.where(cos,.08,0)[:,None];tela(br,cos,ini,1.008,.35,16,flex=6);V=verts(br);V[:,0]+=(V[:,1]-38)*.1;pon(br,V);suaviza(br,9,.5);T('brazo',len(V))
V[:,0]+=31;pon(br,V);b2=espejo(br,'Funda de brazo 2')
# asiento: 3 x 3 con 4 botones y puntas recogidas
se=capitone('Funda de asiento',49,54,15,[-8.3,8.3],[-7,9],4.4,.72,holg=1.035,pres=1.3,hl=.3,flex=2,frunce=True,cuadros=32);suaviza(se,4);fruncido(se,49,54,15);mueve(se,(0,37.5,13),4);T('asiento')
# espaldar: 3 columnas, botones en dos alturas; un poco más angosto arriba
es=capitone('Funda de espaldar',62,65,19,[-9.5,9.5],[-14,5,23],4.8,.95,holg=1.035,pres=.8,hl=.42,fila=.35,flex=2,forma=[(-29,-32.5),(29,-32.5),(31,32.5),(-31,32.5)],corto=True,canto=True,bisel=5,cuadros=32);suaviza(es,3);q=verts(es);es,ta=parte(es,q[:,1]<-19*.5+1.3,'Tapa trasera de espaldar');mueve(ta,(0,0,0),90-14);mueve(ta,(0,58.5,-21.5));mueve(es,(0,0,0),90-14);mueve(es,(0,58.5,-21.5));T('espaldar')
# frente curvo de la base
Q=curva([(-27,34),(5,34),(33,33),(37.5,27),(34,17),(24,11.5),(-10,11.5),(-27,13)],8);fr=remalla(extruye('Frente de base',Q,48),1.1,1.5,5);V=verts(fr);tela(fr,abs(V[:,0])>22.5,None,1.004,.2,12,flex=5);suaviza(fr,5,.5);T('frente')
# balancines
R=curva([(-38,6),(-20,1.4),(3,0),(24,2),(42,8),(40.5,12),(23,6.6),(3,4.6),(-19,6),(-36,10.4)],8)
for s in(-1,1):
    o=extruye('Balancín',R,5);b=o.modifiers.new('b','BEVEL');b.width=.006;b.segments=3;aplica(o);mueve(o,(s*27,0,0));o.data.materials.append(md)
for o in(br,b2,se,es,ta,fr):o.data.materials.clear();o.data.materials.append(mt);liso(o)
import json;json.dump(dict(P=P.tolist(),R=R.tolist()),open('b3/mece.json','w'))
bpy.ops.wm.save_as_mainfile(filepath='b3/mece.blend')
if len(sys.argv)>1:toma('b3/m1.png',cam=(-95,92,185),px=800,mu=32);T('toma')

X=[o for o in bpy.data.objects if o.name.startswith('Balanc')]
exporta('b3/alemana-poltrona.bin',[(br,'Funda de brazo',5200,.42),(se,'Funda de asiento',8600,.42),(es,'Funda de espaldar',6200,.42),(fr,'Funda de base',2600,.42),(X[1],'Balancín',900,0),(FO[0],'Espuma de brazo',1300,0),(ta,'Tapa trasera de espaldar',1500,.42)]);T('exporta')
