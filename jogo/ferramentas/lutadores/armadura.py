# Armaduras moldadas ao corpo: parte 1 (casca) roda antes do corte da pele; parte 2 (peças soltas) depois das joias.
# Cada peça é um "campo": distância em dm até a borda (positivo = dentro). Usa as variáveis locais de build().
AR=c.get('arm',[])
eyeA=(joint(P,'eye.L')+joint(P,'eye.R'))/2; mouA=P[BM['joints']['oris05____head']].mean(0); uA=eyeA[1]-mouA[1]
shx=abs(J['upperarm01.L'][0]); shy=J['upperarm01.L'][1]; LL=np.linalg.norm(J['foot.L']-J['lowerleg01.L']); zT=J['spine02'][2]
def perna(p):
  s_=p[...,0]>0; o=np.zeros(p.shape[:-1])
  for sd,m in(('.L',s_),('.R',~s_)):
    A0,B0=J['lowerleg01'+sd],J['foot'+sd]; d=B0-A0; o=np.where(m,((p-A0)@d)/(d@d),o)
  return o
def campo(t,o):
  tg=lambda a:(.42-a)*3.2
  if t=='peito': # placa do peito com decote e recorte acima do umbigo
    b=o.get('baixo',.45); gola=o.get('gola',.30)
    return lambda p,a,f,l:mn((nk-gola-.55*np.exp(-(p[...,0]/.75)**2)*ss(zT-.2,zT+.6,p[...,2]))-p[...,1]+.10*np.abs(p[...,0]),p[...,1]-(waist+(by-waist)*b-o.get('bico',.5)*np.exp(-(p[...,0]/.55)**2)),tg(a),shx+.02-np.abs(p[...,0]))
  if t=='corpete':
    return lambda p,a,f,l:mn((by+o.get('alto',.45)+.38*np.clip(np.abs(p[...,0])/.9,0,1)**2)*1-p[...,1]+(.35*ss(zT+.3,zT-.5,p[...,2])),p[...,1]-(waist-.15-.55*np.exp(-(p[...,0]/.5)**2)),tg(a),1.75-np.abs(p[...,0]))
  if t=='colete': # aberto na frente
    return lambda p,a,f,l:mn(nk+.35-p[...,1],p[...,1]-waist-.1,tg(a),np.where(p[...,2]>zT,np.abs(p[...,0])-o.get('abre',.42)-.25*ss(waist+1,nk,p[...,1]),9),shx+.05-np.abs(p[...,0]))
  if t=='faixa': # correia de um ombro ao lado oposto; s=1 ombro esquerdo
    s=o['s']; A_=np.array([s*shx*.62,nk+.15]); B_=np.array([-s*1.45,waist+o.get('fim',.35)]); d=(B_-A_)/np.linalg.norm(B_-A_); w=o.get('larg',.22)
    return lambda p,a,f,l:mn(w-np.abs((p[...,0]-A_[0])*d[1]-(p[...,1]-A_[1])*d[0]),(.35-a)*5,p[...,1]-waist+.2,nk+.75-p[...,1])
  if t=='cinto': h_=o.get('larg',.34); return lambda p,a,f,l:mn(h_-np.abs(p[...,1]-waist+.05+.10*np.cos(p[...,0]*1.2)),(.35-a)*4)
  if t=='braco':
    g0,g1=o.get('de',.10),o.get('ate',.93); so=o.get('so'); return lambda p,a,f,l:mn((f-g0)*FL-.18*np.cos(np.arctan2(p[...,2]-J['lowerarm01.L'][2],p[...,1]-J['lowerarm01.L'][1])),(g1-f)*FL,(a-.7)*5,9 if not so else np.where(p[...,0]*so>0,9,-9))
  if t=='perna': g0,g1=o.get('de',-.10),o.get('ate',.90); return lambda p,a,f,l:mn((l-g0+.10*ss(.3,-.6,p[...,2]-J['lowerleg01.L'][2]) *-1)*LL,(g1-l)*LL,(.2-a)*5,hipy-1-p[...,1])
  if t=='mascara':
    def g(p,a,f,l):
      H=(p-eyeA)/uA; ax=np.abs(H[...,0]); y=H[...,1]; top=np.interp(ax,[0,.16,.36,.70,1.0,1.4],np.array([-.20,-.30,-.50,-.50,-.34,-.30])+o.get('sobe',0)); bot=np.interp(ax,[0,.6,1.1],[-2.35,-2.2,-1.75])
      return mn((top-y)*uA,(y-bot)*uA,(H[...,2]+1.65+.0*ax)*uA,(.2-a)*4)
    return g
  if t=='pescoco': return lambda p,a,f,l:mn(nk+1.05-p[...,1],p[...,1]-nk+.55+.25*np.cos(p[...,0]*1.3),(.25-a)*4)
  raise KeyError(t)
CASCA=('peito','corpete','colete','faixa','cinto','braco','perna','mascara','pescoco'); PC=[(t,o,campo(t,o)) for t,o in AR if t in CASCA]
legP=perna(P)
if PC:
  svs=[S(P,armw,fore,legP) for _,_,S in PC]; svs=[np.where((tipw+f1w+fing>.25),-9,s) for s in svs]; sv=np.maximum.reduce(svs)
  th=np.maximum.reduce([o.get('th',.09)*ss(-.12,.06,s) for (_,o,_),s in zip(PC,svs)]); th=np.maximum(th,.05)
  f=(sv[FV]>-.02).any(1)&body[FV].all(1)&(sv[FV]>-8).all(1); F=FV[f]; Fu=FU[f]
  nb=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]]); nb=np.concatenate([nb,nb[:,::-1]]); vm=np.zeros(nv,bool); vm[F.ravel()]=1
  its=np.zeros(nv)
  for (t,o,_),s in zip(PC,svs): its=np.where(s>-.3,np.maximum(its,o.get('liso',{'mascara':16,'peito':7,'corpete':9,'perna':4,'braco':2}.get(t,1))),its)
  B0=P.copy()
  for k in range(int(its.max())):
    s=np.zeros_like(B0); n=np.zeros(nv); np.add.at(s,nb[:,0],B0[nb[:,1]]); np.add.at(n,nb[:,0],1); mv_=(n>0)&(its>k); av=s[mv_]/n[mv_,None]; out=((av-P[mv_])*NN[mv_]).sum(1); B0[mv_]=np.where((out>.0)[:,None],av,av-NN[mv_]*out[:,None])
  Nn=normals(B0,F); Nn=np.where((np.linalg.norm(Nn,axis=1)>.5)[:,None],Nn,NN)
  borda=(sv[FV[f]]<.10).any(1)
  for k,q0 in((1.,None),(.72,1),(.45,1),(.2,1)):
    sel=np.ones(len(F),bool) if q0 is None else borda
    q=prim(B0+Nn*(th*k+.012)[:,None],Nn,W,F[sel],Fu[sel],UV); q['mat']='arm'; prims.append(q)
  PX['arm']=(B0+Nn*th[:,None])[vm&(sv>-.05)]
  fmask_del|=(sv>.30)&(th>.05)
  ms=[s for (t,_,_),s in zip(PC,svs) if t=='mascara']
  if ms: fmask_del|=(ms[0]>.10)
