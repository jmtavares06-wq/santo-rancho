# Fios de cabelo e barba: tiras finas que seguem o penteado (ou crescem do rosto). Usa as variáveis de build().
def tiras(R0,D0,N0,L,n_seg,larg,segue=None,peso_=None,morf=None,cor=None,nome='fios',grav=.0,seed=3,solta=.05,onda=0.):
  g=np.random.default_rng(seed); n=len(R0); L=L*(.55+.75*g.random(n)); pos=R0.copy(); d=D0.copy(); nn=N0.copy(); pts=[pos.copy()]; nr=[nn.copy()]; base=pos.copy(); lev=.010+solta*g.random(n)**2; fz=g.random(n)*6.28
  for s in range(n_seg):
    pos=pos+d*(L/n_seg)[:,None]
    if segue is not None:
      ce,cd,cn=segue
      for a in range(0,n,400):
        k=((pos[a:a+400,None]-ce[None])**2).sum(-1).argmin(1); of=((pos[a:a+400]-ce[k])*cn[k]).sum(1); q=pos[a:a+400]-cn[k]*(of-lev[a:a+400]*(1+s*.9))[:,None]; pos[a:a+400]=q; dd=cd[k]; dd=np.where(((dd*d[a:a+400]).sum(1)<-.2)[:,None],-dd,dd); d[a:a+400]=d[a:a+400]*.45+dd*.55; nn[a:a+400]=nn[a:a+400]*.5+cn[k]*.5
    d=d+np.array([0,-grav,0]); 
    if onda: ax_=np.cross(d,nn); d=d+ax_*(np.sin(fz+s*2.1)*onda)[:,None]
    d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9; pts.append(pos.copy()); nr.append(nn.copy())
  if segue is not None: # nenhum fio atravessa o rosto
    fr_=np.zeros(n,bool)
    for p_ in pts: H_=(p_-eyeA)/uA; fr_|=(np.abs(H_[:,0])<.92-.30*ss(-.6,-1.6,H_[:,1]))&(H_[:,1]<.42)&(H_[:,1]>-2.0)&(H_[:,2]>-.85)
    k_=~fr_; pts=[p_[k_] for p_ in pts]; nr=[p_[k_] for p_ in nr]; peso_=peso_[k_]; n=int(k_.sum())
  VV=[];UU=[];NNs=[]; col_=g.integers(0,8,n)
  for s,(p_,n_) in enumerate(zip(pts,nr)):
    t=s/n_seg; q=pts[min(s+1,n_seg)]-pts[max(s-1,0)]; b=np.cross(q,n_); b/=np.linalg.norm(b,axis=1,keepdims=True)+1e-9; w=larg*(1-.65*t**2)*(.7+.6*((col_*37%11)/11))
    for sg in(-1,1): VV.append(p_+b*(sg*w)[:,None]); UU.append(np.stack([(col_+.5+sg*.46)/8,np.full(n,1-t)],1)); n2=n_+b*sg*.35; NNs.append(n2/np.linalg.norm(n2,axis=1,keepdims=True))
  VV=np.concatenate(VV); UU=np.concatenate(UU); NNs=np.concatenate(NNs); a=np.arange(n); F_=np.concatenate([np.stack([a+2*s*n,a+(2*s+1)*n,a+(2*s+3)*n,a+(2*s+2)*n],1) for s in range(n_seg)]); rep=lambda x:np.tile(x,(2*(n_seg+1),1))
  q=dict(p=VV,n=NNs,uv=np.stack([UU[:,0],1-UU[:,1]],1),w=rep(peso_).astype(np.float32),i=tris(F_),mat=nome)
  if morf is not None: q['m']=[rep(e) for e in morf]
  prims.append(q)
  if nome not in mats:
    H,Wd=256,256; gy,gx=np.indices((H,Wd))/np.array([H-1.,Wd-1.])[:,None,None]; u=(gx*8)%1; cu=np.floor(gx*8); a_=np.zeros((H,Wd)); lu=np.zeros((H,Wd))
    for k in range(5):
      r1=noise(np.dstack([cu*7.1+k*3.3,cu*0+k,cu*0]))*.9; x0=.12+.19*k+(r1-.45)*.16+.10*np.sin(gy*3+r1*9)*gy; ww=.075*(1-.75*gy); f_=ss(ww,ww*.35,np.abs(u-x0))*ss(1.0,.80+.15*r1,gy); a_=np.maximum(a_,f_); lu=np.maximum(lu,f_*(.55+.75*r1))
    c_=np.array(cor,np.float32)/255; tom=.62+.72*noise(np.dstack([cu*5.7+1,cu*0,cu*0])); rgb=np.clip(c_*(lu*tom*(.70+.45*gy))[...,None]*2.0+.02,0,1); rgb=np.where((a_>.05)[...,None],rgb,c_*.8)
    Image.fromarray((np.dstack([rgb,a_])*255).astype(np.uint8)).save(OUT+f'/{C}_{nome}.webp',quality=90,exact=True,method=6); mats[nome]=dict(map=f'{C}_{nome}.webp',rough=.55,ds=1,cut=.34)
FI=c.get('fios')
hp_=[q for q in prims if q['mat']=='hair']
if FI and hp_:
  q=hp_[0]; p_,uv_,I_=q['p'],q['uv'],q['i']; A_,B_,D_=p_[I_[:,0]],p_[I_[:,1]],p_[I_[:,2]]; e1,e2=B_-A_,D_-A_; du1,dv1=(uv_[I_[:,1]]-uv_[I_[:,0]]).T; du2,dv2=(uv_[I_[:,2]]-uv_[I_[:,0]]).T; dt=du1*dv2-du2*dv1; dt=np.where(np.abs(dt)<1e-9,1e-9,dt); Tv=(-du2[:,None]*e1+du1[:,None]*e2)/dt[:,None]; Tv/=np.linalg.norm(Tv,axis=1,keepdims=True)+1e-9
  nf=np.cross(e1,e2); ar=np.linalg.norm(nf,axis=1); nf=q['n'][I_].mean(1); nf/=np.linalg.norm(nf,axis=1,keepdims=True)+1e-9; cn_=(A_+B_+D_)/3; cab_=np.array([0,eyeA[1]+.2*uA,eyeA[2]-1.0*uA]); fora=cn_-cab_; nf=np.where(((nf*fora).sum(1)<0)[:,None],-nf,nf)
  if (Tv[:,1]*ar).sum()>0: Tv=-Tv
  if FI.get('modo')=='crespo': g=np.random.default_rng(4); Tv=nf+g.normal(size=nf.shape)*.55; Tv/=np.linalg.norm(Tv,axis=1,keepdims=True)
  im_=np.asarray(Image.open(OUT+f'/{C}_hair.webp').convert('RGBA'))[...,3]/255.; hh_,ww_=im_.shape; uc=uv_[I_].mean(1); alf=im_[np.clip((uc[:,1]%1*hh_).astype(int),0,hh_-1),np.clip((uc[:,0]%1*ww_).astype(int),0,ww_-1)]; dist=np.linalg.norm(fora*[1,.9,1],axis=1); ok=(alf>.4)
  g=np.random.default_rng(9); pr_=ar*ok; pick=g.choice(len(I_),FI.get('n',2600),p=pr_/pr_.sum()); r1,r2=g.random((2,len(pick))); fl=r1+r2>1; r1=np.where(fl,1-r1,r1); r2=np.where(fl,1-r2,r2); R0=A_[pick]+e1[pick]*r1[:,None]+e2[pick]*r2[:,None]; pw=q['w'][I_[pick,0]]
  cres=FI.get('modo')=='crespo'; tiras(R0+nf[pick]*(.0 if cres else .012),Tv[pick],nf[pick],FI.get('L',1.),FI.get('seg',5),FI.get('larg',.045),None if cres else (cn_,Tv,nf),pw,None,c['haircol'],'fios',FI.get('grav',.0),5,FI.get('solta',.05),FI.get('onda',0.))
BA_=c.get('barba')
if BA_:
  mk_=hm(P)[0]; fv_=FV[body[FV].all(1)&(mk_[FV].mean(1)>BA_.get('min',.30))]; A_,B_,D_=P[fv_[:,0]],P[fv_[:,1]],P[fv_[:,3]]; ar=np.linalg.norm(np.cross(B_-A_,D_-A_),axis=1)*mk_[fv_].mean(1)**1.5; g=np.random.default_rng(2); pick=g.choice(len(fv_),BA_.get('n',1900),p=ar/ar.sum()); a,b=g.random((2,len(pick))); w4=np.stack([(1-a)*(1-b),a*(1-b),a*b,(1-a)*b],1); I4=fv_[pick]; mix=lambda X:(X[I4]*w4[...,None]).sum(1)
  R0=mix(P); N0=mix(NN); N0/=np.linalg.norm(N0,axis=1,keepdims=True); yb=(R0[:,1]-eyeA[1])/uA; k=ss(-.6,-1.45,yb); L=BA_['L']*(.22+.78*k)*np.clip(mix(mk_[:,None])[:,0]*1.15-.1,.25,1)*(1-.35*np.clip(np.abs(R0[:,0])/uA/1.1,0,1)); d=N0*.45+np.stack([-R0[:,0]*.25,-np.ones(len(R0)),np.zeros(len(R0))+.12],1)+g.normal(size=R0.shape)*.16; d/=np.linalg.norm(d,axis=1,keepdims=True)
  tiras(R0+N0*.004,d,N0,L,4,BA_.get('larg',.032),None,mix(W),[mix(E) for E in EX],c.get('beardcol',c['haircol']),'barba',.10,8,.0,BA_.get('onda',.10))
