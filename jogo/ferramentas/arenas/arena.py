import bpy,math,random,sys,time,os
from math import radians as rd
ID=sys.argv[1]; Q=sys.argv[2]; R=random.Random(7)
AQUI=os.path.dirname(os.path.abspath(__file__))+'/'; OUT=AQUI+'saida/'; os.makedirs(OUT,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; D=bpy.data; C=bpy.context
col=S.collection
def new(me,name='o',mat=None,loc=(0,0,0),rot=(0,0,0),sc=(1,1,1)):
  o=D.objects.new(name,me); col.objects.link(o); o.location=loc; o.rotation_euler=rot; o.scale=sc
  if mat: me.materials.clear(); me.materials.append(mat)
  return o
_c={}
def cube(bev=.02):
  k=('c',bev)
  import bmesh
  me=D.meshes.new('c'); b=bmesh.new(); bmesh.ops.create_cube(b,size=1); b.to_mesh(me); b.free(); return me
def box(x,y,z,sx,sy,sz,mat,bev=.015,rot=(0,0,0)):
  me=cube(); 
  for v in me.vertices: v.co=(v.co[0]*sx,v.co[1]*sy,v.co[2]*sz)
  o=new(me,'box',mat,(x,y,z),rot)
  if bev: m=o.modifiers.new('b','BEVEL'); m.width=bev; m.segments=2
  return o
def cyl(x,y,z,r,h,mat,r2=None,seg=32,rot=(0,0,0),smooth=True):
  import bmesh
  me=D.meshes.new('cy'); b=bmesh.new(); bmesh.ops.create_cone(b,cap_ends=True,segments=seg,radius1=r,radius2=r if r2 is None else r2,depth=h); b.to_mesh(me); b.free()
  if smooth: 
    for p in me.polygons: p.use_smooth=len(p.vertices)==4
  return new(me,'cyl',mat,(x,y,z),rot)
def grid(w,d,nx,ny,f,mat,loc=(0,0,0),rot=(0,0,0),smooth=True):
  vs=[(w*(i/nx-.5),d*(j/ny-.5),0) for j in range(ny+1) for i in range(nx+1)]
  if f: vs=[(x,y,f(x,y)) for x,y,_ in vs]
  fs=[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(ny) for i in range(nx)]
  me=D.meshes.new('g'); me.from_pydata(vs,[],fs); me.update()
  if smooth:
    for p in me.polygons: p.use_smooth=True
  return new(me,'grid',mat,loc,rot)
class NT:
  def __init__(s,name):
    s.m=D.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.n=s.t.nodes; s.b=next(x for x in s.n if x.type=='BSDF_PRINCIPLED'); s.g=s.n.new('ShaderNodeNewGeometry'); s.pos=s.g.outputs['Position']
  def l(s,a,b): s.t.links.new(a,b)
  def map(s,sc=(1,1,1),rot=(0,0,0),src=None,loc=(0,0,0)):
    n=s.n.new('ShaderNodeMapping'); n.inputs['Scale'].default_value=sc; n.inputs['Rotation'].default_value=rot; n.inputs['Location'].default_value=loc; s.l(src or s.pos,n.inputs['Vector']); return n.outputs['Vector']
  def noise(s,sc,det=8,ro=.55,vec=None,dist=0):
    n=s.n.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=sc; n.inputs['Detail'].default_value=det; n.inputs['Roughness'].default_value=ro; n.inputs['Distortion'].default_value=dist; s.l(vec or s.pos,n.inputs['Vector']); return n.outputs[0]
  def ramp(s,f,stops):
    n=s.n.new('ShaderNodeValToRGB'); e=n.color_ramp.elements
    while len(e)<len(stops): e.new(.5)
    for q,(p,c) in zip(e,stops): q.position=p; q.color=(*c,1) if len(c)==3 else c
    s.l(f,n.inputs[0]); return n.outputs[0]
  def mix(s,f,a,b,mode='MIX'):
    n=s.n.new('ShaderNodeMix'); n.data_type='RGBA'; n.blend_type=mode; i=[x for x in n.inputs if x.enabled]
    for k,v in zip(i,(f,a,b)):
      if hasattr(v,'links'): s.l(v,k)
      else: k.default_value=v if not isinstance(v,tuple) else (*v,1)
    return [x for x in n.outputs if x.enabled][0]
  def math(s,op,a,b=0):
    n=s.n.new('ShaderNodeMath'); n.operation=op
    for k,v in zip(n.inputs,(a,b)):
      if hasattr(v,'links'): s.l(v,k)
      else: k.default_value=v
    return n.outputs[0]
  def bump(s,h,st=.3,d=.02,prev=None):
    n=s.n.new('ShaderNodeBump'); n.inputs['Strength'].default_value=st; n.inputs['Distance'].default_value=d; s.l(h,n.inputs['Height'])
    if prev: s.l(prev,n.inputs['Normal'])
    return n.outputs[0]
  def brick(s,vec,w,h,mortar=.01,off=.5,c1=(0,0,0),c2=(1,1,1),cm=(0,0,0),bias=0):
    n=s.n.new('ShaderNodeTexBrick'); n.offset=off; I=n.inputs; I['Scale'].default_value=1; I['Brick Width'].default_value=w; I['Row Height'].default_value=h; I['Mortar Size'].default_value=mortar; I['Mortar Smooth'].default_value=.3; I['Color1'].default_value=(*c1,1); I['Color2'].default_value=(*c2,1); I['Mortar'].default_value=(*cm,1); I['Bias'].default_value=bias; s.l(vec,I['Vector']); return n.outputs['Color'],n.outputs['Fac']
  def out(s,color=None,rough=None,normal=None,metal=None,emit=None,es=1,alpha=None):
    I=s.b.inputs
    for v,k in((color,'Base Color'),(rough,'Roughness'),(normal,'Normal'),(metal,'Metallic'),(emit,'Emission Color'),(alpha,'Alpha')):
      if v is None: continue
      if hasattr(v,'links'): s.l(v,I[k])
      else: I[k].default_value=(*v,1) if isinstance(v,tuple) else v
    if emit is not None: I['Emission Strength'].default_value=es
    return s.m
def plain(c,r=.6,m=0): return NT('p').out(c,r,None,m)
def emis(c,s): return NT('e').out((0,0,0),1,None,0,c,s)
def rough_mat(c1,c2,sc=2,r=(.55,.85),bs=.25,bd=.02,metal=0,stain=None):
  t=NT('r'); n=t.noise(sc,10,.6); n2=t.noise(sc*9,8,.7); c=t.ramp(n,[(.32,c1),(.68,c2)])
  c=t.mix(.35,c,t.ramp(n2,[(.3,tuple(v*.55 for v in c1)),(.7,tuple(min(1,v*1.25) for v in c2))]))
  if stain: c=t.mix(t.math('MULTIPLY',t.ramp(t.noise(sc*.45,6,.65,dist=.6),[(.48,(0,0,0)),(.66,(1,1,1))]),stain[1]),c,stain[0])
  return t.out(c,t.ramp(n2,[(.3,(r[0],)*3),(.7,(r[1],)*3)]),t.bump(t.math('ADD',n2,n),bs,bd),metal)
def light(kind,loc,e,c,size=1,rot=(0,0,0),sy=None,spot=1):
  l=D.lights.new('l',kind); l.energy=e; l.color=c
  if kind=='AREA': l.size=size; 
  if kind=='AREA' and sy: l.shape='RECTANGLE'; l.size_y=sy
  if kind in('POINT','SPOT'): l.shadow_soft_size=size
  if kind=='SPOT': l.spot_size=spot; l.spot_blend=.6
  if kind=='SUN': l.angle=size
  o=D.objects.new('l',l); col.objects.link(o); o.location=loc; o.rotation_euler=rot; return o
def world(c,s): w=D.worlds.new('w'); S.world=w; w.use_nodes=True; b=next(x for x in w.node_tree.nodes if x.type=='BACKGROUND'); b.inputs[0].default_value=(*c,1); b.inputs[1].default_value=s; return w,b
def sky(el,rot,st,**k):
  w,b=world((0,0,0),st); n=w.node_tree.nodes.new('ShaderNodeTexSky'); n.sun_elevation=rd(el); n.sun_rotation=rd(rot)
  for a,v in k.items():
    try: setattr(n,a,v)
    except Exception as e: print(a,e)
  w.node_tree.links.new(n.outputs[0],b.inputs[0]); return n
def concrete(c=(.23,.22,.205),wet=.5,joint=3.0,crack=True):
  t=NT('conc'); n=t.noise(.7,12,.62); f=t.noise(7,12,.72); g=t.noise(60,4,.6); c1=t.ramp(n,[(.28,tuple(v*.55 for v in c)),(.5,c),(.75,tuple(v*1.45 for v in c))]); c1=t.mix(.45,c1,t.ramp(f,[(.3,tuple(v*.45 for v in c)),(.72,tuple(v*1.5 for v in c))]))
  v=t.n.new('ShaderNodeTexVoronoi'); v.feature='DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value=.42; wv=t.n.new('ShaderNodeVectorMath'); wv.operation='ADD'; nn=t.n.new('ShaderNodeTexNoise'); nn.inputs['Scale'].default_value=1.7; nn.inputs['Detail'].default_value=10; t.l(t.pos,nn.inputs['Vector']); t.l(t.pos,wv.inputs[0]); t.l(nn.outputs[1],wv.inputs[1]); t.l(wv.outputs[0],v.inputs['Vector']); cr=t.ramp(v.outputs[0],[(0,(0,0,0)),(.012,(1,1,1))])
  if crack: c1=t.mix(1.,c1,t.mix(.75,(1,1,1),cr),'MULTIPLY')
  h=t.math('ADD',f,t.math('MULTIPLY',g,.25))
  if joint: bc,bf=t.brick(t.map(),joint,joint,.012,0,(1,1,1),(.86,.86,.86),(.15,.15,.15)); c1=t.mix(.9,c1,bc,'MULTIPLY'); h=t.math('SUBTRACT',h,t.math('MULTIPLY',bf,1.2))
  w=t.ramp(t.noise(.38,5,.6,dist=.4),[(.50,(0,0,0)),(.60,(1,1,1))]); c1=t.mix(t.math('MULTIPLY',w,wet),c1,t.mix(1.,c1,(.45,.44,.43),'MULTIPLY'))
  r=t.mix(t.math('MULTIPLY',w,wet*1.6),t.ramp(f,[(.3,(.42,)*3),(.7,(.72,)*3)]),(.06,.06,.06))
  return t.out(c1,r,t.bump(h,.35,.012))
def wood(c1,c2,w=.14,L=2.4,axis=0,rough=(.25,.5),gap=.004,along='x',vert=False):
  t=NT('wood'); rot=(0,0,0) if along=='x' else (0,0,rd(90)); 
  if vert: rot=(rd(90),0,0) if along=='x' else (rd(90),rd(90),0)
  v=t.map((1,1,1),rot); bc,bf=t.brick(v,L,w,gap,.37,(0,0,0),(1,1,1),(0,0,0)); st=t.map((1.2,16,16) if not(along=='y' and not vert) else (16,1.2,16)); 
  if vert and along!='x': st=t.map((16,16,1.2))
  g=t.noise(1.6,12,.65,st,1.2); c=t.ramp(g,[(.25,tuple(k*.45 for k in c1)),(.5,c1),(.78,c2)]); c=t.mix(.45,c,t.mix(1.,c,t.ramp(bc,[(0,(.45,.42,.4)),(1,(1.3,1.3,1.3))]),'MULTIPLY')); c=t.mix(t.math('MULTIPLY',bf,.9),c,(.008,.005,.003)); big=t.noise(.9,8,.6)
  return t.out(c,t.ramp(t.math('ADD',t.math('MULTIPLY',g,.5),t.math('MULTIPLY',big,.5)),[(.3,(rough[0],)*3),(.7,(rough[1],)*3)]),t.bump(t.math('SUBTRACT',t.math('MULTIPLY',g,.3),bf),.3,.006))
def people(n,ys,xs,dim=1,zoff=0,emi=0):
  ims=[D.images.load(OUT+f'../pub_{i}.png') for i in ('brasa','yuki','volt','rocha','nox','iara','zhen','zefir')]; ms=[]
  for i in ims:
    t=NT('pub'); q=t.n.new('ShaderNodeTexImage'); q.image=i; hs=t.n.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value=.45; hs.inputs['Value'].default_value=dim; t.l(q.outputs[0],hs.inputs['Color']); m=t.out(hs.outputs[0],.9,None,0,None,1,q.outputs[1]); 
    if emi: t.l(hs.outputs[0],t.b.inputs['Emission Color']); t.b.inputs['Emission Strength'].default_value=emi
    ms.append(m)
  for y in ys:
    x=xs[0]+R.random()*.3
    while x<xs[1]:
      me=D.meshes.new('pp'); w,h=1.2,2.4; me.from_pydata([(-w/2,0,0),(w/2,0,0),(w/2,0,h),(-w/2,0,h)],[],[(0,1,2,3)]); uv=me.uv_layers.new(); 
      fl=R.random()<.5
      for li,u in enumerate([(0,0),(1,0),(1,1),(0,1)]): uv.data[li].uv=(1-u[0],u[1]) if fl else u
      k=R.uniform(.92,1.04); new(me,'p',R.choice(ms),(x,y+R.uniform(-.25,.25),zoff),(0,0,R.uniform(-.25,.25)),(k,k,k)); x+=R.uniform(.5,.85)
def rock(x,y,z,s,mat,sq=(1,1,.7),seed=0,sub=5,disp=.5):
  import bmesh
  me=D.meshes.new('rk'); b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=sub,radius=1); b.to_mesh(me); b.free()
  for p in me.polygons: p.use_smooth=True
  o=new(me,'rock',mat,(x,y,z),(R.random()*6,R.random()*6,R.random()*6)if 0 else (0,0,R.random()*6),(s*sq[0],s*sq[1],s*sq[2])); tx=D.textures.new('t','VORONOI'); tx.noise_scale=.9; m=o.modifiers.new('d','DISPLACE'); m.texture=tx; m.strength=disp; m.texture_coords='GLOBAL'; tx2=D.textures.new('t2','CLOUDS'); tx2.noise_scale=.18; tx2.noise_depth=5; m=o.modifiers.new('d2','DISPLACE'); m.texture=tx2; m.strength=disp*.22; m.texture_coords='GLOBAL'; return o
exec(open(AQUI+'ar_'+ID+'.py').read())
S.render.engine='CYCLES'; cy=S.cycles; cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.max_bounces=7; cy.diffuse_bounces=4; cy.glossy_bounces=3; cy.transparent_max_bounces=24; cy.caustics_reflective=False; cy.caustics_refractive=False; cy.sample_clamp_indirect=6; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.03
S.view_settings.view_transform='AgX'; S.view_settings.look=LOOK if 'LOOK' in globals() else 'AgX - Medium High Contrast'; S.view_settings.exposure=EXPO
S.render.image_settings.file_format='PNG'
cam=D.cameras.new('c'); cam.type='PANO'; cam.panorama_type='EQUIRECTANGULAR'; co=D.objects.new('c',cam); col.objects.link(co); S.camera=co; co.rotation_euler=(rd(90),0,0)
def shot(path,w,h,spp,loc,az,el):
  co.location=loc; cam.longitude_min=rd(-az/2); cam.longitude_max=rd(az/2); cam.latitude_max=rd(el[0]); cam.latitude_min=rd(el[1]); S.render.resolution_x=w; S.render.resolution_y=h; cy.samples=spp; S.render.filepath=path; t=time.time(); bpy.ops.render.render(write_still=True); print('RENDER',path,round(time.time()-t))
CAM=(0,-6.8,1.35); AZ,EL=112,(44,-52)
if Q=='p': shot(OUT+ID+'_p.png',900,450,12,CAM,AZ,EL)
elif Q=='e': shot(OUT+ID+'_env.png',512,256,40,(0,0,1.25),360,(90,-90))
else: shot(OUT+ID+'.png',3072,1536,int(Q),CAM,AZ,EL)
