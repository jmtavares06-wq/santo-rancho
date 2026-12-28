EXPO=.5
world((.02,.03,.05),1)
fl=concrete((.21,.20,.19),.75); grid(40,24,1,1,None,fl,(0,2,0))
t=NT('brick'); v=t.map((1,1,1),(rd(90),0,0)); bc,bf=t.brick(v,.24,.08,.006,.5,(.20,.065,.045),(.30,.13,.09),(.20,.18,.165)); n=t.noise(1.3,10,.65); f=t.noise(22,8,.7); c=t.mix(.55,bc,t.mix(1.,bc,t.ramp(n,[(.3,(.35,.33,.33)),(.7,(1.25,1.2,1.15))]),'MULTIPLY')); c=t.mix(t.ramp(t.noise(.5,9,.7),[(.52,(0,0,0)),(.6,(.8,.8,.8))]),c,t.ramp(f,[(.3,(.30,.29,.27)),(.7,(.46,.45,.42))]))
br=t.out(c,.88,t.bump(t.math('SUBTRACT',t.math('MULTIPLY',f,.35),bf),.6,.012))
steel=rough_mat((.035,.04,.042),(.10,.085,.07),1.6,(.35,.6),.2,.006,.7,((.16,.06,.025),.75)); dark=plain((.02,.02,.022),.45,.6)
W=7.5; # parede do fundo com janelões
xs=[-13.5,-8.5,-3,3,8.5,13.5]
box(0,W,.9,34,.4,1.8,br,0); box(0,W,6.9,34,.4,1.6,br,0)
for x in(-16,-11,-5.75,0,5.75,11,16): box(x,W,4,1.5 if abs(x)<16 else 2,.4,4.6,br,0)
gl=NT('vidro'); g=gl.noise(.6,6,.6); gg=gl.ramp(g,[(.3,(.10,.22,.42)),(.6,(.26,.42,.62)),(.8,(.55,.62,.70))]); glass=gl.out((.02,.02,.02),.3,None,0,gg,.8)
grid(34,5,1,1,None,glass,(0,W+.3,4.0),(rd(90),0,0))
for x0,x1 in((-15,-11.75),(-10.25,-6.5),(-5,-.75),(.75,5),(6.5,10.25),(11.75,15)):
  k=8
  for i in range(k+1): box(x0+(x1-x0)*i/k,W-.02,3.95,.045,.07,4.5,dark,0)
  for j in range(8): box((x0+x1)/2,W-.02,1.8+j*.62,x1-x0,.07,.045,dark,0)
  box((x0+x1)/2,W-.25,1.78,x1-x0+.1,.35,.09,plain((.3,.29,.27),.8))
def beam(x,y,h=7.6):
  box(x,y,h/2,.34,.035,h,steel,.004); box(x,y-.17,h/2,.30,.03,h,steel,.004); box(x,y+.17,h/2,.30,.03,h,steel,.004); box(x,y,.06,.6,.6,.05,steel); 
  y_=rough_mat((.55,.36,.02),(.38,.24,.02),5,(.4,.7)); 
  for i in range(3): box(x,y-.19,.35+i*.32,.30,.012,.15,y_,0)
for x in(-10.5,-5.2,5.2,10.5): beam(x,4.3)
for y in(4.3,0,-4): box(0,y,7.55,36,.22,.42,steel,.01)
for x in range(-16,17,2): box(x,0,7.9,.14,20,.2,steel,0)
grid(40,26,1,1,None,rough_mat((.03,.03,.033),(.06,.055,.05),1),(0,0,8.2),(rd(180),0,0))
# alambrado
f=NT('grade'); 
def dia(a):
  v=f.map((1,1,1),(0,a,0)); sx=f.n.new('ShaderNodeSeparateXYZ'); f.l(v,sx.inputs[0]); m=f.math('PINGPONG',f.math('ADD',sx.outputs[0],50),.032); return f.math('LESS_THAN',m,.0032)
al=f.math('MAXIMUM',dia(rd(45)),dia(rd(-45))); fence=f.out((.30,.31,.32),.35,None,.9,None,1,al)
grid(34,2.5,1,1,None,fence,(0,3.4,1.3),(rd(90),0,0))
pole=plain((.32,.33,.34),.35,.9)
for x in range(-15,16,3): cyl(x+.1,3.4,1.3,.035,2.6,pole)
for z in(.06,2.56): cyl(0,3.4,z,.028,34,pole,rot=(0,rd(90),0))
people(0,(4.9,5.7,6.4),(-14,14),.55)
for x in(-15.5,15.5): box(x,-3,4,.4,24,8.2,br,0)
for x in(-9,-3,3,9): light('AREA',(x,2.6,6.6),330,(1,.80,.58),2.5,(rd(42),0,0),.6)
box(0,6.4,.25,30,1.4,.5,plain((.05,.05,.05),.8)); 
# luminárias
lamp=plain((.02,.05,.045),.35,.4); hot=emis((1,.72,.42),26)
for x,y in((-4.6,.6),(0,.6),(4.6,.6),(-9.5,1.5),(9.5,1.5)):
  cyl(x,y,5.02,.42,.34,lamp,.09); cyl(x,y,6.3,.012,2.4,dark); bpy.ops.object.select_all(action='DESELECT'); 
  import bmesh; me=D.meshes.new('s'); b=bmesh.new(); bmesh.ops.create_uvsphere(b,u_segments=20,v_segments=12,radius=.13); b.to_mesh(me); b.free(); new(me,'bulb',hot,(x,y,4.82))
  light('SPOT',(x,y,4.75),950,(1,.76,.5),.16,(0,0,0),spot=rd(118))
light('AREA',(0,6.6,4.2),260,(.45,.65,1),14,(rd(-72),0,0),4)
# adereços
wd=wood((.30,.19,.10),(.45,.31,.18),.12,1.2,rough=(.6,.85)); 
for x,y,s,a in((-7.2,2.3,.9,.2),(-7.0,2.35,.6,.6),(7.6,2.2,1.0,-.25),(8.7,2.5,.8,.3)):
  z=s/2 if s!=.6 else 1.2; box(x,y,z,s,s,s,wd,.01,(0,0,a))
bar=rough_mat((.05,.10,.16),(.09,.16,.24),2,(.35,.6),.15,.005,.5,((.22,.08,.03),.8)); red=rough_mat((.35,.03,.02),(.5,.06,.03),2,(.35,.6),.15,.005,.4,((.15,.07,.04),.8))
for x,y,m in((-8.4,2.0,bar),(-9.0,2.5,red),(6.5,2.6,red),(10,2.2,bar)):
  cyl(x,y,.45,.29,.88,m); 
  for z in(.02,.31,.6,.88): cyl(x,y,z,.303,.03,m)
# faixa pintada no chão
yl=NT('faixa'); a=yl.ramp(yl.noise(6,10,.75),[(.40,(0,0,0)),(.52,(1,1,1))]); fx=yl.out((.62,.42,.05),.6,None,0,None,1,a)
for y in(2.6,-3.6): grid(34,.12,1,1,None,fx,(0,y,.003))
