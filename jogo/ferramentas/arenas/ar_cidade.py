EXPO=.6
w,b=world((.012,.016,.035),1); tc=w.node_tree.nodes.new('ShaderNodeTexCoord'); sp=w.node_tree.nodes.new('ShaderNodeSeparateXYZ'); rr=w.node_tree.nodes.new('ShaderNodeValToRGB'); e=rr.color_ramp.elements; e[0].position=0; e[0].color=(.17,.085,.075,1); e[1].position=.55; e[1].color=(.006,.010,.028,1); q=e.new(.2); q.color=(.045,.034,.065,1); w.node_tree.links.new(tc.outputs['Generated'],sp.inputs[0]); w.node_tree.links.new(sp.outputs[2],rr.inputs[0]); w.node_tree.links.new(rr.outputs[0],b.inputs[0])
fl=concrete((.12,.12,.125),1.0,2.4); 
grid(30,16,1,1,None,fl,(0,-2.6,0))
con=rough_mat((.16,.155,.15),(.27,.26,.25),1.3,(.7,.9),.4,.015,0,((.07,.065,.06),.7)); met=rough_mat((.16,.17,.18),(.30,.31,.32),2,(.3,.55),.1,.004,.8,((.18,.09,.05),.5)); dark=plain((.025,.025,.03),.4,.5)
box(0,5.6,.55,30,.35,1.1,con,.02); box(0,5.6,1.13,30.2,.5,.08,met,.01)
for x in range(-14,15,2): cyl(x,5.6,1.5,.02,.75,met)
for z in(1.55,1.86): cyl(0,5.6,z,.018,30,met,rot=(0,rd(90),0))
# prédios com janelas acesas
def tower(x,y,wd,dp,h,seed,tint):
  t=NT('pred'); v=t.map((1,1,1),(rd(90),0,0)); g=t.n.new('ShaderNodeSeparateXYZ'); t.l(t.pos,g.inputs[0]); fx=R.choice((1.1,1.4,1.8)); fz=R.choice((3.0,3.3)); a=t.math('DIVIDE',t.math('ADD',t.math('ADD',g.outputs[0],g.outputs[1]),500+seed),fx); c=t.math('DIVIDE',t.math('ADD',g.outputs[2],300),fz); cx=t.math('FLOOR',a); cz=t.math('FLOOR',c); ux=t.math('FRACT',a); uz=t.math('FRACT',c)
  win=t.math('MULTIPLY',t.math('MULTIPLY',t.math('GREATER_THAN',ux,.16),t.math('LESS_THAN',ux,.84)),t.math('MULTIPLY',t.math('GREATER_THAN',uz,.25),t.math('LESS_THAN',uz,.82)))
  cb=t.n.new('ShaderNodeCombineXYZ'); t.l(cx,cb.inputs[0]); t.l(cz,cb.inputs[1]); cb.inputs[2].default_value=seed; wn=t.n.new('ShaderNodeTexWhiteNoise'); t.l(cb.outputs[0],wn.inputs[0]); on=t.math('GREATER_THAN',wn.outputs[0],R.uniform(.62,.82)); col_=t.ramp(wn.outputs[0],[(.55,(1,.42,.12)),(.75,(1,.60,.28)),(.88,(.5,.72,1)),(1,(1,.48,.16))]); inner=t.noise(2.2,4,.6)
  e=t.math('MULTIPLY',t.math('MULTIPLY',win,on),t.math('MULTIPLY',inner,.42)); m=t.out(t.mix(win,tint,(.02,.025,.035)),t.mix(win,(.8,.8,.8),(.12,.12,.12)),None,0,col_); t.l(e,t.b.inputs['Emission Strength']); o=box(x,y,h/2-22,wd,dp,h,m,0); 
  if R.random()<.6: box(x+R.uniform(-1,1),y,h-22+1,wd*.4,dp*.4,2,con,0)
  if R.random()<.5: cyl(x,y,h-22+3,.06,6,met); import bmesh; me=D.meshes.new('s'); q=bmesh.new(); bmesh.ops.create_icosphere(q,subdivisions=2,radius=.22); q.to_mesh(me); q.free(); new(me,'luz',emis((1,.05,.03),30),(x,y-.1,h-22+6.1))
for row,(y,hmin,hmax,n) in enumerate(((20,20,33,9),(34,28,48,11),(56,36,66,14),(90,46,92,18))):
  for i in range(n): xw=(38+row*34)*2/n; tower(-(38+row*34)+xw*(i+.5)+R.uniform(-1,1),y+R.uniform(-3,3),xw*R.uniform(.62,.9),R.uniform(7,12),R.uniform(hmin,hmax),R.randint(0,999),R.choice(((.10,.095,.09),(.07,.075,.085),(.13,.10,.08),(.05,.05,.055))))
grid(400,1,1,1,None,plain((.02,.02,.02)),(0,60,-22),(0,0,0)).scale=(1,400,1)
# caixas d'água, dutos, neon
def tank(x,y):
  wd=wood((.16,.10,.06),(.26,.17,.10),.14,3,rough=(.6,.85),vert=True,along='x'); cyl(x,y,3.6,1.15,2.3,wd); cyl(x,y,5.1,1.28,.75,met,.05); 
  for z in(2.7,3.3,3.9,4.5): cyl(x,y,z,1.17,.035,dark)
  for a in(-.75,.75):
    for c in(-.75,.75): cyl(x+a,y+c,1.2,.055,2.4,met)
  for z in(.9,2.3): box(x,y-.75,z,1.6,.05,.05,met); box(x,y+.75,z,1.6,.05,.05,met)
tank(-7.6,4.0)
for x,y,s in((7.4,4.0,1.5),(9.6,4.2,1.2),(-10.8,3.6,1.3)):
  box(x,y,.62,s,1.0,1.1,met,.03)
  for i in range(9): box(x,y-.505,.26+i*.09,s*.8,.02,.035,dark,0)
  cyl(x,y,1.2,.36,.1,dark)
cyl(4.6,4.6,.45,.2,5,met,rot=(0,rd(90),0)); cyl(2.1,4.6,.9,.2,1.1,met); cyl(2.1,4.6,1.5,.28,.12,met)
def neon(txt,x,y,z,s,c,e,rz=0,font=None):
  f=D.curves.new('n','FONT'); f.body=txt; f.size=s; f.align_x='CENTER'; f.fill_mode='NONE'; f.bevel_depth=.022*s; f.extrude=0; o=D.objects.new('n',f); col.objects.link(o); o.location=(x,y,z); o.rotation_euler=(rd(90),0,rz); f.materials.append(emis(c,e))
box(3.4,5.45,3.25,5.6,.16,1.75,dark,.02); neon('HOTEL AURORA',3.4,5.33,3.28,.80,(1,.03,.08),4.5); neon('24 HORAS',3.4,5.33,2.58,.42,(.03,.35,1),4.5)
for x in(1.2,5.6): box(x,5.6,1.8,.09,.09,2.4,met)
light('AREA',(3.4,5.1,3.1),170,(1,.18,.26),5,(rd(70),0,0),1.6)
light('AREA',(-9,-1,5),260,(.25,.45,1),4,(0,rd(-50),0),4)
# refletor do terraço
for x in(-5.2,): cyl(x,5.2,2.2,.04,4.3,met); box(x,5.05,4.3,.55,.25,.35,dark,.02); box(x,4.92,4.28,.46,.02,.27,emis((1,.86,.66),45),0,(rd(-25),0,0))
light('SPOT',(-5.2,4.7,4.3),1900,(1,.84,.62),.15,(rd(-50),0,rd(-32)),spot=rd(120)); light('SPOT',(6,-7,6),900,(1,.86,.70),.4,(rd(48),0,rd(38)),spot=rd(95))
neon('BAR',-3.0,17.0,5.2,1.6,(.02,1,.3),2.6)
