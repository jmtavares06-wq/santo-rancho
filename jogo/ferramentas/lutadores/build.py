import sys,io
from mh import *
from novo import CH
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
def perto(pm,pts,hit): # distância de cada texel ao ponto mais próximo (em grade, sem scipy)
  o=np.full(pm.shape[:2],9.,np.float32); q=pm[hit]; d=np.full(len(q),9.,np.float32); pts=pts[np.linspace(0,len(pts)-1,min(len(pts),2600)).astype(int)] if len(pts)>2600 else pts
  g=np.floor(pts/.6).astype(int); gq=np.floor(q/.6).astype(int); key=lambda a:(a[:,0]+500)*1000003+(a[:,1]+500)*1009+(a[:,2]+500); kq=key(gq); od=np.argsort(kq); uk,st=np.unique(kq[od],return_index=True); st=np.append(st,len(od)); g_u=gq[od[st[:-1]]]
  for j in range(len(uk)):
    m=(np.abs(g-g_u[j])<=1).all(1)
    if m.any(): ii=od[st[j]:st[j+1]]; d[ii]=np.sqrt(((q[ii][:,None].astype(np.float32)-pts[m][None].astype(np.float32))**2).sum(-1).min(1))
  o[hit]=d; return o
def build(c):
  P=morph(BA['positions'].reshape(-1,3).astype(np.float64).copy(),macro(c))
  if c['male']<.5: # busto liso sob a roupa
    for sd in 'LR':
      tp=P[BM['joints'][f'breast.{sd}____tail']].mean(0); k0=np.where((np.hypot(P[:,0]-tp[0],P[:,1]-tp[1])<1.0)&(np.abs(P[:,2]-tp[2])<.9))[0]
      for ids in(k0[k0<NB],k0[k0>=NB]):
        if len(ids)<4: continue
        q=P[ids]; d2=((q[:,None,:2]-q[None,:,:2])**2).sum(-1); w=np.exp(-d2/(2*.24**2)); zz=(w*q[None,:,2]).sum(1)/w.sum(1); f=np.exp(-((q[:,0]-tp[0])**2+(q[:,1]-tp[1])**2)/(2*.30**2)); P[ids,2]=q[:,2]*(1-f)+zz*f
  if c.get('musc',1): # relevo muscular: realça na malha o que separa um músculo do outro
    e_=np.concatenate([FV[:,[0,1]],FV[:,[1,2]],FV[:,[2,3]],FV[:,[3,0]]]); e_=e_[(e_<NB).all(1)]; e_=np.concatenate([e_,e_[:,::-1]]); n_=np.zeros(nv); np.add.at(n_,e_[:,0],1); PS=P.copy(); g_=[]
    for k in range(9):
      z=np.zeros_like(PS); np.add.at(z,e_[:,0],PS[e_[:,1]]); PS=np.where((n_>0)[:,None],z/np.maximum(n_,1)[:,None],PS)
      if k in(2,8): g_.append(PS.copy())
    N_=normals(P,FV); foraW=W[:,[i for n,i in BI.items() if n.startswith(('finger','wrist','foot','toe','head','neck'))]].sum(1); am=(1.15 if c['male']>.5 else .30)*c.get('musc',1); d_=((P-g_[1])*N_).sum(1)*.55+((P-g_[0])*N_).sum(1)*.9; P=P+N_*(np.clip(d_*am,-.13,.10)*np.clip(1-foraW*1.4,0,1)*(np.arange(nv)<NB))[:,None]
  J={n:joint(P,n) for n,_ in BONES}; race=max(c['race'],key=c['race'].get)
  def ex(d):
    D=np.zeros_like(P)
    return morph(D,{f'expression/units/{race}/{k}':v for k,v in d.items()})
  LR0=lambda k,v:({k.replace('*','left'):v,k.replace('*','right'):v} if '*' in k else {k:v})
  if 'cara' in c:
    for k,v in c['cara'].items(): P=P+ex(LR0(k,v))
  if 'sock' in c:
    for q in('eye.L','eye.R'):
      e_=joint(P,q); r=np.sqrt(((P[:,0]-e_[0])/.42)**2+((P[:,1]-e_[1])/.34)**2); m=(P[:,2]>e_[2]-.4)&(np.arange(nv)<NB); P[:,2]-=np.where(m,c['sock']*np.exp(-(r-.75)**2/.10),0)
  if 'nar' in c: # nariz carcomido
    e_=joint(P,'eye.L'); m_=P[BM['joints']['oris05____head']].mean(0); f_=(np.abs(P[:,0])<.35)&(P[:,1]<e_[1])&(P[:,1]>m_[1]+.12)&(np.arange(nv)<NB); tp=P[f_][np.argmax(P[f_][:,2])]; r=np.sqrt((P[:,0]/.30)**2+((P[:,1]-tp[1]-.08)/.42)**2); P[:,2]-=np.where((P[:,2]>e_[2]-.3)&(np.arange(nv)<NB),c['nar']*np.exp(-r**2*1.2),0)
  LR=lambda k,v:{k.replace('*','left'):v,k.replace('*','right'):v}
  EX=[ex(LR('eye-*-closure',1)),
      ex({**LR('eyebrows-*-down',.9),**LR('eye-*-slit',.35),**LR('nose-*-elevation',.6),'mouth-open':.85,'mouth-retraction':.4,'mouth-upward-retraction':.35}),
      ex({**LR('eye-*-closure',.8),**LR('eyebrows-*-inner-up',.6),**LR('nose-*-elevation',.8),'mouth-open':.35,'mouth-retraction':.8,'mouth-parling':.4}),
      ex({**LR('eyebrows-*-down',.75),**LR('eye-*-slit',.3),'mouth-compression':.45,**LR('nose-*-dilatation',.5)})]
  if 'hood' in c: EX=[EX[0]]+[np.zeros_like(P)]*3
  PX={}; dele=np.zeros(nv,bool); prims=[]; XB=[]; hx_={}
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
      g='glove' in c; lo=.60 if g else c.get('wlo',.46)
      return lambda p,a,f,fg,ft:mn((f-lo)*FL,(.40-ft)*.9,(a-.5)*4)
    if kind=='shorts':
      end=hipy+(kneey-hipy)*c['shorts']['len']; return lambda p,a,f,fg,ft:mn(waist-p[...,1],p[...,1]-end,(.35-a)*4)
    if kind=='tights':
      tt=waist if c['id']!='zhen' else hipy+(kneey-hipy)*.62+.45
      return lambda p,a,f,fg,ft:mn(tt-p[...,1],p[...,1]-anky-(.25 if c['id']!='zhen' else .1),(.35-a)*4)
    if kind=='bra':
      def f_(p,a,f,fg,ft):
        x=np.abs(p[...,0]); y=p[...,1]; front=p[...,2]>J['spine01'][2]+.4
        fr_=ss(J['spine01'][2]-.1,J['spine01'][2]+.9,p[...,2]); xs=.90; smn=lambda *q:-np.log(sum(np.exp(-7*np.clip(np.broadcast_to(np.asarray(v,float),x.shape),-6,6)) for v in q))/7
        top=(by+.42+.55*np.clip(x/.9,0,1)**2.4)*fr_+(by+.95+.7*np.clip(1-x/.8,0,1))*(1-fr_)
        larg=.27+.55*ss(nk-.1,by+.55,y)**1.6; strap=larg-np.abs(x-xs-.10*ss(by+1.2,by+.3,y))
        corpo=smn(top-y,1.62-x); u_=np.log(np.exp(7*np.clip(corpo,-6,6))+np.exp(7*np.clip(strap,-6,6)))/7
        return smn(u_,y-(by-1.05),(.5-a)*3+.6*ss(by+.6,by-.1,y),nk+.45-y)
      return f_
    if kind=='hood':
      def f_(p,a,f,fg,ft):
        eL=joint(P,'eye.L'); mo=P[BM['joints']['oris05____head']].mean(0); U=eL[1]-mo[1]; q=p*1.
        jj=(fbm(q*4)-.47)*.35; x=np.abs(q[...,0])-eL[0]; y=q[...,1]-eL[1]
        hole=np.sqrt((x/.36)**2+((y+.02)/.27)**2)+jj*1.3-1; front=q[...,2]>eL[2]-1.0
        base=mn(q[...,1]-(nk-.75)+jj*1.2,(.35-a)*4)
        return np.where(front,mn(base,hole*.25),base)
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
    q=prim(V,Nn,WW,F,FU2,uv,ext); q['mat']=mat; prims.append(q); PX[mat]=V[np.unique(F)]; return V,F,FU2,uv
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
    cor_=kneey-o['corta']*(kneey-anky) if 'corta' in o else None; dl=(lambda p:(p[:,1]<top)&(p[:,1]>(anky+.35 if cor_ is None else cor_+.12))) if part else ((lambda p:p[:,1]>hipy+(kneey-hipy)*o['cuty']+.4) if 'cuty' in o else None)
    V,F,FU2,uv=proxy(fn,'cloth',keep,delf=dl,push=o.get('push',.02))
    # tint by region
    N=1024; uvf=uv.copy(); uvf[:,1]=1-uvf[:,1]; pos=np.zeros((len(uv),3)); pos[FU2.ravel()]=V[F.ravel()]
    pm,hit=raster(uvf,tris(FU2),pos,N); src=img(o['tex'],N); l=lum(src); l=l/np.percentile(l[hit],80)
    tint=o['tint']; col=np.zeros((N,N,3),np.float32)+np.array(tint.get('all',tint.get('bot')),np.float32)/255
    if 'top' in tint: col[pm[...,1]>waist+.3]=np.array(tint['top'],np.float32)/255
    if 'hem' in o:
      e_=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]]),1); e_=e_[e_[:,0]!=e_[:,1]]; _,iw=np.unique(np.round(V,3),axis=0,return_inverse=True); iw=iw.ravel(); ee=np.sort(iw[e_],1); k_=ee[:,0]*10**6+ee[:,1]; uq,ix,ct=np.unique(k_,return_index=True,return_counts=True); bd=e_[ix[ct==1]]; pb=np.concatenate([V[bd[:,0]]*(1-t)+V[bd[:,1]]*t for t in(0,.25,.5,.75)]) if len(bd) else np.zeros((1,3))+99
      dm=perto(pm,pb,hit); hm_=ss(o['hem'][1]+.012,o['hem'][1]-.012,dm); up_=pm[...,1]>waist+.3; hcol=np.where(up_[...,None],np.array(o['hem'][0])/255,np.array(o['hem'][2] if len(o['hem'])>2 else o['hem'][0])/255); col=col*(1-hm_[...,None])+hcol*hm_[...,None]; costura=ss(.02,.008,np.abs(dm-o['hem'][1]-.05))*(np.sin(pm.sum(-1)*42)>-.2); col=col*(1-.45*costura[...,None])
    if 'motif' in o: # estampa de cristais em relevo tonal
      q_=voro(pm*o['motif'][0]+(fbm(pm*1.1)[...,None]-.47)*.6); f_=ss(.06,.02,q_)*ss(o['motif'][2],o['motif'][3],pm[...,1]+(fbm(pm*.8+7)-.47)*2.4); col=col*(1-f_[...,None])+np.array(o['motif'][1])/255*f_[...,None]; gl_=f_
    else: gl_=None
    fab=noise(np.dstack([np.indices((N,N))[0]*.9,np.indices((N,N))[1]*.35,np.zeros((N,N))]))
    a=col*np.clip(l,.0,1.35)[...,None]*(.93+.14*fab[...,None])
    dt=o.get('dirt',0)
    if dt:
      n1=fbm(pm*.9+3); n2=fbm(pm*3.1+11); st=ss(.42,.60,n1*.65+n2*.35)*dt; a=a*(1-st[...,None]*np.array([.55,.62,.70]))
      if 'blood' in o: bl=ss(.52,.58,fbm(pm*[.9,.5,.9]+50)*.75+n2*.25)*ss(anky,waist+3,pm[...,1]); a=a*(1-bl[...,None]*.92)+np.array(o['blood'])/255*bl[...,None]*(.6+.5*n2[...,None])
    if 'rag' in o:
      lowy=pm[hit][:,1].min(); r_=fbm(pm*[2.6,.5,2.6]+70); cut=lowy+o['rag']*np.clip((r_-.25)*2.6,0,1); al=ss(-.03,.03,pm[...,1]-cut); hol=ss(.012,.0,voro(pm*.55+20)-.03)*ss(.56,.62,fbm(pm*.8+31)); al=np.where(hit,np.minimum(al,1-hol),1); a=a*(.45+.55*ss(.0,.35,pm[...,1]-cut))[...,None]
      Image.fromarray((np.dstack([np.clip(a,0,1),al])*255).astype(np.uint8)).save(OUT+'/'+C+'_cloth.webp',quality=86,method=6,exact=True); mats['cloth']=dict(map=C+'_cloth.webp',rough=.9,ds=1,cut=.5)
    elif 'cuty' in o:
      cy=hipy+(kneey-hipy)*o['cuty']; al=ss(cy-.03,cy+.03,pm[...,1]); al=np.where(hit,al,1); a=np.where((np.abs(pm[...,1]-cy-.16)<.14)[...,None],np.array(o['trim'])/255,a); a=np.dstack([np.clip(a,0,1),al])
      Image.fromarray((a*255).astype(np.uint8)).save(OUT+'/'+C+'_cloth.webp',quality=86,method=6,exact=True); mats['cloth']=dict(map=C+'_cloth.webp',rough=.85,ds=1,cut=.5)
    elif 'corta' in o:
      al=np.where(hit,ss(cor_-.02,cor_+.02,pm[...,1]),1); a=a*(.5+.5*ss(0,.5,pm[...,1]-cor_))[...,None]; Image.fromarray((np.dstack([np.clip(a,0,1),al])*255).astype(np.uint8)).save(OUT+'/'+C+'_cloth.webp',quality=86,method=6,exact=True); mats['cloth']=dict(map=C+'_cloth.webp',rough=.88,ds=1,cut=.5)
    else:
      save(a,C+'_cloth.webp'); mats['cloth']=dict(map=C+'_cloth.webp',rough=.88,ds=1)
    if gl_ is not None: save(Image.fromarray((np.clip(gl_,0,1)*255).astype(np.uint8)).resize((512,512)),C+'_clothg.webp',80); mats['cloth']['glow']=C+'_clothg.webp'
    nm='outfit_'+o['f']+'_normal.jpg'
    if os.path.exists(T+nm): Image.open(T+nm).convert('RGB').resize((1024,1024),Image.LANCZOS).save(OUT+'/'+C+'_clothn.webp',quality=84); mats['cloth']['nrm']=C+'_clothn.webp'
  if 'shoes' in c:
    s=c['shoes'][0]; proxy(f'proxies/shoes_{s}.pack','shoes'); a=img(f'outfit_{s}.jpg',512); a=lum(a)[...,None]*np.array(c['shoetint'])/255*1.5 if 'shoetint' in c else a; save(a,C+'_shoes.webp'); mats['shoes']=dict(map=C+'_shoes.webp',rough=.55,ds=1)
  if c['hair']:
    h=c['hair']; proxy(f'proxies/hair_{h}.pack','hair',push=.012)
    fn=f'hair_{h}_dye.png'; im=np.asarray(Image.open(T+fn).convert('RGBA')).astype(np.float32)/255; l=lum(im); al=im[...,3]
    hc=np.array(c['haircol'],np.float32)/255; m=al>.3; l=l/np.percentile(l[m],85)
    rgb=np.clip(hc*(.35+.65*np.clip(l,0,1.4))[...,None]+(.05*np.clip(l-.6,0,1))[...,None],0,1)
    if h=='braid01': al=np.where(m,1,al)
    if 'hairdirt' in c:
      gy_,gx_=np.indices(l.shape)/l.shape[0]; st_=.5*fbm(np.dstack([gx_*150,gy_*2.2,gx_*0+2]))+.5*fbm(np.dstack([gx_*22,gy_*1.2,gx_*0+9])); rgb=rgb*(1-c['hairdirt']*np.clip(.2+.55*ss(.36,.58,st_)+.35*gy_,0,1))[...,None]*np.array([1,.94,.84]); al=np.where((st_>.585)&(gy_>.45),al*.0,al)
    Image.fromarray((np.dstack([rgb,al])*255).astype(np.uint8)).save(OUT+'/'+C+'_hair.webp',quality=88,method=6,exact=True); mats['hair']=dict(map=C+'_hair.webp',rough=.95 if h=='afro01' else .48,ds=1,cut=.42,fio=0 if h=='afro01' else .5 if h=='braid01' else 1)
  bw=c['brow']
  if bw: proxy(f'proxies/eyebrows_{bw}.pack','brow',tight=True,push=.012); Image.open(T+f'eyebrows_{bw}.png').convert('RGBA').resize((512,512),Image.LANCZOS).save(OUT+f'/{C}_brow.webp',quality=88,exact=True); mats['brow']=dict(map=C+'_brow.webp',rough=.8,blend=1,ds=1,col=[min(1,x/255*1.0) for x in c['haircol']] if sum(c['haircol'])>300 else None)
  proxy('proxies/eyelashes_eyelashes01.pack','lash',tight=True); mats['lash']=dict(map='lash.webp',rough=.8,blend=1,ds=1)
  proxy('proxies/eyes_high-poly.pack','eye'); ei=np.asarray(Image.open(T+f'eyes_{c["eyes"]}.png').convert('RGBA').resize((512,512),Image.LANCZOS)).astype(np.float32)/255; ei=ei.copy(); ef=c.get('eyefx'); 
  if ef:
    el=lum(ei)[...,None]; q=np.array(ef['c'])/255
    if ef['k']=='black': ei[...,:3]=el*q*.10
    else:
      yy_,xx_=np.indices((512,512))/511.; rr=np.minimum(np.hypot(xx_-.7075,yy_-.295),np.hypot(xx_-.295,yy_-.7025))/ef.get('r',.075); ei[...,:3]=np.clip(q*(np.exp(-rr**2*1.1)*1.5+.10*np.exp(-(rr/3.2)**2))[...,None]+.004,0,1)
  Image.fromarray((ei*255).astype(np.uint8)).save(OUT+f'/{C}_eye.webp',quality=90,exact=True); mats['eye']=dict(map=C+'_eye.webp',rough=.06 if ef else .12,cut=.5)
  if ef and ef['k']=='glow': mats['eye']['em']=ef.get('i',1.6)
  if 'hood' not in c and not any(t=='mascara' for t,_ in c.get('arm',[])): proxy(f"proxies/teeth_teeth_{c.get('teeth','base')}.pack",'teeth',tight=True);
  if 'hood' not in c: mats['teeth']=dict(map='teeth.webp',rough=.35,col=c.get('teethcol'))
  # --- body + shells
  fmask_del=np.zeros(nv,bool)
  ns_=dict(globals(),**locals()); exec(open('armadura.py').read(),ns_); fmask_del=ns_['fmask_del']; PC,AR,legP=ns_['PC'],ns_['AR'],ns_['legP']
  for kind,S_,sv,th in shells:
    if kind=='hood':
      mo=P[BM['joints']['oris05____head']].mean(0); sv=np.where((np.abs(P[:,0])<.62)&(np.abs(P[:,1]-mo[1])<.55)&(P[:,2]<mo[2]-.12)&(P[:,2]>mo[2]-1.7)&(NN[:,1]*0<1)&(np.abs(P[:,0])+(mo[2]-P[:,2])*.35<.62),-9,sv)
    f=(sv[FV]>-.02).any(1)&body[FV].all(1)&(sv[FV]>-8).all(1); f|=(sv[FV]>-.45).all(1)&(sv[FV]>-.35).any(1)&body[FV].all(1)&(sv[FV]>-8).all(1); F=FV[f]; Fu=FU[f]
    bnd=np.zeros(nv,bool); V=P+NN*th[:,None]
    if kind=='hood': # saco: envolve a cabeça numa forma arredondada, sem marcar nariz e orelhas
      eL=joint(P,'eye.L'); mo=P[BM['joints']['oris05____head']].mean(0); U=eL[1]-mo[1]; hv=body&(P[:,1]>mo[1]-.6*U); ce=np.array([0,eL[1]-.15*U,(P[hv][:,2].min()+eL[2])/2+.05]); top=P[body][:,1].max()+.16
      rd=np.array([U*1.42,top-ce[1],eL[2]-ce[2]+U*1.12]); dn=np.array([U*1.30,(eL[1]-nk)*.95,rd[2]*.93]); q_=V-ce; e3=np.where((q_[:,1]>0)[:,None],rd,dn); d_=np.linalg.norm(q_/e3,axis=1)+1e-9; tgt=ce+q_/d_[:,None]
      k_=ss(nk-.1,nk+.55,P[:,1])[:,None]; V=V*(1-k_)+tgt*k_; ang=np.arctan2(V[:,0],V[:,2]-ce[2]); wr_=np.sin(ang*7+V[:,1]*1.6+fbm(V*1.2)*7)*.055*ss(top,top-1.4,V[:,1])+(fbm(V*1.7+4)-.47)*.22; V=V+((V-ce)/e3*wr_[:,None])
    # smooth loose garments
    if kind in('hood','shorts') and (kind=='hood' or c['male']>.5) or kind in('shorts',) and c['male']>.5:
      nb=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]]); nb=np.concatenate([nb,nb[:,::-1]])
      for _ in range(2 if kind=='hood' else 14):
        s=np.zeros_like(V); n=np.zeros(nv); np.add.at(s,nb[:,0],V[nb[:,1]]); np.add.at(n,nb[:,0],1); mv=(n>0)&~bnd; av=s[mv]/n[mv,None]
        out=((av-P[mv])*NN[mv]).sum(1); V[mv]=np.where((out>(-.75 if kind=='hood' else .03))[:,None],av,V[mv] if kind=='hood' else P[mv]+NN[mv]*.05)
      if kind=='hood': V=V+0
    Nn=normals(V,F); q=prim(V,Nn,W,F,Fu,UV); q['mat']='shell'; prims.append(q); 
    if kind=='hood':
      eL=joint(P,'eye.L'); de=np.hypot(np.abs(P[:,0])-eL[0],P[:,1]-eL[1]); fmask_del|=(sv>.05)&~((de<.62)&(P[:,2]>eL[2]-.9))
    else: fmask_del|=(sv>.22)
  if 'hood' in c:
    eL=joint(P,'eye.L'); de=np.hypot(np.abs(P[:,0])-eL[0],P[:,1]-eL[1]); fmask_del|=(P[:,1]>nk+.1)&(armw<.1)&~((de<.60)&(P[:,2]>eL[2]-.55)&(P[:,2]<eL[2]+.45)&(np.abs(P[:,0])<.78))
  keepf=~(dele[FV].all(1)|fmask_del[FV].any(1) if 'hood' in c else dele[FV].all(1)|fmask_del[FV].all(1))
  ad=sum(np.abs(E).sum(1) for E in EX)>1e-3; hf=ad[FV].any(1)|(P[FV][...,1].min(1)>J['neck02'][1]+.2)
  for sel,mt,ext in((keepf&hf,'skin',EX),(keepf&~hf,'skin',None)):
    q=prim(P,NN,W,FV[sel],FU[sel],UV,ext); q['mat']=mt; prims.append(q)
  # --- pêlos em volume: camadas finas com fios recortados
  eye_=(joint(P,'eye.L')+joint(P,'eye.R'))/2; mou_=P[BM['joints']['oris05____head']].mean(0); u_=eye_[1]-mou_[1]
  def hm(p):
    H=(p-eye_)/u_; x,y,z=H[...,0],H[...,1],H[...,2]; ax=np.abs(x); jit=(fbm(p*3)-.45)*.25; hd=p[...,1]>J['neck01'][1]-.2
    yl=np.interp(ax,[0,.40,.62,1.2],[-.74,-.80,-.86,-.12]); b=ss(yl+.04,yl-.12,y+jit*.5)*ss(-1.6,-1.3,z)*ss(-2.45,-2.0,y+jit*.6)*hd
    ph=ss(.09,.03,ax)*ss(-1.0,-.9,y)*.5; li=ss(1.15,.85,(ax/.45)**2+((y+1.10)/.19)**2); b=np.clip(b-ph,0,1)*(1-li)
    ear=(ax>1.0)&(y<.25)&(y>-.9)&(z>-1.75)&(z<-1.0)
    yh0=.60+.10*np.exp(-((ax-.62)/.20)**2)-.55*ss(.80,1.02,ax)*ss(.2,-.5,z); fj=(fbm(p*6+3)-.47)*.16
    s=np.maximum(ss(yh0-.03,yh0+.30,y+jit*.7+fj), ss(-.42,-.05,y+jit*.5+fj)*ss(-1.0,-1.40,z+jit))*hd*(1-ear)*(.42+.58*ss(.15,.95,y)); return b,s
  def fur(which,ln,cc,dens,nl=6,cur=.55):
    mv_=hm(P)[which]; f=(mv_[FV]>.04).any(1)&body[FV].all(1); F=FV[f]; Fu=FU[f]; uu=UV[Fu.ravel()]; a0,a1=uu.min(0),uu.max(0); sz=a1-a0
    n=560; gu=np.stack(np.meshgrid((np.arange(n)+.5)/n,1-(np.arange(n)+.5)/n),-1); PO=np.zeros((len(UV),3)); PO[FU.ravel()]=P[FV.ravel()]
    uq=(UV-a0)/sz; uq[:,1]=1-uq[:,1]; pmf,hit_=raster(uq,tris(Fu),PO,n); mk=np.where(hit_,hm(pmf)[which],0); mk=blur(mk.astype(np.float32),1)
    r2=np.random.default_rng(3); w=r2.random((n,n)).astype(np.float32); w=w+.8*np.roll(w,1,0)+.8*np.roll(w,-1,0)+.5*np.roll(w,2,0)+.5*np.roll(w,-2,0)+.25*np.roll(w,1,1); w=np.argsort(np.argsort(w.ravel())).reshape(n,n)/(n*n)
    clump=fbm(pmf*5); at=np.zeros((2*n,3*n,4),np.float32); assert nl<=6; cc=np.array(cc)/255.
    for k in range(nl):
      t=(k+1)/nl; th=1-dens*(1-.62*t)*np.clip(mk*1.05,0,1)**.8; sh=np.roll(np.roll(w,int(round(cur*k)),0),int(round((clump.mean()-.47)*k)),1); a=ss(th,th+.05,sh)*ss(.03+.16*t,.16+.30*t,mk*(.72+.6*(clump-.35)))*(1-.25*t)
      cl=cc*(.55+.75*t)*(.75+.5*w[...,None]); i,j=divmod(k,3); at[i*n:(i+1)*n,j*n:(j+1)*n]=np.dstack([np.clip(cl,0,1),np.clip(a,0,1)])
    down=np.array([0,-1,.25])
    for k in range(nl):
      t=(k+1)/nl; d=NN*(1-.35*t)+down*(.75*t if which==0 else .15*t); d/=np.linalg.norm(d,axis=1,keepdims=True); yh_=(P[:,1]-eye_[1])/u_; side_=(ss(-.75,-1.45,yh_)*.90+.10 if ln>.2 else ss(-.35,-1.15,yh_)*.85+.15) if which==0 else 1; V=P+d*(ln*t*np.clip(mv_*1.4,.25,1)*side_)[:,None]
      i,j=divmod(k,3); U2=np.stack([((UV[:,0]-a0[0])/sz[0]+j)/3, 1-((1-(UV[:,1]-a0[1])/sz[1])+i)/2],1); q=prim(V,NN,W,F,Fu,U2,EX); q['mat']='fur'+str(which); prims.append(q)
    Image.fromarray((at*255).astype(np.uint8)).save(OUT+f'/{C}_fur{which}.webp',quality=82,exact=True,method=6); mats['fur'+str(which)]=dict(map=f'{C}_fur{which}.webp',rough=.72,blend=1)
  if c.get('furb'): fur(0,c['furb'],c.get('beardcol',c['haircol']),c.get('furd',.42),c.get('furn',6))
  if c.get('furs'): fur(1,c['furs'],c['haircol'],c.get('fursd',.5))
  onehead=lambda n:np.eye(len(BONES),dtype=np.float32)[BI['head']][None].repeat(n,0)
  if 'hood' in c: # saco de estopa: malha própria em volta da cabeça, amarrada no pescoço
    eL=joint(P,'eye.L'); mo=mou_; U=u_; hv=body&(P[:,1]>mo[1]-.3*U)&(armw<.1); top=P[hv][:,1].max()+.17; zb=P[hv][:,2].min(); zf=eL[2]+.62*U; ce=np.array([0,eL[1]-.12*U,(zb+zf)/2]); rx=1.38*U; rz=(zf-zb)/2+.12; nx,ny=64,64; yk=nk+.05; kz=J['neck01'][2]
    nr_=np.percentile(np.hypot(P[body&(np.abs(P[:,1]-yk)<.15)&(armw<.1)][:,0],P[body&(np.abs(P[:,1]-yk)<.15)&(armw<.1)][:,2]-kz),80)+.10; VH=[];UH=[]
    for j in range(ny+1):
      t=j/ny
      for i in range(nx+1):
        a=(i/nx*2-1)*np.pi; sx,cz_=np.sin(a),np.cos(a)
        if t<.70:
          th=t/.70*np.pi*.80; y=ce[1]+np.cos(th)*((top-ce[1]) if th<np.pi/2 else (ce[1]-yk)/abs(np.cos(np.pi*.80))); r=np.sin(th)**.86; k=ss(.44,.70,t); X=sx*(rx*r*(1-k)+max(nr_,rx*r*.5)*k); Z=(ce[2]*(1-k)+kz*k)+cz_*(rz*r*(1-k)+max(nr_,rz*r*.5)*k)
        else:
          q=(t-.70)/.30; y=yk-.75*q**1.15; rr=nr_*(1+.62*q**.7); X=sx*rr*(1+.16*q); Z=kz-.05*q+cz_*rr
        VH.append((X,y,Z)); UH.append((i/nx,1-t))
    VH=np.array(VH); an_=np.arctan2(VH[:,0],VH[:,2]-ce[2]); tt=np.repeat(np.arange(ny+1)/ny,nx+1); amp=.05+.13*np.exp(-((tt-.68)/.11)**2)+.06*np.exp(-((tt-.03)/.08)**2)
    wv_=np.sin(np.round(1)*an_*11+np.sin(tt*9)*1.3)*amp*.6+(fbm(np.stack([np.sin(an_)*2.2,tt*7,np.cos(an_)*2.2],-1))-.47)*(.30+amp); ra=np.stack([np.sin(an_),0*an_,np.cos(an_)],-1); VH=VH+ra*(wv_*ss(.0,.12,tt))[:,None]
    # olhos levemente afundados
    de=np.hypot((np.abs(VH[:,0])-eL[0])/.40,(VH[:,1]-eL[1])/.34); VH[:,2]-=np.where(VH[:,2]>ce[2],.16*np.exp(-de**2),0)
    FH=np.array([(j*(nx+1)+i,(j+1)*(nx+1)+i,(j+1)*(nx+1)+i+1,j*(nx+1)+i+1) for j in range(ny) for i in range(nx)]); NH=normals(VH,FH)
    if ((VH-ce)*NH).sum()<0: FH=FH[:,::-1]; NH=-NH
    a_,b_=np.arange(ny+1)*(nx+1),np.arange(ny+1)*(nx+1)+nx; NH[a_]=NH[b_]=NH[a_]+NH[b_]; NH/=np.maximum(np.linalg.norm(NH,axis=1,keepdims=True),1e-6)
    WH=np.zeros((len(VH),len(BONES)),np.float32); h1=ss(yk+.1,mo[1]-.1,VH[:,1]); h2=ss(yk-.6,yk+.1,VH[:,1]); WH[:,BI['head']]=h1; WH[:,BI['neck01']]=(1-h1)*h2; WH[:,BI['spine01']]=(1-h1)*(1-h2)
    q=prim(VH,NH,WH,FH,FH,np.array(UH)); q['mat']='hood'; prims.append(q)
    M=1024; gy,gx=np.indices((M,M))/(M-1.); fi=lambda k:np.asarray(Image.fromarray(VH[:,k].reshape(ny+1,nx+1).astype(np.float32)).resize((M,M),Image.BICUBIC)); X,Y_,Z=fi(0),fi(1),fi(2); PQ=np.dstack([X,Y_,Z]); d1=fbm(PQ*1.6+8); d2=fbm(PQ*5+2); d3=fbm(PQ*14)
    # trama grossa da estopa
    wx=gx*150+(d2-.47)*1.6; wy=gy*96+(d2-.47)*1.6; tx=.5+.5*np.cos(wx*6.283); ty=.5+.5*np.cos(wy*6.283); chk=((np.floor(wx)+np.floor(wy))%2); wv2=np.where(chk>0,tx**.6*(.6+.4*ty),ty**.6*(.6+.4*tx)); fr=Z>ce[2]+.2; ax_=np.abs(X)
    col=np.array(c['hood'],np.float32)/255*(.42+.62*wv2)[...,None]*(.62+.8*d3)[...,None]; col*=(1-.55*ss(.44,.62,d1*.7+d2*.3))[...,None]; hgt=wv2*.8
    ey=np.sqrt(((ax_-eL[0])/.46)**2+((Y_-eL[1]+.02)/.36)**2)+(d2-.47)*1.1; hole=np.where(fr,ey,9); col*=(1-.72*ss(1.55,.7,hole))[...,None]; al=ss(.60,.66,hole)
    fray=ss(.86,.66,hole); col=col*(1-.4*fray[...,None])
    dr=np.where(fr,ss(.17,.04,np.abs(ax_-eL[0]+(d1-.47)*.7))*ss(eL[1]+.1,eL[1]-.25,Y_)*ss(eL[1]-1.9,eL[1]-.7,Y_+(d2-.47)*2),0); col*=(1-.8*dr)[...,None]
    my=Y_-mo[1]+.06+.16*np.cos(X*2.4)-.16; inm=fr&(ax_<.88); seam=np.where(inm,ss(.075,.03,np.abs(my+(d2-.47)*.16)),0); ph=(X/.20+.5)%1-.5; sti=np.where(inm&(ax_<.84),ss(.045,.018,np.abs(ph*.20+my*.22))*ss(.30,.22,np.abs(my+(d1-.47)*.3)),0)
    col=col*(1-.94*seam[...,None]); col=col*(1-sti[...,None])+np.array([.035,.028,.024])*sti[...,None]; hgt=hgt-seam*2.2+sti*2.6
    sw=X+.10*np.sin(Y_*2.3)-.22; up=(Y_>eL[1]+.42)&(Z>ce[2]-1.0); sm2=np.where(up,ss(.05,.018,np.abs(sw)),0); st2=np.where(up,ss(.036,.014,np.abs(((Y_/.26+.5)%1-.5)*.26+sw*.25))*ss(.22,.16,np.abs(sw)),0); col=col*(1-.9*sm2[...,None]); col=col*(1-st2[...,None])+np.array([.035,.028,.024])*st2[...,None]; hgt=hgt-sm2*1.8+st2*2.4
    rp=ss(.030,.024,np.abs(gy-.70)); tw_=.5+.5*np.sin((gx*46+gy*60)*6.283); col=col*(1-rp[...,None])+np.array([.36,.27,.16])*(.25+.85*tw_)[...,None]*rp[...,None]; hgt=hgt*(1-rp)+rp*(1.5+tw_*2)
    bs_=ss(.50,.56,fbm(PQ*[1,.55,1]+90)*.75+d2*.25)*ss(-.3,.5,X)*ss(mo[1]-.6,eL[1]+.4,Y_); bs_=np.maximum(bs_,np.where(inm,ss(.55,.1,np.abs(my+.18))*ss(.44,.58,d2*.6+d1*.4),0)); col=col*(1-bs_[...,None]*.86)+np.array([.15,.016,.010])*bs_[...,None]*(.5+.8*wv2)[...,None]
    al=np.minimum(al,ss(.0,.012,(1-gy)-.035*np.clip((fbm(np.dstack([gx*50,gx*0,gy*2]))-.25)*2.4,0,1.3)))
    Image.fromarray((np.dstack([np.clip(col,0,1),al])*255).astype(np.uint8)).save(OUT+f'/{C}_hood.webp',quality=84,exact=True,method=6); save(nmap(blur(hgt.astype(np.float32),1),1.5),C+'_hoodn.webp',80); mats['hood']=dict(map=C+'_hood.webp',nrm=C+'_hoodn.webp',rough=.95,ds=1,cut=.5)
  if 'horns' in c:
    h_=c['horns']; 
    for sg in(1,-1):
      # ponto de saída na testa
      tg=eye_+np.array([sg*.62,.86,-.25])*u_; dv=P[:NB]-tg; b0=P[np.argmin((dv*dv).sum(1))]
      nr,ns=22,12; pts=[];ang=0; pos=b0-np.array([sg*.10,.12,.1]); Vh=[]; d=np.array([sg*.50,.62,.45]); d/=np.linalg.norm(d); L=h_['len']; fr=[]
      for i in range(nr+1):
        t=i/nr; fr.append((pos.copy(),d.copy(),t)); 
        # curva: sobe, abre para trás e volta para a frente
        cv=np.array([sg*(.10-.30*t),.16+.10*t,-.34+.62*t]); d=d+cv*(L/nr)*1.9; d/=np.linalg.norm(d); pos=pos+d*L/nr
      for p0,d0,t in fr:
        a=np.cross(d0,[0,0,1.]); a/=np.linalg.norm(a); b=np.cross(d0,a); r=h_['r']*(1-t)**.72*(1+.06*np.sin(t*58)*(1-t))+.004
        for s in range(ns+1): th=s/ns*2*np.pi; Vh.append(p0+(a*np.cos(th)+b*np.sin(th))*r)
      Vh=np.array(Vh); Fh=[];Uh=[]
      for i in range(nr+1):
        for s in range(ns+1): Uh.append((s/ns,i/nr))
      for i in range(nr):
        for s in range(ns): a=i*(ns+1)+s; Fh.append((a,a+1,a+ns+2,a+ns+1))
      Fh=np.array(Fh); Nh=normals(Vh,Fh); ctr=np.repeat(np.array([f[0] for f in fr]),ns+1,0)
      if ((Vh-ctr)*Nh).sum()<0: Fh=Fh[:,::-1]; Nh=-Nh
      Nh[::ns+1]=Nh[ns::ns+1]=Nh[::ns+1]+Nh[ns::ns+1]; Nh/=np.maximum(np.linalg.norm(Nh,axis=1,keepdims=True),1e-6)
      q=prim(Vh,Nh,onehead(len(Vh)),Fh,Fh,np.array(Uh)); q['mat']='horn'; prims.append(q)
    yy_,xx_=np.indices((256,128))/np.array([256,128])[:,None,None]; g=np.stack([np.cos(xx_*6.283)*2,yy_*14,np.sin(xx_*6.283)*2],-1); t=1-yy_; rg=.5+.5*np.sin(t*95+fbm(g)*4); hc_=np.array([.115,.085,.07])*(.5+.8*rg[...,None])*(1.25-.95*t[...,None])*(.6+.8*fbm(g*2)[...,None]); save(np.clip(hc_*1.6,0,1),C+'_horn.webp'); save(nmap((rg*.5+fbm(g*2)*.5).astype(np.float32),2.2),C+'_hornn.webp'); mats['horn']=dict(map=C+'_horn.webp',nrm=C+'_hornn.webp',rough=.42)
  if 'cape' in c:
    cp=c['cape']; sh=(J['upperarm01.L']+J['upperarm01.R'])/2; Yk=lambda t:0; nx,ny=36,30; end=anky+cp.get('gap',1.6); VC=[];UC=[]
    ys=[nk+.42,nk+.15,sh[1]+.42,sh[1]-.1]; bz=P[body&(armw<.3)&(np.abs(P[:,1]-(sh[1]-.8))<.5)][:,2].min()
    for j in range(ny+1):
      t=j/ny
      for i in range(nx+1):
        s=i/nx*2-1; phi=s*(1.75-.55*min(1,t*2.2)); 
        if t<.2: k=t/.2; ry_=nk+.62*(1-k)+(sh[1]+.05-nk)*k+.30*np.sin(k*np.pi)*.6; rx_=.80+(1.95-.80)*k**.8; rz_=.72+(1.18-.72)*k
        else: k=(t-.2)/.8; ry_=sh[1]+.05+(end-sh[1]-.05)*k; rx_=1.95+.75*k**.7; rz_=1.18+1.0*k**.8
        fo=np.sin(phi*8.5+np.sin(t*3)*.8)*.17*ss(.12,.7,t)+np.sin(phi*17+1)*.05*ss(.3,1,t); cz=J['neck01'][2]*(1-min(1,t*5))+(J['spine01'][2]-.10)*min(1,t*5)
        x=np.sin(phi)*(rx_+fo); z=cz-np.cos(phi)*(rz_+fo); 
        if t>.12 : z=min(z,z) 
        VC.append((x,ry_,z)); UC.append((i/nx,1-t))
    VC=np.array(VC); FC=np.array([(j*(nx+1)+i,(j+1)*(nx+1)+i,(j+1)*(nx+1)+i+1,j*(nx+1)+i+1) for j in range(ny) for i in range(nx)]); NC=normals(VC,FC)
    if (NC[len(NC)//2+nx//2][2])>0: FC=FC[:,::-1]; NC=-NC
    by_=[sh[1]-.2,sh[1]-2.6,waist-2.2,kneey+.6]; bzc=J['spine01'][2]-1.2
    pr='spine01'
    for i,yb in enumerate(by_): XB.append((f'cape{i+1}',pr,np.array([0,yb,bzc]))); pr=f'cape{i+1}'
    nb_=len(BONES); WC=np.zeros((len(VC),nb_+4),np.float32); yv=VC[:,1]
    lv=np.interp(yv,[by_[3]-1.2,by_[3],by_[2],by_[1],by_[0]-.3,by_[0]+.25],[4,3.6,2.6,1.6,.8,0]); lo_=np.floor(lv).astype(int); fr_=lv-lo_
    col_=lambda k:np.where(k<=0,BI['spine01'],nb_+k-1)
    for n_ in range(len(VC)): WC[n_,col_(lo_[n_])]+=1-fr_[n_]; WC[n_,col_(min(4,lo_[n_]+1))]+=fr_[n_]
    top_=ss(by_[0]-.2,by_[0]+.5,yv)*np.clip((np.abs(VC[:,0])-.9)/1.2,0,.55)
    for sd,si in((1,'.L'),(-1,'.R')): m_=(VC[:,0]*sd>0); WC[m_]*=(1-top_[m_])[:,None]; WC[m_,BI['clavicle'+si]]+=top_[m_]
    for sgn,half in((1,0),(-1,1)):
      Fq=FC if sgn>0 else FC[:,::-1]; UQ=np.array(UC)*[.5,1]+[.5*half,0]; q=prim(VC+NC*(.015*sgn),NC*sgn,WC,Fq,Fq,UQ); q['mat']='cape'; prims.append(q)
    M=512; gy,gx=np.indices((M,M))/M; g=np.dstack([gx*6,gy*9,gx*0]); f1_=fbm(g*2); th_=noise(np.dstack([gx*250,gy*30,gx*0])); A_=np.array(cp['c'])/255; B_=np.array(cp['c2'])/255
    im=np.where((gx<.5)[...,None],A_,B_)*(.72+.5*f1_[...,None])*(.88+.24*th_[...,None]); ed=1-gy*0; em=((gx%.5)<.012)|((gx%.5)>.488); im=np.where((em|(gy>.985))[...,None],np.array(cp.get('hem',cp['c2']))/255*.8,im); al=1-ss(.0,.05,gy-(.93+.12*(fbm(np.dstack([gx%.5*30,gy*3,gx*0]))-.35)));
    Image.fromarray((np.dstack([np.clip(im,0,1),al])*255).astype(np.uint8)).save(OUT+f'/{C}_cape.webp',quality=86,exact=True,method=6); mats['cape']=dict(map=C+'_cape.webp',rough=.78,cut=.5)
  ns_.update(locals()); exec(open('gear.py').read()+open('armadura2.py').read()+open('fios.py').read(),ns_)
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
  if 'dess' in c: g_=lum(sk)[...,None]; sk=np.clip(g_+(sk-g_)*(1-c['dess']),0,1)
  tors_=(pm[...,1]<J['neck01'][1]+.3)&hit&(gmap<.05)
  shade=np.where(tors_,np.clip(1-np.clip(blur(cmap_,3)*c.get('def',2.2),-.10,.42),0,1.15),1).astype(np.float32); shade=blur(shade,2)
  sh2=np.asarray(Image.fromarray(shade.astype(np.float32)).resize((2048,2048),Image.BICUBIC))[...,None]; sk=np.clip(sk*sh2**np.array([.8,1.05,1.1]),0,1)
  l=lum(sk); hi=l-blur(l,5)
  # veias, fibras e manchas naturais da pele
  Bg=lambda a:np.asarray(Image.fromarray(a.astype(np.float32)).resize((2048,2048),Image.BICUBIC)); wv0=np.stack([fbm(pm*1.4),fbm(pm*1.4+9),fbm(pm*1.4+21)],-1)-.47; rdg=lambda q,w:ss(w,w*.3,np.abs(fbm(q,3)-.47)); corpo_=(pm[...,1]<J['neck01'][1]+.2)&hit
  mus=c['muscle']*(1 if c['male']>.5 else .22); braco_=ss(.35,.8,amap)*(gmap<.4); perna_=(pm[...,1]<waist-1.5)*1.; veia=rdg(pm*[.75,.42,.75]+wv0*1.6,.020)*ss(.42,.52,fbm(pm*.7+5))*np.clip(braco_*(.45+.55*ss(.0,.5,fmap))+perna_*.25+.25*(amap>.1),0,1)*corpo_; veia=Bg(blur(veia.astype(np.float32),1))*mus
  fib=(noise(np.dstack([pm[...,0]*1.5+pm[...,1]*1.2,pm[...,1]*15-np.abs(pm[...,0])*8,pm[...,2]*2]))-.5)*corpo_*(amap<.95)*(gmap<.05); hi=hi+veia*.085+Bg(fib)*.020*mus; sk=sk*(1-veia[...,None]*np.array([.17,.10,.06]))
  man=Bg(fbm(pm*1.9+33)-.47); fina=Bg(fbm(pm*9+13)-.47); junta=np.clip(ss(.30,.95,tmap)*.8+ss(.10,.0,np.abs(fmap-.02))*(amap>.5)*.8+ss(.55,.1,np.abs(pm[...,1]-kneey))*(amap<.1),0,1); jt=Bg(blur(junta.astype(np.float32),3)); sk=sk*(1+man[...,None]*np.array([.10,.24,.26])+fina[...,None]*np.array([.10,.17,.18])-jt[...,None]*np.array([.03,.13,.13])); sk=np.clip(sk,0,1)
  eye=(joint(P,'eye.L')+joint(P,'eye.R'))/2; chin=P[(np.abs(P[:,0])<.1)&body&(P[:,2]>eye[2]-.6)&(P[:,1]>J['neck02'][1])]
  mouth=P[BM['joints']['oris05____head']].mean(0); u=(eye[1]-mouth[1]); H=(pm-eye)/u; hd=pm[...,1]>J['neck01'][1]-.2
  big=lambda a:np.asarray(Image.fromarray(a.astype(np.float32)).resize((2048,2048),Image.BICUBIC))
  fine=rng.random((2048,2048)); fine=(fine+np.roll(fine,1,0)+np.roll(fine,2,0)+np.roll(fine,3,0))/4
  ex_=abs(joint(P,'eye.L')[0])/u; x,y,z=H[...,0],H[...,1],H[...,2]; ax=np.abs(x); jit=(fbm(pm*3)-.45)*.25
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
  fr_h=(hd&hit)*(z>-1.25)
  if 'hair' in PX:
    dh=perto(pm,PX['hair'],hd&hit); rz_=ss(.20,.02,dh+(fbm(pm*7)-.47)*.16)*(1-ear)*ss(.40,.62,y+np.clip(ax-.7,0,1)); rz_=np.where((z<-1.0)&(y>-.3),ss(.34,.03,dh+(fbm(pm*7)-.47)*.22)*(1-ear),rz_); a=np.clip(big(rz_)*(.35+1.3*ss(.38,.62,fine)),0,.92)[...,None]*c.get('raiz',.9); sk=sk*(1-a)+np.array(c['haircol'],np.float32)/255*(.45+.4*fine[...,None])*a
  MK=c.get('make',{})
  def tinge(mask,cor): 
    global _
    return sk*(1-big(mask)[...,None]*cor[3])+np.array(cor[:3],np.float32)/255*(.55+.9*np.clip(lum(sk)/max(1e-3,np.median(lum(sk)[big(hit.astype(np.float32))>.5])),0,1.4))[...,None]*.72*big(mask)[...,None]*cor[3]
  if 'olho' in MK: sk=tinge(ss(1.1,.35,np.sqrt(((ax-ex_-.05)/.46)**2+((y-.10)/.26)**2))*ss(-.10,.02,y+.08*ss(.2,.7,ax))*fr_h,MK['olho'])
  if 'traco' in MK: tr=np.sqrt(((ax-ex_)/.36)**2+((y+.005)/.165)**2); ln_=ss(.13,.03,np.abs(tr-1.0))*(.35+.65*(y>.0)); as_=ss(.035,.012,np.abs(y-(.02+(ax-ex_-.30)*.45)))*(ax>ex_+.27)*(ax<ex_+.56); sk=sk*(1-big(np.maximum(ln_,as_)*fr_h)[...,None]*MK['traco'])
  if 'boca' in MK: sk=tinge(ss(1.12,.80,(ax/.43)**2+((y+1.10)/.175)**2)*fr_h,MK['boca'])
  if 'face' in MK: sk=tinge(ss(1,.1,np.hypot((ax-.72)/.40,(y+.52)/.34))*fr_h,MK['face'])
  # --- estados sobrenaturais da pele
  ridge=lambda q,w:ss(w,w*.35,np.abs(fbm(q)-.47))
  fx=c.get('skinfx')
  if fx:
    L=lum(sk)[...,None]; B=lambda m:big(m)[...,None]; tone=np.array(c['skincol'])/255; k=L/np.percentile(L[big(hit.astype(np.float32))>.5],70)
    n1=fbm(pm*.8+5); n2=fbm(pm*2.6+17); n3=fbm(pm*7+3); wv=np.stack([fbm(pm*1.3),fbm(pm*1.3+9),fbm(pm*1.3+21)],-1)-.47
    sk=sk*(1-c.get('grade',.85))+np.clip(k,0,1.5)*tone*c.get('grade',.85)
    vein=ridge(pm*.9+wv*2.4,.020)*ss(.42,.55,n1)
    sock=ss(1.0,.25,np.sqrt(((ax-ex_)/.46)**2+((y+.03)/.42)**2)+jit*.8)*(hd&hit)*(z>-1.2)
    lipm=ss(1.2,.7,(ax/.45)**2+((y+1.10)/.17)**2)*(hd&hit)*(z>-1.2)
    if fx=='rot':
      nec=ss(.46,.66,n1*.6+n2*.4); raw=ss(.57,.61,fbm(pm*.95+40)*.7+n2*.3)
      by__=J['spine01'][1]; torso_=(amap<.25)&(~hd)&hit&(pm[...,1]>waist-.2)&(pm[...,1]<by__+.6); ax2=np.abs(pm[...,0]); ry_=pm[...,1]+ax2*.42*np.sign(pm[...,2]-J['spine02'][2])
      rib=ss(-.2,.75,np.sin(ry_*9.2+wv[...,1]*1.5))*torso_*ss(.18,.45,ax2)*ss(waist+.1,waist+1.4,pm[...,1]); rib=blur(rib.astype(np.float32),2); sulco=blur((torso_*ss(.18,.45,ax2)*ss(waist+.1,waist+1.4,pm[...,1])).astype(np.float32),2)*(1-ss(-.7,.2,np.sin(ry_*9.2+wv[...,1]*1.5)))
      sk=sk*(1-B(ss(.36,.72,n1*.45+n2*.3+n3*.25))*.40*np.array([.85,1.0,1.1])); sk=sk*(1-B(vein)*.22*np.array([.7,1,.6])); sk=sk*(1-B(sulco)*.40)*(1+B(rib)*.10); sk=sk*(.74+.5*B(n3))
      sk=sk*(1-B(raw)*.85)+np.array([.20,.045,.03])*(.5+B(n2)*1.1)*B(raw)*.85; rim=B(ss(.05,.0,np.abs(fbm(pm*.95+40)*.7+n2*.3-.575))); sk=sk*(1-rim*.5)
      ext_=np.clip(ss(.55,1.0,fmap)*(amap>.3)+ss(anky+1.2,anky,pm[...,1]),0,1); sk=sk*(1-B(ext_)*.62)
      sk=sk*(1-B(sock)*.97); sk=sk*(1-B(lipm)*.8); bo=ss(.55,.25,np.hypot(ax/.55,(y+.62)/.5))*0; ch=ss(1,.2,np.hypot((ax-.78)/.30,(y+.72)/.42))*(hd&hit)*(z>-1.7); sk=sk*(1-B(ch)*.6)
      wr=ridge(pm*[3.2,1.1,3.2]+wv*2,.10); hi=hi+big((wr*-.5+n3*.45-raw*.5+rib*1.2).astype(np.float32))*.16; sk=sk*(1-B(wr)*.15)
    if fx=='pale':
      sk=sk*(1-B(vein)*.22*np.array([1.0,.75,.35])); br=ss(.52,.64,n1*.6+n2*.4); sk=sk*(1-B(br)*.30*np.array([.8,1,.6]))
      run=ss(.17,.05,np.abs(ax-ex_+.05*np.sin(y*7)+wv[...,0]*.35))*ss(.05,-.15,y)*ss(-1.75,-.7,y+jit*3)*(hd&hit)*(z>-1.2)*(.45+.55*ss(.35,.6,n3))
      sk=sk*(1-B(np.clip(sock*.92+run*.9,0,.95))); sk=sk*(1-B(lipm)*.75*np.array([.8,1,.9])); dirt=ss(.2,1,gmap)*.6*ss(.3,.6,n2); sk=sk*(1-B(dirt)); hi=hi+big((n3*.3).astype(np.float32))*.05
    if fx=='demon':
      dk=np.clip(ss(.10,.9,fmap)*(amap>.3)+ss(.44,.66,n1*.6+n2*.4)*.75*(1-.75*hd),0,1); sk=sk*(1-B(dk)*.90*np.array([.86,1,1])); sk=sk*(1-B(sock)*.95); sk=sk*(1-B(lipm)*.6)
      ch=ss(1,.2,np.hypot((ax-.78)/.30,(y+.72)/.42))*(hd&hit)*(z>-1.7); sk=sk*(1-B(ch)*.5)
      sc=voro(pm*6.5+wv*1.2); hi=hi-big(ss(.14,.02,sc).astype(np.float32))*.05+big((n3*.5).astype(np.float32))*.12; sk=sk*(1-B(ss(.12,.02,sc))*.34); sk=sk*(1-B(vein)*.4); sk=sk*(.72+.5*B(n3))
    if fx=='shade':
      gr=ss(.40,.62,n1*.5+n2*.5); sk=sk*(1-B(gr)*.5*np.array([.8,.95,1.1])); bl=ss(.52,.57,fbm(pm*[.9,.6,.9]+13)*.7+n2*.3)*(amap>.3); sk=sk*(1-B(bl)*.85)+np.array([.17,.018,.012])*(.5+B(n2))*B(bl)*.85
      sk=sk*(1-B((hd&hit).astype(np.float32))*.94); hi=hi+big(n3.astype(np.float32))*.08
    sk=np.clip(sk,0,1)
  # tattoo
  st=c['tat']; p=pm; right=p[...,0]<0
  arm=ss(.25,.7,amap)*(fmap<.98); chest=(p[...,1]>J['spine02'][1]+.6)&(p[...,1]<J['neck01'][1]+.1)&~hd
  yy=p*[1,1,1]; warp=np.stack([fbm(p*1.1),fbm(p*1.1+9),fbm(p*1.1+21)],-1)-.47
  if st=='fire': m=ridge(yy*[1.3,.55,1.3]+warp*1.5,.028)*np.clip(arm*right+chest*right,0,1)
  elif st=='frost': m=ss(.07,.02,voro(p*1.5))*np.clip(arm*(~right),0,1)
  elif st=='volt': m=ss(.055,.018,voro(p*[1.0,.5,1.0]+warp*1.6))*np.clip(arm*right+chest*right,0,1)
  elif st=='rock': m=ss(.042,.010,voro(p*.95+warp*.8))*np.clip(arm+chest,0,1)
  elif st=='shadow': m=ridge(yy*.75+warp*3,.024)*np.clip(arm+chest*0,0,1)
  elif st=='water': m=ss(.80,.95,np.sin((p[...,1]*4.2+np.sin(p[...,0]*5+p[...,2]*3)*.8+warp[...,0]*4)))*np.clip(arm*(~right),0,1)
  elif st=='sun': m=ss(.75,.92,np.sin(fmap*42))*arm
  elif st=='wind': m=ridge(yy*[.6,.9,.6]+warp*2.4,.028)*np.clip(arm*(~right)+chest*(~right),0,1)
  elif st=='hell': m=ss(.050,.010,voro(p*.85+warp*1.6))*ss(.40,.56,fbm(p*.7+60))*(p[...,1]>waist)
  elif st=='veia': m=ridge(p*.9+warp*2.4,.016)*ss(.42,.55,fbm(p*.8+5))
  else: m=np.zeros((N,N))
  m=m*hit*((~hd)|bool(c.get('glowhead')))*(gmap<.02); m=blur(m.astype(np.float32),1)
  fp=c.get('pint')
  if fp:
    fm=np.zeros((N,N),np.float32); wj=(fbm(pm*5)-.47)*.05
    for L in fp['l']: # polilinhas em unidades do rosto: [lado, largura, pontos]
      X_=ax if L[0]==0 else x*L[0]
      for (x0,y0),(x1,y1) in zip(L[2][:-1],L[2][1:]):
        dx,dy=x1-x0,y1-y0; t_=np.clip(((X_-x0)*dx+(y-y0)*dy)/(dx*dx+dy*dy+1e-9),0,1); fm=np.maximum(fm,ss(L[1]+.02,L[1]-.006,np.hypot(X_-x0-dx*t_,y-y0-dy*t_)+wj)*fr_h)
    for q in fp.get('p',[]): fm=np.maximum(fm,ss(q[2]+.012,q[2]-.008,np.hypot(ax-q[0],y-q[1]))*fr_h)
    if 'faixa' in fp: a0,a1=fp['faixa']; fm=np.maximum(fm,ss(a0-.03,a0+.03,y+wj*2+.10*ax)*ss(a1+.03,a1-.03,y+wj*2-.05*ax)*fr_h*ss(1.25,1.0,ax))
    f2=big(blur(fm,1))[...,None]*fp.get('a',.85)*(.70+.35*fine[...,None]); sk=np.clip(sk*(1-f2)+np.array(fp['c'],np.float32)/255*f2,0,1)
    if fp.get('g'): m=np.maximum(m,fm*fp['g'])
  ink=.62 if lum(sk).mean()>.35 else .5
  a=ss(.28,.62,big(m*(~hd) if fp else m))[...,None]*(0 if st=='veia' else ink); sk=sk*(1-a)+np.array([.05,.045,.06])*a
  save(sk,C+'_skin.webp',84); save(Image.fromarray((np.clip(m,0,1)*255).astype(np.uint8)).resize((512,512)),C+'_glow.webp',80)
  hs=np.asarray(Image.fromarray(hi.astype(np.float32)).resize((1536,1536),Image.LANCZOS)); save(nmap(hs,7.5),C+'_skinn.webp',82)
  mats['skin']=dict(map=C+'_skin.webp',nrm=C+'_skinn.webp',glow=C+'_glow.webp',rough=c.get('rough',.5),bg=c.get('baseglow',0),sss=0 if fx in('rot','demon') else 1)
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
      b=(amap<.93)&(Y>by-1.5); paint(b,c['bra']); paint(tors&(np.abs(Y-by+.88)<.14),np.array(c['bra'])*.5+np.array(c['glow'])*.45)
    if 'belt' in c: paint(tors,c['belt']); hgt=np.where(tors,ss(.2,.8,np.sin(Y*26+pm[...,0]*2)*.5+.5)*1.2,hgt)
    if 'hood' in c:
      eL=joint(P,'eye.L'); mo=P[BM['joints']['oris05____head']].mean(0); hr=(Y>nk-1.4)&(amap<.45); q=pm; paint(hr,c['hood']); d1=fbm(q*1.6+8); d2=fbm(q*5+2)
      wv_=.5+.25*np.sin(q[...,1]*46+d2*3)+.25*np.sin((q[...,0]+q[...,2]*.8)*46+d1*3); fold=ridge(q*[1.3,.45,1.3]+warp*1.2,.10); hgt=np.where(hr,wv_*.55+fold*1.1+d2*.4,hgt)
      f=.55+.45*wv_; f=f*(1-.38*ss(.44,.60,d1)); f=f*(1-.3*fold); col[hr]*=f[hr][:,None]
      ax_=np.abs(q[...,0]); ey=np.sqrt(((ax_-eL[0])/.52)**2+((q[...,1]-eL[1]+.05)/.46)**2)+(d2-.47)*.8; fr=q[...,2]>eL[2]-1.0; sm=np.where(fr,ss(1.0,.55,ey),0); col*=(1-.8*sm)[...,None]
      dr=np.where(fr,ss(.16,.05,np.abs(ax_-eL[0]+(d1-.47)*.5))*ss(eL[1]+.1,eL[1]-.2,q[...,1])*ss(eL[1]-1.9,eL[1]-.6,q[...,1]+(d2-.47)*1.5),0); col*=(1-.75*dr)[...,None]
      my=q[...,1]-mo[1]-.10*np.cos(q[...,0]*2.2)+.12; seam=np.where(fr&(ax_<.62),ss(.055,.02,np.abs(my+(d2-.47)*.12)),0); stv=np.where(fr&(ax_<.60),ss(.045,.018,np.abs(((q[...,0]+.09*my)/.17+.5)%1-.5)*.17)*ss(.22,.16,np.abs(my+(d1-.47)*.2)),0); k_=np.clip(seam+stv,0,1); col=col*(1-.93*k_)[...,None]; hgt=hgt-k_*1.3*0+stv*1.2-seam*1.5
      sv2=ss(.05,.02,np.abs(q[...,0]+.12*np.sin(q[...,1]*2)))*np.where(q[...,1]>eL[1]+.35,1,0)*hr; stc=ss(.05,.02,np.abs((q[...,1]/.24+.5)%1-.5)*.24)*(np.abs(q[...,0]+.12*np.sin(q[...,1]*2))<.16)*np.where(q[...,1]>eL[1]+.35,1,0)*hr; col*=(1-.85*np.clip(sv2+stc,0,1))[...,None]; hgt=hgt+stc*1.0-sv2
      rp=hr&(np.abs(Y-nk-.02)<.17); tw_=.5+.5*np.sin((np.arctan2(q[...,0],q[...,2]-J['neck01'][2])*11+Y*22)); paint(rp,(120,96,62)); col[rp]*=(.35+.75*tw_)[rp][:,None]; hgt=np.where(rp,tw_*1.8,hgt)
      bs_=ss(.50,.58,fbm(q*[1,.6,1]+90)*.8+d2*.2)*hr*ss(-.2,.8,q[...,0])*ss(eL[1]+.2,eL[1]+.9,q[...,1]); col=col*(1-bs_[...,None]*.85)+np.array([.16,.02,.012])*bs_[...,None]*.85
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
  floor=min(q['p'][:,1].min() for q in prims); buf=io.BytesIO(); meta=dict(id=C,prims=[],mats=mats,bones=[[n,(BI[p] if p else -1),*[round(float(v),5) for v in ((J[n]-[0,floor,0])/10)]] for n,p in BONES]+[[n,(BI[p] if p in BI else len(BONES)+[x[0] for x in XB].index(p)),*[round(float(v),5) for v in ((q-[0,floor,0])/10)]] for n,p,q in XB])
  meta['tips']={k:[round(float(v),5) for v in (P[BM['joints'][n]].mean(0)-[0,floor,0])/10] for k,n in dict(head='head____tail',hL='finger3-1.L____head',hR='finger3-1.R____head',iL='finger2-1.L____head',iR='finger2-1.R____head',pL='finger5-1.L____head',pR='finger5-1.R____head',eye='eye.L____head').items()}
  def w(a): 
    while buf.tell()%4: buf.write(b'\0')
    o=buf.tell(); buf.write(a.tobytes()); return o
  if XB:
    for q in prims:
      q['w']=np.pad(q['w'],((0,0),(0,len(BONES)+len(XB)-q['w'].shape[1])))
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
  import base64; open(f'{OUT}/{C}.txt','w').write(base64.b64encode(struct.pack('<I',len(h))+h+buf.getvalue()).decode())
  print(C,'verts',tv,'tris',ti,'height %.2f'%((J['head'][1]-floor)/10+.17),'KB',sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT) if f.startswith(C))//1024,flush=True)
Image.open(T+'eyelashes_eyelashes01.png').convert('RGBA').resize((256,256),Image.LANCZOS).save(OUT+'/lash.webp',exact=True); Image.open(T+'teeth_teeth_base.png').convert('RGB').resize((256,256),Image.LANCZOS).save(OUT+'/teeth.webp')
for c in CH:
  if len(sys.argv)<3 or c['id'] in sys.argv[2:]: build(c)
