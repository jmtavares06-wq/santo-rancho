# Parte 2: pintura (metal, couro, osso, escama), ombreiras, faixas de tecido, medalhão, capuz.
def pinta(st,p,S,o): # devolve cor, relevo, metal, aspereza, brilho  (p em dm)
  z=np.zeros(S.shape,np.float32); base=np.array(o.get('cor',(120,122,128)),np.float32)/255; trim=np.array(o.get('friso',(190,140,60)),np.float32)/255; a1=fbm(p*1.7+3); a2=fbm(p*6+11); a3=fbm(p*17+5); w_=np.stack([a2,fbm(p*1.6+31),a1],-1)-.47
  metal=z.copy(); lw=o.get('fr',.13); br=z.copy()
  if st in('aco','ouro'):
    risco=ss(.70,.80,noise(p*[26,3.2,26]+7))*.5+ss(.72,.82,noise(p*[4,34,4]+17))*.5; col=base*(.55+.62*a1+.35*a2)[...,None]; h=a2*.12+a3*.05-risco*.10; suj=ss(.50,.66,a1*.6+a2*.4); col=col*(1-.62*suj[...,None])*(1+.45*risco[...,None]); metal=1-.45*suj; ro=.30+.26*a2+.30*suj; ferr=o.get('ferrugem',0)
    if ferr: r_=ss(.46,.60,a1*.45+a2*.55)*ferr; col=col*(1-r_[...,None])+np.array([.30,.125,.045])*(.5+1.0*a3)[...,None]*r_[...,None]; metal=metal*(1-r_*.95); ro=ro*(1-r_)+.92*r_; h=h+a3*r_*.5
  elif st=='couro':
    gr=ss(.0,.16,voro(p*7+w_*1.2)); vin=ss(.030,.0,np.abs(fbm(p*[1.6,.9,1.6]+w_*1.4)-.47)); col=base*(.50+.75*a1+.25*a2)[...,None]*(.80+.20*gr)[...,None]*(1-.35*vin)[...,None]; gasto=ss(.54,.68,a2*.6+a1*.4); col=col+gasto[...,None]*base*.55; h=gr*.16-vin*.30+a2*.10; ro=.62-.14*gr+.12*a2
  elif st=='osso': rac=ss(.05,.01,np.abs(fbm(p*2.3+w_)-.47)); col=base*(.55+.7*a1)[...,None]*(1-.6*rac)[...,None]; h=a2*.3-rac*.5; ro=.6+.2*a2
  else: tr=.5+.5*np.sin(p[...,1]*120)*np.sin((p[...,0]+p[...,2])*120); col=base*(.60+.6*a1)[...,None]*(.86+.14*tr)[...,None]; h=tr*.08+fbm(p*[2.6,.8,2.6])*.35; ro=.88+z
  k=o.get('motivo')
  if k:
    esc=o.get('esc',1.0)
    if k=='escama': r_=p[...,1]*4.2*esc; i_=np.floor(r_); fx_=(np.arctan2(p[...,0],p[...,2]-zT+ (0 if p.ndim>2 else 0))*5.2*esc if o.get('volta',1) else p[...,0]*4.2*esc)+.5*(i_%2); u1=(fx_%1)-.5; v1=r_-i_; d=np.hypot(u1*1.05,(1-v1)*.62); m=ss(.62,.50,d); lin=ss(.10,.0,np.abs(d-.56)); h=h+(v1*-.0+(1-v1)*.55)*m; col=col*(1-.70*lin)[...,None]*(.70+.55*(1-v1))[...,None]
    elif k=='laminas': r_=p[...,1]*1.75*esc+.35*np.abs(p[...,0])*o.get('v',.5); v1=r_%1; lin=ss(.07,.0,np.minimum(v1,1-v1)); h=h+v1*.9-lin*.6; col=col*(1-.75*lin)[...,None]*(.78+.35*v1)[...,None]
    elif k=='arabesco': q_=np.abs(fbm(p*1.15*esc+w_*1.6+o.get('sem',4))-.47); lin=ss(.030,.012,q_)*ss(lw+.04,lw+.12,S); h=h+lin*.8; col=col*(1-lin[...,None])+trim*lin[...,None]*(.7+.5*a2)[...,None]; 
    elif k=='lava': q_=voro(p*.95*esc+w_*1.1); onde=ss(.44,.58,fbm(p*.8*np.sqrt(esc)+40)); lin=ss(.050,.012,q_)*ss(lw+.02,lw+.10,S); h=h-lin*1.0+ss(.0,.25,q_)*.35; col=col*(1-.80*ss(.10,.02,q_))[...,None]; br=lin*onde
    elif k=='runa': g=p*[1,1,0]*[2.1*esc,1.7*esc,0]; c_=np.floor(g); u1,v1=g[...,0]-c_[...,0],g[...,1]-c_[...,1]; rr=noise(c_*7.3+3); s1=np.where(rr>.5,np.abs(u1-.5),np.abs(v1-u1*.8-.1)); s2=np.where(rr>.62,np.abs(v1-.7+.5*np.abs(u1-.5)),np.abs(v1-.3-.4*u1)); m=(np.abs(u1-.5)<.30)&(np.abs(v1-.5)<.36); lin=np.where(m,ss(.085,.04,np.minimum(s1,s2)),0)*ss(lw+.02,lw+.10,S); h=h-lin*.9; col=col*(1-.8*lin)[...,None]; br=lin
    elif k=='facetas': q_=voro(p*[1.3,.8,1.3]*esc+3); e_=ss(.05,.01,q_); h=h+np.minimum(q_,.5)*1.4; col=col*(1-.35*e_)[...,None]+e_[...,None]*trim*.25; br=e_*.5*ss(lw,lw+.1,S)
    elif k=='gomos': # acolchoado em losangos com tachas
      g1=(p[...,1]+p[...,0]+p[...,2]*.5)*2.3*esc; g2=(p[...,1]-p[...,0]-p[...,2]*.5)*2.3*esc; e_=np.minimum(np.abs((g1%1)-.5),np.abs((g2%1)-.5)); e_=.5-np.maximum(np.abs((g1%1)-.5),np.abs((g2%1)-.5)); lin=ss(.08,.01,e_); h=h+np.sqrt(np.clip(e_,0,.5))*1.2; col=col*(1-.55*lin)[...,None]; tx=np.hypot(((g1+.0)%1+.5)%1-.5,((g2)%1+.5)%1-.5); t_=ss(.13,.09,tx); col=col*(1-t_[...,None])+trim*t_[...,None]; metal=np.maximum(metal*(1-t_),t_); ro=ro*(1-t_)+.3*t_; h=h+t_*.8
  if o.get('friso',0) is not None and lw: # friso em relevo na borda
    fr_=ss(lw+.012,lw-.012,S); sul=ss(.03,.0,np.abs(S-lw-.02)); 
    if st in('couro','pano') and not o.get('metal'): # costura e debrum
      col=col*(1-.45*fr_[...,None])+trim*.45*fr_[...,None]; pt=ss(.022,.010,np.abs(S-lw-.075))*ss(-.25,.15,np.sin((p[...,0]*1.3+p[...,1]+p[...,2]*1.1)*34)); col=col*(1-pt[...,None])+np.clip(trim*1.3+.1,0,1)*pt[...,None]; h=h+fr_*.55-sul*.5+pt*.5
    else:
      gasto=ss(.48,.62,a2); col=col*(1-fr_[...,None])+trim*(.62+.6*a2)[...,None]*(1-.35*gasto[...,None])*fr_[...,None]; metal=np.maximum(metal,fr_*.95); ro=ro*(1-fr_)+(.24+.25*a2)*fr_; h=h*(1-fr_)+fr_*(1.3+.25*np.sin((p[...,0]+p[...,1]*1.3+p[...,2])*26)*o.get('corda',0))-sul*1.0; br=br*(1-fr_)
    col=col*(1-.6*sul)[...,None]
  gume=ss(.05,.0,S); col=col*(1+.5*gume[...,None]*(metal>.4)[...,None]) if st in('aco','ouro') else col*(1-.25*gume)[...,None]
  return np.clip(col,0,1).astype(np.float32),h.astype(np.float32),np.clip(metal,0,1).astype(np.float32),np.clip(ro,.12,1).astype(np.float32),br.astype(np.float32)
def grava(nome,col,h,met,ro,br,al,s,nr=1024,q=86):
  a=np.clip(col,0,1)
  if al is not None: Image.fromarray((np.dstack([a,al])*255).astype(np.uint8)).save(OUT+f'/{C}_{nome}.webp',quality=q,method=6,exact=True)
  else: save(a,f'{C}_{nome}.webp',q)
  nm=Image.fromarray((nmap(blur(h,1),s)*255).astype(np.uint8)); nm.resize((nr,nr),Image.LANCZOS).save(OUT+f'/{C}_{nome}n.webp',quality=84,method=6)
  Image.fromarray((np.dstack([br,ro,met])*255).astype(np.uint8)).resize((nr//2,nr//2),Image.LANCZOS).save(OUT+f'/{C}_{nome}m.webp',quality=86,method=6)
  mats[nome]=dict(map=f'{C}_{nome}.webp',nrm=f'{C}_{nome}n.webp',orm=f'{C}_{nome}m.webp',rough=1,metal=1,ds=1); 
  if al is not None: mats[nome]['cut']=.5
  if br.max()>.05: mats[nome]['gl']=1
if PC:
  M=2048; uvf=UV.copy(); uvf[:,1]=1-uvf[:,1]; pos=np.zeros((len(UV),6)); pos[FU.ravel()]=np.concatenate([P[FV.ravel()],armw[FV.ravel(),None],fore[FV.ravel(),None],legP[FV.ravel(),None]],1)
  R2,hit2=raster(uvf,tris(FU),pos,M); p2=R2[...,:3]; TT=[S(p2,R2[...,3],R2[...,4],R2[...,5]) for _,_,S in PC]; un=np.maximum.reduce(TT); reg=(un>-.08)&hit2
  col=np.zeros((M,M,3),np.float32)+.1; h=np.zeros((M,M),np.float32); met=h.copy(); ro=h+.7; br=h.copy(); q=p2[reg]
  for (t,o,_),S in zip(PC,TT):
    s=S[reg]; m=s>-.08 if t!='x' else s>0
    if not m.any(): continue
    oo=dict(o); r_=pinta(o.get('mat','couro'),q[m][None],s[m][None],oo); ii=np.where(reg); I,Jx=ii[0][m],ii[1][m]; k=ss(-.012,.012,s[m]); anterior=np.maximum(0,un[I,Jx]-s[m])>0
    k=np.where(anterior,k,1.); sombra=1
    for D,v in((col,r_[0][0]),(h,r_[1][0]+o.get('th',.09)*6),(met,r_[2][0]),(ro,r_[3][0]),(br,r_[4][0])):
      kk=k[:,None] if D.ndim==3 else k; D[I,Jx]=D[I,Jx]*(1-kk)+v*kk
  al=np.where(hit2,ss(-.012,.012,un),(blur(un*hit2,2)>0)*1.); hb=blur(h,9); oc=np.clip((hb-h)*.55,0,.6); col*=(1-oc)[...,None]
  grava('arm',col,h,met,ro,br,al.astype(np.float32),2.6)
TEXP={}
def tex_placa(nome,o): # textura própria das placas soltas (em u,v)
  if nome in TEXP: return
  TEXP[nome]=1; M=1024; gy,gx=np.indices((M,M))/(M-1.); W_,H_=o.get('w',3.),o.get('h',1.4); p_=np.dstack([(gx-.5)*W_,(1-gy)*H_,gx*0+o.get('sem',1)]).astype(np.float32); S=np.minimum(np.minimum(gx,1-gx)*W_,np.minimum(gy,1-gy)*H_); o=dict(o,volta=0); r_=pinta(o.get('mat','aco'),p_,S,o)
  h=r_[1]; col,met,ro=r_[0],r_[2],r_[3]
  if o.get('rebite',1):
    for x0 in np.linspace(.30,W_-.30,max(2,int(W_/.62))):
      d=np.hypot(gx*W_-x0,(1-gy)*H_-(H_-.30)); t_=ss(.085,.07,d); h=h+np.sqrt(np.clip(1-(d/.085)**2,0,1))*2.2; tr=np.array(o.get('friso') or (170,170,175))/255; col=col*(1-t_[...,None])+tr*.9*t_[...,None]; met=np.maximum(met,t_); ro=ro*(1-t_)+.28*t_; col=col*(1-.55*ss(.14,.085,d)*(1-t_))[...,None]
  grava(nome,col,h,met,ro,r_[4],None,2.4)
def placa(nome,Vg,esp,wt,cen): # Vg[nv,nu,3]: chapa fechada com espessura
  a,b=Vg.shape[:2]; du=np.gradient(Vg,axis=1); dv=np.gradient(Vg,axis=0); n=np.cross(du,dv); n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9
  if ((Vg-cen)*n).sum()<0: n=-n
  uu,vv=np.meshgrid(np.linspace(0,1,b),np.linspace(1,0,a)); U0=np.dstack([uu,vv]); inn=Vg-n*esp
  idx=np.arange(a*b).reshape(a,b); Fq=np.stack([idx[:-1,:-1],idx[1:,:-1],idx[1:,1:],idx[:-1,1:]],-1).reshape(-1,4)
  wv=wt if wt.ndim==1 else wt.reshape(-1,wt.shape[-1])
  poe(nome,Vg.reshape(-1,3),certo(Vg.reshape(-1,3),Fq,cen),U0.reshape(-1,2),wv); poe(nome,inn.reshape(-1,3),certo(inn.reshape(-1,3),Fq,cen)[:,::-1],U0.reshape(-1,2)*[1,.2]+[0,.4],wv)
  bd=np.concatenate([idx[0,:],idx[1:,-1],idx[-1,-2::-1],idx[-2:0:-1,0]]); bd=np.append(bd,bd[0]); ring=np.concatenate([(Vg.reshape(-1,3)+n.reshape(-1,3)*.012)[bd],inn.reshape(-1,3)[bd]]); m=len(bd); ub=np.concatenate([U0.reshape(-1,2)[bd]*.0+[.5,.985],U0.reshape(-1,2)[bd]*0+[.5,.96]]); ub[:,0]=np.tile(np.linspace(.1,.9,m),2)
  Fr=np.array([(i,i+1,m+i+1,m+i) for i in range(m-1)]); c_=np.tile(Vg.mean((0,1)),(2*m,1)); poe(nome,ring,certo(ring,Fr,c_),ub,wv if wv.ndim==1 else np.concatenate([wv[bd],wv[bd]]))
def um(n): return np.eye(len(BONES),dtype=np.float32)[BI[n]]
ESTA=np.concatenate([P[body]]+[PX[k] for k in PX if k in('cloth','arm')])
for t,o in AR:
  if t=='ombreira':
    nome=o.get('nome','placa'); tex_placa(nome,dict(o,w=3.4,h=1.25))
    for sg in o.get('lados',(1,-1)):
      sd='.L' if sg>0 else '.R'; c0=J['upperarm01'+sd]+np.array([-sg*.18,-.12,0.]); eixo=J['upperarm02'+sd]-J['upperarm01'+sd]; q=ESTA-c0; dd=np.linalg.norm(q,axis=1); R0=np.percentile(dd[(dd<2)&(q[:,1]>.25)&(q[:,0]*sg>.1)],93)+.13; n_=o.get('n',3); tam=o.get('tam',1.)
      ang0,ang1=o.get('ang',(-34,96)); pas=(ang1-ang0)/n_
      for k in range(n_-1,-1,-1):
        a,b=15,29; Vg=np.zeros((a,b,3)); wt=np.zeros((a,b,len(BONES)),np.float32); esc=1-.045*k
        for i in range(a):
          v=i/(a-1); th_=np.radians(ang0+pas*(k+v*1.32))
          for j in range(b):
            u_2=j/(b-1)*2-1; abre=o.get('leque',88)*(1-.10*k); ph=np.radians(u_2*abre)*(1-.12*(1-v)); bico=o.get('bico',.18)*(1-abs(u_2))**1.5*(1 if k==n_-1 or o.get('ponta') else .4)
            dr=np.array([np.sin(th_)*np.cos(ph)*sg,np.cos(th_)*np.cos(ph),np.sin(ph)]); r=(R0*esc+.05*(n_-k))*tam*(1+.10*v**2+.05*(k==0)*(1-v)**3)+o.get('aba',.0)*(1-v)**2*(k==0); p_=c0+dr*r*np.array([1,1,.98]); p_=p_+np.array([sg*np.cos(th_),-np.sin(th_),0])*bico*v; Vg[i,j]=p_
          w1=np.clip(.30+.30*k+.2*v,0,.92); wt[i,:]=um('upperarm01'+sd)*w1+um('clavicle'+sd)*(1-w1)
        placa(nome,Vg,.075,wt,c0)
      if o.get('espinho'):
        ne,comp=o['espinho']; mats['ferro']=dict(rough=.34,metal=1,col=[c_/255 for c_ in o.get('corE',(70,70,76))])
        for i in range(ne):
          f_=(i-(ne-1)/2)/max(1,(ne-1)/2)*.62 if ne>1 else 0; dr=np.array([sg*np.sin(np.radians(26)),np.cos(np.radians(26)),f_]); dr/=np.linalg.norm(dr); p0=c0+dr*(R0+.10)*tam; dv=dr+np.array([sg*.25,.15,-.1]); dv/=np.linalg.norm(dv); L=comp*(1-.32*abs(f_)); cu=[p0+dv*L*x+np.array([-sg*.22,.10,0])*L*x*x for x in np.linspace(0,1,9)]; V_,F_,U_=tubo(cu,[max(.012,.17*(1-x)**.85) for x in np.linspace(0,1,9)],False,9); poe('ferro',V_,certo(V_,F_,np.repeat(np.array(cu),10,0)),U_,um('upperarm01'+sd)*.4+um('clavicle'+sd)*.6)
          V_,F_,U_=tubo([p0+dv*x for x in(-.05,.0,.07,.10)],[.23,.25,.21,.15],False,10); poe('ferro',V_,certo(V_,F_,np.repeat(np.array([p0+dv*x for x in(-.05,.0,.07,.10)]),11,0)),U_,um('upperarm01'+sd)*.4+um('clavicle'+sd)*.6)
  if t=='saiote': # faixas de tecido na frente e atrás, com balanço próprio
    pan=ESTA[(np.abs(ESTA[:,0])<1.9)&(np.abs(ESTA[:,1]-waist+.3)<1.4)]; larg=o.get('larg',.95); nx,ny=16,22; comp=o.get('comp',1.0); yf=waist-.05; ye=waist-.05-(waist-kneey)*comp
    for fr_s,nom in((1,'F'),(-1,'T')):
      if nom=='T' and o.get('so_frente'): continue
      s1=len(BONES)+len(XB); yb=[yf-.1,yf-(yf-ye)*.42]
      zq=lambda x,y:(lambda s:(s.max() if len(s) else 1.)*fr_s)((pan[(np.abs(pan[:,0]-x)<.28)&(np.abs(pan[:,1]-y)<.30)][:,2]*fr_s))
      zc=J['root'][2]; XB.append((f'tab{nom}1','root',np.array([0,yb[0],zq(0,yf)]))); XB.append((f'tab{nom}2',f'tab{nom}1',np.array([0,yb[1],zq(0,yf)])))
      VC=[];UC=[]; topz=np.array([zq((i/nx*2-1)*larg,yf) for i in range(nx+1)]); qz=np.array([[zq((i/nx*2-1)*larg,y) for i in range(nx+1)] for y in np.linspace(yf,hipy-.9,6)]); mz=(np.maximum.accumulate(qz*fr_s,axis=0))*fr_s
      for j in range(ny+1):
        v=j/ny; y=yf+(ye-yf)*v; rz=mz[min(5,int(np.clip((yf-y)/(yf-hipy+.9),0,1)*5))]
        for i in range(nx+1):
          s=i/nx*2-1; wd=larg*(1+o.get('abre',.12)*v); dob=np.sin(s*7.5+.6)*.075*ss(.1,.6,v)+np.sin(s*13+2)*.03*ss(.3,1,v); VC.append((s*wd,y+(.0 if v<1 else 0),rz[i]+fr_s*(.10+.06*v+dob))); UC.append((i/nx,1-v))
      VC=np.array(VC); 
      for _ in range(3): 
        g_=VC[:,2].reshape(ny+1,nx+1); g_[1:-1]=(g_[:-2]+g_[1:-1]*2+g_[2:])/4; g_[:,1:-1]=(g_[:,:-2]+g_[:,1:-1]*4+g_[:,2:])/6
      FC=np.array([(j*(nx+1)+i,(j+1)*(nx+1)+i,(j+1)*(nx+1)+i+1,j*(nx+1)+i+1) for j in range(ny) for i in range(nx)]); NC=normals(VC,FC)
      if (NC[:,2]*fr_s).sum()<0: FC=FC[:,::-1]; NC=-NC
      WC=np.zeros((len(VC),s1+2),np.float32); y_=VC[:,1]; k1=ss(yb[0]+.05,yb[0]-.5,y_); k2=ss(yb[1]+.7,yb[1]-.7,y_); WC[:,BI['root']]=1-k1; WC[:,s1]=k1*(1-k2); WC[:,s1+1]=k1*k2
      q=prim(VC,NC,WC,FC,FC,np.array(UC)*[.5,1]+[0 if fr_s>0 else .5,0]); q['mat']='tab'; prims.append(q)
    M=1024; gy,gx=np.indices((M,M))/(M-1.); ux=(gx*2)%1; W_=larg*2; H_=yf-ye; p_=np.dstack([(ux-.5)*W_,(1-gy)*H_,(gx>.5)*3.]).astype(np.float32); S=np.minimum(np.minimum(ux,1-ux)*W_,(1-gy)*H_-.02+.0); col,h,met,ro,br=pinta(o.get('mat','pano'),p_,S,dict(o,volta=0,metal=0,sem=6)); em=o.get('emb')
    if em:
      cx,cy=(ux-.5)*W_,(gy-.42)*H_; R_e=np.hypot(cx,cy); an=np.arctan2(cx,-cy); raio=o.get('raio',.52)
      if em=='fogo': E_=ss(.03,-.03,np.abs(cx)-.34*np.clip(1-np.abs(cy)/.85,0,1)**.8*(1+.5*np.sin(cy*9+cx*4)))*ss(.10,.18,np.abs(np.abs(cx)-.12*np.clip(1-np.abs(cy)/.5,0,1))+.06)
      elif em=='estrela': E_=ss(.03,-.03,R_e-raio*(.35+.65*np.abs(np.cos(an*3))**6))
      elif em=='raio': E_=ss(.075,.04,np.abs(cx-.22*(np.abs(((cy/.55)%1)*2-1)*2-1)))*ss(.95,.85,np.abs(cy))
      elif em=='olho': E_=np.maximum(ss(.05,.02,np.abs(np.abs(cy)-.30*np.cos(np.clip(cx/raio,-1,1)*1.57)))*(np.abs(cx)<raio),ss(.15,.12,R_e))
      elif em=='onda': E_=ss(.06,.03,np.abs(((R_e/.22)%1)-.5)*.22)*ss(raio+.05,raio,R_e)*(cy<.12)
      elif em=='sol': E_=np.maximum(ss(.24,.21,R_e),ss(.03,-.03,np.abs(((an/6.283*12)%1)-.5)*R_e*.5-.035)*(R_e>.30)*(R_e<raio))
      else: E_=ss(.05,.02,np.abs(R_e-raio))
      tr=np.array(o.get('corEmb',o.get('friso',(190,140,60))))/255; col=col*(1-E_[...,None])+tr*(.75+.35*fbm(p_*9))[...,None]*E_[...,None]; h=h+E_*.7; br=np.maximum(br,E_*o.get('brilha',0)).astype(np.float32)
    rasg=o.get('rasgo',.18); al=ss(-.02,.02,(1-gy)*H_-rasg*np.clip((fbm(np.dstack([ux*22,gx*0+(gx>.5)*5,gy*2.]))-.25)*2.6,0,1.6)).astype(np.float32); col=col*(.55+.45*ss(0,1.2,(1-gy)*H_))[...,None]; grava('tab',col,h,met,ro,br,al,1.8); mats['tab'].pop('metal'); mats['tab']['metal']=1
  if t=='medalha': # fivela redonda com pedra acesa
    mats.setdefault('ouro' if o.get('m','ouro')=='ouro' else 'prata',OURO if o.get('m','ouro')=='ouro' else PRATA); mm='ouro' if o.get('m','ouro')=='ouro' else 'prata'; y0=o.get('y',waist-.05) if 'em' not in o else by+.15; pp=ESTA[(np.abs(ESTA[:,0])<.3)&(np.abs(ESTA[:,1]-y0)<.3)]; p0=np.array([0,y0,pp[:,2].max()+.03]); r=o.get('r',.42); wt=um('root')*.5+um('spine04')*.5 if 'em' not in o else peso(p0)
    pr=[(0,.02),(r*.42,.05),(r*.50,.12),(r*.60,.12),(r*.66,.06),(r*.82,.06),(r*.88,.12),(r,.10),(r*1.02,0)]; ns=8*4; V_=[];U_=[]
    for a_,(rr,zz) in enumerate(pr):
      for s in range(ns+1): an=s/ns*2*np.pi; r2=rr*(1+(.09*np.cos(an*8) if a_>=6 else 0)); V_.append(p0+[np.sin(an)*r2,np.cos(an)*r2,zz]); U_.append((s/ns,a_/8))
    F_=[(i*(ns+1)+s,i*(ns+1)+s+1,(i+1)*(ns+1)+s+1,(i+1)*(ns+1)+s) for i in range(8) for s in range(ns)]; V_=np.array(V_); poe(mm,V_,certo(V_,F_,p0-[0,0,1.]),U_,wt); mats['gemaA']=dict(rough=.10,col=[x/255 for x in o.get('gema',(200,40,10))],em2=1.0); V_,F_,U_=esfera(p0+[0,0,.06],r*.36,14,8,(1,1,.55)); poe('gemaA',V_,certo(V_,F_,p0+[0,0,.06]),U_,wt)
  if t=='tasseta': # placas presas ao cinto sobre as coxas
    tex_placa(o.get('nome','placa'),dict(o,w=3.4,h=1.25))
    for sg in(1,-1):
      sd='.L' if sg>0 else '.R'; c0=J['upperleg01'+sd]+[0,0,0]; q=ESTA-c0; m=(np.abs(q[:,1]+.2)<.8)&(q[:,0]*sg>-.2)&(np.abs(ESTA[:,0])<1.95); rr=np.percentile(np.hypot(q[m,0],q[m,2]),88)+.10
      for k in range(o.get('n',2)-1,-1,-1):
        a,b=9,17; Vg=np.zeros((a,b,3)); wt=np.zeros((a,b,len(BONES)),np.float32)
        for i in range(a):
          v=i/(a-1)
          for j in range(b): ph=(j/(b-1)*2-1)*np.radians(58-6*k)+np.radians(12); y=waist-.12-(k+v*1.2)*.78-.16*(1-abs(j/(b-1)*2-1))*v; r_=rr*(1.0+.05*(k+v))+.05*(2-k); Vg[i,j]=c0*[1,0,1]+np.array([sg*np.cos(ph)*r_,y,np.sin(ph)*r_])
          w1=np.clip(.25+.35*(k+v),0,.85); wt[i,:]=um('upperleg01'+sd)*w1+um('root')*(1-w1)
        placa(o.get('nome','placa'),Vg,.06,wt,c0)
  if t=='capuz': # capuz aberto na frente
    hp=np.concatenate([P[body&(P[:,1]>eyeA[1]-1.6*uA)&(armw<.1)]]+[PX[k] for k in('hair',) if k in PX]); top=hp[:,1].max()+.16; zb=hp[:,2].min()-.10; zf=eyeA[2]+.10*uA; cz=(zb+zf)/2; rx=np.percentile(np.abs(hp[:,0]),98)+.20; cy=eyeA[1]-.1*uA; nx,ny=40,26; VC=[];UC=[]
    for j in range(ny+1):
      v=j/ny # 0 = borda da frente, 1 = nuca
      for i in range(nx+1):
        s=i/nx*2-1; a=s*np.pi*.80; h_=(top-cy)*(1+.05*np.cos(v*3)); X=np.sin(a)*rx*(1-.15*v**3)*(1 if abs(a)<1.57 else 1-.10*(abs(a)-1.57)); Y=cy+(np.cos(a)*h_ if abs(a)<1.57 else np.cos(a)*(cy-nk+.15)*1.35); u1=v*np.pi*.52; k=np.cos(u1)**.7 if v<1 else 0; Z=zf+.38-.30*abs(s)**2+(zb-zf-.38)*np.sin(u1)**.85; sc=1-(v**2.4)*.80; X*=sc; Y=cy-.2+(Y-cy+.2)*(1-(v**2.6)*.72); 
        if abs(a)<.6: Y+=.10*(1-v)*np.cos(a*2.6)
        VC.append((X,Y,Z)); UC.append((i/nx,1-v))
    VC=np.array(VC); dobr=np.array([fbm(np.array([[q_[0]*1.4,q_[1]*.9,q_[2]*1.4]]))[0]-.47 for q_ in VC]); FC=np.array([(j*(nx+1)+i,(j+1)*(nx+1)+i,(j+1)*(nx+1)+i+1,j*(nx+1)+i+1) for j in range(ny) for i in range(nx)]); FC=certo(VC,FC,np.array([0,cy,cz])); NC=normals(VC,FC); VC=VC+NC*(dobr*.22)[:,None]; NC=normals(VC,FC)
    WC=np.zeros((len(VC),len(BONES)),np.float32); k1=ss(nk-.2,nk+1.2,VC[:,1])[:,None]; WC+=um('head')*k1+um('spine01')*(1-k1)*.6+um('neck01')*(1-k1)*.4; q=prim(VC,NC,WC,FC,FC,np.array(UC)); q['mat']='capuz'; prims.append(q)
    M=1024; gy,gx=np.indices((M,M))/(M-1.); p_=np.dstack([(gx-.5)*7,(1-gy)*3.2,gx*0]).astype(np.float32); S=np.minimum(gy*3.2,9.); r_=pinta('pano',p_,S,dict(o,volta=0)); grava('capuz',r_[0],r_[1]+fbm(p_*[.7,2.2,1])*1.6,r_[2],r_[3],r_[4],None,1.8,512)
