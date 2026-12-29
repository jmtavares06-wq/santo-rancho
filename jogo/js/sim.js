// Regras da luta. Sem gráficos nem som: recebe comandos, avança 1/60 s e emite eventos para a apresentação.
import { byId, DANO, FORTE } from './data.js';
export const WALL = 4.0, DT = 1 / 60, G = 20, GQ = 25, GV = 14.6, GVQ = 18.5, ROUND_TIME = 60, FURIA_ESCAPE = 50;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// Atrito de verdade: freia uma parte proporcional à velocidade e uma parte constante, até parar por completo (sem deslizar para sempre).
const atrito = (v, k, c) => { v *= k; return v > c ? v - c : v < -c ? v + c : 0; };
const FREE = new Set(['idle', 'crouch', 'block']);
export const emptyInput = () => ({ x: 0, y: 0, P: false, K: false, S: false, B: false, X: false, G: false });
// Comando em 10 bits: é o que viaja pela internet e também o que a luta usa sempre, para os dois aparelhos calcularem igual.
const BT = 'PKSBXG';
export const pack = i => { let n = (i.x > .34 ? 2 : i.x < -.34 ? 0 : 1) | (i.y > .5 ? 2 : i.y < -.45 ? 0 : 1) << 2; for (let k = 0; k < 6; k++) if (i[BT[k]]) n |= 16 << k; return n; };
export const unpack = n => { const o = { x: (n & 3) - 1, y: (n >> 2 & 3) - 1 }; for (let k = 0; k < 6; k++) o[BT[k]] = !!(n & 16 << k); return o; };
export const NEUTRO = 5;
const solta = (o, s) => { for (const k in o) if (!(k in s)) delete o[k]; Object.assign(o, s); };
// Trajetória do agarrão: distância à frente (m) e altura do rival a cada quadro
const agarra = t => t < 22 ? [.60, 0] : t < 36 ? (u => [.60 - 1.45 * u, 4 * u * (1 - u) * 1.05 + .25 * u])((t - 22) / 14) : [-.85, 0];

export class Sim {
  constructor(idA, idB, opt = {}) {
    this.opt = { rounds: 2, time: ROUND_TIME, ...opt };
    this.ev = []; this.seed = opt.seed || 1; this.wins = [0, 0]; this.round = 0; this.f = [idA, idB].map((id, i) => ({ c: byId[id], i }));
    this.f[0].o = this.f[1]; this.f[1].o = this.f[0]; this.prev = [emptyInput(), emptyInput()]; this.over = -1; this.winner = -1; this.fat = -1; this.sfrF = null; this.startRound();
  }
  rnd() { this.seed = (this.seed * 48271) % 2147483647; return this.seed / 2147483647; }
  emit(e, d) { this.ev.push({ e, ...d }); }
  startRound() {
    this.round++; this.phase = 'intro'; this.pt = 0; this.timer = this.opt.time; this.ents = []; this.stop = 0; this.sfr = 0; this.xr = 0; this.tk = 0; this.eid = 0;
    for (const f of this.f) Object.assign(f, {
      x: f.i ? 1.25 : -1.25, y: 0, vx: 0, vy: 0, dir: f.i ? -1 : 1, st: 'idle', t: 0, m: null, hp: f.c.hp, max: f.c.hp, en: 60, fury: this.round > 1 ? f.fury : 0, guard: 100, gcd: 0,
      buf: null, bufT: 0, chain: 0, combo: 0, juggle: 0, inv: 0, burn: 0, slowT: 0, blockT: 0, hitDone: 0, moving: 0, tap: 0, tapT: 0, shown: f.c.hp, ch: 0, stunMax: 0, holdT: 0, ko: null, parryCd: 0, dmgDealt: f.dmgDealt || 0, buf2: null, wantWin: 0, low: false, depth: 0, chainK: null, key: null, sp: null, fired: 0, hitConn: 0, lastHit: false, air: 0, airUsed: 0, bounced: 0, react: 'hitH', dd: 0, dashReq: 0, tr: f.tr || 0,
      bFogo: 0, bPedra: 0, bPedraT: 0, bSumir: 0, bRaio: 0, inverte: 0, bolha: 0, brkCd: 0, supSc: 1, supTem: 0, supFoi: 0, golpes: 0, xrOk: 0, thr: 0, thrD: 0, tonto: 0,
    });
    this.emit('round', { n: this.round });
  }
  set(f, st, x) { f.st = st; f.t = 0; f.m = null; Object.assign(f, x); f.tr = (f.tr || 0) + 1; }

  // ---- Fotografia do estado: permite voltar alguns quadros e refazer a conta quando o comando do outro celular chega atrasado
  save() {
    const g = {}; for (const k of ['seed', 'round', 'phase', 'pt', 'timer', 'stop', 'sfr', 'sfrF', 'xr', 'tk', 'eid', 'winner', 'over', 'fat']) g[k] = this[k];
    return { g, w: [...this.wins], p: this.prev, f: this.f.map(f => ({ ...f })), e: this.ents.map(e => [e, { ...e }]) };
  }
  load(s) { Object.assign(this, s.g); this.wins = [...s.w]; this.prev = s.p; this.f.forEach((f, i) => solta(f, s.f[i])); this.ents = s.e.map(([e, c]) => { solta(e, c); return e; }); this.ev.length = 0; }
  hash() { let h = 7; const m = v => { h = Math.imul(h ^ (Math.round((v || 0) * 1000) | 0), 16777619); }; m(this.seed); m(this.pt); m(this.timer); m(this.round); for (const f of this.f) { m(f.x); m(f.y); m(f.vx); m(f.vy); m(f.hp); m(f.en); m(f.fury); m(f.guard); m(f.t); m(f.tr); } for (const e of this.ents) { m(e.x); m(e.t); m(e.id); } return h >>> 0; }

  tick(inp) {
    this.tk++; inp = inp.map((i, k) => { i = unpack(pack(i)); if (this.f[k].inverte > 0) i.x = -i.x; return i; });
    for (let i = 0; i < 2; i++) this.buffer(this.f[i], inp[i], this.prev[i]);
    this.prev = inp;
    if (this.xr > 0) { this.xr--; return; } // raio-X: tudo para enquanto a câmera mostra o impacto
    if (this.sfr > 0) { // congelamento cinematográfico do especial máximo
      this.sfr--; const f = this.sfrF; if (f.st === 'atk') { f.t++; } if (!this.sfr) this.emit('superGo', { i: f.i }); return;
    }
    if (this.stop > 0) { this.stop--; return; }
    this.pt++;
    const fight = this.phase === 'fight';
    if (this.phase === 'intro' && this.pt === (this.round === 1 ? 190 : 100)) { this.phase = 'fight'; this.pt = 0; this.emit('fight'); }
    if (this.phase === 'finish') this.finish(); else if (this.phase === 'fatal') { this.fatal(); return; }
    if (fight) { this.timer = Math.max(0, this.timer - DT); if (this.timer <= 0) this.timeUp(); }
    for (const f of this.f) this.step(f, fight || this.phase === 'finish' && f.hp > 0 ? inp[f.i] : emptyInput());
    this.push();
    for (const f of this.f) this.strike(f);
    this.entities();
    if (this.phase === 'ko' && this.pt === 60) { const w = this.winner >= 0 ? this.f[this.winner] : null; if (w && (w.st === 'idle' || w.st === 'crouch' || w.st === 'block')) this.set(w, 'win'); else if (w) w.wantWin = 1; }
    if (this.phase === 'ko' && this.pt === (this.over >= 0 || this.over === -2 ? 210 : 170)) {
      if (this.over >= 0 || this.over === -2) { this.phase = 'end'; this.pt = 0; this.emit('matchEnd', { w: this.over }); } else this.startRound();
    }
  }
  buffer(f, i, p) {
    if (f.bufT > 0) f.bufT--; else f.buf = null;
    const pr = k => i[k] && !p[k];
    let q = null; if (pr('X')) q = 'X'; else if (pr('S')) q = 'S'; else if (pr('G') || pr('P') && i.K || pr('K') && i.P) q = 'G'; else if (pr('K')) q = 'K'; else if (pr('P')) q = 'P';
    if (q) { // durante um golpe a sequência inteira pode ser digitada antes, como numa fita
      const seq = f.st === 'atk' && (q === 'P' || q === 'K'); if (q === 'G' && f.st === 'atk' && f.t < 4 && f.key && !f.air) { this.set(f, 'idle'); }
      if (seq && f.buf && f.buf !== 'S' && f.buf !== 'X') { f.buf2 = q; f.bufT = Math.max(f.bufT, 18); } else { f.buf = q; f.bufT = q === 'X' ? 14 : seq ? 20 : 11; if (!seq) f.buf2 = null; }
      if (q === 'X' && f.fury >= FURIA_ESCAPE && f.fury < 101 && (f.st === 'hit' || f.st === 'fly') && f.hp > 0 && this.phase === 'fight' && !this.sfr && !this.xr && !f.brkCd && !(f.o.m && f.o.m.super)) this.escapa(f);
    }
    f.parryCd = Math.max(0, f.parryCd - 1); if (pr('B') && !f.parryCd) { f.blockT = 8; f.parryCd = 26; } else if (f.blockT > 0) f.blockT--;
    // toque duplo para os lados = arrancada
    const s = i.x, l = p.x; f.dashReq = 0; if (f.tapT > 0) f.tapT--;
    if (s && s !== l) { if (f.tap === s && f.tapT > 0) { f.dashReq = s; f.tapT = 0; } else { f.tap = s; f.tapT = 17; } }
  }
  escapa(f) { // quebra-combo: gasta metade da fúria e empurra o rival
    const o = f.o; f.fury -= FURIA_ESCAPE; f.brkCd = 240; f.buf = f.buf2 = null; o.combo = 0; f.juggle = 0; this.stop = 12; const d = Math.sign(o.x - f.x) || f.dir;
    if (f.y > .02) { this.set(f, 'jump', { vy: 1.5, vx: 0, inv: 30 }); f.airUsed = 1; } else this.set(f, 'idle', { inv: 30, vx: 0 });
    if (o.st !== 'down' && o.st !== 'getup') { if (o.y > .02) this.set(o, 'fly', { vy: 2.5, vx: d * 5 }); else this.set(o, 'hit', { stunMax: 30, react: 'hitM', vx: d * 7.5 }); o.air = 0; } this.emit('escape', { i: f.i, x: f.x, y: f.y + 1.1 });
  }
  finish() { // "acabe com ele": o derrotado fica tonto por 5 segundos
    const w = this.f[this.fat], o = w.o; if (o.st === 'idle' || o.st === 'crouch' || o.st === 'block') this.set(o, 'stun', { stunMax: 99999 });
    if (this.pt > 340 && (o.st === 'stun' || this.pt > 480)) { this.phase = 'fight'; this.ko(o, w, { dir: w.dir }, true); }
  }
  comecaFatal(f) { const o = f.o; f.buf = null; this.phase = 'fatal'; this.pt = 0; this.ents = []; f.fury = 0; f.dir = o.x >= f.x ? 1 : -1; this.set(f, 'atk', { vx: 0, y: 0, vy: 0 }); f.m = f.c.X.m; f.sp = f.c.X; f.fired = 99; f.key = null; f.hitDone = 1; this.set(o, 'stun', { stunMax: 99999, vx: 0, y: 0, vy: 0 }); o.dir = -f.dir; const d = Math.abs(o.x - f.x); if (d < 1.5) { f.x = clamp(o.x - f.dir * 1.5, -WALL, WALL); o.x = f.x + f.dir * 1.5; } this.emit('fatal', { i: f.i }); }
  fatal() { const f = this.f[this.fat], o = f.o; f.t++; o.t++; for (const q of this.f) q.shown += (q.hp - q.shown) * .06; if (f.st === 'atk' && f.t >= f.m.dur) this.set(f, 'idle'); if (this.pt === 62) this.emit('fatalHit', { i: o.i, x: o.x, elem: f.c.elem }); if (this.pt === 66) this.set(o, 'kneel', { ko: 'knees' }); if (this.pt === 210) { this.end(f.i); this.pt = 66; this.fatalizou = 1; this.set(f, 'win'); } }
  step(f, i) {
    const o = f.o, c = f.c; f.t++;
    const spd = c.speed * (f.slowT > 0 ? .55 : 1) * (f.bRaio > 0 ? 1.35 : 1); if (f.slowT > 0) f.slowT--;
    if (f.inv > 0) f.inv--;
    f.shown += (f.hp - f.shown) * .06;
    if (this.phase === 'fight') {
      f.en = Math.min(100, f.en + 9 * DT); if (f.gcd > 0) f.gcd--; else f.guard = Math.min(100, f.guard + 22 * DT);
      for (const k of ['bFogo', 'bPedraT', 'bSumir', 'bRaio', 'inverte', 'brkCd']) if (f[k] > 0) f[k]--; if (!f.bPedraT) f.bPedra = 0; if (f.st !== 'stun') f.bolha = 0;
      if (f.burn > 0) { f.burn--; if (f.burn % 20 === 0 && f.hp > 1) { f.hp = Math.max(1, f.hp - .5); this.emit('burn', { i: f.i }); } }
    }
    if (f.y <= 0 && FREE.has(f.st)) f.dir = o.x >= f.x ? 1 : -1;
    const fr = this.phase === 'fight' || this.phase === 'finish' && f.hp > 0;
    switch (f.st) {
      case 'idle': case 'crouch': case 'block': {
        if (f.wantWin && this.phase === 'ko') { f.wantWin = 0; this.set(f, 'win'); break; }
        if (f.combo && o.st !== 'hit' && o.st !== 'fly' && o.st !== 'stun' && o.st !== 'frozen') f.combo = 0;
        if (fr && this.tryAttack(f, i)) break;
        if (fr && f.dashReq && !i.B) { this.set(f, 'dash', { dd: f.dashReq, vx: f.dashReq * (f.dashReq === f.dir ? 8.2 : 6.6) * spd }); if (f.dd !== f.dir) f.inv = 9; this.emit('dash', { i: f.i }); break; }
        const want = i.B && fr ? 'block' : i.y < -.5 ? 'crouch' : 'idle';
        if (want !== f.st) this.set(f, want);
        f.low = i.y < -.5;
        if (f.st === 'idle') {
          const w = i.x, t = w * (w * f.dir > 0 ? 2.9 : 2.3) * spd; f.vx += (t - f.vx) * (w && t * f.vx >= 0 ? .30 : .38); if (!w && Math.abs(f.vx) < .06) f.vx = 0; f.moving = w * f.dir;
          if (i.y > .55 && fr) { this.set(f, 'jump', { vy: 7.6, vx: i.x * 3.1 * spd + f.vx * .22, y: .001, moving: 0 }); this.emit('jump', { i: f.i }); }
        } else { f.vx *= .6; f.moving = 0; }
        break;
      }
      case 'dash': f.vx = atrito(f.vx, .905, .06); if (f.t > 5 && fr && this.tryAttack(f, i)) break; if (f.t > 8 && i.B && fr) { this.set(f, 'block'); break; } if (f.t > 16) this.set(f, 'idle'); break;
      case 'jump': if (fr && f.t > 4 && f.buf && !f.airUsed) { const k = f.buf; if (k === 'P' || k === 'K') { f.airUsed = 1; this.start(f, c.M['a' + k]); f.air = 1; } } break;
      case 'atk': this.attack(f, i); break;
      case 'hit': f.vx = atrito(f.vx, .895, .085); if (f.t >= f.stunMax) { this.set(f, 'idle'); f.o.combo = 0; } break;
      case 'bhit': f.vx = atrito(f.vx, .875, .09); if (f.t >= f.stunMax) this.set(f, i.B ? 'block' : 'idle'); break;
      case 'stun': f.vx = atrito(f.vx, .85, .07); if (f.t >= f.stunMax) { this.set(f, 'idle'); f.guard = 60; f.o.combo = 0; } break;
      case 'frozen': f.vx = 0; if (f.t >= f.stunMax) { this.emit('thaw', { i: f.i }); this.set(f, 'idle', { inv: 12 }); f.o.combo = 0; } break;
      case 'throw': this.arremessa(f); break; case 'held': f.vx = 0; break;
      case 'fly': f.vx *= .994; break;
      case 'down': f.vx = atrito(f.vx, .90, .10); f.inv = 2; if ((f.hp > 0 || this.phase === 'finish') && f.t > (f.hp > 0 ? 30 : 40)) { this.set(f, 'getup'); f.o.combo = 0; } break;
      case 'getup': f.vx = 0; f.inv = 14; if (f.t > 34) this.set(f, 'idle', { inv: 14 }); break;
      case 'kneel': f.vx = atrito(f.vx, .87, .06); break;
      default: f.vx *= .8;
    }
    // física
    if (f.st === 'held') { /* preso no agarrão: quem agarra controla a posição */ } else if (f.y > 0 || f.vy > 0) {
      f.vy -= (f.st === 'fly' ? (f.vy > 0 ? GV : GVQ) : f.vy > 0 ? G : GQ) * DT; f.y += f.vy * DT; // cai mais rápido do que sobe: sensação de peso
      if (f.y <= 0) {
        f.y = 0;
        if (f.st === 'fly') { // quica conforme a força da queda: até duas vezes, perdendo energia em cada uma
          const b = -f.vy, n = f.bounced; this.emit('land', { x: f.x, hard: n < 2 ? 1 : 0, i: f.i, v: b });
          if (n < 2 && b > (n ? 1.9 : 3.6)) { f.bounced = n + 1; f.vy = Math.min(n ? 1.2 : 2.7, b * (n ? .30 : .34)); f.y = .001; f.vx *= n ? .7 : .62; } else { f.vy = 0; this.set(f, 'down'); f.bounced = 0; f.juggle = 0; } }
        else { if (f.st === 'jump' || (f.st === 'atk' && f.air)) { const v = f.vx; this.set(f, 'idle'); f.vx = v * .32; this.emit('land', { x: f.x, i: f.i }); } f.vy = 0; f.air = 0; f.airUsed = 0; }
      }
    } else f.airUsed = 0;
    const mult = f.st === 'atk' && !f.air && f.slowT > 0 ? .7 : 1;
    f.x += f.vx * DT * mult;
    if (f.st === 'fly' && Math.abs(f.x) >= WALL && Math.abs(f.vx) > 2.6 && f.vx * f.x > 0) { const v = Math.abs(f.vx); this.emit('wall', { x: f.x, y: f.y + 1, i: f.i, v }); f.vx *= -.32; if (v > 4.2 && f.y > .25) { f.vy = Math.max(f.vy * .5, 1.5); if (this.stop < 3) this.stop = 3; } } // bate na parede, perde força e escorrega
    f.x = clamp(f.x, -WALL, WALL);
  }
  cost(k) { return k === 'X' ? 0 : 30; }
  tryAttack(f, i) {
    if (!f.buf) return false; const c = f.c, fw = i.x * f.dir > .45, bk = i.x * f.dir < -.45, dn = i.y < -.5, b = f.buf; let m;
    if (this.phase === 'finish') { if (b === 'X' || b === 'S') { this.comecaFatal(f); return true; } }
    if (b === 'G') { this.start(f, c.M.G); f.key = null; return true; }
    if (b === 'X') { if (f.fury < 100) { f.buf = null; this.emit('deny', { i: f.i }); return false; } f.fury = 0; { const cb = ['hit', 'fly', 'stun', 'frozen'].includes(f.o.st) ? f.combo : 0; f.supSc = Math.max(.6, 1 - cb * .08); } this.start(f, c.X.m, c.X); f.xrOk = 1; f.supTem = f.supFoi = 0; this.sfr = 38; this.sfrF = f; f.inv = 40; this.emit('super', { i: f.i, name: c.X.name }); return true; }
    if (b === 'S') {
      const s = dn ? c.dS : fw ? c.fS : bk ? c.bS : c.S; if (f.en < 30) { f.buf = null; this.emit('deny', { i: f.i }); return false; }
      f.en -= 30; this.start(f, s.m, s); this.emit('special', { i: f.i, name: s.name }); return true;
    }
    const n = c.M; let key = dn ? 'd' + b : fw ? 'f' + b : b; m = n[key]; f.key = b;
    if (Array.isArray(m)) { f.chain = 0; m = m[0]; f.chainK = b; } else f.chainK = null;
    this.start(f, m); return true;
  }
  start(f, m, sp) { this.set(f, 'atk'); f.m = m; f.sp = sp || null; f.buf = f.buf2; f.bufT = f.buf ? 20 : 0; f.buf2 = null; if (m.special || m.grab) f.buf = null; f.hitDone = 0; f.hitConn = 0; f.moving = 0; f.combo = f.combo || 0; if (!m.air) f.vx *= .3; f.fired = 0; this.emit('swing', { i: f.i, heavy: m.heavy || 0, special: m.special || 0 }); }
  attack(f, i) {
    let m = f.m; const o = f.o, t = f.t;
    if (f.buf === 'S' && m.special && !m.super && !m.forte && f.sp && f.sp.e && t <= 15 && !f.fired && t < (m.act ? m.act[0] : 99) && !(m.blink && t >= m.blink) && this.phase === 'fight') { // segundo toque: fortalece o poder
      f.buf = null; if (f.fury >= FORTE) { f.fury -= FORTE; m = f.m = f.sp.e; this.emit('forte', { i: f.i, name: f.sp.name }); } else this.emit('deny', { i: f.i });
    }
    if (!f.air) {
      if (m.step && t >= m.step[0] && t <= m.step[1]) {
        const gap = Math.abs(o.x - f.x), v = m.step[2]; f.vx = (m.special || gap > .72) && !(gap < .8 && !m.ghost) ? f.dir * v : 0;
        if (m.special && gap < m.r * .8 && !m.ghost && m.anim !== 'charge') f.vx = 0;
      } else f.vx *= .78;
      if (m.min && t > 1 && m.act && t < m.act[0]) { const gap = Math.abs(o.x - f.x); if (gap < m.min && Math.sign(o.x - f.x) === f.dir) f.vx = -f.dir * Math.min(2.6, (m.min - gap) * 14); else if (gap < m.min + .06) f.vx = 0; }
    }
    if (m.blink && t === m.blink) { this.emit('blink', { i: f.i, x: f.x, y: f.y }); const side = m.super ? -f.dir : f.dir; f.x = clamp(o.x + side * .8, -WALL, WALL); if (Math.abs(f.x - o.x) < .6) f.x = clamp(o.x - side * .8, -WALL, WALL); f.dir = o.x >= f.x ? 1 : -1; f.vx = 0; this.emit('blink', { i: f.i, x: f.x, y: f.y, out: 1 }); }
    if (m.inv && t === m.inv[0]) f.inv = m.inv[1] - m.inv[0];
    if (m.ev) while (f.fired < m.ev.length && t >= m.ev[f.fired][0]) { this.spawn(f, m.ev[f.fired][1]); f.fired++; }
    if (m.super && f.supTem > 0 && this.phase === 'fight') { // quem é pego pelo especial leva o dano inteiro: igual para todos os personagens
      const fim = m.fim || (m.fim = m.hitsAt ? m.hitsAt[m.hitsAt.length - 1] + 3 : Math.min(m.dur - 2, Math.max(...m.ev.map(([q, e]) => q + (e.spawn === 'beam' || e.spawn === 'hurricane' ? e.life : e.spawn === 'blizzard' ? 56 : (e.delay || 0) + 14)))));
      if (t >= fim) { const d = f.supTem - f.supFoi; f.supTem = -1; if (d > .3) { const D = Math.sign(o.x - f.x) || f.dir; this.damage(o, f, d); f.dmgDealt += d; f.combo++; this.emit('hit', { x: o.x, y: o.y + 1, p: 2, elem: f.c.elem, i: o.i, dmg: d, combo: f.combo, dir: D, zone: 1 }); this.stop = 12; if (o.hp <= 0) this.ko(o, f, { dir: D, launch: 5, kb: 4 }); else { this.set(o, 'fly', { vy: 5, vx: D * 4, y: Math.max(o.y, .02) }); o.bounced = 0; } } }
    }
    if (m.hitsAt) { const k = m.hitsAt.indexOf(t); if (k >= 0) { f.hitDone = 0; f.lastHit = k === m.hitsAt.length - 1; } }
    // sequência: novo toque emenda o próximo golpe; também cancela golpe normal em poder
    if (m.cancel && t >= m.cancel && this.phase === 'fight') {
      if (f.buf === 'S' || f.buf === 'X') { if (f.hitConn && this.tryAttack(f, i)) return; }
      else if (f.buf && f.buf !== 'G' && (f.hitConn || t >= m.act[1] + 4)) {
        const b = f.buf, dn = i.y < -.5, fw = i.x * f.dir > .45, L = f.c.M[b];
        if (dn || fw) { if (f.depth < 5) { const d = f.depth; if (this.tryAttack(f, i)) f.depth = d + 1; return; } }
        else if (b === f.chainK && f.chain + 1 < L.length) { const ch = f.chain + 1; this.start(f, L[ch]); f.chain = ch; f.chainK = b; f.depth = (f.depth || 0) + 1; return; }
        else if (b !== f.chainK && (f.depth || 0) < 5) { const d = f.depth || 0; f.chainK = b; f.chain = 0; this.start(f, L[0]); f.chainK = b; f.depth = d + 1; return; }
      }
    } else if (t === 1) f.depth = f.depth || 0;
    if (f.bRaio > 0 && !f.air && t % 2 === 0 && t > 2 && (m.act && !m.hitsAt && t > m.act[1] + 1 || !m.act && m.ev && t > m.ev[m.ev.length - 1][0] + 1)) f.t++; // sobrecarga: recupera em metade do tempo
    if (t >= m.dur && !f.air) { this.set(f, 'idle'); f.depth = 0; f.chain = 0; }
  }
  active(f) { const m = f.m; if (f.st !== 'atk' || !m) return false; if (m.hitsAt) return m.hitsAt.some(h => f.t >= h && f.t < h + 3); return m.act && f.t >= m.act[0] && f.t <= m.act[1]; }
  strike(f) {
    if (!this.active(f) || f.hitDone) return; if (f.m.grab) return this.pega(f); const m = f.m, o = f.o, d = (o.x - f.x) * f.dir;
    if (d < -.35 && !m.hitsAt || d > m.r + .2) return;
    const top = o.y + (o.st === 'crouch' || o.low && (o.st === 'block' || o.st === 'bhit') || (o.st === 'atk' && o.m.crouch) ? 1.22 : o.st === 'fly' ? .9 : 1.75), bot = o.y, a = f.y + m.y[0], b = f.y + m.y[1];
    if (o.st === 'fly' ? (b < bot - .35 || a > top + .35) : (b < bot || a > top)) return;
    const last = m.hitsAt && f.lastHit;
    const h = { ...m, dmg: last ? m.last : m.dmg, kd: last ? 1 : m.kd, launch: last && m.super ? 5 : m.launch, kb: m.hitsAt && !last ? .8 : m.kb, elem: m.elem || f.bFogo > 0 && !m.special ? f.c.elem : null, x: (f.x + o.x) / 2 + f.dir * .12, burn: m.burn || (f.bFogo > 0 ? 2 : 0), y: clamp(m.limb === 'fb' && m.hit === 'L' ? .25 : m.hit === 'M' ? 1.1 : 1.52, .2, 1.7) + o.y * .8, melee: 1 };
    if (this.hurt(o, f, h)) { f.hitDone = 1; f.hitConn = 1; }
  }
  pega(f) { // agarrão: passa pela defesa; agachado ou no ar escapa
    const o = f.o, m = f.m, d = (o.x - f.x) * f.dir; if (d < -.1 || d > m.r || o.y > .02 || o.inv > 0 || this.phase !== 'fight' && this.phase !== 'finish' || !['idle', 'block', 'bhit', 'dash', 'atk', 'stun'].includes(o.st)) return;
    if (this.phase === 'finish') return this.ko(o, f, { dir: f.dir, launch: 6, kb: 3 }, true);
    if (o.st === 'atk' && o.m.grab && this.active(o)) { for (const q of [f, o]) this.set(q, 'hit', { stunMax: 20, react: 'hitM', vx: -q.dir * 4.5 }); this.emit('tech', { x: (f.x + o.x) / 2, y: 1.3 }); this.stop = 6; return; }
    if (o.st === 'atk' && o.m.armor && o.m.super) return; const cs = !!f.sp; f.combo = 0; this.set(f, 'throw', { vx: 0, thr: cs ? 1 : 0, thrD: f.dir }); this.set(o, 'held', { vx: 0, vy: 0, dir: -f.dir, buf: null }); o.air = 0; this.stop = 3; this.emit('grab', { i: f.i, x: o.x, y: 1.3 });
  }
  arremessa(f) {
    const o = f.o, t = f.t, D = f.thrD; f.vx = 0; if (o.st !== 'held') { this.set(f, 'idle'); return; }
    if (!f.thr && t < 11 && o.buf === 'G') { o.buf = null; for (const q of [f, o]) this.set(q, 'hit', { stunMax: 18, react: 'hitM', vx: -q.dir * 4.5 }); this.emit('tech', { x: (f.x + o.x) / 2, y: 1.3 }); this.stop = 6; return; }
    const [dx, dy] = agarra(t); if (t < 6) { const x = f.x + D * dx; o.x += (clamp(x, -WALL, WALL) - o.x) * .5; if (Math.abs(x) > WALL) f.x -= D * .08; } else { if (t >= 22 && Math.abs(f.x - D * .85) > WALL) f.x += D * .09; o.x = clamp(f.x + D * dx, -WALL, WALL); } o.y = dy;
    const T = DANO.G, bate = (d, p) => { this.damage(o, f, d); f.dmgDealt += d; f.fury = Math.min(100, f.fury + d * 1.25); o.fury = Math.min(100, o.fury + d * .85); f.combo++; this.emit('hit', { x: o.x, y: o.y + 1.1, p, elem: f.thr ? f.c.elem : null, i: o.i, dmg: d, combo: f.combo, dir: D }); this.stop = p > 1 ? 9 : 5; };
    if (t === 15) { bate(T / 3, 1); if (o.hp <= 0) { f.dir = D; this.set(f, 'idle'); this.ko(o, f, { dir: D, kb: 3, launch: 4 }); return; } }
    if (t === 36) { f.dir = -D; o.y = .02; bate(T * 2 / 3, 2); this.emit('land', { x: o.x, hard: 1, i: o.i }); this.set(f, 'idle'); f.inv = 6; f.combo = 0; if (o.hp <= 0) { this.ko(o, f, { dir: -D, kb: 3, launch: 3 }); return; } this.set(o, 'fly', { vy: 2.6, vx: -D * 2.4, y: .02, dir: D }); o.bounced = 1; }
  }
  // Retorna true se houve contato (acerto, bloqueio ou aparo)
  hurt(o, f, h) {
    if (h.super && f.supTem < 0) return false; const preso = h.super && f.supTem > 0; if (o.inv > 0 && !preso || (o.st === 'down' || o.st === 'getup') && !preso || o.st === 'held' || o.st === 'throw' || o.st === 'kneel') return false;
    if (this.phase === 'finish' && o.hp <= 0) { this.emit('hit', { x: h.x, y: h.y, p: 2, elem: h.elem, i: o.i, dmg: 0, combo: 1, dir: h.dir || f.dir }); this.ko(o, f, { ...h, dir: h.dir || f.dir, launch: Math.max(h.launch || 0, 4) }, true); return true; }
    if (this.phase !== 'fight' || o.hp <= 0) return false;
    const facing = (f.x - o.x) * o.dir >= -.1, m = o.m;
    if (o.st === 'atk' && m.counter && o.t >= m.counter[0] && o.t <= m.counter[1] && !h.super) {
      this.emit('counter', { i: o.i, x: o.x + o.dir * .5, y: 1.3 }); o.inv = 20; o.fury = Math.min(100, o.fury + 14); this.stop = 10;
      if (h.melee) { this.start(o, o.c.fS.m, o.c.fS); o.inv = 20; if (!f.air) this.set(f, 'stun', { stunMax: 34 }); } return 'counter';
    }
    if (o.st === 'atk' && m.armor && o.t >= m.armor[0] && o.t <= m.armor[1] && !h.super) { this.damage(o, f, h.dmg * .5); this.emit('hit', { x: h.x, y: h.y, p: 1, elem: h.elem, i: o.i, armor: 1, dir: f.dir }); this.stop = 4; if (o.hp <= 0) this.ko(o, f, h); return true; }
    if (o.bPedra > 0 && !h.super && o.y <= 0) { o.bPedra--; this.damage(o, f, h.dmg * .5); this.emit('hit', { x: h.x, y: h.y, p: 1, elem: h.elem, i: o.i, armor: 1, dir: f.dir }); this.stop = 4; if (o.hp <= 0) this.ko(o, f, h); return true; }
    const fura = !h.special && (h.low && !o.low || h.over && o.low); // rasteira passa por baixo da defesa em pé; golpe de cima passa pela agachada
    if ((o.st === 'block' || o.st === 'bhit') && facing && o.y <= 0 && !fura) {
      if (o.blockT > 0 && o.st === 'block' && !h.super) { this.emit('parry', { x: h.x, y: h.y, i: o.i }); o.en = Math.min(100, o.en + 15); o.fury = Math.min(100, o.fury + 8); this.stop = 9; if (h.melee && !f.air) this.set(f, 'hit', { stunMax: 30, react: 'hitH', vx: -f.dir * 2 }); return 'parry'; }
      o.guard -= h.gd || h.dmg * 1.4; o.gcd = 50; this.damage(o, f, h.dmg * (h.special ? .16 : .08), true);
      const dir = Math.sign(o.x - f.x) || f.dir; this.emit('block', { x: h.x, y: h.y, i: o.i, p: h.heavy || 0, elem: h.elem });
      if (o.hp <= 0) { this.ko(o, f, h); return true; }
      if (o.guard <= 0) { o.guard = 0; this.set(o, 'stun', { stunMax: 88, vx: dir * 2 }); this.emit('gbreak', { x: o.x, y: 1.2, i: o.i }); this.stop = 12; }
      else { this.set(o, 'bhit', { stunMax: h.bstun || 14, vx: dir * Math.max(-3, Math.min(4, (h.kb || 2) * .8)) }); this.stop = 3 + (h.heavy || 0); if (Math.abs(o.x) > WALL - .1 && h.melee) f.vx = -dir * 3; }
      return true;
    }
    if (h.super && !f.supTem) f.supTem = DANO.X * f.supSc;
    const wasCombo = ['hit', 'fly', 'stun', 'frozen'].includes(o.st), counterHit = o.st === 'atk' && o.t < (m.act ? m.act[0] : 14);
    f.combo = wasCombo ? f.combo + 1 : 1; if (!wasCombo) f.golpes = 1; else if (!(h.melee && h.hitsAt && f.hitConn)) f.golpes++; const scale = h.super ? f.supSc : Math.max(.4, 1 - (f.golpes - 1) * .1);
    let dmg = h.dmg * scale * (counterHit && !h.super ? 1.2 : 1); if (h.super) { dmg = Math.min(dmg, Math.max(0, f.supTem - f.supFoi)); f.supFoi += dmg; } const dir = h.melee || h.zone ? (Math.sign(o.x - (h.cx ?? f.x)) || f.dir) : (h.dir || f.dir), air = o.y > .05 || o.st === 'fly';
    this.damage(o, f, dmg); f.dmgDealt += dmg; f.fury = Math.min(100, f.fury + (h.super ? 0 : dmg * 1.25)); o.fury = Math.min(100, o.fury + dmg * .85);
    if (h.drain && f.hp > 0) { f.hp = Math.min(f.max, f.hp + dmg * h.drain); this.emit('heal', { i: f.i, drain: 1 }); }
    if (h.burn) o.burn = Math.max(o.burn, h.burn * 20); if (h.slow) o.slowT = h.slow;
    const p = h.super ? 2 : (h.heavy || (h.special ? 2 : 0));
    this.emit('hit', { x: h.x, y: h.y, p, elem: h.elem, i: o.i, dmg, combo: f.combo, ch: counterHit, dir, zone: h.zone || 0 });
    this.stop = h.stop !== undefined ? h.stop : [5, 9, 13][p] + (counterHit ? 3 : 0) + (h.up ? 3 : 0);
    if (h.super && f.xrOk) { f.xrOk = 0; this.xr = 62; this.emit('xray', { i: o.i, alto: o.y < .1 && h.y > 1.3 ? 1 : 0 }); }
    if (h.up) this.emit('gancho', { i: o.i }); if (h.invert) { o.inverte = h.invert; this.emit('possui', { i: o.i }); }
    if (o.hp <= 0) { this.ko(o, f, { ...h, dir }); return true; }
    if (h.freeze && !air) { this.set(o, 'frozen', { stunMax: h.freeze, vx: 0 }); this.emit('freeze', { i: o.i }); return true; }
    if (h.hold && !air) { this.set(o, 'stun', { stunMax: h.hold, vx: 0, bolha: h.bolha ? 1 : 0 }); return true; }
    if (air || h.launch || h.kd) {
      o.juggle++; const jl = Math.max(.35, 1 - o.juggle * .16);
      this.set(o, 'fly', { vy: (h.launch || (air ? 3.4 : 2.9)) * (air ? jl : 1), vx: dir * (h.kb || 2) * (air ? .7 : .8), y: Math.max(o.y, .01) }); o.air = 0; o.bounced = 0; if (o.juggle > 5 && !h.super) o.inv = 60;
    } else this.set(o, 'hit', { stunMax: (h.stunx || h.stun) + (counterHit ? 6 : 0), react: o.low || o.wasLow ? 'hitC' : 'hit' + h.hit, vx: dir * h.kb, moving: 0 });
    if (h.melee && !f.air) { if (Math.abs(o.x) > WALL - .15) f.vx = -dir * Math.min(5, h.kb); else if (p > 0 && !h.super && !h.hitsAt) f.vx -= dir * .5 * p; } /* ação e reação */
    return true;
  }
  damage(o, f, d, chip) { if (chip && o.hp - d < 1) d = Math.max(0, o.hp - 1); o.hp = Math.max(0, o.hp - d); }
  ko(o, f, h, fim) {
    if (this.phase !== 'fight' && this.phase !== 'finish') return;
    if (!fim && f.hp > 0 && this.wins[f.i] + 1 >= this.opt.rounds) { // último round: abre a chance do golpe final
      this.phase = 'finish'; this.pt = 0; this.fat = f.i; o.hp = 0; o.burn = 0; for (const e of this.ents) { this.emit('gone', { ent: e }); } this.ents = []; this.stop = 22; f.buf = null; f.combo = 0; o.bolha = 0; for (const q of this.f) q.bFogo = q.bPedra = q.bPedraT = q.bSumir = q.bRaio = q.inverte = 0;
      if (o.y > .05 || h.launch || h.kd) { this.set(o, 'fly', { vy: Math.max(3, (h.launch || 0) * .7), vx: (h.dir || f.dir) * 2.2, y: Math.max(o.y, .01) }); o.bounced = 0; } else this.set(o, 'stun', { stunMax: 99999, vx: (h.dir || f.dir) * 1.5 }); o.air = 0; this.emit('finish', { i: o.i }); return;
    } const dir = h.dir || f.dir, k = (h.kd || h.launch || h.special || o.y > .05 || h.heavy > 1);
    if (k) { this.set(o, 'fly', { vy: Math.max(3.6, (h.launch || 0) * .8), vx: dir * Math.max(2.6, (h.kb || 3) * .8), y: Math.max(o.y, .01), ko: 'back' }); o.bounced = 0; } else this.set(o, 'kneel', { vx: dir * 1.4, ko: 'knees' });
    o.air = 0; this.stop = 16; this.end(f.hp > 0 ? f.i : -1); this.emit('ko', { i: o.i, x: o.x, y: 1.2 });
  }
  timeUp() { if (this.f.some(f => f.st === 'throw')) { this.timer = .02; return; } const [a, b] = this.f, pa = a.hp / a.max, pb = b.hp / b.max, w = Math.abs(pa - pb) < .002 ? -1 : pa > pb ? 0 : 1; this.emit('timeup'); this.end(w); }
  end(w) {
    this.phase = 'ko'; this.pt = 0; this.winner = w; if (w >= 0) this.wins[w]++; else { this.wins[0]++; this.wins[1]++; }
    const n = this.opt.rounds, [a, b] = this.wins; this.over = a >= n && b >= n ? (a > b ? 0 : b > a ? 1 : -2) : a >= n ? 0 : b >= n ? 1 : -1;
    for (const e of this.ents) e.dead = e.dead || e.k === 'proj' || e.k === 'zone' && e.t < e.delay; this.emit('roundEnd', { w, perfect: w >= 0 && this.f[w].hp >= this.f[w].max });
  }
  push() {
    const [a, b] = this.f; if (Math.abs(a.y - b.y) > 1.15 || a.st === 'throw' || b.st === 'throw' || ['down', 'fly', 'ko', 'kneel'].includes(a.st) || ['down', 'fly', 'ko', 'kneel'].includes(b.st) || (a.m && a.m.ghost && a.st === 'atk') || (b.m && b.m.ghost && b.st === 'atk')) return;
    const d = b.x - a.x, min = .66, ad = Math.abs(d); if (ad < min) { const s = d === 0 ? (a.dir || 1) : Math.sign(d), ar = a.y > 0 || b.y > 0, p = (min - ad) / 2 * (ar ? .45 : 1); const vr = (a.vx - b.vx) * s; if (vr > 0 && !ar) { const m = (a.vx + b.vx) / 2; a.vx += (m - a.vx) * .5; b.vx += (m - b.vx) * .5; } /* corpos trocam impulso */ a.x = clamp(a.x - s * p, -WALL, WALL); b.x = clamp(b.x + s * p, -WALL, WALL); const r = min - Math.abs(b.x - a.x); if (r > .001 && !ar) { if (Math.abs(a.x) >= WALL) b.x += s * r; else a.x -= s * r; } }
  }
  spawn(f, s) {
    const o = f.o, e = { kb: 3, w: .5, ...s, id: ++this.eid, k: s.spawn, own: f.i, t: 0, dir: f.dir, elem: f.c.elem, special: 1, super: f.m.super || 0, stun: s.stun || 28, bstun: 18, gd: f.m.super ? 10 : 18, hit: 'M', hits: 0, x: f.x, y: s.y || 0, nh: 0 };
    if (s.spawn === 'proj') { e.x = f.x + f.dir * .85; e.vx = f.dir * s.v; e.vy = s.vy || 0; e.y = s.y + f.y; }
    else if (s.spawn === 'zone') { let x = f.x + f.dir * s.dx; if (s.track) { const d = (o.x - f.x) * f.dir; x = f.x + f.dir * clamp(d, .6, 3.6); } e.x = clamp(x, -WALL - .4, WALL + .4); }
    else if (s.spawn === 'strike') { e.k = 'zone'; e.x = clamp(o.x + o.vx * .1, -WALL, WALL); e.h = 3; e.kb = .4; }
    else if (s.spawn === 'buff') {
      if (s.q === 'fogo') f.bFogo = s.n; else if (s.q === 'raio') f.bRaio = s.n; else if (s.q === 'pedra') { f.bPedra = 3; f.bPedraT = s.n; } else if (s.q === 'sumir') f.bSumir = s.n; else if (s.q === 'energia') { f.en = Math.min(100, f.en + 85); f.guard = 100; f.fury = Math.min(100, f.fury + 25); if (s.forte) f.hp = Math.min(f.max, f.hp + 6); } else if (s.q === 'pacto') { f.hp = Math.max(1, f.hp - (s.forte ? 2 : 8)); if (s.forte) f.fury = Math.min(100, f.fury + 15); f.fury = Math.min(100, f.fury + 50); }
      this.emit('buff', { i: f.i, q: s.q }); return;
    } else if (s.spawn === 'trap') { for (const q of this.ents) if (q.k === 'trap' && q.own === f.i) q.life = 0; e.x = clamp(f.x + f.dir * s.dx, -WALL, WALL); }
    else if (s.spawn === 'heal') { const a = Math.min(s.amount, f.max - f.hp); f.hp += a; this.emit('heal', { i: f.i }); return; }
    else if (s.spawn === 'quake' || s.spawn === 'wave') { e.x = f.x + f.dir * .5; e.vx = f.dir * s.v; }
    else if (s.spawn === 'hurricane') { e.x = clamp(f.x + f.dir * 1.6, -WALL, WALL); }
    this.ents.push(e); this.emit('spawn', { ent: e, i: f.i });
  }
  entities() {
    for (const e of this.ents) {
      e.t++; const f = this.f[e.own], o = f.o, H = { ...e, special: 1, x: e.x, y: 1.2, dir: e.dir };
      if (e.k !== 'proj' && e.k !== 'zone' && this.phase === 'ko' && e.t < e.life - 20) e.life = Math.min(e.life, e.t + 30);
      const hgt = o.st === 'fly' ? .6 : o.st === 'crouch' ? 1.2 : 1.72;
      switch (e.k) {
        case 'proj': {
          if (e.homing && e.t < 110) { e.vx += Math.sign(o.x - e.x) * .10; e.vx = clamp(e.vx, -5, 5); e.vy += ((o.y + 1.1 - e.y) * 2 - e.vy) * .06; e.dir = Math.sign(e.vx) || 1; }
          if (e.g) e.vy -= e.g * DT; e.x += e.vx * DT; e.y += e.vy * DT;
          for (const q of this.ents) if (q !== e && q.k === 'proj' && q.own !== e.own && !q.dead && !e.dead && Math.abs(q.x - e.x) < .45 && Math.abs(q.y - e.y) < .7) { q.dead = e.dead = 1; this.emit('clash', { x: e.x, y: e.y }); this.emit('burst', { ent: e }); this.emit('burst', { ent: q }); }
          if (e.dead) break;
          if (Math.abs(o.x - e.x) < e.rad + .26 && e.y + e.rad > o.y && e.y - e.rad < o.y + hgt) {
            const r = this.hurt(o, f, { ...H, y: e.y, launch: e.launch, kd: e.kd });
            if (r === 'counter') { e.own = o.i; e.vx = -e.vx * 1.35; e.dir = -e.dir; e.t = 0; e.homing = 0; e.dmg *= 1.2; break; }
            if (r) { e.dead = 1; this.emit('burst', { ent: e }); break; }
          }
          if (e.y < .12 && e.g || Math.abs(e.x) > WALL + 1.6 || e.t > e.life) { e.dead = 1; this.emit('burst', { ent: e, ground: e.y < .2 }); }
          break;
        }
        case 'zone': { if (e.t === e.delay + 1) this.emit('erupt', { ent: e }); const a = e.t - e.delay; if (!e.nh && a > 1 && a < Math.min(16, e.life) && Math.abs(o.x - e.x) < e.w + .24 && o.y < e.h) { if (this.hurt(o, f, { ...H, zone: 1, cx: f.x, y: clamp(o.y + 1, .4, 2) })) e.nh = 1; } if (e.t > e.life + e.delay) e.dead = 1; break; }
        case 'trap': {
          if (e.t > 8) { for (const q of this.ents) if (q.k === 'proj' && q.own !== e.own && !q.dead && Math.abs(q.x - e.x) < e.w + .2 && q.y < 1.8) { q.dead = 1; e.life = Math.min(e.life, e.t + 40); this.emit('burst', { ent: q }); }
            if (Math.abs(o.x - e.x) < e.w + .2 && o.y < 1.2 && this.hurt(o, f, { ...H, zone: 1, cx: f.x, y: 1.1 })) { e.dead = 1; this.emit('burst', { ent: e }); } }
          if (e.t > e.life) e.dead = 1; break; }
        case 'bolt': { const d = (o.x - f.x) * e.dir; if (!e.nh && e.t < 6 && d > 0 && d < e.len && o.y < 1.5 && !(o.st === 'crouch')) { if (this.hurt(o, f, { ...H, x: o.x - e.dir * .2, y: 1.3 })) e.nh = 1; e.end = Math.abs(o.x - f.x); } if (e.t > e.life) e.dead = 1; break; }
        case 'beam': { e.x = f.x; const d = (o.x - f.x) * e.dir; if (f.st !== 'atk') { e.dead = 1; break; } if (e.t % e.every === 1 && e.t < e.life - 3 && d > -.2 && d < 1.2 + e.t * .5) { const last = e.t + e.every >= e.life - 3; if (o.st === 'fly' && o.y < 1.8) { o.vy = Math.max(o.vy, 1.4); } this.hurt(o, f, { ...H, x: o.x - e.dir * .2, y: o.y + 1.1, launch: last ? 5 : 0, kd: last ? 1 : 0, kb: last ? 6 : 1.2, stun: 24, stop: last ? 9 : 1 }); } if (e.t > e.life) e.dead = 1; break; }
        case 'quake': { e.x += e.vx * DT; if (!e.nh && Math.abs(o.x - e.x) < .45 && o.y < .35) { if (this.hurt(o, f, { ...H, y: .4, hit: 'L' })) e.nh = 1; } if (e.t > e.life || Math.abs(e.x) > WALL + 1) e.dead = 1; break; }
        case 'wave': { e.x += e.vx * DT; if (!e.nh && Math.abs(o.x - e.x) < .6 && o.y < 2.2) { if (this.hurt(o, f, { ...H, launch: 5.4, kb: 7.5 })) e.nh = 1; } if (e.nh && o.st === 'fly' && this.phase === 'fight' && Math.abs(o.x - e.x) < 1) { o.vx = e.vx * .9; } if (e.t > e.life || Math.abs(e.x) > WALL + 2.4) e.dead = 1; break; }
        case 'blizzard': { if (e.t === 14 && !e.nh) { if (this.hurt(o, f, { ...H, dmg: e.dmg * .25, freeze: 60, gd: 30, x: o.x, launch: 0 })) e.nh = 1; } if (e.t === 52) { e.sx = o.x; this.emit('erupt', { ent: { ...e, kind: 'icespikes', x: o.x, w: .7, big: 1, life: 44 } }); if (o.y < 2) this.hurt(o, f, { ...H, dmg: e.dmg * .75, launch: 6.4, kb: 2, zone: 1, cx: f.x, gd: 40, x: o.x }); } if (e.t > e.life) e.dead = 1; break; }
        case 'hurricane': { e.x += clamp(o.x - e.x, -.03, .03); const n = Math.abs(o.x - e.x) < .95; if (e.t % e.every === 1 && e.t < e.life - 4 && n && o.y < 3) { const last = e.t + e.every >= e.life - 4; const h = this.hurt(o, f, { ...H, x: o.x, y: o.y + 1, launch: last ? 6.5 : 3.2, kb: last ? 6 : .2, zone: 1, stop: 1 }); if (h && !last) o.juggle = 1; } if (o.st === 'fly' && n && this.phase === 'fight') { o.vx = (e.x - o.x) * 5; if (o.y < 1.3) o.vy = Math.max(o.vy, 1.9); } if (e.t > e.life) e.dead = 1; break; }
        case 'fx': if (e.t > e.life || f.st !== 'atk') e.dead = 1; break;
      }
      if (e.dead) this.emit('gone', { ent: e });
    }
    this.ents = this.ents.filter(e => !e.dead);
  }
}

// ---- Adversário controlado pelo aparelho (treino)
export class Bot { // níveis: 0 fácil, 1 normal, 2 difícil
  constructor(i, level = 1) { this.i = i; this.lv = level; this.inp = emptyInput(); this.wait = 20; this.plan = null; this.s = 7 + i * 13; }
  r() { this.s = (this.s * 48271) % 2147483647; return this.s / 2147483647; }
  think(sim) {
    const f = sim.f[this.i], o = f.o, inp = emptyInput(), d = Math.abs(o.x - f.x), to = Math.sign(o.x - f.x) || 1, L = this.lv;
    if (sim.phase === 'finish') { if (f.hp > 0 && sim.pt > 90) { if (this.fz === undefined) this.fz = this.r(); if (this.fz < .75) inp.X = sim.pt % 20 < 3; else { inp.x = d > 1 ? to : 0; inp.P = sim.pt % 20 < 3; inp.y = -1; } } return this.inp = inp; } this.fz = undefined;
    if ((f.st === 'hit' || f.st === 'fly') && f.fury >= 50 && f.o.combo > 2 && L && this.r() < .02 * L) { inp.X = true; return this.inp = inp; }
    if (o.st === 'atk' && o.m.grab && d < 1.3 && !this.ag) this.ag = this.r() < [.1, .3, .6][L] ? 2 : 1; if (!(o.st === 'atk' && o.m.grab)) this.ag = 0; if (this.ag === 2) { inp.y = -1; return this.inp = inp; }
    if (this.wait > 0) { this.wait--; }
    const inc = sim.ents.find(e => e.own !== this.i && e.k === 'proj' && (e.x - f.x) * -Math.sign(e.vx) > 0 && Math.abs(e.x - f.x) < 1.6), threat = (o.st === 'atk' && d < 1.7 && o.t < 16) || inc || sim.ents.some(e => e.own !== this.i && e.super && e.k !== 'fx');
    if (threat && !this.dec) this.dec = this.r() < [.22, .5, .82][L] ? 'B' : 'n'; if (!threat) this.dec = null;
    if (this.dec === 'B') { inp.B = true; if (o.st === 'atk' && o.m.low && L) inp.y = -1; return this.inp = inp; }
    if (this.wait <= 0) {
      const q = this.r(); this.wait = [30, 15, 7][L] + Math.floor(this.r() * [34, 20, 10][L]); this.mv = 0; this.y = 0; this.btn = null; this.fw = 0;
      if (f.fury >= 100 && d < 2.6 && this.r() < .5) this.btn = 'X';
      else if (d < 1.25) { if (q < .5) { this.btn = 'P'; this.rep = 3; } else if (q < .66) { this.btn = 'K'; this.rep = 2; } else if (q < .75) this.btn = 'G'; else if (q < .84) { this.y = -1; this.btn = this.r() < .5 ? 'K' : 'P'; } else if (q < .93) this.mv = -to; else { this.btn = 'S'; this.y = -1; } }
      else if (d < 2.4) { if (q < .5) this.mv = to; else if (q < .62) { this.fw = to; this.btn = 'K'; } else if (q < .8 && f.en >= 30) { this.btn = 'S'; { const u = this.r(); this.fw = u < .5 ? to : u < .72 ? -to : 0; } } else if (q < .87) { this.y = 1; this.mv = to; } else this.mv = -to * .6; }
      else { if (q < .3 && f.en >= 30) { this.btn = 'S'; if (this.r() < .3) this.fw = -to; } else this.mv = to; }
      this.at = 0;
    }
    this.at = (this.at || 0) + 1; inp.x = this.fw || this.mv || 0; inp.y = this.at < 12 ? this.y || 0 : 0;
    if (this.btn && this.at > 2) { if (this.at < 6) inp[this.btn] = true; else if (this.rep > 1 && f.hitConn && this.at > 11) { this.at = 2; this.rep--; this.wait += 8; } else if (this.at > 14) this.btn = null; if (this.btn === 'S' && this.at === 9 && L && f.fury >= 35 && this.r() < .28 * L) inp.S = true; }
    if (this.y > 0 && f.st === 'jump' && f.vy < 1 && d < 1.6) inp.K = true;
    return this.inp = inp;
  }
}
