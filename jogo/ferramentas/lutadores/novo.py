# Visual de batalha de cada lutador (sobrepõe chars.py)
from chars import CH
R=lambda **k:k
D={c['id']:c for c in CH}
def m(id,tira=(),**k):
  c=D[id]
  for t in tira: c.pop(t,None)
  c.update(k)
CALCA=lambda cor,corta=.05,f='male_casualsuit04':[R(f=f,tex=f'outfit_{f}.jpg',part='bot',tint={'bot':cor},corta=corta)]
FERRO=(58,56,58); OU=(214,158,62); 
m('brasa',('shorts','wrap','beard','furb','furd'),outfit=CALCA((34,27,25)),shoes=('shoes06',),shoetint=(44,34,30),glove=(30,24,22),glowhead=0,scalp=.8,furs=.045,
  gear=[('brinco','ouro',.07)],pint=R(c=(60,16,8),a=.8,g=1,l=[[-1,.035,[(.30,.42),(.52,.30),(.70,.44),(.86,.20),(1.02,.36)]]]),
  arm=[('faixa',R(s=1,larg=.20,mat='couro',cor=(78,42,26),friso=(150,90,50),th=.05)),('faixa',R(s=-1,larg=.20,mat='couro',cor=(78,42,26),friso=(150,90,50),th=.05)),('cinto',R(mat='couro',cor=(66,34,22),friso=OU,metal=1,larg=.36,th=.12)),
   ('mascara',R(mat='aco',cor=(74,66,64),friso=(205,120,48),motivo='lava',esc=2.6,fr=.07,th=.11)),('braco',R(mat='aco',cor=(72,64,62),friso=(205,120,48),motivo='lava',esc=1.5,fr=.09,th=.10)),('perna',R(mat='aco',cor=(72,64,62),friso=(205,120,48),motivo='lava',esc=1.2,th=.12)),
   ('ombreira',R(mat='aco',cor=(78,68,66),friso=(205,120,48),motivo='lava',esc=1.6,n=3,espinho=(3,.75),corE=(84,66,58))),('medalha',R(gema=(255,90,10),r=.44)),('saiote',R(cor=(122,20,14),friso=(205,120,48),emb='fogo',corEmb=(255,120,30),brilha=.6,comp=.95,larg=.74))])
GE=(150,176,200); 
m('yuki',('outfit','wrap'),bra=(22,44,76),tights=R(c=(20,34,60),c2=(20,34,60)),glove=(24,40,68),shoes=('shoes04',),shoetint=(70,96,130),pint=R(c=(120,200,245),a=.8,g=1,l=[[0,.012,[(.50,-.36),(.62,-.46)]]],p=[(0,.42,.035),(0,.56,.024)]),
  gear=[('tiara','prata',.92,.30,'gelo'),('cristal',['.L','.R'],.85,7,.55,.12),('brinco','prata',.08)],
  arm=[('corpete',R(mat='aco',cor=GE,friso=(228,240,250),motivo='facetas',esc=1.0,fr=.09,th=.10,alto=.62)),('cinto',R(mat='aco',cor=(120,150,185),friso=(228,240,250),larg=.24,th=.15)),('mascara',R(mat='aco',cor=(176,204,226),friso=(236,246,252),motivo='facetas',esc=2.2,fr=.06,th=.09)),('pescoco',R(mat='pano',cor=(20,34,60),friso=None,th=.05)),
   ('braco',R(mat='aco',cor=GE,friso=(228,240,250),motivo='facetas',esc=1.6,th=.09)),('perna',R(mat='aco',cor=GE,friso=(228,240,250),motivo='facetas',esc=1.3,th=.09,de=-.12)),
   ('ombreira',R(mat='aco',cor=GE,friso=(228,240,250),motivo='facetas',esc=1.3,n=2,ang=(-20,74))),('medalha',R(m='prata',gema=(80,190,255),r=.34)),('saiote',R(cor=(150,184,214),friso=(232,242,250),emb='estrela',corEmb=(235,248,255),brilha=.5,comp=1.15,larg=.62))])
m('volt',('beard','furb','furd','beardcol'),hair='short04',haircol=(188,160,108),beard=.30,beardcol=(120,92,58),outfit=CALCA((48,50,58)),shoetint=(50,46,46),glove=(28,28,34),
  arm=[('peito',R(mat='aco',cor=(96,100,110),friso=(210,160,50),motivo='laminas',esc=1.5,v=1.,th=.13,baixo=.40)),('faixa',R(s=-1,larg=.17,mat='couro',cor=(52,38,28),friso=(170,130,70),th=.17)),('cinto',R(mat='couro',cor=(58,42,30),friso=(210,160,50),metal=1,larg=.32,th=.12)),
   ('perna',R(mat='aco',cor=(88,92,102),friso=(210,160,50),motivo='laminas',esc=1.3,th=.12)),('ombreira',R(mat='aco',cor=(92,96,106),friso=(210,160,50),motivo='arabesco',esc=1.1,n=3,lados=(1,))),('medalha',R(em='peito',gema=(255,220,60),r=.40)),('medalha',R(gema=(255,220,60),r=.30)),('tasseta',R(n=2))])
m('rocha',('beard','furb','furd','furs','fursd','outfit'),beard=.55,furb=.16,furd=.62,scalp=.0,furs=.0,old=.18,outfit=CALCA((74,60,46),.02,'male_casualsuit06'),pint=R(c=(214,120,60),a=.9,g=.8,l=[[0,.030,[(.95,.05),(.78,-.10),(.66,-.38),(.80,-.52)]],[0,.03,[(0,.30),(0,1.5)]],[0,.024,[(.22,.36),(.30,1.3)]]]),
  arm=[('faixa',R(s=1,larg=.27,mat='couro',cor=(86,56,34),friso=(150,120,90),th=.07)),('faixa',R(s=-1,larg=.27,mat='couro',cor=(86,56,34),friso=(150,120,90),th=.07)),('cinto',R(mat='couro',cor=(92,60,36),friso=(150,120,84),metal=1,larg=.55,motivo='gomos',th=.16)),
   ('braco',R(mat='osso',cor=(118,104,90),friso=(96,84,72),motivo='lava',esc=1.1,th=.17)),('perna',R(mat='osso',cor=(118,104,90),friso=(96,84,72),motivo='lava',esc=1.0,th=.16)),('medalha',R(m='ouro',gema=(255,130,40),r=.55)),('saiote',R(mat='couro',cor=(70,46,30),friso=(140,110,80),comp=.70,larg=.85,rasgo=.35))])
ROX=(150,70,230)
m('nox',('cape','bra'),hair=None,bra=(20,17,27),scalp=.8,tights=R(c=(22,18,30),c2=(22,18,30)),pint=R(c=(150,60,230),a=.9,g=1,l=[[0,.022,[(.50,-.24),(.55,-.40)]]]),make=R(olho=(90,24,130,.8),traco=.9),
  cape=R(c=(17,13,23),c2=(70,22,116),hem=(120,60,190),gap=3.0),gear=[('anel','upperarm01','lowerarm01',.52,.09,.03,'prata',['.L','.R'])],
  arm=[('corpete',R(mat='couro',cor=(44,32,60),friso=(150,120,190),motivo='gomos',esc=1.3,th=.10,alto=.55)),('faixa',R(s=1,larg=.13,mat='couro',cor=(28,22,36),friso=(150,120,190),th=.13)),('cinto',R(mat='couro',cor=(32,24,42),friso=(160,150,180),metal=1,larg=.26,th=.15)),
   ('mascara',R(mat='aco',cor=(66,56,84),friso=(170,150,205),motivo='arabesco',esc=2.0,fr=.06,th=.10)),('pescoco',R(mat='pano',cor=(20,17,27),friso=None,th=.05)),('braco',R(mat='aco',cor=(66,56,84),friso=(170,150,205),motivo='arabesco',esc=1.6,th=.10)),('perna',R(mat='couro',cor=(38,28,52),friso=(150,120,190),motivo='gomos',esc=1.2,th=.08,de=-.05)),
   ('ombreira',R(mat='aco',cor=(66,56,84),friso=(170,150,205),motivo='arabesco',esc=1.4,n=2,ang=(-20,72),ponta=1,bico=.34)),('medalha',R(m='prata',gema=(150,40,255),r=.32)),('capuz',R(cor=(24,18,33),friso=(110,56,176),fr=.12)),('saiote',R(cor=(30,20,44),friso=(140,80,210),emb='olho',corEmb=(170,90,255),brilha=.7,comp=1.1,larg=.58,rasgo=.4))])
OC=(222,170,66)
m('iara',('shorts','wrap'),tights=R(c=(8,60,68),c2=(8,60,68)),shoes=('shoes04',),shoetint=(150,110,50),
  gear=[('tiara','ouro',.80,.35,'gema',[.02,.55,.50]),('contas',.62,.05,.10,[.02,.42,.40],None,1),('anel','upperarm01','lowerarm01',.48,.13,.03,'ouro',['.L','.R']),('brinco','ouro',.13)],
  arm=[('corpete',R(mat='ouro',cor=(20,130,128),friso=OC,motivo='escama',esc=1.0,th=.09,alto=.60)),('cinto',R(mat='ouro',cor=OC,friso=OC,larg=.22,th=.14)),('braco',R(mat='ouro',cor=(20,130,128),friso=OC,motivo='escama',esc=1.25,volta=0,th=.08)),('perna',R(mat='ouro',cor=OC,friso=(250,214,120),motivo='arabesco',esc=1.5,th=.09)),
   ('ombreira',R(mat='ouro',cor=OC,friso=(250,214,120),motivo='escama',esc=1.0,n=2,ang=(-20,70),ponta=1,bico=.22)),('medalha',R(gema=(20,230,210),r=.36)),('saiote',R(cor=(10,104,110),friso=OC,emb='onda',corEmb=OC,brilha=.3,comp=1.2,larg=.66))])
m('zhen',(),wrap=(60,34,24),
  arm=[('braco',R(mat='ouro',cor=(196,142,58),friso=(240,196,100),motivo='arabesco',esc=1.5,th=.10,ate=.88)),('perna',R(mat='ouro',cor=(110,30,24),friso=(224,172,76),motivo='laminas',th=.10)),
   ('ombreira',R(mat='ouro',cor=(122,28,24),friso=(230,178,80),motivo='laminas',esc=1.6,n=3,tam=1.06,ponta=1,bico=.12)),('medalha',R(gema=(255,190,60),r=.46)),('saiote',R(cor=(150,28,24),friso=(230,178,80),emb='sol',corEmb=(240,190,90),brilha=.5,comp=1.2,larg=.72,so_frente=1))])
m('zefir',('outfit',),outfit=CALCA((206,202,188),.10,'male_casualsuit02'),shoes=('shoes03',),shoetint=(120,90,50),beard=.4,furb=.05,furd=.4,
  gear=[('contas',1.3,.075,.14,[.02,.30,.10],[.85,.70,.10],5),('anel','upperarm01','lowerarm01',.50,.12,.03,'ouro',['.R']),('brinco','ouro',.08)],
  arm=[('faixa',R(s=-1,larg=.24,mat='couro',cor=(92,60,34),friso=OC,metal=1,th=.07)),('braco',R(mat='ouro',cor=(40,110,72),friso=OC,motivo='arabesco',esc=1.5,th=.10)),('perna',R(mat='ouro',cor=(40,110,72),friso=OC,motivo='arabesco',esc=1.2,th=.11)),
   ('ombreira',R(mat='ouro',cor=(40,110,72),friso=OC,motivo='arabesco',esc=1.2,n=3,lados=(1,),ponta=1,bico=.20)),('medalha',R(gema=(80,255,150),r=.42)),('saiote',R(cor=(24,104,62),friso=OC,emb='sol',corEmb=OC,comp=1.05,larg=.66))])
FERR=(110,100,92)
m('seco',(),
  arm=[('peito',R(mat='aco',cor=FERR,friso=(96,74,52),ferrugem=1,motivo='laminas',esc=1.0,th=.12,baixo=.55)),('faixa',R(s=1,larg=.15,mat='couro',cor=(60,44,30),friso=(90,70,50),th=.15)),('cinto',R(mat='couro',cor=(60,44,30),friso=(96,74,52),metal=1,larg=.28,th=.12)),('braco',R(mat='aco',cor=FERR,friso=(96,74,52),ferrugem=1,motivo='laminas',esc=1.6,th=.10,so=1)),
   ('ombreira',R(mat='aco',cor=FERR,friso=(96,74,52),ferrugem=1,n=3,lados=(-1,),espinho=(3,.6),corE=(90,70,54))),('saiote',R(cor=(56,50,38),friso=(80,66,44),comp=1.1,larg=.70,rasgo=1.1))])
m('loira',(),
  arm=[('corpete',R(mat='couro',cor=(66,62,66),friso=(150,146,140),motivo='gomos',esc=1.1,th=.16,alto=.45)),('pescoco',R(mat='couro',cor=(40,38,42),friso=(150,146,140),metal=1,th=.07)),('braco',R(mat='pano',cor=(150,148,140),friso=(100,96,90),th=.06,ate=.86,de=.30))])
HF=(52,44,46)
m('cramunhao',('belt',),outfit=CALCA((26,22,24),.05,'male_elegantsuit01'),
  arm=[('cinto',R(mat='couro',cor=(50,18,16),friso=(150,96,50),metal=1,larg=.40,th=.14)),('faixa',R(s=1,larg=.20,mat='couro',cor=(46,20,18),friso=(150,96,50),th=.07)),('faixa',R(s=-1,larg=.20,mat='couro',cor=(46,20,18),friso=(150,96,50),th=.07)),('braco',R(mat='aco',cor=HF,friso=(150,96,50),motivo='laminas',esc=1.5,th=.12)),('perna',R(mat='aco',cor=HF,friso=(150,96,50),motivo='lava',esc=1.0,th=.13)),
   ('ombreira',R(mat='aco',cor=HF,friso=(150,96,50),motivo='lava',esc=1.2,n=4,ang=(-34,104),espinho=(5,1.15),corE=(60,48,48),tam=1.05,ponta=1,bico=.26)),('medalha',R(gema=(255,50,10),r=.56)),('saiote',R(cor=(88,10,12),friso=(150,96,50),emb='estrela',corEmb=(255,70,20),brilha=.8,comp=1.15,larg=.80,rasgo=.5)),('tasseta',R(n=3))])
m('saco',('wrap',),
  arm=[('faixa',R(s=1,larg=.26,mat='couro',cor=(74,48,30),friso=(120,96,70),th=.22)),('cinto',R(mat='couro',cor=(70,46,30),friso=(130,110,84),metal=1,larg=.42,th=.24)),('braco',R(mat='aco',cor=FERR,friso=(100,80,58),ferrugem=.8,motivo='laminas',esc=1.4,th=.16)),
   ('ombreira',R(mat='aco',cor=FERR,friso=(100,80,58),ferrugem=.8,n=3,lados=(1,),espinho=(4,.55),corE=(96,76,60))),('saiote',R(mat='couro',cor=(84,52,34),friso=(120,90,60),comp=1.15,larg=1.05,rasgo=.4,so_frente=1))])

F=lambda id,**k:D[id].__setitem__('fios',k)
F('yuki',n=3000,L=1.3,seg=5,larg=.05,solta=.06); F('volt',n=3600,L=.42,seg=3,larg=.035,solta=.12); F('iara',n=3200,L=1.5,seg=6,larg=.05,solta=.08,onda=.10); F('zhen',n=2600,L=.7,seg=4,larg=.035,solta=.06); F('zefir',n=5200,L=.30,seg=3,larg=.03,modo='crespo',onda=.9); F('loira',n=3200,L=1.7,seg=6,larg=.055,solta=.10,onda=.06); F('cramunhao',n=3000,L=1.5,seg=6,larg=.05,solta=.08,onda=.06)
for id,b in dict(rocha=dict(L=.52,n=4200,larg=.024,onda=.30),zhen=dict(L=1.05,n=3600,larg=.028,onda=.12),cramunhao=dict(L=.62,n=1800),zefir=dict(L=.20,n=3000,larg=.016,onda=.6,min=.55)).items(): D[id]['barba']=b; [D[id].pop(k,None) for k in('furb','furd')]
D['volt']['muscle']=1.15; D['brasa']['musc']=1.15; D['seco']['musc']=1.3; D['saco']['musc']=.4

D['zhen']['musc']=0; D['loira']['musc']=0; D['saco']['musc']=0; D['loira']['arm']=[a for a in D['loira']['arm'] if a[0]=='braco']; D['loira']['haircol']=(178,166,138); D['loira']['fios']['n']=4600
D['rocha'].update(beardcol=(92,62,42),tone=(.93,.83,.74))

D['volt']['beard']=.5; D['iara']['fios'].update(n=4600,L=1.7,solta=.03,onda=.05,larg=.045); D['yuki']['fios'].update(solta=.035); D['cramunhao']['fios'].update(solta=.05)
