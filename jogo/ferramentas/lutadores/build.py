import sys,io
from mh import *
from chars import CH
from PIL import Image,ImageFilter
OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True); T=A+'textures/'
CAT=json.load(open(A+'catalog.json'))
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
rng=np.random.default_rng(5); G=rng.random((64,64,64)).astype(np.float32)
def noise(p):
  i=np.floor(p).astype(int); f=(p-i); f=f*f*(3-2*f); i&=63; j=(i+1)&63
  x0,y0,z0=i[...,0],i[...,1],i[...,2]; x1,y1,z1=j[...,0],j[...,1],j[...,2]; fx,fy,fz=f[...,0],f[...,1],f[...,2]
  c=lambda a,b,t:a+(b-a)*t
  return c(c(c(G[x0,y0,z0],G[x1,y0,z0],fx),c(G[x0,y1,z0],G[x1,y1,z0],fx),fy),c(c(G[x0,y0,z1],G[x1,y0,z1],fx),c(G[x0,y1,z1],G[x1,y1,z1],fx),fy),fz)
def fbm(p,o=4): 
  s=0;a=.5
  for k in range(o): s=s+a*noise(p*2**k+k*7.3); a*=.5
  return s
def voro(p):
  i=np.floor(p).astype(int); d1=np.full(p.shape[:-1],9.); d2=d1.copy()
  for a in(-1,0,1):
    for b in(-1,0,1):
      for c in(-1,0,1):
        q=i+[a,b,c]; k=q&63; o=np.stack([G[k[...,0],k[...,1],k[...,2]],G[k[...,1],k[...,2],k[...,0]],G[k[...,2],k[...,0],k[...,1]]],-1)
        d=np.linalg.norm(q+o-p,axis=-1); m=d<d1; d2=np.where(m,d1,np.minimum(d2,d)); d1=np.where(m,d,d1)
  return d2-d1
def raster(uv,tri,attr,N):
  out=np.zeros((N,N,attr.shape[1]),np.float32); hit=np.zeros((N,N),bool); q=uv*[N,N]-.5
  for t in tri:
    a,b,c=q[t]; x0,y0=np.floor(np.minimum(np.minimum(a,b),c)).astype(int); x1,y1=np.ceil(np.maximum(np.maximum(a,b),c)).astype(int)
    x0=max(x0,0);y0=max(y0,0);x1=min(x1,N-1);y1=min(y1,N-1)
    if x1<x0 or y1<y0: continue
    d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
    if abs(d)<1e-9: continue
    X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1))
    u=((X-a[0])*(c[1]-a[1])-(c[0]-a[0])*(Y-a[1]))/d; v=((b[0]-a[0])*(Y-a[1])-(X-a[0])*(b[1]-a[1]))/d
    m=(u>=-.08)&(v>=-.08)&(u+v<=1.08)
    if m.any():
      Y,X,u,v=Y[m],X[m],u[m,None],v[m,None]; A3=attr[t]; out[Y,X]=A3[0]*(1-u-v)+A3[1]*u+A3[2]*v; hit[Y,X]=1
  return out,hit
def blur(a,r):
  if a.ndim==3: return np.stack([blur(a[...,k],r) for k in range(a.shape[2])],-1)
  # separable box x3
  for _ in range(3):
    for ax in(0,1):
      c=np.cumsum(np.pad(a,[(r+1,r) if k==ax else (0,0) for k in(0,1)],mode='edge'),axis=ax,dtype=np.float64); a=(np.take(c,range(2*r+1,c.shape[ax]),ax)-np.take(c,range(0,c.shape[ax]-2*r-1),ax))/(2*r+1)
  return a
def nmap(h,s):
  gx=(np.roll(h,-1,1)-np.roll(h,1,1))*s; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*s
  n=np.stack([-gx,gy,np.ones_like(h)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True); return n*.5+.5
def save(a,name,q=86):
  if isinstance(a,np.ndarray): a=Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8))
  a.save(OUT+'/'+name,quality=q,method=6); return name
def img(n,s=None,mode='RGB'):
  i=Image.open(T+n).convert(mode); 
  if s and i.size[0]!=s: i=i.resize((s,s),Image.LANCZOS)
  return np.asarray(i).astype(np.float32)/255
def lum(a): return a[...,:3]@np.array([.3,.59,.11],np.float32)
RACE=('african','asian','caucasian')
def build(c):
  P=morph(BA['positions'].reshape(-1,3).astype(np.float64).copy(),macro(c))
  J={n:joint(P,n) for n,_ in BONES}; race=max(c['race'],key=c['race'].get)
  def ex(d):
    D=np.zeros_like(P)
    return morph(D,{f'expression/units/{race}/{k}':v for k,v in d.items()})
  LR=lambda k,v:{k.replace('*','left'):v,k.replace('*','right'):v}
  EX=[ex(LR('eye-*-closure',1)),
      ex({**LR('eyebrows-*-down',.9),**LR('eye-*-slit',.35),**LR('nose-*-elevation',.6),'mouth-open':.85,'mouth-retraction':.4,'mouth-upward-retraction':.35}),
      ex({**LR('eye-*-closure',.8),**LR('eyebrows-*-inner-up',.6),**LR('nose-*-elevation',.8),'mouth-open':.35,'mouth-retraction':.8,'mouth-parling':.4}),
      ex({**LR('eyebrows-*-down',.75),**LR('eye-*-slit',.3),'mouth-compression':.45,**LR('nose-*-dilatation',.5)})]
  dele=np.zeros(nv,bool); prims=[]
  NN=normals(P,FV); body=np.arange(nv)<NB
  armw=W[:,[i for n,i in BI.items() if n.startswith(('upperarm','lowerarm','wrist','finger'))]].sum(1)
  hipy=J['upperleg01.L'][1]; kneey=J['lowerleg01.L'][1]; anky=J['foot.L'][1]; waist=J['spine04'][1]+.75
  # --- painted atlas for shell garments
  shells=[]  # (mask per vert, thickness per vert)
  def limb(v,a,b): 
    A0,B0=J[a],J[b]; d=B0-A0; return ((v-A0)@d)/(d@d)
  side=np.where(P[:,0]>0,0,1)
  fore=np.where(side==0,limb(P,'lowerarm01.L','wrist.L'),limb(P,'lowerarm01.R','wrist.R')); 
  fing=W[:,[i for n,i in BI.items() if n.startswith('finger')]].sum(1); f1=W[:,[i for n,i in BI.items() if n.startswith('finger') and '-1' in n and not n.startswith('finger1')]].sum(1)
  th1=W[:,[i for n,i in BI.items() if n.startswith('finger1-1')]].sum(1); hand=armw>.9
  Jt=limb
  by=P[BM['joints']['breast.L____tail']].mean(0)[1]; nk=J['neck01'][1]
  mn=lambda *a:np.minimum.reduce([np.broadcast_to(np.asarray(q,float),np.broadcast_shapes(*[np.shape(z) for z in a])) for q in a]); mx=lambda *a:-mn(*[-np.asarray(q) for q in a])
  FL=np.linalg.norm(J['wrist.L']-J['lowerarm01.L'])
  def sf(kind):
    if kind=='hand':
      g='glove' in c; lo=.60 if g else .46
      return lambda p,a,f,fg,ft:mn((f-lo)*FL,(.40-ft)*.9,(a-.5)*4)
    if kind=='shorts':
      end=hipy+(kneey-hipy)*c['shorts']['len']; return lambda p,a,f,fg,ft:mn(waist-p[...,1],p[...,1]-end,(.35-a)*4)
    if kind=='tights':
      tt=waist if c['id']!='zhen' else hipy+(kneey-hipy)*.62+.45
      return lambda p,a,f,fg,ft:mn(tt-p[...,1],p[...,1]-anky-(.25 if c['id']!='zhen' else .1),(.35-a)*4)
    if kind=='bra':
      def f_(p,a,f,fg,ft):
        x=np.abs(p[...,0]); y=p[...,1]; front=p[...,2]>J['spine01'][2]+.4
        top=np.where(front,by+.35+.9*np.clip((x-.35)/.5,0,1)**2, by+.75+1.0*np.clip(1-x/.7,0,1))
        strap=mn(.24-np.abs(x-(.92 if 1 else 0)+.0),y-by)
        arm_=1.28-x+np.clip(by+.45-y,0,1)*.9
        return mn(mx(mn(top-y,arm_),mn(strap,9)),y-(by-1.05),(.5-a)*3+.6*ss(by+.6,by-.1,y),nk+.35-y)
      return f_
    if kind=='belt': return lambda p,a,f,fg,ft:mn(waist-.30-p[...,1],p[...,1]-waist+.80,(.35-a)*4)
  tipw=W[:,[i for n,i in BI.items() if n.startswith('finger') and (n[8]!='1' if not n.startswith('finger1') else n[8]=='3')]].sum(1)+.0*fing
  f1w=f1
  ftip=np.clip(tipw+f1w*.45,0,1)
  def add(kind,tf): S_=sf(kind); sv=S_(P,armw,fore,fing,ftip); shells.append((kind,S_,sv,tf(sv)))
  if 'wrap' in c: add('hand',lambda q:np.full(nv,.045))
  if 'glove' in c: add('hand',lambda q:np.where(fore>.95,.10,.06))
  if 'tights' in c: add('tights',lambda q:np.full(nv,.035))
  if 'shorts' in c:
    e_=hipy+(kneey-hipy)*c['shorts']['len']; add('shorts',lambda q:.07+.20*ss(waist,e_,P[:,1])*(1 if c['male']>.5 else .25))
  if 'bra' in c: add('bra',lambda q:np.full(nv,.04))
  if 'belt' in c: add('belt',lambda q:np.full(nv,.22))
  # --- proxies
  def proxy(file,mat,keep=None,name=None,delf=None,push=0,dbl=False,tight=False):
    meta,a=load(file); V=fit(P,meta,a); F=a['faceVerts'].reshape(-1,4).astype(int); FU2=a['faceUVs'].reshape(-1,4).astype(int); uv=a['uvs'].reshape(-1,2); WW=fitW(a)
    Nn=normals(V,F); V=V+Nn*push
    if keep is not None: k=keep(V,F); F,FU2=F[k],FU2[k]
    dv=a['deleteVerts'].astype(int); 
    if delf is not None: dv=dv[delf(P[dv])]
    dele[dv]=1
    ext=None
    if tight:
      r=a['refs'].reshape(-1,3).astype(int); w=a['weights'].reshape(-1,3); ext=[(E[r]*w[...,None]).sum(1) for E in EX]
    q=prim(V,Nn,WW,F,FU2,uv,ext); q['mat']=mat; prims.append(q); return V,F,FU2,uv
  C=c['id']; mats={}
  comps=[]
  def components(V,F):
    p=np.arange(len(V))
    ch=True
    while ch:
      m=p[F].min(1); o=p.copy(); np.minimum.at(p,F.ravel(),np.repeat(m,4)); p=p[p]; ch=(o!=p).any()
    return p
  for o in c.get('outfit',[]):
    part=o.get('part'); fn='proxies/outfit_'+o['f']+'.pack'
    def keep(V,F):
      if 'cuty' in o: return (V[F][...,1]>hipy+(kneey-hipy)*o['cuty']-.1).any(1)
      if not part: 
        return np.ones(len(F),bool)
      p=components(V,F)[F[:,0]]; k=np.zeros(len(F),bool)
      for q in np.unique(p):
        f=p==q; y=V[F[f]][...,1]
        if y.mean()<hipy+.2 and y.max()<waist+1.6 and np.ptp(y)>3: k|=f
      return k
    if part:
      mm,aa=load(fn); V_=fit(P,mm,aa); F_=aa['faceVerts'].reshape(-1,4).astype(int); k_=keep(V_,F_); vy=V_[np.unique(F_[k_])]; top=np.percentile(vy[:,1],98)-.22
    dl=(lambda p:(p[:,1]<top)&(p[:,1]>anky+.35)) if part else ((lambda p:p[:,1]>hipy+(kneey-hipy)*o['cuty']+.4) if 'cuty' in o else None)
    V,F,FU2,uv=proxy(fn,'cloth',keep,delf=dl,push=.02)
    # tint by region
    N=1024; uvf=uv.copy(); uvf[:,1]=1-uvf[:,1]; pos=np.zeros((len(uv),3)); pos[FU2.ravel()]=V[F.ravel()]
    pm,hit=raster(uvf,tris(FU2),pos,N); src=img(o['tex'],N); l=lum(src); l=l/np.percentile(l[hit],80)
    tint=o['tint']; col=np.zeros((N,N,3),np.float32)+np.array(tint.get('all',tint.get('bot')),np.float32)/255
    if 'top' in tint: col[pm[...,1]>waist+.3]=np.array(tint['top'],np.float32)/255
    fab=noise(np.dstack([np.indices((N,N))[0]*.9,np.indices((N,N))[1]*.35,np.zeros((N,N))]))
    a=col*np.clip(l,.0,1.35)[...,None]*(.93+.14*fab[...,None])
    if 'cuty' in o:
      cy=hipy+(kneey-hipy)*o['cuty']; al=ss(cy-.03,cy+.03,pm[...,1]); al=np.where(hit,al,1); a=np.where((np.abs(pm[...,1]-cy-.16)<.14)[...,None],np.array(o['trim'])/255,a); a=np.dstack([np.clip(a,0,1),al])
      Image.fromarray((a*255).astype(np.uint8)).save(OUT+'/'+C+'_cloth.webp',quality=86,method=6,exact=True); mats['cloth']=dict(map=C+'_cloth.webp',rough=.85,ds=1,cut=.5)
    else:
      save(a,C+'_cloth.webp'); mats['cloth']=dict(map=C+'_cloth.webp',rough=.88,ds=1)
    nm='outfit_'+o['f']+'_normal.jpg'
    if os.path.exists(T+nm): Image.open(T+nm).convert('RGB').resize((1024,1024),Image.LANCZOS).save(OUT+'/'+C+'_clothn.webp',quality=84); mats['cloth']['nrm']=C+'_clothn.webp'
  if 'shoes' in c:
    s=c['shoes'][0]; proxy(f'proxies/shoes_{s}.pack','shoes'); a=img(f'outfit_{s}.jpg',512); save(a,C+'_shoes.webp'); mats['shoes']=dict(map=C+'_shoes.webp',rough=.55,ds=1)
  if c['hair']:
    h=c['hair']; proxy(f'proxies/hair_{h}.pack','hair',push=.012)
    fn=f'hair_{h}_dye.png'; im=np.asarray(Image.open(T+fn).convert('RGBA')).astype(np.float32)/255; l=lum(im); al=im[...,3]
    hc=np.array(c['haircol'],np.float32)/255; m=al>.3; l=l/np.percentile(l[m],85)
    rgb=np.clip(hc*(.35+.65*np.clip(l,0,1.4))[...,None]+(.05*np.clip(l-.6,0,1))[...,None],0,1)
    if h=='braid01': al=np.where(m,1,al)
    Image.fromarray((np.dstack([rgb,al])*255).astype(np.uint8)).save(OUT+'/'+C+'_hair.webp',quality=88,method=6,exact=True); mats['hair']=dict(map=C+'_hair.webp',rough=.95 if h=='afro01' else .48,ds=1,cut=.42)
  bw=c['brow']; proxy(f'proxies/eyebrows_{bw}.pack','brow',tight=True,push=.012); Image.open(T+f'eyebrows_{bw}.png').convert('RGBA').resize((512,512),Image.LANCZOS).save(OUT+f'/{C}_brow.webp',quality=88,exact=True); mats['brow']=dict(map=C+'_brow.webp',rough=.8,blend=1,ds=1,col=[min(1,x/255*1.0) for x in c['haircol']] if sum(c['haircol'])>300 else None)
  proxy('proxies/eyelashes_eyelashes01.pack','lash',tight=True); mats['lash']=dict(map='lash.webp',rough=.8,blend=1,ds=1)
  proxy('proxies/eyes_high-poly.pack','eye'); Image.open(T+f'eyes_{c["eyes"]}.png').convert('RGBA').resize((512,512),Image.LANCZOS).save(OUT+f'/{C}_eye.webp',quality=90,exact=True); mats['eye']=dict(map=C+'_eye.webp',rough=.12,cut=.5)
  proxy('proxies/teeth_teeth_base.pack','teeth',tight=True); mats['teeth']=dict(map='teeth.webp',rough=.35)
  # --- body + shells
  fmask_del=np.zeros(nv,bool)
  for kind,S_,sv,th in shells:
    f=(sv[FV]>-.02).any(1)&body[FV].all(1); f|=(sv[FV]>-.45).all(1)&(sv[FV]>-.35).any(1)&body[FV].all(1); F=FV[f]; Fu=FU[f]
    bnd=np.zeros(nv,bool); V=P+NN*th[:,None]
    # smooth loose garments
    if kind in('shorts',) and c['male']>.5:
      nb=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]]); nb=np.concatenate([nb,nb[:,::-1]])
      for _ in range(14):
        s=np.zeros_like(V); n=np.zeros(nv); np.add.at(s,nb[:,0],V[nb[:,1]]); np.add.at(n,nb[:,0],1); mv=(n>0)&~bnd; av=s[mv]/n[mv,None]
        out=((av-P[mv])*NN[mv]).sum(1); V[mv]=np.where((out>.03)[:,None],av,P[mv]+NN[mv]*.05)
    Nn=normals(V,F); q=prim(V,Nn,W,F,Fu,UV); q['mat']='shell'; prims.append(q); fmask_del|=(sv>.22)
  keepf=~(dele[FV].all(1)|fmask_del[FV].all(1))
  ad=sum(np.abs(E).sum(1) for E in EX)>1e-3; hf=ad[FV].any(1)|(P[FV][...,1].min(1)>J['neck02'][1]+.2)
  for sel,mt,ext in((keepf&hf,'skin',EX),(keepf&~hf,'skin',None)):
    q=prim(P,NN,W,FV[sel],FU[sel],UV,ext); q['mat']=mt; prims.append(q)
  # --- skin texture
  nb=np.concatenate([FV[:,[0,1]],FV[:,[1,2]],FV[:,[2,3]],FV[:,[3,0]]]); nb=np.concatenate([nb,nb[:,::-1]]); 
  def lap(q): z=np.zeros((nv,)+q.shape[1:]); n=np.zeros(nv); np.add.at(z,nb[:,0],q[nb[:,1]]); np.add.at(n,nb[:,0],1); return z/np.maximum(n,1).reshape((-1,)+(1,)*(q.ndim-1))
  PS=P
  for _ in range(5): PS=lap(PS)
  cav=((PS-P)*NN).sum(1); cav=lap(lap(cav))
  N=1024; uvf=UV.copy(); uvf[:,1]=1-uvf[:,1]; pos=np.zeros((len(UV),3)); pos[FU.ravel()]=P[FV.ravel()]
  aux=np.zeros((len(UV),5)); aux[FU.ravel(),3]=ftip[FV.ravel()]; aux[FU.ravel(),4]=cav[FV.ravel()]; aux[FU.ravel(),0]=armw[FV.ravel()]; aux[FU.ravel(),1]=fore[FV.ravel()]; aux[FU.ravel(),2]=fing[FV.ravel()]
  R_,hit=raster(uvf,tris(FU),np.concatenate([pos,aux],1),N); pm=R_[...,:3]; amap,fmap,gmap,tmap,cmap_=[R_[...,k] for k in range(3,8)]
  sk=img(f'skin_{c["skin"]}_bare.jpg',2048)
  sk=np.clip(sk,0,1)**(1/c.get('lift',1)) if c.get('lift') else sk
  if c.get('lift'): g_=lum(sk)[...,None]; sk=np.clip(g_+(sk-g_)*(.8+.35*c['lift']),0,1)*[1.0,.93,.88]
  if 'tone' in c: sk=sk*np.array(c['tone'])/max(c['tone'])*.92
  tors_=(pm[...,1]<J['neck01'][1]+.3)&hit&(gmap<.05)
  shade=np.where(tors_,np.clip(1-np.clip(blur(cmap_,3)*c.get('def',2.2),-.10,.42),0,1.15),1).astype(np.float32); shade=blur(shade,2)
  sh2=np.asarray(Image.fromarray(shade.astype(np.float32)).resize((2048,2048),Image.BICUBIC))[...,None]; sk=np.clip(sk*sh2**np.array([.8,1.05,1.1]),0,1)
  l=lum(sk); hi=l-blur(l,5)
  eye=(joint(P,'eye.L')+joint(P,'eye.R'))/2; chin=P[(np.abs(P[:,0])<.1)&body&(P[:,2]>eye[2]-.6)&(P[:,1]>J['neck02'][1])]
  mouth=P[BM['joints']['oris05____head']].mean(0); u=(eye[1]-mouth[1]); H=(pm-eye)/u; hd=pm[...,1]>J['neck01'][1]-.2
  big=lambda a:np.asarray(Image.fromarray(a.astype(np.float32)).resize((2048,2048),Image.BICUBIC))
  fine=rng.random((2048,2048)); fine=(fine+np.roll(fine,1,0)+np.roll(fine,2,0)+np.roll(fine,3,0))/4
  x,y,z=H[...,0],H[...,1],H[...,2]; ax=np.abs(x); jit=(fbm(pm*3)-.45)*.25
  hh=.30 if c['hair'] else 0
  scalp=np.maximum(ss(.62+hh,.86+hh,y+jit+np.clip(ax-.55,0,1)*.3), ss(-.35,-.15,y+jit*.5)*ss(-1.05-hh,-1.35-hh,z+jit))*(hd&hit)
  ear=(ax>1.0)&(y<.25)&(y>-.9)&(z>-1.75)&(z<-1.0)
  yl=np.interp(ax,[0,.40,.62,1.2],[-.74,-.80,-.86,-.12]); beard=ss(yl+.04,yl-.12,y+jit*.5)*ss(-1.6,-1.3,z)*ss(-2.45,-2.0,y+jit*.6)*(hd&hit)
  phil=ss(.09,.03,ax)*ss(-1.0,-.9,y)*.5
  lips=ss(1.15,.85,(ax/.45)**2+((y+1.10)/.19)**2); beard=np.clip(beard-phil,0,1)*(1-lips)
  hc=np.array(c['haircol'],np.float32)/255
  for mk,am in((scalp*(1-ear),c.get('scalp',.35 if c['hair'] else 0) if c['hair']!='rehmanpolanski_hair_bun_brown' else .5),(beard,c.get('beard',0))):
    if mk is beard: hc=np.array(c.get('beardcol',c['haircol']),np.float32)/255
    if am: 
      a=np.clip(big(mk),0,1)*am; a=np.clip(a*(.55+1.1*ss(.36,.6,fine)),0,.97)[...,None]; sk=sk*(1-a)+hc*a; hi=hi+big(mk)*am*(fine-.5)*.35
  # tattoo
  st=c['tat']; p=pm; right=p[...,0]<0
  arm=ss(.25,.7,amap)*(fmap<.98); chest=(p[...,1]>J['spine02'][1]+.6)&(p[...,1]<J['neck01'][1]+.1)&~hd
  ridge=lambda q,w:ss(w,w*.35,np.abs(fbm(q)-.47))
  yy=p*[1,1,1]; warp=np.stack([fbm(p*1.1),fbm(p*1.1+9),fbm(p*1.1+21)],-1)-.47
  if st=='fire': m=ridge(yy*[1.3,.55,1.3]+warp*1.5,.028)*np.clip(arm*right+chest*right,0,1)
  elif st=='frost': m=ss(.07,.02,voro(p*1.5))*np.clip(arm*(~right),0,1)
  elif st=='volt': m=ss(.055,.018,voro(p*[1.0,.5,1.0]+warp*1.6))*np.clip(arm*right+chest*right,0,1)
  elif st=='rock': m=ss(.06,.015,voro(p*.95+warp*.8))*np.clip(arm+chest,0,1)
  elif st=='shadow': m=ridge(yy*.75+warp*3,.024)*np.clip(arm+chest*0,0,1)
  elif st=='water': m=ss(.80,.95,np.sin((p[...,1]*4.2+np.sin(p[...,0]*5+p[...,2]*3)*.8+warp[...,0]*4)))*np.clip(arm*(~right),0,1)
  elif st=='sun': m=ss(.75,.92,np.sin(fmap*42))*arm
  else: m=ridge(yy*[.6,.9,.6]+warp*2.4,.028)*np.clip(arm*(~right)+chest*(~right),0,1)
  m=m*hit*(~hd)*(gmap<.02); m=blur(m.astype(np.float32),1)
  ink=.62 if lum(sk).mean()>.35 else .5
  a=ss(.28,.62,big(m))[...,None]*ink; sk=sk*(1-a)+np.array([.05,.045,.06])*a
  save(sk,C+'_skin.webp',84); save(Image.fromarray((np.clip(m,0,1)*255).astype(np.uint8)).resize((512,512)),C+'_glow.webp',80)
  hs=np.asarray(Image.fromarray(hi.astype(np.float32)).resize((1024,1024),Image.LANCZOS)); save(nmap(hs,5.5),C+'_skinn.webp',80)
  mats['skin']=dict(map=C+'_skin.webp',nrm=C+'_skinn.webp',glow=C+'_glow.webp',rough=.5)
  # --- shell texture
  if shells:
    weave=(np.indices((N,N)).sum(0)%3==0)*.05; col=np.zeros((N,N,3),np.float32)+.3; hgt=fbm(pm*2.2)*.5; Y=pm[...,1]; tors=amap<.4
    def paint(mask,cc): col[mask]=np.array(cc,np.float32)/255
    for k in('shorts','tights'):
      if k in c:
        s=c[k]; paint(tors&(Y<waist+.5),s['c']); out_=np.abs(pm[...,0])
        lx=np.abs(pm[...,0])-np.interp(Y,[kneey,hipy],[J['lowerleg01.L'][0],J['upperleg01.L'][0]]); 
        stripe=(lx>.35)&(np.abs(pm[...,2]-J['upperleg01.L'][2]-.05)<(.30 if k=='shorts' else .13))&(Y<waist)&tors; paint(stripe,s['c2'])
        paint(tors&(np.abs(Y-waist+.22)<.24),s['c2'] if k=='shorts' else s['c']); 
        fold=ridge(pm*[1.4,.5,1.4]+warp,.12); hgt=np.where(tors,hgt+fold*.35,hgt)
        if k=='shorts': e=hipy+(kneey-hipy)*s['len']; paint(tors&(np.abs(Y-e-.12)<.09),s['c2'])
    if 'bra' in c: 
      b=tors&(Y>by-1.5); paint(b,c['bra']); paint(tors&(np.abs(Y-by+.88)<.14),np.array(c['bra'])*.5+np.array(c['glow'])*.45)
    if 'belt' in c: paint(tors,c['belt']); hgt=np.where(tors,ss(.2,.8,np.sin(Y*26+pm[...,0]*2)*.5+.5)*1.2,hgt)
    arm_=amap>.4
    if 'wrap' in c:
      paint(arm_,c['wrap']); s_=(fmap*13+np.arctan2(pm[...,2],pm[...,0]*0+1)*1.2+(fbm(pm*1.5)-.5)*.8)%1; ln=ss(.0,.10,s_)*ss(1.0,.93,s_); hgt=np.where(arm_,ln*1.0+fbm(pm*9)*.25,hgt); col[arm_]*=(.62+.38*ln+(fbm(pm*2.5)-.5)*.35)[arm_][:,None]
    if 'glove' in c:
      paint(arm_,c['glove']); q=ss(.05,.12,voro(pm*[2.2,2.2,2.2])); hgt=np.where(arm_,q*.35+fbm(pm*12)*.5,hgt); band=arm_&(np.abs(fmap-.8)<.10); paint(band,np.array(c['glove'])*1.0+30)
    col*=(1-weave)[...,None]*(.86+.28*fbm(pm*5))[...,None]; col*=(.8+.2*np.clip(hgt,0,1))[...,None]
    al=np.zeros((N,N))
    for kind,S_,sv,th in shells: al=np.maximum(al,ss(-.03,.03,S_(pm,amap,fmap,gmap,tmap)))
    edge=np.zeros((N,N))
    for kind,S_,sv,th in shells: q=S_(pm,amap,fmap,gmap,tmap); edge=np.maximum(edge,ss(.10,.05,np.abs(q)))
    col*=(1-.35*edge)[...,None]
    al=np.where(blur(hit.astype(np.float32),2)>.02,np.where(hit,al,1),1)
    Image.fromarray((np.dstack([np.clip(col,0,1),al])*255).astype(np.uint8)).save(OUT+'/'+C+'_shell.webp',quality=84,method=6,exact=True); save(nmap(blur(hgt.astype(np.float32),1),1.6),C+'_shelln.webp',80); mats['shell']=dict(map=C+'_shell.webp',nrm=C+'_shelln.webp',rough=.8,ds=1,cut=.5)
  # merge prims with same mat & morph-ness, export
  floor=min(q['p'][:,1].min() for q in prims); buf=io.BytesIO(); meta=dict(id=C,prims=[],mats=mats,bones=[[n,(BI[p] if p else -1),*[round(float(v),5) for v in ((J[n]-[0,floor,0])/10)]] for n,p in BONES])
  meta['tips']={k:[round(float(v),5) for v in (P[BM['joints'][n]].mean(0)-[0,floor,0])/10] for k,n in dict(head='head____tail',hL='finger3-1.L____head',hR='finger3-1.R____head',iL='finger2-1.L____head',iR='finger2-1.R____head',pL='finger5-1.L____head',pR='finger5-1.R____head',eye='eye.L____head').items()}
  def w(a): 
    while buf.tell()%4: buf.write(b'\0')
    o=buf.tell(); buf.write(a.tobytes()); return o
  mg={}
  for q in prims: mg.setdefault((q['mat'],'m' in q),[]).append(q)
  tv=ti=0
  for (mt,hm),L in mg.items():
    off=np.cumsum([0]+[len(q['p']) for q in L]); g={k:np.concatenate([q[k] for q in L]) for k in('p','n','uv','w')}; idx=np.concatenate([q['i']+o for q,o in zip(L,off)])
    p=(g['p']-[0,floor,0])/10; lo,hi_=p.min(0),p.max(0); pq=np.round((p-lo)/(hi_-lo)*65535).astype('<u2')
    uv=g['uv']; ul,uh=uv.min(0),uv.max(0); uq=np.round((uv-ul)/np.maximum(uh-ul,1e-6)*65535).astype('<u2')
    ww=g['w']; top=np.argsort(-ww,1)[:,:4]; tw=np.take_along_axis(ww,top,1); tw/=tw.sum(1,keepdims=True); tq=np.round(tw*255).astype(int); tq[:,0]+=255-tq.sum(1)
    d=dict(mat=mt,n=len(p),i=idx.size,lo=lo.tolist(),hi=hi_.tolist(),ul=ul.tolist(),uh=uh.tolist())
    d['op']=w(pq);d['on']=w(np.round(g['n']*127).astype('i1'));d['ou']=w(uq);d['oj']=w(top.astype('u1'));d['ow']=w(tq.astype('u1'));big_=len(p)>65535;assert not big_;d['oi']=w(idx.astype('<u2'))
    if hm:
      d['om']=[]
      for k in range(4): 
        e=np.concatenate([q['m'][k] for q in L])/10; d['om'].append(w(np.round(np.clip(e*5000,-127*32,127*32)).astype('<i2')))
    meta['prims'].append(d); tv+=len(p); ti+=idx.size//3
  h=json.dumps(meta,separators=(',',':')).encode(); h+=b' '*(-len(h)%4)
  open(f'{OUT}/{C}.bin','wb').write(struct.pack('<I',len(h))+h+buf.getvalue())
  print(C,'verts',tv,'tris',ti,'height %.2f'%((J['head'][1]-floor)/10+.17),'KB',sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT) if f.startswith(C))//1024,flush=True)
Image.open(T+'eyelashes_eyelashes01.png').convert('RGBA').resize((256,256),Image.LANCZOS).save(OUT+'/lash.webp',exact=True); Image.open(T+'teeth_teeth_base.png').convert('RGB').resize((256,256),Image.LANCZOS).save(OUT+'/teeth.webp')
for c in CH:
  if len(sys.argv)<3 or c['id'] in sys.argv[2:]: build(c)
