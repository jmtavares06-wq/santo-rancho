EXPO=.95
import bmesh
w_,b_=world((.010,.016,.030),1.0)
nt=w_.node_tree; tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.3,1.3,4.2); nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=2.1; nz.inputs['Detail'].default_value=11; nz.inputs['Roughness'].default_value=.62; nz.inputs['Distortion'].default_value=.5
nt.links.new(tc.outputs['Generated'],mp.inputs[0]); nt.links.new(mp.outputs[0],nz.inputs['Vector']); rp=nt.nodes.new('ShaderNodeValToRGB'); e=rp.color_ramp.elements; e[0].position=.36; e[0].color=(.004,.007,.015,1); e[1].position=.74; e[1].color=(.085,.12,.17,1); nt.links.new(nz.outputs[0],rp.inputs[0])
# clarão da lua nas nuvens
md=(-.30,.80,.40); L=math.sqrt(sum(k*k for k in md)); md=tuple(k/L for k in md)
vm=nt.nodes.new('ShaderNodeVectorMath'); vm.operation='DOT_PRODUCT'; vm.inputs[1].default_value=md; nt.links.new(tc.outputs['Generated'],vm.inputs[0]); pw=nt.nodes.new('ShaderNodeMath'); pw.operation='POWER'; cl=nt.nodes.new('ShaderNodeMath'); cl.operation='MAXIMUM'; nt.links.new(vm.outputs['Value'],cl.inputs[0]); nt.links.new(cl.outputs[0],pw.inputs[0]); pw.inputs[1].default_value=26; mm=nt.nodes.new('ShaderNodeMath'); mm.operation='MULTIPLY_ADD'; mm.inputs[1].default_value=7; mm.inputs[2].default_value=.75; nt.links.new(pw.outputs[0],mm.inputs[0]); nt.links.new(rp.outputs[0],b_.inputs[0]); nt.links.new(mm.outputs[0],b_.inputs[1])
light('SUN',(0,0,10),1.5,(.50,.68,1),.012,(rd(56),0,rd(200))); light('SUN',(0,0,10),.34,(.42,.56,.9),.3,(rd(38),0,rd(-28)))
# lua
MD=170; me=D.meshes.new('lua'); b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=5,radius=1); b.to_mesh(me); b.free()
for p in me.polygons: p.use_smooth=True
t=NT('lua'); cr=t.ramp(t.noise(.16,9,.62),[(.36,(.42,.44,.50)),(.62,(1,.97,.90))]); new(me,'lua',t.out((0,0,0),1,None,0,cr,2.4),(md[0]*MD,md[1]*MD-6.8,md[2]*MD),(0,0,0),(7.6,)*3)
# chão: lajes velhas de pedra tomadas pela terra e pelo musgo
t=NT('chao'); bc,bf=t.brick(t.map(),1.5,1.05,.03,.43,(.6,.6,.6),(1.1,1.1,1.1),(.10,.09,.08)); n1=t.noise(1.0,12,.66); f=t.noise(8,12,.72); c=t.ramp(n1,[(.3,(.085,.085,.085)),(.5,(.15,.148,.142)),(.72,(.23,.225,.21))]); c=t.mix(.55,c,t.mix(1.,c,t.ramp(f,[(.3,(.35,.35,.35)),(.7,(1.5,1.5,1.5))]),'MULTIPLY')); c=t.mix(.85,c,bc,'MULTIPLY')
mo=t.ramp(t.noise(.62,10,.7,dist=.3),[(.49,(0,0,0)),(.60,(1,1,1))]); c=t.mix(mo,c,t.mix(f,(.030,.024,.016),(.075,.058,.036))); ms=t.ramp(t.noise(1.7,9,.7),[(.54,(0,0,0)),(.64,(.8,.8,.8))]); c=t.mix(ms,c,(.035,.052,.018))
wt=t.ramp(t.noise(.42,5,.6,dist=.4),[(.47,(0,0,0)),(.56,(1,1,1))]); rr_=t.mix(wt,(.82,.82,.82),(.10,.10,.10)); fl=t.out(c,rr_,t.bump(t.math('SUBTRACT',t.math('ADD',t.math('MULTIPLY',f,.7),t.math('MULTIPLY',mo,.5)),t.math('MULTIPLY',bf,1.3)),.6,.03)); grid(40,13.5,1,1,None,fl,(0,-3.2,0))
st=rough_mat((.13,.13,.125),(.30,.295,.28),1.6,(.8,.96),.8,.03,0,((.035,.05,.02),.85)); st2=rough_mat((.20,.20,.195),(.42,.41,.39),1.3,(.75,.95),.7,.03,0,((.05,.055,.03),.8)); terra=rough_mat((.028,.022,.014),(.075,.056,.034),2.2,(.9,1),1.,.07); mato=rough_mat((.012,.018,.008),(.040,.050,.018),3,(.9,1),1.,.08); ferro=plain((.018,.017,.017),.5,.7); casca=rough_mat((.018,.015,.012),(.060,.050,.040),4,(.85,1),1,.03)
grid(150,90,200,150,lambda x,y:-.05+.10*math.sin(x*1.3+y)*math.cos(y*1.1)+.05*math.sin(x*4.1)*math.sin(y*3.7)+.0022*max(0,y+20)**1.35*(1+.5*math.sin(x*.07)),mato,(0,48.5,0))
gz=lambda x,y:-.05+.0022*max(0,y-48.5+20)**1.35
def cruz(x,y,h,mat,rz=0,rx=0,ry=0,w=.13):
  o=[box(0,0,h*.5,w,w*.8,h,mat,.02),box(0,0,h*.70,h*.58,w*.76,w*.98,mat,.02)]
  e=D.objects.new('e',None); col.objects.link(e); e.location=(x,y,gz(x,y)+.0); e.rotation_euler=(rx,ry,rz)
  for q in o: q.parent=e
def lapide(x,y,h,w,mat,rz=0,rx=0,ry=0,arco=True):
  N=18; pts=[(-w/2,0),(w/2,0)]+([(math.cos(a/N*math.pi)*w/2,h-w/2+math.sin(a/N*math.pi)*w/2) for a in range(N+1)] if arco else [(w/2,h),(w*.2,h*1.10),(-w*.2,h*1.10),(-w/2,h)])
  me=D.meshes.new('lp'); b=bmesh.new(); vs=[b.verts.new((px,-.07,pz)) for px,pz in pts]; fc=b.faces.new(vs); r=bmesh.ops.extrude_face_region(b,geom=[fc]); bmesh.ops.translate(b,vec=(0,.14,0),verts=[q for q in r['geom'] if isinstance(q,bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(me); b.free()
  o=new(me,'lp',mat,(x,y,gz(x,y)-.05),(rx,ry,rz)); m=o.modifiers.new('b','BEVEL'); m.width=.018; m.segments=2; m.limit_method='ANGLE'
def tumulo(x,y,mat,rz=0,h=.42): box(x,y,gz(x,y)+h*.5-.05,1.0,2.0,h,mat,.03,(0,0,rz)); box(x,y,gz(x,y)+h-.02,1.14,2.14,.10,mat,.03,(0,0,rz))
fogo=emis((1,.42,.10),60)
def vela(x,y,z,h=.12,s=1):
  cyl(x,y,z+h/2,.022*s,h,plain((.55,.47,.34),.5),seg=16); me=D.meshes.new('f'); b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=2,radius=1); b.to_mesh(me); b.free(); new(me,'f',fogo,(x,y,z+h+.035*s),(0,0,0),(.011*s,.011*s,.032*s))
# fileiras
spots=[]
for y,n,xr in((5.0,9,10.5),(7.6,11,14),(10.6,13,18),(14.5,15,25),(19,17,33),(25,19,42)):
  for i in range(n):
    x=-xr+2*xr*(i+.5)/n+R.uniform(-.55,.55); yy=y+R.uniform(-.5,.5)
    if abs(x-1.0)<1.0 and y<16: continue
    k=R.random(); tl=lambda:R.uniform(-.13,.13)
    if k<.42: cruz(x,yy,R.uniform(1.0,1.9),R.choice((st,st2)),tl()*2,tl(),tl(),R.uniform(.11,.17))
    elif k<.80: lapide(x,yy,R.uniform(.8,1.35),R.uniform(.55,.8),R.choice((st,st2)),tl()*2,tl()*1.3,tl(),R.random()<.7)
    else: tumulo(x,yy+.6,st2,tl()); cruz(x,yy+1.4,1.5,st2,0,tl()*.5,0,.13)
    if R.random()<.5: grid(1.0,1.9,14,20,lambda X,Y:.20*math.exp(-(X*2.3)**4-(Y*1.15)**4)+.03*math.sin(X*9+Y*7),terra,(x,yy-1.05,gz(x,yy)))
    if y<11 and R.random()<.55:
      for q in range(R.randint(1,4)): vela(x+R.uniform(-.3,.3),yy-.28+R.uniform(-.12,.05),gz(x,yy)-.02,R.uniform(.06,.17))
      light('POINT',(x,yy-.55,.35),26,(1,.45,.14),.05)
# anjo/cruzeiro central no fim do caminho
for i,(s,h) in enumerate(((3.0,.35),(2.3,.35),(1.6,.35))): box(1.0,17,gz(1,17)+.17+i*.35,s,s,h,st2,.03)
o=[box(1.0,17,gz(1,17)+3.4,.42,.36,4.9,st2,.04),box(1.0,17,gz(1,17)+4.4,2.5,.34,.41,st2,.04)]
# caminho
# mausoléus
def maus(x,y,s,rz=0):
  e=D.objects.new('e',None); col.objects.link(e); e.location=(x,y,gz(x,y)-.05); e.rotation_euler=(0,0,rz); e.scale=(s,)*3; q=[box(0,0,.15,3.4,3.4,.3,st2,.04),box(-1.05,-1.2,1.65,.75,.5,2.7,st,.03),box(1.05,-1.2,1.65,.75,.5,2.7,st,.03),box(0,-1.2,2.7,1.4,.5,.6,st,.03),box(0,.2,1.65,2.85,2.4,2.7,st,.03),box(0,0,3.1,3.3,3.2,.22,st2,.04)]
  me=D.meshes.new('fr'); me.from_pydata([(-1.7,-1.65,0),(1.7,-1.65,0),(0,-1.65,1.0),(-1.7,1.65,0),(1.7,1.65,0),(0,1.65,1.0)],[],[(0,1,2),(3,5,4),(0,3,4,1),(1,4,5,2),(2,5,3,0)]); q.append(new(me,'fr',st2,(0,0,3.2)))
  for k in range(7): q.append(cyl(-.6+k*.2,-1.42,1.35,.018,2.1,ferro,seg=10))
  q.append(box(0,-1.42,1.0,1.4,.03,.05,ferro,0)); q.append(box(0,-1.42,2.1,1.4,.03,.05,ferro,0)); q+= [box(0,-1.62,4.75,.12,.12,1.1,st2,.02),box(0,-1.62,4.9,.62,.12,.12,st2,.02)]
  for a in q: a.parent=e
  return e
maus(-6.4,8.6,1.05,rd(14)); maus(8.6,9.6,1.15,rd(-16)); maus(-15,17,1.2,rd(20)); maus(17,19,1.2,rd(-18))
light('POINT',(-6.15,7.4,1.4),190,(1,.46,.14),.2); light('POINT',(8.25,8.3,1.5),170,(1,.46,.14),.2)
# árvores mortas
def arvore(x,y,h,seed):
  r=random.Random(seed); vs=[];fs=[]
  def ramo(p,d,L,ra,dep):
    n=max(4,int(L/.16)); ring=[]; 
    for i in range(n+1):
      t=i/n; a=[-d[1],d[0],0] if abs(d[2])<.95 else [1,0,0]; l=math.sqrt(sum(k*k for k in a)) or 1; a=[k/l for k in a]; bb=[d[1]*a[2]-d[2]*a[1],d[2]*a[0]-d[0]*a[2],d[0]*a[1]-d[1]*a[0]]; rr=ra*(1-.55*t)*(1+.12*r.uniform(-1,1)); K=8 if dep<3 else 5; s0=len(vs)
      for k in range(K): c,s=math.cos(k/K*6.283),math.sin(k/K*6.283); vs.append(tuple(p[j]+(a[j]*c+bb[j]*s)*rr for j in range(3)))
      if i: fs.extend([(q0+k,q0+(k+1)%K,s0+(k+1)%K,s0+k) for k in range(K)])
      q0=s0; w=.30 if dep else .13; d=[d[0]+r.uniform(-w,w),d[1]+r.uniform(-w,w),d[2]+r.uniform(-w,w)+(.03 if dep<2 else -.015)]; l=math.sqrt(sum(k*k for k in d)); d=[k/l for k in d]; p=[p[j]+d[j]*L/n for j in range(3)]
      if dep<5 and i>n*.35 and r.random()<(.30 if dep else .22)*(1.4 if dep<3 else 1): 
        u=[d[j]*.55+r.uniform(-.9,.9) for j in range(3)]; u[2]=u[2]*.6+.25; l=math.sqrt(sum(k*k for k in u)); ramo(list(p),[k/l for k in u],L*r.uniform(.42,.66),ra*(1-.55*t)*.62,dep+1)
    if dep<5:
      for _ in range(2): u=[d[j]*.9+r.uniform(-.7,.7) for j in range(3)]; l=math.sqrt(sum(k*k for k in u)); ramo(list(p),[k/l for k in u],L*r.uniform(.45,.62),ra*.42,dep+1)
  ramo([0,0,-.2],[r.uniform(-.15,.15),r.uniform(-.1,.1),1],h*.5,h*.050,0); me=D.meshes.new('ar'); me.from_pydata(vs,[],fs)
  for p in me.polygons: p.use_smooth=True
  new(me,'ar',casca,(x,y,gz(x,y)))
for x,y,h,s in((-9.6,6.2,7.5,3),(5.6,12.5,8.5,8),(12.8,7.2,8,5),(-3.4,15,9,12),(-19,12,9,21),(21,14,9.5,33),(-11,24,11,41),(12,27,12,52)): arvore(x,y,h,s)
# grade de ferro ao fundo e igreja
for i in range(120): x=-36+i*.6; cyl(x,30,gz(x,30)+1.1,.03,2.4,ferro,seg=6); cyl(x,30,gz(x,30)+2.4,.06,.22,ferro,0,seg=6)
box(0,30,gz(0,30)+.5,72,.05,.06,ferro,0); box(0,30,gz(0,30)+2.0,72,.05,.06,ferro,0)
ig=rough_mat((.05,.052,.058),(.10,.10,.105),.5,(.9,1),.6,.05); gx,gy=11,46; g0=gz(gx,gy)
box(gx,gy,g0+4,8,14,8,ig,.05); box(gx-2.6,gy-6.5,g0+7.5,3.4,3.4,15,ig,.05); cyl(gx-2.6,gy-6.5,g0+17.6,2.5,5.4,ig,0,4,(0,0,rd(45)),False); box(gx-2.6,gy-6.5,g0+21,.14,.14,1.8,ferro,0); box(gx-2.6,gy-6.5,g0+21.3,.9,.14,.14,ferro,0)
me=D.meshes.new('tl'); me.from_pydata([(-4.3,-7,0),(4.3,-7,0),(0,-7,3.6),(-4.3,7,0),(4.3,7,0),(0,7,3.6)],[],[(0,1,2),(3,5,4),(1,4,5,2),(2,5,3,0)]); new(me,'tl',ig,(gx,gy,g0+8)); jan=emis((1,.36,.08),3.2)
box(gx-2.6,gy-8.23,g0+11.6,.75,.04,1.9,jan,0); box(gx+1.4,gy-7.03,g0+4.4,.9,.04,2.4,jan,0)
# névoa em camadas
def nevoa(y,h,a,sc,seed,c=(.20,.29,.42)):
  t=NT('nv'); n=t.noise(sc,8,.6,t.map((1,1,2.6),loc=(seed*3.1,0,seed)),.5); sx=t.n.new('ShaderNodeSeparateXYZ'); t.l(t.pos,sx.inputs[0]); g=t.math('DIVIDE',sx.outputs[2],h); fade=t.math('POWER',t.math('MAXIMUM',t.math('SUBTRACT',1,g),0),1.7); al=t.math('MULTIPLY',t.math('MULTIPLY',t.ramp(n,[(.30,(.10,)*3),(.70,(1,1,1))]),fade),a)
  em=t.n.new('ShaderNodeEmission'); em.inputs[0].default_value=(*c,1); em.inputs[1].default_value=.30; tr=t.n.new('ShaderNodeBsdfTransparent'); mx=t.n.new('ShaderNodeMixShader'); t.l(al,mx.inputs[0]); t.l(tr.outputs[0],mx.inputs[1]); t.l(em.outputs[0],mx.inputs[2]); o_=next(x for x in t.n if x.type=='OUTPUT_MATERIAL'); t.l(mx.outputs[0],o_.inputs[0])
  o=grid(150,h+1,1,1,None,t.m,(0,y,h/2-.5),(rd(90),0,0)); o.visible_shadow=False
for i,(y,h,a,sc) in enumerate(((4.1,.75,.42,.55),(6.4,1.3,.50,.42),(9.0,1.9,.55,.33),(12.6,2.8,.60,.25),(17.8,4.2,.62,.18),(24,6.5,.66,.12),(33,10,.72,.08))): nevoa(y,h,a,sc,i+1)
