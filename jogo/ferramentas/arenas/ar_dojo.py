EXPO=.35
world((.55,.68,.85),.35); light('SUN',(0,0,10),2.6,(1,.80,.58),.012,(rd(52),0,rd(205)))
fl=wood((.34,.17,.075),(.50,.28,.13),.16,3.6,rough=(.12,.30)); grid(40,14,1,1,None,fl,(0,-3,0))
dk=wood((.10,.05,.028),(.17,.09,.05),.4,6,rough=(.35,.55),gap=0); post=wood((.13,.065,.034),(.22,.12,.065),.5,8,rough=(.3,.5),gap=0,vert=True,along='y'); wall=rough_mat((.70,.62,.48),(.80,.73,.60),1.2,(.8,.95),.12,.004)
Y=4.0
for x in(-12,-8,-4,4,8,12): box(x,Y,2.1,.24,.24,4.2,post,.012)
box(0,Y,2.72,34,.20,.22,dk,.01); box(0,Y,4.15,34,.26,.3,dk,.01); box(0,Y,.05,34,.3,.10,dk,.01); box(0,Y+.02,3.42,34,.05,1.2,wall,0)
for x in(-10,-6,0,6,10):
  for i in range(-3,4): box(x+i*.5,Y-.02,3.42,.03,.05,1.18,dk,0)
paper=NT('papel'); n=paper.noise(18,8,.7); paper=paper.out(paper.ramp(n,[(.3,(.82,.76,.62)),(.7,(.92,.87,.75))]),.9,None,0,paper.ramp(n,[(.3,(1,.80,.52)),(.7,(1,.86,.62))]),.75)
def shoji(xc,w):
  grid(w,1.75,1,1,None,paper,(xc,Y+.03,1.72),(rd(90),0,0)); box(xc,Y,.47,w,.05,.72,dk,.004)
  for i in range(7): box(xc-w/2+w*i/6,Y-.005,1.72,.022 if 0<i<6 else .07,.04,1.8,dk,0)
  for j in range(7): box(xc,Y-.008,.86+j*.29,w,.036,.022 if 0<j<6 else .06,dk,0)
for x0 in(-12,-8,4,8):
  for k in(0,1): shoji(x0+1+k*1.9+.03,1.86)
shoji(-3.05,1.7); shoji(3.05,1.7)
# jardim ao fundo
moss=rough_mat((.045,.10,.02),(.12,.20,.045),1.5,(.8,1),.7,.05); grid(50,24,160,90,lambda x,y:.10*math.sin(x*.5+y*.35)+.14*math.sin(x*.23-1)*math.cos(y*.3)-.12,moss,(0,17,0))
stone=rough_mat((.20,.20,.19),(.36,.35,.32),1.6,(.7,.95),.5,.03,0,((.07,.11,.03),.8))
for x,y,s in((-2.3,8,.55),(2.9,9.5,.8),(1.7,7.6,.32),(-4.2,11,1),(6,12,1.2),(-8,12,1.4)): rock(x,y,.05,s,stone,(1.2,.9,.8))
for i in range(6): cyl(.1+.25*math.sin(i*1.7),5.2+i*1.05,.03,.34,.08,stone,seg=14)
# lanterna de pedra
lx,ly=-1.15,9.2
for z,r,h,r2 in((.12,.42,.24,.36),(.75,.13,1.05,.13),(1.35,.34,.12,.38),(1.95,.62,.26,.12),(2.14,.09,.18,.03)): cyl(lx,ly,z,r,h,stone,r2,6,smooth=False)
box(lx,ly,1.6,.34,.34,.42,emis((1,.62,.28),6),.01)
for a in(-1,1):
  for b in(-1,1): box(lx+a*.19,ly+b*.19,1.6,.07,.07,.46,stone)
# bambuzal e cerejeira
bam=rough_mat((.13,.21,.05),(.26,.34,.10),2,(.3,.5),.1,.004)
for i in range(210):
  x=R.uniform(-16,16); y=R.uniform(15,22); h=R.uniform(7,11); r=R.uniform(.035,.07); o=cyl(x,y,h/2,r,h,bam,seg=10,rot=(R.uniform(-.05,.05),R.uniform(-.06,.06),0))
def leaves(cx,cy,cz,rx,ry,rz,n,s,cs,tr=.5):
  vs=[];fs=[]
  for i in range(n):
    while 1:
      p=[R.uniform(-1,1) for _ in range(3)]; 
      if .25<sum(k*k for k in p)<1: break
    c=(cx+p[0]*rx,cy+p[1]*ry,cz+p[2]*rz); a=R.random()*6.28; b=R.uniform(-1,1); u=(math.cos(a),math.sin(a),b*.6); q=(-math.sin(a)*b,math.cos(a)*b,1); L=s*R.uniform(.6,1.3); k=len(vs)
    vs+=[tuple(c[j]+u[j]*L*e+q[j]*L*g*.45 for j in range(3)) for e,g in((-1,0),(0,-1),(1,0),(0,1))]; fs.append((k,k+1,k+2,k+3))
  me=D.meshes.new('lv'); me.from_pydata(vs,[],fs); me.update(); t=NT('fol'); t.b.inputs['Transmission Weight'].default_value=0; t.b.inputs['Subsurface Weight'].default_value=0; w=t.n.new('ShaderNodeObjectInfo'); m=t.out(t.ramp(t.noise(1.7,6,.7),[(.3,cs[0]),(.7,cs[1])]),.6); tl=t.n.new('ShaderNodeBsdfTranslucent'); tl.inputs[0].default_value=(*cs[1],1); mx=t.n.new('ShaderNodeMixShader'); mx.inputs[0].default_value=tr; o_=next(x for x in t.n if x.type=='OUTPUT_MATERIAL'); t.l(t.b.outputs[0],mx.inputs[1]); t.l(tl.outputs[0],mx.inputs[2]); t.l(mx.outputs[0],o_.inputs[0]); return new(me,'lv',m)
leaves(0,18.5,7.5,17,3.5,3.2,26000,.13,((.05,.13,.02),(.20,.32,.06)))
leaves(3.4,10.5,4.2,2.6,2,1.2,15000,.05,((.75,.32,.40),(.95,.62,.68))); leaves(1.6,10,3.6,1.3,1.2,.7,5000,.05,((.75,.32,.40),(.95,.62,.68)))
bark=rough_mat((.05,.035,.03),(.12,.09,.07),4,(.8,1),.8,.03)
def limb(p,d,r,l,n):
  if n==0 or r<.012: return
  e=tuple(p[i]+d[i]*l for i in range(3)); import mathutils; q=mathutils.Vector(d).to_track_quat('Z','Y').to_euler(); cyl(*(tuple((p[i]+e[i])/2 for i in range(3))),r,l*1.08,bark,r*.75,10,tuple(q))
  for _ in range(2 if n>1 else 1): v=mathutils.Vector(d)+mathutils.Vector((R.uniform(-.75,.75),R.uniform(-.6,.6),R.uniform(-.1,.35))); v.normalize(); limb(e,tuple(v),r*.7,l*.8,n-1)
limb((3.1,10.8,0),(-.12,0,.99),.17,1.25,6)
grid(80,24,1,1,None,emis((1,.76,.52),1.0),(0,28,11),(rd(90),0,0))
# interior: lanternas, estandartes, suporte de armas, teto
for y in(-1,1.6,4): box(0,y,4.55,34,.24,.3,dk,.01)
for x in range(-14,15,2): box(x,-2,4.75,.14,14,.16,dk,0)
grid(40,16,1,1,None,wood((.12,.065,.035),(.2,.11,.06),.3,4,gap=.006),(0,-3,4.9),(rd(180),0,0))
lan=emis((1,.55,.22),5)
for x in(-12.9,12.9): box(x,-3,2.2,.2,14,4.6,wall,0)
light('SUN',(0,0,10),4,(1,.84,.62),.02,(rd(38),0,rd(20)))
for x in(-6,-2.2,2.2,6):
  o=cyl(x,2.9,3.45,.20,.52,lan,.20,24); 
  for z in(3.17,3.73): cyl(x,2.9,z,.14,.05,dk)
  cyl(x,2.9,4.1,.008,.75,dk); light('POINT',(x,2.6,3.4),38,(1,.62,.32),.2)
cl=rough_mat((.30,.015,.015),(.42,.03,.025),3,(.85,.98),.3,.004)
for x in(-4.0,4.0): 
  grid(.72,2.0,4,20,lambda a,b:.02*math.sin(b*5),cl,(x,Y-.18,2.75-.45),(rd(90),0,0)); import bmesh
  me=D.meshes.new('d'); b=bmesh.new(); bmesh.ops.create_circle(b,cap_ends=True,segments=48,radius=.23); b.to_mesh(me); b.free(); new(me,'sol',plain((.85,.62,.22),.4,.3),(x,Y-.215,2.45),(rd(90),0,0))
light('AREA',(0,-5,4.4),150,(1,.86,.68),9,(0,0,0),5)
