EXPO=-1.9
n=sky(2.6,8,.45); light('SUN',(0,0,10),6,(1,.48,.2),.009,(rd(84),0,rd(172)))
light('AREA',(-4,-9,6),900,(1,.70,.48),7,(rd(42),0,rd(-20)),5)
t=NT('areia'); f=t.noise(26,10,.75); g=t.noise(190,3,.6); n1=t.noise(1.1,8,.6); sx=t.n.new('ShaderNodeSeparateXYZ'); t.l(t.pos,sx.inputs[0]); wet=t.ramp(t.math('ADD',t.math('MULTIPLY',sx.outputs[1],.1),t.math('MULTIPLY',n1,.12)),[(.40,(0,0,0)),(.50,(1,1,1))]); c=t.ramp(f,[(.3,(.36,.25,.15)),(.7,(.58,.43,.28))]); c=t.mix(.4,c,t.ramp(n1,[(.3,(.32,.22,.13)),(.7,(.62,.47,.31))])); c=t.mix(t.math('MULTIPLY',wet,.8),c,(.12,.080,.05)); r=t.mix(wet,(.9,.9,.9),(.10,.10,.10)); sand=t.out(c,r,t.bump(t.math('ADD',t.math('MULTIPLY',f,1),t.math('MULTIPLY',g,.35)),.55,.02))
import mathutils
nz=mathutils.noise.noise
grid(60,26,420,200,lambda x,y:(.035*nz((x*.9,y*.9,0))+.018*nz((x*3.3,y*3.3,4)))*min(1,max(.0,1-(y+3)/8+.25))-.0-.05*max(0,y-3.4),sand,(0,-2,0))
# mar
me=D.meshes.new('m'); me.from_pydata([(0,0,0),(1,0,0),(1,1,0),(0,1,0)],[],[(0,1,2,3)]); sea=new(me,'mar'); m=sea.modifiers.new('o','OCEAN'); m.geometry_mode='GENERATE'; m.repeat_x=5; m.repeat_y=5; m.resolution=11; m.spatial_size=34; m.wave_scale=.62; m.choppiness=1.25; m.wind_velocity=9; m.time=3.1; m.wave_alignment=.35; m.wave_direction=rd(-95)
s=NT('agua'); wn=s.noise(5,8,.6); mt=s.out((.008,.035,.045),.06,s.bump(wn,.12,.03)); s.b.inputs['IOR'].default_value=1.33; sea.data.materials.append(mt); sea.location=(-85,10.2,-.42)
fa=NT('espuma'); yv=fa.n.new('ShaderNodeSeparateXYZ'); fa.l(fa.pos,yv.inputs[0]); q=fa.noise(3.2,12,.75,dist=1.2); al=fa.math('MULTIPLY',fa.ramp(q,[(.50,(0,0,0)),(.60,(1,1,1))]),fa.ramp(fa.math('PINGPONG',fa.math('ADD',fa.math('MULTIPLY',yv.outputs[1],.9),fa.math('MULTIPLY',fa.noise(.5,4,.5),2.2)),1),[(.45,(0,0,0)),(.9,(1,1,1))])); esp=fa.out((.85,.80,.75),.7,None,0,None,1,al); grid(60,6.5,1,1,None,esp,(0,10.6,.012))
fil=NT('lamina'); lam=fil.out((.10,.10,.09),.04,fil.bump(fil.noise(2.2,6,.5),.08,.02),0,None,1,fil.ramp(fil.math('ADD',fil.math('MULTIPLY',(lambda z:(fil.l(fil.pos,z.inputs[0]),z.outputs[1])[1])(fil.n.new('ShaderNodeSeparateXYZ')),.12),fil.math('MULTIPLY',fil.noise(.6,6,.6),.3)),[(.93,(0,0,0)),(.98,(.85,.85,.85))])); grid(60,14,1,1,None,lam,(0,12.5,-.02))
rk=rough_mat((.055,.045,.04),(.16,.13,.11),1.3,(.45,.85),.9,.05)
for x,y,s_ in((-9.5,8.5,1.7),(-11.5,10,2.4),(-7.4,8.8,.9),(-6.4,8.1,.45),(8.8,9.5,1.5),(11,10.5,2.6),(7.2,8.6,.6),(13.5,9,2.2)): rock(x,y,s_*.1,s_,rk,(1.25,1,.85),disp=.6)
# morros (silhueta de baía)
mo=rough_mat((.030,.035,.03),(.07,.075,.06),.06,(.95,1),.6,1)
import bmesh
def morro(x,y,rx,ry,h,p=1):
  me=D.meshes.new('mo'); b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=6,radius=1); b.to_mesh(me); b.free(); 
  for v in me.vertices:
    k=1+.13*nz(v.co*2.1)+.05*nz(v.co*6); v.co*=k
  for pl in me.polygons: pl.use_smooth=True
  new(me,'mo',mo,(x,y,-2),(0,0,0),(rx,ry,h))
morro(95,330,30,30,92); morro(140,345,62,40,46); morro(45,350,44,30,30); morro(-150,380,90,40,56); morro(-85,400,60,40,34); morro(-230,360,70,40,90); morro(230,360,80,40,66)
# coqueiros
tr=rough_mat((.10,.075,.055),(.22,.17,.12),5,(.8,1),.8,.03); 
def leaf_mat():
  t=NT('palha'); m=t.out(t.ramp(t.noise(3,4,.6),[(.3,(.022,.05,.012)),(.7,(.07,.11,.025))]),.5); return m
lm=leaf_mat()
def palm(x,y,h,lean):
  p=mathutils.Vector((x,y,-.2)); d=mathutils.Vector((lean*.55,0,1)).normalized(); N=16
  for i in range(N): 
    l=h/N; e=p+d*l; q=d.to_track_quat('Z','Y').to_euler(); cyl(*((p+e)/2),.15*(1-.45*i/N)*1.08,l*1.02,tr,.15*(1-.45*i/N)*.94,14,tuple(q)); p=e; d=(d+mathutils.Vector((lean*-.022,0,.02))).normalized()
  for k in range(17):
    a=k/17*6.283+R.uniform(-.15,.15); up=R.uniform(-.15,.95); vs=[];fs=[]; pt=p.copy(); dr=mathutils.Vector((math.cos(a),math.sin(a),up)).normalized(); L=R.uniform(2.1,2.9); n_=30
    for i in range(n_):
      pt=pt+dr*(L/n_); dr=(dr+mathutils.Vector((0,0,-.062))).normalized(); sd_=dr.cross(mathutils.Vector((0,0,1))).normalized(); lw=.62*math.sin(min(1,(i+3)/9)*1.57)*(1-(i/n_)**3*.75)
      for sg in(-1,1):
        t_=pt+sd_*sg*lw+dr*lw*.45+mathutils.Vector((0,0,-lw*.55+R.uniform(-.05,.05))); b0=len(vs); vs+=[tuple(pt-dr*.022),tuple(pt+dr*.022),tuple(t_)]; fs.append((b0,b0+1,b0+2))
      if i<n_-1: b0=len(vs); vs+=[tuple(pt+sd_*.012),tuple(pt-sd_*.012),tuple(pt+dr*(L/n_)-sd_*.012),tuple(pt+dr*(L/n_)+sd_*.012)]; fs.append((b0,b0+1,b0+2,b0+3))
    me=D.meshes.new('fo'); me.from_pydata(vs,[],fs); new(me,'fo',lm)
  for _ in range(6): b=bmesh.new(); me=D.meshes.new('cc'); bmesh.ops.create_icosphere(b,subdivisions=3,radius=.13); b.to_mesh(me); b.free(); new(me,'cc',tr,tuple(p+mathutils.Vector((R.uniform(-.25,.25),R.uniform(-.25,.25),-.2))))
palm(-6.4,4.8,6.2,.55); palm(-8.6,6,7.2,.35); palm(8.2,5.2,6.6,-.5); palm(10.6,7,5.6,-.25)
# fogueiras em tochas de bambu
bam=rough_mat((.28,.18,.08),(.42,.30,.15),3,(.5,.7),.2,.01)
for x in(-4.3,4.4):
  cyl(x,4.4,.8,.035,1.7,bam); cyl(x,4.4,1.68,.055,.2,bam,.09)
  for i in range(14): h=R.random(); b=bmesh.new(); me=D.meshes.new('f'); bmesh.ops.create_icosphere(b,subdivisions=2,radius=1); b.to_mesh(me); b.free(); new(me,'f',emis((1,.22+.2*(1-h),.02),20*(1-h*.6)),(x+R.uniform(-.05,.05)*(1-h),4.4,1.80+h*.36),(0,0,0),(.055*(1.1-h),.055*(1.1-h),.12*(1.2-h*.5)))
  light('POINT',(x,4.2,2.05),900,(1,.50,.18),.12)
