# Peças rígidas presas ao corpo: contas, argolas, cristais, pedras. Usa as variáveis locais de build().
import numpy as np
from mh import prim
SK=np.concatenate([P[body]]+[PX[k] for k in PX if k in('cloth',)]); BP=P[:NB]; BW=W[:NB]
def peso(p): d=((BP-p)**2).sum(1); i=np.argsort(d)[:10]; w=1/(d[i]+.02); return (BW[i]*w[:,None]).sum(0)/w.sum()
def poe(mat,V_,F_,U_,wt,flat=False):
  V_=np.asarray(V_,float); F_=np.asarray(F_); U_=np.asarray(U_,float)
  if flat: V_=V_[F_.ravel()]; U_=U_[F_.ravel()]; wt=wt if wt.ndim==1 else wt[F_.ravel()]; F_=np.arange(len(V_)).reshape(-1,4)
  N_=normals(V_,F_); cw=np.repeat(wt[None],len(V_),0) if wt.ndim==1 else wt
  q=prim(V_,N_,cw.astype(np.float32),F_,F_,U_); q['mat']=mat; prims.append(q)
def esfera(c0,r,n=10,m=7,sc=(1,1,1),R_=None):
  V_=[];U_=[]
  for j in range(m+1):
    for i in range(n+1): a=i/n*2*np.pi; b=j/m*np.pi; V_.append((np.sin(b)*np.sin(a)*sc[0],np.cos(b)*sc[1],np.sin(b)*np.cos(a)*sc[2])); U_.append((i/n,1-j/m))
  V_=np.array(V_)*r; V_=V_@R_.T if R_ is not None else V_
  return V_+c0,[(j*(n+1)+i,(j+1)*(n+1)+i,(j+1)*(n+1)+i+1,j*(n+1)+i+1) for j in range(m) for i in range(n)],U_
def tubo(C_,R1,fech=True,ns=8,achat=None,rep=1): # tubo ao longo de pontos C_; achat=(normais,larg,esp) p/ fita metálica
  C_=np.asarray(C_,float); n=len(C_); T=np.roll(C_,-1,0)-np.roll(C_,1,0) if fech else np.gradient(C_,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); V_=[];U_=[]
  for i in range(n+(1 if fech else 0)):
    k=i%n; A=achat[0][k] if achat else np.array([0,1.,.2]); B=np.cross(T[k],A); B/=np.linalg.norm(B)+1e-9; A=np.cross(B,T[k]); rr=R1[k] if hasattr(R1,'__len__') else R1
    for s in range(ns+1): 
      a=s/ns*2*np.pi; ca,sa=np.cos(a),np.sin(a); 
      if achat: sg=lambda v,e:np.sign(v)*abs(v)**e; V_.append(C_[k]+A*sg(ca,.6)*achat[2]+B*sg(sa,.6)*achat[1])
      else: V_.append(C_[k]+(A*ca+B*sa)*rr)
      U_.append((s/ns,i/n*rep))
  m=n if fech else n-1
  return np.array(V_),[(i*(ns+1)+s,i*(ns+1)+s+1,(i+1)*(ns+1)+s+1,(i+1)*(ns+1)+s) for i in range(m) for s in range(ns)],U_
def certo(V_,F_,C_): # garante faces para fora
  F_=np.asarray(F_); N_=normals(V_,F_); return F_ if ((V_-C_)*N_).sum()>0 else F_[:,::-1]
def colar(y0,queda,n=64,folga=.05,larg=1.0,pts=None): # curva pousada sobre o peito
  S_=SK if pts is None else pts; cx=np.array([0,0,J['neck01'][2]-.05]); C_=[];Nn_=[]
  tors=S_[(np.abs(S_[:,0])<2.2)&(S_[:,1]<nk+1.0)&(S_[:,1]>waist)]
  if pts is None: tors=np.concatenate([P[body&(armw<.35)&(P[:,1]<nk+.9)&(P[:,1]>waist)]]+[PX[k][np.abs(PX[k][:,0])<1.45] for k in PX if k=='cloth'])
  for i in range(n):
    a=i/n*2*np.pi; f=((1+np.cos(a))/2)**1.5; y=y0-queda*f; d=np.array([np.sin(a)*larg,0,np.cos(a)]); d/=np.linalg.norm(d); q=tors-cx; pr=q@d; pe=np.hypot((q[:,0]*d[2]-q[:,2]*d[0]),(tors[:,1]-y)*.9); m=(pr>0)&(pe<.26)
    if not m.any(): m=(pr>0)&(pe<.6)
    C_.append(np.array([cx[0],y,cx[2]])+d*((pr[m]).max()+folga)); Nn_.append(d)
  C_=np.array(C_)
  for _ in range(4): C_=(C_+np.roll(C_,1,0)+np.roll(C_,-1,0))/3
  return C_,np.array(Nn_)
def reamostra(C_,passo):
  L=np.linalg.norm(np.roll(C_,-1,0)-C_,axis=1); s_=np.concatenate([[0],np.cumsum(L)]); k=max(6,int(round(s_[-1]/passo))); Q=np.concatenate([C_,C_[:1]]); t=np.arange(k)/k*s_[-1]; return np.stack([np.interp(t,s_,Q[:,i]) for i in range(3)],1)
def anel(a,b,t,folga=.03,n=36,pts=None): # argola em volta de um membro
  A0,B0=J[a],J[b]; ax_=(B0-A0); L=np.linalg.norm(ax_); ax_/=L; c0=A0+(B0-A0)*t; S_=P[body] if pts is None else pts; q=S_-c0; h=q@ax_; m=(np.abs(h)<.16)&(np.linalg.norm(q-h[:,None]*ax_,axis=1)<1.5); q=q[m]-h[m][:,None]*ax_; e1=np.cross(ax_,[0,0,1.]); e1/=np.linalg.norm(e1); e2=np.cross(ax_,e1); an=np.arctan2(q@e2,q@e1); r_=np.linalg.norm(q,axis=1); C_=[];D=[]
  R_=[]
  for i in range(n):
    a_=i/n*2*np.pi; dd=np.abs((an-a_+np.pi)%(2*np.pi)-np.pi); k=dd<.35; R_.append(np.percentile(r_[k],85) if k.any() else np.nan)
  R_=np.array(R_); R_=np.where(np.isnan(R_),np.nanmean(R_),R_)
  for _ in range(3): R_=(R_+np.roll(R_,1)+np.roll(R_,-1))/3
  for i in range(n): a_=i/n*2*np.pi; d=e1*np.cos(a_)+e2*np.sin(a_); C_.append(c0+d*(R_[i]+folga)); D.append(d)
  return np.array(C_),np.array(D),c0
def lasca(p,d,comp,r,seed,lados=6,topo=.0): # cristal / rocha pontuda facetada
  g=np.random.default_rng(seed); d=d/np.linalg.norm(d); a=np.cross(d,[.3,.2,1.]); a/=np.linalg.norm(a); b=np.cross(d,a); V_=[];U_=[]; niv=[(-.18,.75),(.30,1.0),(.68,.72),(1.0,topo)]; tort=(a*g.normal()+b*g.normal())*.10*comp; an=np.sort(g.random(lados)*.5+np.arange(lados))/lados*2*np.pi; rl=.75+.5*g.random(lados)
  for j,(h,k) in enumerate(niv):
    for s in range(lados+1): z=s%lados; V_.append(p+d*h*comp+tort*max(h,0)**2+(a*np.cos(an[z])+b*np.sin(an[z]))*r*k*rl[z]*(1+.18*(g.random()-.5) if s<lados else 1)); U_.append((s/lados+seed*.37,h*comp*.6+seed*.21))
    V_[-1]=V_[-1-lados].copy()
  F_=[(j*(lados+1)+s,j*(lados+1)+s+1,(j+1)*(lados+1)+s+1,(j+1)*(lados+1)+s) for j in range(3) for s in range(lados)]
  V_=np.array(V_); return V_,certo(V_,F_,np.repeat(np.array([p+d*h*comp for h,_ in niv]),lados+1,0)),U_
def cacho(mat,ctr,nrm,raio,k,comp,r,seed,vies=(0,.5,0),topo=.0,lados=6,cond=None):
  g=np.random.default_rng(seed); cand=np.where((np.linalg.norm(BP-ctr,axis=1)<raio)&((NN[:NB]@nrm)>.15))[0]; usados=[]
  g.shuffle(cand)
  for i in cand:
    if len(usados)>=k: break
    if any(np.linalg.norm(BP[i]-BP[j])<raio*1.25/np.sqrt(k)*1.0 for j in usados): continue
    usados.append(i)
  for n_,i in enumerate(usados):
    f=1-np.linalg.norm(BP[i]-ctr)/raio; d=NN[i]*.9+np.array(vies)*(.5+f)+g.normal(size=3)*.16; q=lasca(BP[i]-NN[i]*.03,d,comp*(.45+.75*f)*(.8+.4*g.random()),r*(.6+.6*f)*(.8+.4*g.random()),seed*100+n_,lados,topo); poe(mat,*q,peso(BP[i]),flat=True)
def testa(alt,atras,folga,n=56,com=('hair',)): # aro em volta da cabeça
  hp=np.concatenate([P[body&(P[:,1]>eye_[1]-.2)]]+[PX[k] for k in com if k in PX]); cz=(hp[:,2].min()+hp[:,2].max())/2; C_=[];D=[]
  for i in range(n):
    a=i/n*2*np.pi; y=eye_[1]+u_*(alt*(1+np.cos(a))/2+atras*(1-np.cos(a))/2); d=np.array([np.sin(a),0,np.cos(a)]); q=hp-[0,y,cz]; pr=q@d; m=(np.abs(q[:,1])<.14)&(np.abs(q[:,0]*d[2]-q[:,2]*d[0])<.18)&(pr>0); C_.append(np.array([0,y,cz])+d*((np.percentile(pr[m],96) if m.any() else .9)+folga)); D.append(d)
  C_=np.array(C_); 
  for _ in range(3): C_=(C_+np.roll(C_,1,0)+np.roll(C_,-1,0))/3
  return C_,np.array(D)
def contas(mat,C_,r,passo,alt=None,altk=0,gr=None):
  Q=reamostra(C_,passo)
  for i,p in enumerate(Q):
    m=alt if alt and i%altk==0 else mat; rr=r*(1.18 if m==alt else 1)*(gr(i/len(Q)) if gr else 1); poe(m,*(lambda V_,F_,U_:(V_,certo(V_,F_,p),U_))(*esfera(p,rr,9,6)),peso(p))
def fita(mat,C_,D,larg,esp,wt=None,rep=6):
  V_,F_,U_=tubo(C_,0,True,10,(D,larg,esp),rep); w_=np.stack([peso(p) for p in C_]) if wt is None else np.repeat(wt[None],len(C_),0); w_=np.repeat(np.concatenate([w_,w_[:1]]),11,0); poe(mat,V_,certo(V_,F_,np.repeat(np.concatenate([C_,C_[:1]]),11,0)),U_,w_)
cab=onehead(1)[0]
def pendente(mat,p,n,s): # losango facetado
  V_=[p+np.array(v)*s for v in((0,1,0),(.62,0,.0),(0,-1.5,0),(-.62,0,0),(0,0,.42),(0,0,-.2))]; F_=np.array([(0,3,4,4),(3,2,4,4),(2,1,4,4),(1,0,4,4),(0,1,5,5),(1,2,5,5),(2,3,5,5),(3,0,5,5)]); poe(mat,V_,certo(np.array(V_),F_,p),[(.5,1),(1,.5),(.5,0),(0,.5),(.5,.5),(.5,.5)],peso(p),flat=True)
def frente(C_): return C_[np.argmax(C_[:,2]-abs(C_[:,0])*3)]
G_=c.get('gear',[]); OURO=dict(rough=.26,metal=1,col=[1.0,.62,.20]); ACO=dict(rough=.34,metal=1,col=[.55,.57,.60]); PRATA=dict(rough=.34,metal=.85,col=[.92,.95,1.0])
for g_ in G_:
  t=g_[0]
  if t=='corrente':
    mats['ouro']=OURO; C_,D=colar(nk+.42,g_[1]); Q=reamostra(C_,.115)
    for i,p in enumerate(Q):
      tg=np.roll(Q,-1,0)[i]-np.roll(Q,1,0)[i]; tg/=np.linalg.norm(tg); n_=p-np.array([0,p[1],J['neck01'][2]]); n_/=np.linalg.norm(n_); n_=n_-tg*(n_@tg); n_/=np.linalg.norm(n_); b=np.cross(tg,n_); u1,u2=(n_,b) if i%2 else (b,n_); u1=(u1+u2*.35)/np.linalg.norm(u1+u2*.35); el=[p+tg*np.cos(a)*.105+u1*np.sin(a)*.062 for a in np.arange(10)/10*2*np.pi]; V_,F_,U_=tubo(el,.026,True,6); poe('ouro',V_,certo(V_,F_,np.repeat(np.array(el+el[:1]),7,0)),U_,peso(p))
    p=frente(C_)+[0,-.20,.03]; V_,F_,U_=esfera(p,.20,18,8,(1,1,.22)); poe('ouro',V_,certo(V_,F_,p),U_,peso(p))
  if t=='contas': # queda, raio, passo, cor, cor2, a cada
    k='conta'+str(len([1 for m in mats if m.startswith('conta')])); mats[k]=dict(rough=g_[7] if len(g_)>7 else .32,col=g_[4]); 
    if g_[5]=='ouro': mats['ouro']=OURO; k2='ouro'
    elif g_[5]: k2=k+'b'; mats[k2]=dict(rough=.35,col=g_[5])
    else: k2=None
    C_,D=colar(nk+.42-g_[8] if len(g_)>8 else nk+.42,g_[1],folga=g_[2]*.75); contas(k,C_,g_[2],g_[3],k2,g_[6])
  if t=='pend': C_,D=colar(nk+.42,g_[1]); mats.setdefault('gema',dict(rough=.12,col=g_[3],em2=g_[4])); pendente('gema',frente(C_)+np.array([0,-g_[2]*.9,.07]),0,g_[2])
  if t=='anel': # membro a,b, t, larg, esp, mat
    m={'ouro':OURO,'aco':ACO,'prata':PRATA}[g_[6]]; mats[g_[6]]=m
    for sd in g_[7]: C_,D,c0=anel(g_[1]+sd,g_[2]+sd,g_[3],g_[5]*.6); fita(g_[6],C_,D,g_[4],g_[5])
  if t=='bobina': # argolas de aço com núcleo que acende
    mats['aco']=ACO; mats['luz']=dict(rough=.4,col=[.05,.05,.05],em2=1)
    for sd in g_[1]:
      for tt in np.linspace(g_[4],g_[5],g_[6]): C_,D,c0=anel(g_[2]+sd,g_[3]+sd,tt,.07); fita('aco',C_,D,.075,.07)
      for tt in (np.linspace(g_[4],g_[5],g_[6])[:-1]+np.diff(np.linspace(g_[4],g_[5],g_[6]))/2): C_,D,c0=anel(g_[2]+sd,g_[3]+sd,tt,.02); fita('luz',C_,D,.05,.03)
  if t=='cristal':
    mats['cristal']=dict(rough=.06,col=[.55,.80,.95],em2=.35,base=.10,vidro=1)
    for sd in g_[1]: s_=1 if sd=='.L' else -1; o=J['upperarm01'+sd]+np.array([s_*.10,.35,-.05]); n_=np.array([s_*.45,.85,-.1]); cacho('cristal',o,n_/np.linalg.norm(n_),g_[2],g_[3],g_[4],g_[5],7+s_,(s_*.55,.55,-.25))
  if t=='pedra':
    mats['pedra']=dict(map=C+'_pedra.webp',nrm=C+'_pedran.webp',glow=C+'_pedrag.webp',rough=.92,bg=.35)
    for sd in g_[1]:
      s_=1 if sd=='.L' else -1; o=J['upperarm01'+sd]+np.array([s_*.15,.40,-.05]); n_=np.array([s_*.55,.8,0]); cacho('pedra',o,n_/np.linalg.norm(n_),1.35,13,.95,.36,3+s_,(s_*.5,.45,-.15),.38,7)
      c1=J['lowerarm01'+sd]+(J['wrist'+sd]-J['lowerarm01'+sd])*.30; n2=np.array([s_*.6,.25,-.7]); cacho('pedra',c1,n2/np.linalg.norm(n2),.95,8,.42,.24,13+s_,(s_*.3,.1,-.4),.45,7)
    M=512; gy,gx=np.indices((M,M))/M; g=np.dstack([np.cos(gx*6.283),np.sin(gx*6.283),gy*3]); w_=(np.dstack([fbm(g*1.6),fbm(g*1.6+9),fbm(g*1.6+21)])-.47); v_=voro(g*1.5+w_*1.2); rc=ss(.055,.012,v_)*ss(.40,.52,fbm(g*.9+4)); h_=fbm(g*3)*.8+fbm(g*9)*.5-ss(.10,.0,v_)*.8; cb=np.array([.52,.45,.39])*(.35+1.2*fbm(g*2.4))[...,None]*(.6+.7*fbm(g*11))[...,None]; ms_=ss(.52,.64,fbm(g*2+33)); cb=cb*(1-ms_[...,None]*.5)+np.array([.20,.23,.10])*ms_[...,None]*.5; save(cb*(1-rc[...,None]*.8),C+'_pedra.webp'); save(nmap(h_.astype(np.float32),3.2),C+'_pedran.webp',82); save(Image.fromarray((np.clip(rc,0,1)*255).astype(np.uint8)),C+'_pedrag.webp',82)
  if t=='tiara':
    m=g_[1]; mats[m]={'ouro':OURO,'prata':PRATA}[m]; C_,D=testa(g_[2],g_[3],.035); fita(m,C_,D,.055,.035,cab)
    f0=C_[0]; 
    if g_[4]=='gelo':
      mats['cristal']=dict(rough=.06,col=[.55,.80,.95],em2=.35,base=.10,vidro=1)
      for k in range(-3,4): i=(k*2)%len(C_); q=lasca(C_[i],np.array([D[i][0]*.5,1,D[i][2]*.55]),.74-.15*abs(k),.085-.008*abs(k),40+k,6); poe('cristal',*q,cab,flat=True)
    if g_[4]=='gema':
      mats['gema']=dict(rough=.10,col=g_[5],em2=.7); pendente('gema',f0+[0,-.06,.05],0,.13)
      for k in(-3,-2,-1,1,2,3): i=k%len(C_); V_,F_,U_=esfera(C_[i]+D[i]*.03+[0,-.085,0],.042,8,6); poe(m,V_,certo(V_,F_,C_[i]),U_,cab)
  if t=='brinco':
    mats[g_[1]]={'ouro':OURO,'prata':PRATA}[g_[1]]
    for s_ in(1,-1):
      e=P[body&(P[:,0]*s_>.0)&(P[:,1]>eye_[1]-u_*.95)&(P[:,1]<eye_[1]-u_*.55)&(P[:,2]<eye_[2]-u_*.9)]; p=e[np.argmax(e[:,0]*s_)]+[s_*.01,-.10,0]; el=[p+np.array([0,np.cos(a),np.sin(a)])*g_[2] for a in np.arange(16)/16*2*np.pi]; V_,F_,U_=tubo(el,.018,True,6); poe(g_[1],V_,certo(V_,F_,np.repeat(np.array(el+el[:1]),7,0)),U_,cab)
