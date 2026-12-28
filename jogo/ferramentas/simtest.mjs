import {Sim,Bot,WALL,emptyInput} from '../js/sim.js';import {FIGHTERS,N} from '../js/data.js';import {ANIM,length} from '../js/moves.js';
for(const f of FIGHTERS){for(const m of [...Object.values(f.M).flat(),...['S','fS','dS','bS','X'].map(k=>f[k].m)])if(!ANIM[m.anim])console.log('anim?',f.id,m.anim)}
const W={},GM={},ev={};let bad=0,ticks=0,ns=0,stuck=0,len=0,draws=0;const T0=Date.now();
for(let rep=0;rep<+process.argv[2];rep++)for(const a of FIGHTERS)for(const b of FIGHTERS){const s=new Sim(a.id,b.id,{seed:rep*71+3});const B=[new Bot(0,1+rep%2),new Bot(1,1+rep%2)];B[0].s=rep*991+a.name.length*37+11;B[1].s=rep*577+b.name.length*91+5;let t=0,last={};const names=new Set();
 while(s.phase!=='end'&&t<60*60*6){const st=s.f.map(f=>f.st);s.tick([B[0].think(s),B[1].think(s)]);t++;for(const e of s.ev){ev[e.e]=(ev[e.e]||0)+1;}s.ev.length=0;
  for(const f of s.f){if(![f.x,f.y,f.vx,f.vy,f.hp,f.en,f.fury,f.guard].every(Number.isFinite)||Math.abs(f.x)>WALL+.01||f.y<0||f.y>6||f.hp<0||f.en<0||f.hp>f.max+.01){bad++;if(bad<5)console.log('BAD',a.id,b.id,f.st,f.x,f.y,f.hp,f.en)}
   const L=last[f.i]||(last[f.i]={});if(L.tr===f.tr&&!['idle','block','crouch','win','down','kneel'].includes(f.st)&&s.stop===0&&s.xr===0&&s.phase!=='finish'&&s.phase!=='fatal'){if(++L.n>260){stuck++;L.n=0;console.log('STUCK',f.c.id,f.st,f.t,f.y,s.phase)}}else{L.tr=f.tr;L.n=0}}}
 ticks+=t;ns++;len+=t/60/s.round;if(s.phase!=='end')console.log('noend',a.id,b.id);if(s.over<0){draws++;continue}const w=s.f[s.over].c.id;for(const f of [a,b])GM[f.id]=(GM[f.id]||0)+1;W[w]=(W[w]||0)+1}
console.log('lutas',ns,'bad',bad,'stuck',stuck,'empates',draws,'s/round',(len/ns).toFixed(1),'ms',Date.now()-T0);console.log(Object.fromEntries(Object.keys(GM).map(k=>[k,+(100*(W[k]||0)/GM[k]).toFixed(0)])));console.log(ev)
