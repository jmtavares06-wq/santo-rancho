EXPO=-2.0
n=sky(3.2,55,.42); light('SUN',(0,0,10),9,(1,.50,.22),.009,(rd(80),0,rd(118)))
t=NT('laje'); v=t.map((1,1,1),(0,0,.0)); bc,bf=t.brick(v,1.35,.9,.02,.45,(.55,.55,.55),(1.15,1.1,1.05),(.18,.15,.12)); n1=t.noise(1.1,12,.65); f=t.noise(9,12,.72); c=t.ramp(n1,[(.3,(.24,.18,.125)),(.5,(.38,.30,.21)),(.72,(.50,.41,.30))]); c=t.mix(.5,c,t.mix(1.,c,t.ramp(f,[(.3,(.4,.4,.4)),(.7,(1.4,1.4,1.4))]),'MULTIPLY')); c=t.mix(.8,c,bc,'MULTIPLY'); c=t.mix(t.ramp(t.noise(.55,9,.7),[(.52,(0,0,0)),(.62,(.75,.75,.75))]),c,(.36,.27,.17))
fl=t.out(c,.86,t.bump(t.math('SUBTRACT',t.math('MULTIPLY',f,.6),t.math('MULTIPLY',bf,1.4)),.6,.03)); grid(40,17,1,1,None,fl,(0,-1.5,0))
st=rough_mat((.32,.25,.17),(.52,.42,.30),1.4,(.75,.95),.7,.035,0,((.16,.12,.08),.7)); sd=rough_mat((.30,.22,.13),(.44,.34,.21),.8,(.85,1),.5,.05); veg=rough_mat((.05,.075,.02),(.13,.15,.05),2,(.8,1),.8,.06)
grid(180,120,170,120,lambda x,y:-.5+.35*math.sin(x*.21)*math.cos(y*.17)+.004*max(0,y+20)**1.25*(1+.6*math.sin(x*.09+1)),sd,(0,66,0))
def column(x,y,h,r=.46,cap=True):
  import bmesh
  me=D.meshes.new('co'); N=96; K=60; vs=[]; 
  for j in range(K+1):
    z=h*j/K; rr=r*(1-.14*(z/6)**1.3)
    for i in range(N): a=i/N*6.2832; fl_=1-.055*abs(math.sin(a*10))**.6; w=1-(.10*max(0,math.sin(z*7+a*3+x*5))**14); vs.append((math.cos(a)*rr*fl_*w,math.sin(a)*rr*fl_*w,z+(.22*math.sin(a*2+x)+.12*math.sin(a*5+x*3) if j==K and not cap else 0)))
  fs=[(j*N+i,j*N+(i+1)%N,(j+1)*N+(i+1)%N,(j+1)*N+i) for j in range(K) for i in range(N)]+[tuple(K*N+i for i in range(N))]; me.from_pydata(vs,[],fs); 
  for p in me.polygons: p.use_smooth=True
  new(me,'co',st,(x,y,.42)); box(x,y,.14,1.35,1.35,.28,st,.04); cyl(x,y,.35,.60,.16,st,.52)
  if cap: cyl(x,y,.42+h+.13,.42,.26,st,.62); box(x,y,.42+h+.35,1.3,1.3,.2,st,.03)
for x,h,c_ in((-11.5,5.4,1),(-8.2,5.4,1),(-4.9,5.4,1),(-1.6,2.6,0),(1.9,5.4,1),(5.2,5.4,1),(8.5,3.6,0),(11.8,5.4,1)): column(x,5.2,h,.46,c_)
box(-8.2,5.2,6.5,8.1,1.0,.62,st,.05); box(-8.2,5.15,6.95,8.4,1.25,.26,st,.05); box(3.55,5.2,6.5,4.7,1.0,.62,st,.05,(0,0,0)); box(3.4,5.15,6.95,4.3,1.25,.26,st,.05)
for x,h in((-10,5.4),(-5.5,3.2),(6.5,5.4),(11,4.2)): column(x,11,h,.46,h>5)
for x,y,s in((-1.2,3.9,.42),(-2.4,4.2,.3),(.3,5.4,.55),(8.1,3.8,.5),(9.4,4.4,.38),(-6.6,4.0,.26),(3.6,4.1,.22),(6.9,4.4,.3)): rock(x,y,s*.35,s,st,(1.2,1,.75),disp=.45)
o=cyl(.6,7.2,.45,.44,2.6,st,rot=(rd(90),0,rd(62)),seg=40); 
for z in(.12,.36): box(0,5.2+z*2.2,-.02+z*.5,30,2.6-z*3,.26,st,.03)
# tochas
for x in(-3.3,3.55):
  cyl(x,4.0,.62,.05,1.25,plain((.05,.045,.04),.5,.8)); cyl(x,4.0,1.33,.10,.24,plain((.06,.05,.045),.5,.8),.25); 
  for i in range(16): 
    import bmesh; me=D.meshes.new('f'); b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=2,radius=1); b.to_mesh(me); b.free(); h=R.random(); new(me,'f',emis((1,.22+.2*(1-h),.02),22*(1-h*.6)),(x+R.uniform(-.13,.13)*(1-h),4.0+R.uniform(-.1,.1),1.46+h*.55),(0,0,0),(.09*(1.1-h),.09*(1.1-h),.17*(1.2-h*.5)))
  light('POINT',(x,3.8,1.8),1500,(1,.50,.18),.15)
# montanhas e ciprestes
mt=rough_mat((.13,.115,.12),(.22,.19,.18),.05,(.9,1),.8,1.2)
def hills(x,y): 
  s=0; a=1; f_=.028
  for k in range(6): s+=a*abs(math.sin(x*f_*1.3+k*1.9+math.sin(y*f_+k))*math.cos(y*f_*.9+k*2.3+math.sin(x*f_*.7))); a*=.5; f_*=2.1
  return 26*s*min(1,max(0,(y+45)/60))-3
grid(420,130,260,90,hills,mt,(0,190,0))
import bmesh
for i in range(26):
  x=R.choice((-1,1))*R.uniform(4,34); y=R.uniform(18,44); h=R.uniform(3.5,7.5); me=D.meshes.new('ci'); b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=5,radius=1); b.to_mesh(me); b.free(); o=new(me,'ci',veg,(x,y,h*.5),(0,0,0),(h*.12,h*.12,h*.56)); tx=D.textures.new('t','CLOUDS'); tx.noise_scale=.25; tx.noise_depth=4; m=o.modifiers.new('d','DISPLACE'); m.texture=tx; m.strength=.7; m.texture_coords='GLOBAL'
