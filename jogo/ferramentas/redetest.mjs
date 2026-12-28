// Duas lutas em "aparelhos" separados, com atraso, variação e perda de pacotes. node redetest.mjs atraso variacao perda
globalThis.location={hostname:'x'};const {Netluta}=await import('../js/rede.js');const {Sim,Bot}=await import('../js/sim.js');const {FIGHTERS}=await import('../js/data.js');
const [lat,jit,per]=process.argv.slice(2).map(Number);let T=0;performance.now=()=>T;let rs=5;const R=()=>(rs=rs*48271%2147483647)/2147483647;let tot=0,par=0,vol=0,bad=0,maxA=0;
for(let g=0;g<14;g++){T=0;const a=FIGHTERS[R()*12|0],b=FIGHTERS[R()*12|0],q=[],N=[0,1].map(i=>new Netluta(new Sim(a.id,b.id,{seed:g+4}),i,{rtt:2*lat,envia:d=>{if(R()<per)return;q.push({t:T+lat+R()*jit,to:1-i,d})}},g)),B=[new Bot(0,2),new Bot(1,1)];N[0].nR=N[1].D;N[1].nR=N[0].D;const D=N.map(n=>n.D);let ac=[0,0];const evs=[[],[]];
for(let k=0;k<60*90&&(N[0].s.phase!=='end'||N[1].s.phase!=='end');k++){for(let u=0;u<4;u++){T+=1000/240;for(const m of q.filter(m=>m.t<=T))N[m.to].recebe(new DataView(m.d));for(let j=q.length;j--;)if(q[j].t<=T)q.splice(j,1);
 for(let i=0;i<2;i++){const n=N[i],ad=n.adianta();ac[i]+=60/240*(ad>1?1-Math.min(.12,(ad-1)*.03):1)*(i?1.004:1);while(ac[i]>=1){ac[i]--;tot++;const e=n.passo(()=>B[i].think(n.s));if(e)evs[i].push(...e);else par++}maxA=Math.max(maxA,Math.abs(ad))}}}
vol+=N[0].volt+N[1].volt;const F=Math.min(...N.map(n=>n.nR),N[0].F,N[1].F)-1;const h=N.map(n=>n.hs);let cmp=0;for(const [f,x] of h[0])if(f<F-12&&h[1].has(f)){cmp++;if(h[1].get(f)!==x)bad++}if(N.some(n=>n.dessinc)||!cmp){bad++;console.log('dessinc',g,cmp)}
const c=e=>e.filter(x=>x.e==='roundEnd').length;if(c(evs[0])!==N[0].s.wins[0]+N[0].s.wins[1])console.log('eventos',c(evs[0]),N[0].s.wins)}
console.log({lat,jit,per,quadros:tot,'% parado':+(par/tot*100).toFixed(2),voltas:vol,erros:bad,maxA:+maxA.toFixed(1)});
