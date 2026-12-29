import struct,json,gzip,numpy as np,os
A=os.path.join(os.environ.get('ARA3D','ara3d-data/package/assets'),'')
def load(f):
  b=gzip.decompress(open(A+f,'rb').read()); n=struct.unpack('<I',b[4:8])[0]
  j=json.loads(b[8:8+n].decode()); o=8+n; a={}
  for x in j['arrays']:
    dt={'Uint32Array':'<u4','Float32Array':'<f4','Uint8Array':'u1','Uint16Array':'<u2'}[x['type']]
    a[x['name']]=np.frombuffer(b,dt,x['length'],o+x['offset'])
  return j['meta'],a
BM,BA=load('base.pack'); TM,TA=load('targets.pack')
NB=13380
def s16(lo,hi): return (np.cumsum(lo.astype(np.int64)|(hi.astype(np.int64)<<8))&65535).astype(np.uint16).view(np.int16).astype(np.float32)
def target(name):
  o,n,s=TM['targets'][name]; sl=slice(o,o+n)
  d=np.stack([s16(TA[c+'lo'][sl],TA[c+'hi'][sl]) for c in 'xyz'],1)*s
  return np.cumsum(TA['idx'][sl].astype(np.int64))&65535,d
def morph(P,w):
  for k,v in w.items():
    if abs(v)<1e-4: continue
    i,d=target(k); np.add.at(P,i,d*v)
  return P
def macro(c):
  g={'male':c['male'],'female':1-c['male']}; old=c.get('old',0); ag={'young':1-old,'old':old}
  def tri(v,a,b,m): return {a:max(0,1-2*v),m:1-abs(2*v-1),b:max(0,2*v-1)}
  mu=tri(c['muscle'],'minmuscle','maxmuscle','averagemuscle'); we=tri(c['weight'],'minweight','maxweight','averageweight')
  w={}
  T=TM['targets']
  def add(k,v):
    if v>1e-4 and k in T: w[k]=w.get(k,0)+v
  for G,gv in g.items():
    for a,av in ag.items():
      for r,rv in c['race'].items(): add(f'macrodetails/{r}-{G}-{a}',gv*av*rv)
      for m,mv in mu.items():
        for e,ev in we.items():
          v=gv*av*mv*ev; add(f'macrodetails/universal-{G}-{a}-{m}-{e}',v)
          h=c['height']; add(f'macrodetails/height/{G}-{a}-{m}-{e}-'+('maxheight' if h>.5 else 'minheight'),v*abs(2*h-1))
          p=c.get('prop',.8); add(f'macrodetails/proportions/{G}-{a}-{m}-{e}-'+('idealproportions' if p>.5 else 'uncommonproportions'),v*abs(2*p-1))
          if G=='female':
            for cs,cv in (('averagecup',1),): 
              for fm,fv in (('averagefirmness',.0),('maxfirmness',1)): add(f'breast/female-{a}-{m}-{e}-{cs}-{fm}',v*cv*fv)
  for k,v in c.get('t',{}).items():
    ks=[k] if k in T else [k.replace('*','l'),k.replace('*','r')]
    for q in ks:
      assert q in T,q
      w[q]=w.get(q,0)+v
  return w
# reduced skeleton
S=['.L','.R']
BONES=[('root',None),('spine04','root'),('spine03','spine04'),('spine02','spine03'),('spine01','spine02'),('neck01','spine01'),('neck02','neck01'),('head','neck02')]
for s in S:
  BONES+=[('clavicle'+s,'spine01'),('upperarm01'+s,'clavicle'+s),('upperarm02'+s,'upperarm01'+s),('lowerarm01'+s,'upperarm02'+s),('lowerarm02'+s,'lowerarm01'+s),('wrist'+s,'lowerarm02'+s)]
  for f in range(1,6):
    p='wrist'+s
    for k in range(1,4): n=f'finger{f}-{k}'+s; BONES.append((n,p)); p=n
  BONES+=[('upperleg01'+s,'root'),('upperleg02'+s,'upperleg01'+s),('lowerleg01'+s,'upperleg02'+s),('foot'+s,'lowerleg01'+s),('toe'+s,'foot'+s)]
BI={n:i for i,(n,_) in enumerate(BONES)}
par={b['name']:b['parent'] for b in BM['bones']}
def red(n):
  s=n[-2:] if n[-2:] in S else ''
  if n.startswith('toe'): return BI['toe'+s]
  if n.startswith('lowerleg02'): return BI['lowerleg01'+s]
  if n.startswith('shoulder01'): return BI['clavicle'+s]
  if n.startswith('spine05'): return BI['spine04']
  while n not in BI: n=par[n]
  return BI[n]
RED=np.array([red(b['name']) for b in BM['bones']])
nv=BM['vertexCount']; W=np.zeros((nv,len(BONES)),np.float32)
rows=np.repeat(np.arange(nv),np.diff(BA['wOff'].astype(int))); np.add.at(W,(rows,RED[BA['wBone']]),BA['wVal']); W/=np.maximum(W.sum(1,keepdims=True),1e-6)
FV=BA['faceVerts'].reshape(-1,4).astype(int); FU=BA['faceUVs'].reshape(-1,4).astype(int); UV=BA['uvs'].reshape(-1,2)
def joint(P,n): 
  n={'toe.L':'toe2-1.L','toe.R':'toe2-1.R'}.get(n,n)
  return P[BM['joints'][n+'____head']].mean(0)
def fit(P,meta,a):
  r=a['refs'].reshape(-1,3).astype(int); w=a['weights'].reshape(-1,3); o=a['offsets'].reshape(-1,3)
  sc=np.array([abs(P[s[0]][i]-P[s[1]][i])/s[2] for i,s in enumerate(meta['scale'])])
  return (P[r]*w[...,None]).sum(1)+o*sc
def fitW(a):
  r=a['refs'].reshape(-1,3).astype(int); w=np.clip(a['weights'].reshape(-1,3),0,None); w=w/np.maximum(w.sum(1,keepdims=True),1e-6)
  return (W[r]*w[...,None]).sum(1)
def normals(P,F):
  t=np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]]); n=np.cross(P[t[:,1]]-P[t[:,0]],P[t[:,2]]-P[t[:,0]]); N=np.zeros_like(P)
  for k in range(3): np.add.at(N,t[:,k],n)
  return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
def tris(F): 
  t=np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]]); return t
def prim(P,N,WW,F,FUV,uv,extra=None):
  """de-index (vert,uv) pairs -> unified vertices"""
  key=F.astype(np.int64)*1000000+FUV; u,inv=np.unique(key.ravel(),return_inverse=True); vi=u//1000000; ui=u%1000000
  idx=inv.reshape(F.shape); t=tris(idx); d=(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2]); t=t[d]
  o=dict(p=P[vi],n=N[vi],uv=uv[ui].copy(),w=WW[vi],i=t)
  o['uv'][:,1]=1-o['uv'][:,1]
  if extra: o['m']=[e[vi] for e in extra]
  return o
