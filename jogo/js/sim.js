// Regras da luta. Sem gráficos nem som: recebe comandos, avança 1/60 s e emite eventos para a apresentação.
import { N, byId } from './data.js';
export const WALL = 4.0, DT = 1 / 60, G = 15.5, ROUND_TIME = 60;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const FREE = new Set(['idle', 'crouch', 'block']);
export const emptyInput = () => ({ x: 0, y: 0, P: false, K: false, S: false, B: false, X: false });

export class Sim {
  constructor(idA, idB, opt = {}) {
    this.opt = { rounds: 2, time: ROUND_TIME, ...opt };
    this.ev = []; this.seed = opt.seed || 1; this.wins = [0, 0]; this.round = 0; this.f = [idA, idB].map((id, i) => ({ c: byId[id], i }));
    this.f[0].o = this.f[1]; this.f[1].o = this.f[0]; this.prev = [emptyInput(), emptyInput()]; this.startRound();
  }
  rnd() { this.seed = (this.seed * 48271) % 2147483647; return this.seed / 2147483647; }
  emit(e, d) { this.ev.push({ e, ...d }); }
  startRound() {
    this.round++; this.phase = 'intro'; this.pt = 0; this.timer = this.opt.time; this.ents = []; this.stop = 0; this.sfr = 0; this.slow = 0; this.tk = 0; this.eid = 0;
    for (const f of this.f) Object.assign(f, {
      x: f.i ? 1.25 : -1.25, y: 0, vx: 0, vy: 0, dir: f.i ? -1 : 1, st: 'idle', t: 0, m: null, hp: f.c.hp, max: f.c.hp, en: 60, fury: this.round > 1 ? f.fury : 0, guard: 100, gcd: 0,
      buf: null, bufT: 0, chain: 0, combo: 0, juggle: 0, inv: 0, burn: 0, slowT: 0, blockT: 0, hitDone: 0, moving: 0, tap: 0, tapT: 0, shown: f.c.hp, ch: 0, stunMax: 0, holdT: 0, ko: null, parryCd: 0, dmgDealt: f.dmgDealt || 0,
    });
    this.emit('round', { n: this.round });
  }
  set(f, st, x) { f.st = st; f.t = 0; f.m = null; Object.assign(f, x); f.tr = (f.tr || 0) + 1; }

  tick(inp) {
    this.tk++;
    for (let i = 0; i < 2; i++) this.buffer(this.f[i], inp[i], this.prev[i]);
    this.prev = inp.map(i => ({ ...i }));
    if (this.sfr > 0) { // congelamento cinematográfico do especial máximo
      this.sfr--; const f = this.sfrF; if (f.st === 'atk') { f.t++; } if (!this.sfr) this.emit('superGo', { i: f.i }); return;
    }
    if (this.stop > 0) { this.stop--; return; }
    this.pt++;
    const fight = this.phase === 'fight';
    if (this.phase === 'intro' && this.pt === (this.round === 1 ? 190 : 100)) { this.phase = 'fight'; this.pt = 0; this.emit('fight'); }
    if (fight) { this.timer = Math.max(0, this.timer - DT); if (this.timer <= 0) this.timeUp(); }
    for (const f of this.f) this.step(f, fight ? inp[f.i] : emptyInput());
    this.push();
    for (const f of this.f) this.strike(f);
    this.entities();
    if (this.phase === 'ko' && this.pt === 60) { const w = this.winner >= 0 ? this.f[this.winner] : null; if (w && (w.st === 'idle' || w.st === 'crouch' || w.st === 'block')) this.set(w, 'win'); else if (w) w.wantWin = 1; }
    if (this.phase === 'ko' && this.pt === 210) {
      if (this.over >= 0 || this.over === -2) { this.phase = 'end'; this.pt = 0; this.emit('matchEnd', { w: this.over }); } else this.startRound();
    }
  }
  buffer(f, i, p) {
    if (f.bufT > 0) f.bufT--; else f.buf = null;
    const pr = k => i[k] && !p[k];
    if (pr('X')) { f.buf = 'X'; f.bufT = 14; } else if (pr('S')) { f.buf = 'S'; f.bufT = 11; } else if (pr('K')) { f.buf = 'K'; f.bufT = 9; } else if (pr('P')) { f.buf = 'P'; f.bufT = 9; }
    f.parryCd = Math.max(0, f.parryCd - 1); if (pr('B') && !f.parryCd) { f.blockT = 8; f.parryCd = 26; } else if (f.blockT > 0) f.blockT--;
    // toque duplo para os lados = arrancada
    const s = i.x > .5 ? 1 : i.x < -.5 ? -1 : 0, q = p.x > .5 ? 1 : p.x < -.5 ? -1 : 0; f.dashReq = 0; if (f.tapT > 0) f.tapT--;
    if (s && s !== q) { if (f.tap === s && f.tapT > 0) { f.dashReq = s; f.tapT = 0; } else { f.tap = s; f.tapT = 17; } }
  }
  step(f, i) {
    const o = f.o, c = f.c; f.t++;
    const spd = c.speed * (f.slowT > 0 ? .55 : 1); if (f.slowT > 0) f.slowT--;
    if (f.inv > 0) f.inv--;
    f.shown += (f.hp - f.shown) * .06;
    if (this.phase === 'fight') {
      f.en = Math.min(100, f.en + 9 * DT); if (f.gcd > 0) f.gcd--; else f.guard = Math.min(100, f.guard + 22 * DT);
      if (f.burn > 0) { f.burn--; if (f.burn % 20 === 0 && f.hp > 1) { f.hp = Math.max(1, f.hp - .5); this.emit('burn', { i: f.i }); } }
    }
    if (f.y <= 0 && FREE.has(f.st)) f.dir = o.x >= f.x ? 1 : -1;
    const fr = this.phase === 'fight';
    switch (f.st) {
      case 'idle': case 'crouch': case 'block': {
        if (f.wantWin && this.phase === 'ko') { f.wantWin = 0; this.set(f, 'win'); break; }
        if (f.combo && o.st !== 'hit' && o.st !== 'fly' && o.st !== 'stun' && o.st !== 'frozen') f.combo = 0;
        if (fr && this.tryAttack(f, i)) break;
        if (fr && f.dashReq && !i.B) { this.set(f, 'dash', { dd: f.dashReq, vx: f.dashReq * (f.dashReq === f.dir ? 6.4 : 5.6) * spd }); if (f.dd !== f.dir) f.inv = 9; this.emit('dash', { i: f.i }); break; }
        const want = i.B && fr ? 'block' : i.y < -.5 ? 'crouch' : 'idle';
        if (want !== f.st) this.set(f, want);
        f.low = i.y < -.5;
        if (f.st === 'idle') {
          const w = Math.abs(i.x) > .28 ? Math.sign(i.x) * Math.min(1, .45 + Math.abs(i.x) * .6) : 0, t = w * (w * f.dir > 0 ? 2.35 : 1.85) * spd; f.vx += (t - f.vx) * .28; f.moving = w * f.dir;
          if (i.y > .55 && fr) { this.set(f, 'jump', { vy: 6.1, vx: Math.abs(i.x) > .28 ? Math.sign(i.x) * 2.9 * spd : 0, y: .001, moving: 0 }); this.emit('jump', { i: f.i }); }
        } else { f.vx *= .6; f.moving = 0; }
        break;
      }
      case 'dash': f.vx *= .90; if (f.t > 9 && fr && this.tryAttack(f, i)) break; if (f.t > 17) this.set(f, 'idle'); break;
      case 'jump': if (fr && f.t > 4 && f.buf && !f.airUsed) { const k = f.buf; if (k === 'P' || k === 'K') { f.airUsed = 1; this.start(f, N[c.N['a' + k]]); f.air = 1; } } break;
      case 'atk': this.attack(f, i); break;
      case 'hit': f.vx *= .86; if (f.t >= f.stunMax) { this.set(f, 'idle'); f.o.combo = 0; } break;
      case 'bhit': f.vx *= .84; if (f.t >= f.stunMax) this.set(f, i.B ? 'block' : 'idle'); break;
      case 'stun': f.vx *= .8; if (f.t >= f.stunMax) { this.set(f, 'idle'); f.guard = 60; f.o.combo = 0; } break;
      case 'frozen': f.vx = 0; if (f.t >= f.stunMax) { this.emit('thaw', { i: f.i }); this.set(f, 'idle', { inv: 12 }); f.o.combo = 0; } break;
      case 'fly': break;
      case 'down': f.vx *= .82; f.inv = 2; if (f.hp > 0 && f.t > 32) { this.set(f, 'getup'); f.o.combo = 0; } break;
      case 'getup': f.vx = 0; f.inv = 14; if (f.t > 34) this.set(f, 'idle', { inv: 14 }); break;
      case 'kneel': f.vx *= .85; break;
      default: f.vx *= .8;
    }
    // física
    if (f.y > 0 || f.vy > 0) {
      f.vy -= G * DT; f.y += f.vy * DT;
      if (f.y <= 0) {
        f.y = 0;
        if (f.st === 'fly') { const b = f.vy; if (b < -4.2 && !f.bounced) { f.bounced = 1; f.vy = Math.min(2.2, -b * .28); f.y = .001; f.vx *= .55; this.emit('land', { x: f.x, hard: 1, i: f.i }); } else { f.vy = 0; this.set(f, 'down'); f.bounced = 0; f.juggle = 0; this.emit('land', { x: f.x, hard: 1, i: f.i }); } }
        else { f.vy = 0; if (f.st === 'jump' || (f.st === 'atk' && f.air)) { this.set(f, 'idle'); f.vx = 0; this.emit('land', { x: f.x, i: f.i }); } f.air = 0; f.airUsed = 0; }
      }
    } else f.airUsed = 0;
    const mult = f.st === 'atk' && !f.air && f.slowT > 0 ? .7 : 1;
    f.x += f.vx * DT * mult;
    if (f.st === 'fly' && Math.abs(f.x) >= WALL && Math.abs(f.vx) > 3) { this.emit('wall', { x: f.x, y: f.y + 1, i: f.i }); f.vx *= -.35; }
    f.x = clamp(f.x, -WALL, WALL);
  }
  cost(k) { return k === 'X' ? 0 : 30; }
  tryAttack(f, i) {
    if (!f.buf) return false; const c = f.c, fw = i.x * f.dir > .45, dn = i.y < -.5, b = f.buf; let m;
    if (b === 'X') { if (f.fury < 100) { f.buf = null; this.emit('deny', { i: f.i }); return false; } f.fury = 0; this.start(f, c.X.m, c.X); this.sfr = 38; this.sfrF = f; f.inv = 40; this.emit('super', { i: f.i, name: c.X.name }); return true; }
    if (b === 'S') {
      const s = dn ? c.dS : fw ? c.fS : c.S; if (f.en < 30) { f.buf = null; this.emit('deny', { i: f.i }); return false; }
      f.en -= 30; this.start(f, s.m, s); this.emit('special', { i: f.i, name: s.name }); return true;
    }
    const n = c.N; let key = dn ? 'd' + b : fw ? 'f' + b : b; m = n[key]; f.key = b;
    if (Array.isArray(m)) { f.chain = 0; m = m[0]; f.chainK = b; } else f.chainK = null;
    this.start(f, N[m]); return true;
  }
  start(f, m, sp) { this.set(f, 'atk'); f.m = m; f.sp = sp || null; f.buf = null; f.hitDone = 0; f.hitConn = 0; f.moving = 0; f.combo = f.combo || 0; if (!m.air) f.vx *= .3; f.fired = 0; this.emit('swing', { i: f.i, heavy: m.heavy || 0, special: m.special || 0 }); }
  attack(f, i) {
    const m = f.m, o = f.o, t = f.t;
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
    if (m.hitsAt) { const k = m.hitsAt.indexOf(t); if (k >= 0) { f.hitDone = 0; f.lastHit = k === m.hitsAt.length - 1; } }
    // sequência: novo toque emenda o próximo golpe; também cancela golpe normal em poder
    if (m.cancel && t >= m.cancel && this.phase === 'fight') {
      if (f.buf === 'S' || f.buf === 'X') { if (f.hitConn && this.tryAttack(f, i)) return; }
      else if (f.buf && f.hitConn) {
        const b = f.buf, dn = i.y < -.5, fw = i.x * f.dir > .45, L = f.c.N[b];
        if (dn || fw) { if (f.depth < 5) { const d = f.depth; if (this.tryAttack(f, i)) f.depth = d + 1; return; } }
        else if (b === f.chainK && f.chain + 1 < L.length) { const ch = f.chain + 1; this.start(f, N[L[ch]]); f.chain = ch; f.chainK = b; f.depth = (f.depth || 0) + 1; return; }
        else if (b !== f.chainK && (f.depth || 0) < 5) { const d = f.depth || 0; f.chainK = b; f.chain = 0; this.start(f, N[L[0]]); f.chainK = b; f.depth = d + 1; return; }
      }
    } else if (t === 1) f.depth = f.depth || 0;
    if (t >= m.dur && !f.air) { this.set(f, 'idle'); f.depth = 0; f.chain = 0; }
  }
  active(f) { const m = f.m; if (f.st !== 'atk' || !m) return false; if (m.hitsAt) return m.hitsAt.some(h => f.t >= h && f.t < h + 3); return m.act && f.t >= m.act[0] && f.t <= m.act[1]; }
  strike(f) {
    if (!this.active(f) || f.hitDone) return; const m = f.m, o = f.o, d = (o.x - f.x) * f.dir;
    if (d < -.35 && !m.hitsAt || d > m.r + .2) return;
    const top = o.y + (o.st === 'crouch' || o.low && (o.st === 'block' || o.st === 'bhit') || (o.st === 'atk' && o.m.crouch) ? 1.22 : o.st === 'fly' ? .9 : 1.75), bot = o.y, a = f.y + m.y[0], b = f.y + m.y[1];
    if (o.st === 'fly' ? (b < bot - .35 || a > top + .35) : (b < bot || a > top)) return;
    const last = m.hitsAt && f.lastHit;
    const h = { ...m, dmg: last ? m.last : m.dmg, kd: last ? 1 : m.kd, launch: last && m.super ? 5 : m.launch, kb: m.hitsAt && !last ? .8 : m.kb, elem: m.elem ? f.c.elem : null, x: (f.x + o.x) / 2 + f.dir * .12, y: clamp(m.limb === 'fb' && m.hit === 'L' ? .25 : m.hit === 'M' ? 1.1 : 1.52, .2, 1.7) + o.y * .8, melee: 1 };
    if (this.hurt(o, f, h)) { f.hitDone = 1; f.hitConn = 1; }
  }
  // Retorna true se houve contato (acerto, bloqueio ou aparo)
  hurt(o, f, h) {
    if (o.inv > 0 || o.st === 'down' || o.st === 'getup' || o.st === 'ko' || o.st === 'kneel' || this.phase !== 'fight' || o.hp <= 0) return false;
    const facing = (f.x - o.x) * o.dir >= -.1, m = o.m;
    if (o.st === 'atk' && m.counter && o.t >= m.counter[0] && o.t <= m.counter[1] && !h.super) {
      this.emit('counter', { i: o.i, x: o.x + o.dir * .5, y: 1.3 }); o.inv = 20; o.fury = Math.min(100, o.fury + 14); this.stop = 10;
      if (h.melee) { this.start(o, byId.zhen.fS.m, o.c.fS); o.inv = 20; if (!f.air) this.set(f, 'stun', { stunMax: 34 }); } return 'counter';
    }
    if (o.st === 'atk' && m.armor && o.t >= m.armor[0] && o.t <= m.armor[1] && !h.super) { this.damage(o, f, h.dmg * .55); this.emit('hit', { x: h.x, y: h.y, p: 1, elem: h.elem, i: o.i, armor: 1, dir: f.dir }); this.stop = 4; if (o.hp <= 0) this.ko(o, f, h); return true; }
    if ((o.st === 'block' || o.st === 'bhit') && facing && o.y <= 0) {
      if (o.blockT > 0 && o.st === 'block' && !h.super) { this.emit('parry', { x: h.x, y: h.y, i: o.i }); o.en = Math.min(100, o.en + 15); o.fury = Math.min(100, o.fury + 8); this.stop = 9; if (h.melee && !f.air) this.set(f, 'hit', { stunMax: 30, react: 'hitH', vx: -f.dir * 2 }); return 'parry'; }
      o.guard -= h.gd || h.dmg * 1.4; o.gcd = 50; this.damage(o, f, h.special || h.elem ? h.dmg * .14 : 0, true);
      const dir = Math.sign(o.x - f.x) || f.dir; this.emit('block', { x: h.x, y: h.y, i: o.i, p: h.heavy || 0, elem: h.elem });
      if (o.hp <= 0) { this.ko(o, f, h); return true; }
      if (o.guard <= 0) { o.guard = 0; this.set(o, 'stun', { stunMax: 88, vx: dir * 2 }); this.emit('gbreak', { x: o.x, y: 1.2, i: o.i }); this.stop = 12; }
      else { this.set(o, 'bhit', { stunMax: h.bstun || 14, vx: dir * Math.max(-3, Math.min(4, (h.kb || 2) * .8)) }); this.stop = 3 + (h.heavy || 0); if (Math.abs(o.x) > WALL - .1 && h.melee) f.vx = -dir * 3; }
      return true;
    }
    const wasCombo = ['hit', 'fly', 'stun', 'frozen'].includes(o.st), counterHit = o.st === 'atk' && o.t < (m.act ? m.act[0] : 14);
    f.combo = wasCombo ? f.combo + 1 : 1; const scale = Math.max(.35, 1 - (f.combo - 1) * .1) * (h.super && !h.melee ? 1.15 : 1);
    const dmg = h.dmg * f.c.atk * scale * (counterHit ? 1.2 : 1), dir = h.melee || h.zone ? (Math.sign(o.x - (h.cx ?? f.x)) || f.dir) : (h.dir || f.dir), air = o.y > .05 || o.st === 'fly';
    this.damage(o, f, dmg); f.dmgDealt += dmg; f.fury = Math.min(100, f.fury + (h.super ? 0 : dmg * 1.25)); o.fury = Math.min(100, o.fury + dmg * .85);
    if (h.drain && f.hp > 0) { f.hp = Math.min(f.max, f.hp + dmg * h.drain); this.emit('heal', { i: f.i, drain: 1 }); }
    if (h.burn) o.burn = Math.max(o.burn, h.burn * 20); if (h.slow) o.slowT = h.slow;
    const p = h.super ? 2 : (h.heavy || (h.special ? 2 : 0));
    this.emit('hit', { x: h.x, y: h.y, p, elem: h.elem, i: o.i, dmg, combo: f.combo, ch: counterHit, dir, zone: h.zone || 0 });
    this.stop = h.stop !== undefined ? h.stop : [4, 7, 10][p] + (counterHit ? 3 : 0);
    if (o.hp <= 0) { this.ko(o, f, { ...h, dir }); return true; }
    if (h.freeze && !air) { this.set(o, 'frozen', { stunMax: h.freeze, vx: 0 }); this.emit('freeze', { i: o.i }); return true; }
    if (h.hold) { this.set(o, 'stun', { stunMax: h.hold, vx: 0 }); return true; }
    if (air || h.launch || h.kd) {
      o.juggle++; const jl = Math.max(.35, 1 - o.juggle * .16);
      this.set(o, 'fly', { vy: (h.launch || (air ? 3.4 : 2.9)) * (air ? jl : 1), vx: dir * (h.kb || 2) * (air ? .7 : .8), y: Math.max(o.y, .01) }); o.air = 0; o.bounced = 0; if (o.juggle > 5) o.inv = 60;
    } else this.set(o, 'hit', { stunMax: (h.stunx || h.stun) + (counterHit ? 6 : 0), react: o.low || o.wasLow ? 'hitC' : 'hit' + h.hit, vx: dir * h.kb, moving: 0 });
    if (Math.abs(o.x) > WALL - .15 && h.melee && !f.air) f.vx = -dir * Math.min(5, h.kb);
    return true;
  }
  damage(o, f, d, chip) { if (chip && o.hp - d < 1) d = Math.max(0, o.hp - 1); o.hp = Math.max(0, o.hp - d); }
  ko(o, f, h) {
    if (this.phase !== 'fight') return; const dir = h.dir || f.dir, k = (h.kd || h.launch || h.special || o.y > .05 || h.heavy > 1);
    if (k) { this.set(o, 'fly', { vy: Math.max(3.6, (h.launch || 0) * .8), vx: dir * Math.max(2.6, (h.kb || 3) * .8), y: Math.max(o.y, .01), ko: 'back' }); o.bounced = 0; } else this.set(o, 'kneel', { vx: dir * 1.4, ko: 'knees' });
    o.air = 0; this.stop = 16; this.end(f.hp > 0 ? f.i : -1); this.emit('ko', { i: o.i, x: o.x, y: 1.2 });
  }
  timeUp() { const [a, b] = this.f, pa = a.hp / a.max, pb = b.hp / b.max, w = Math.abs(pa - pb) < .002 ? -1 : pa > pb ? 0 : 1; this.emit('timeup'); this.end(w); }
  end(w) {
    this.phase = 'ko'; this.pt = 0; this.winner = w; if (w >= 0) this.wins[w]++; else { this.wins[0]++; this.wins[1]++; }
    const n = this.opt.rounds, [a, b] = this.wins; this.over = a >= n && b >= n ? (a > b ? 0 : b > a ? 1 : -2) : a >= n ? 0 : b >= n ? 1 : -1;
    for (const e of this.ents) e.dead = e.dead || e.k === 'proj' || e.k === 'zone' && e.t < e.delay; this.emit('roundEnd', { w, perfect: w >= 0 && this.f[w].hp >= this.f[w].max });
  }
  push() {
    const [a, b] = this.f; if (Math.abs(a.y - b.y) > 1.15 || ['down', 'fly', 'ko', 'kneel'].includes(a.st) || ['down', 'fly', 'ko', 'kneel'].includes(b.st) || (a.m && a.m.ghost && a.st === 'atk') || (b.m && b.m.ghost && b.st === 'atk')) return;
    const d = b.x - a.x, min = .66, ad = Math.abs(d); if (ad < min) { const s = d === 0 ? (a.dir || 1) : Math.sign(d), p = (min - ad) / 2; a.x = clamp(a.x - s * p, -WALL, WALL); b.x = clamp(b.x + s * p, -WALL, WALL); const r = min - Math.abs(b.x - a.x); if (r > .001) { if (Math.abs(a.x) >= WALL) b.x += s * r; else a.x -= s * r; } }
  }
  spawn(f, s) {
    const o = f.o, e = { kb: 3, w: .5, ...s, id: ++this.eid, k: s.spawn, own: f.i, t: 0, dir: f.dir, elem: f.c.elem, special: 1, super: f.m.super || 0, stun: s.stun || 28, bstun: 18, gd: f.m.super ? 10 : 18, hit: 'M', hits: 0, x: f.x, y: s.y || 0, nh: 0 };
    if (s.spawn === 'proj') { e.x = f.x + f.dir * .85; e.vx = f.dir * s.v; e.vy = s.vy || 0; e.y = s.y + f.y; }
    else if (s.spawn === 'zone') { let x = f.x + f.dir * s.dx; if (s.track) { const d = (o.x - f.x) * f.dir; x = f.x + f.dir * clamp(d, .6, 3.6); } e.x = clamp(x, -WALL - .4, WALL + .4); }
    else if (s.spawn === 'strike') { e.k = 'zone'; e.x = clamp(o.x + o.vx * .1, -WALL, WALL); e.h = 3; e.kb = .4; }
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
        case 'bolt': { const d = (o.x - f.x) * e.dir; if (!e.nh && e.t < 6 && d > 0 && d < e.len && o.y < 1.5 && !(o.st === 'crouch')) { if (this.hurt(o, f, { ...H, x: o.x - e.dir * .2, y: 1.3 })) e.nh = 1; e.end = Math.abs(o.x - f.x); } if (e.t > e.life) e.dead = 1; break; }
        case 'beam': { e.x = f.x; const d = (o.x - f.x) * e.dir; if (f.st !== 'atk') { e.dead = 1; break; } if (e.t % e.every === 1 && e.t < e.life - 3 && d > -.2 && d < 1.2 + e.t * .5) { const last = e.t + e.every >= e.life - 3; if (o.st === 'fly' && o.y < 1.8) { o.vy = Math.max(o.vy, 1.4); } this.hurt(o, f, { ...H, x: o.x - e.dir * .2, y: o.y + 1.1, launch: last ? 5 : 0, kd: last ? 1 : 0, kb: last ? 6 : 1.2, stun: 24, stop: last ? 9 : 1 }); } if (e.t > e.life) e.dead = 1; break; }
        case 'quake': { e.x += e.vx * DT; if (!e.nh && Math.abs(o.x - e.x) < .45 && o.y < .35) { if (this.hurt(o, f, { ...H, y: .4, hit: 'L' })) e.nh = 1; } if (e.t > e.life || Math.abs(e.x) > WALL + 1) e.dead = 1; break; }
        case 'wave': { e.x += e.vx * DT; if (!e.nh && Math.abs(o.x - e.x) < .6 && o.y < 2.2) { if (this.hurt(o, f, { ...H, launch: 5.4, kb: 7.5 })) e.nh = 1; } if (e.nh && o.st === 'fly' && Math.abs(o.x - e.x) < 1) { o.vx = e.vx * .9; } if (e.t > e.life || Math.abs(e.x) > WALL + 2.4) e.dead = 1; break; }
        case 'blizzard': { if (e.t === 14 && !e.nh) { if (this.hurt(o, f, { ...H, dmg: 8, freeze: 60, gd: 30, x: o.x, launch: 0 })) e.nh = 1; } if (e.t === 52) { e.sx = o.x; this.emit('erupt', { ent: { ...e, kind: 'icespikes', x: o.x, w: .7, big: 1, life: 44 } }); if (o.y < 2) this.hurt(o, f, { ...H, dmg: 22, launch: 6.4, kb: 2, zone: 1, cx: f.x, gd: 40, x: o.x }); } if (e.t > e.life) e.dead = 1; break; }
        case 'hurricane': { e.x += clamp(o.x - e.x, -.03, .03); const n = Math.abs(o.x - e.x) < .95; if (e.t % e.every === 1 && e.t < e.life - 4 && n && o.y < 3) { const last = e.t + e.every >= e.life - 4; const h = this.hurt(o, f, { ...H, x: o.x, y: o.y + 1, launch: last ? 6.5 : 3.2, kb: last ? 6 : .2, zone: 1, stop: 1 }); if (h && !last) o.juggle = 1; } if (o.st === 'fly' && n && this.phase === 'fight') { o.vx = (e.x - o.x) * 5; if (o.y < 1.3) o.vy = Math.max(o.vy, 1.9); } if (e.t > e.life) e.dead = 1; break; }
        case 'fx': if (e.t > e.life || f.st !== 'atk') e.dead = 1; break;
      }
      if (e.dead) this.emit('gone', { ent: e });
    }
    this.ents = this.ents.filter(e => !e.dead);
  }
}

// ---- Adversário controlado pelo aparelho (treino)
export class Bot {
  constructor(i, level = 1) { this.i = i; this.lv = level; this.inp = emptyInput(); this.wait = 20; this.plan = null; this.s = 7 + i * 13; }
  r() { this.s = (this.s * 48271) % 2147483647; return this.s / 2147483647; }
  think(sim) {
    const f = sim.f[this.i], o = f.o, inp = emptyInput(), d = Math.abs(o.x - f.x), to = Math.sign(o.x - f.x) || 1, L = this.lv;
    if (this.wait > 0) { this.wait--; }
    const inc = sim.ents.find(e => e.own !== this.i && e.k === 'proj' && (e.x - f.x) * -Math.sign(e.vx) > 0 && Math.abs(e.x - f.x) < 1.6), threat = (o.st === 'atk' && d < 1.7 && o.t < 16) || inc || sim.ents.some(e => e.own !== this.i && e.super && e.k !== 'fx');
    if (threat && !this.dec) this.dec = this.r() < [.22, .5, .82][L] ? 'B' : 'n'; if (!threat) this.dec = null;
    if (this.dec === 'B') { inp.B = true; return this.inp = inp; }
    if (this.wait <= 0) {
      const q = this.r(); this.wait = [30, 15, 7][L] + Math.floor(this.r() * [34, 20, 10][L]); this.mv = 0; this.y = 0; this.btn = null; this.fw = 0;
      if (f.fury >= 100 && d < 2.6 && this.r() < .5) this.btn = 'X';
      else if (d < 1.25) { if (q < .5) { this.btn = 'P'; this.rep = 3; } else if (q < .72) { this.btn = 'K'; this.rep = 2; } else if (q < .84) { this.y = -1; this.btn = this.r() < .5 ? 'K' : 'P'; } else if (q < .93) this.mv = -to; else { this.btn = 'S'; this.y = -1; } }
      else if (d < 2.4) { if (q < .5) this.mv = to; else if (q < .62) { this.fw = to; this.btn = 'K'; } else if (q < .8 && f.en >= 30) { this.btn = 'S'; this.fw = this.r() < .6 ? to : 0; } else if (q < .9) { this.y = 1; this.mv = to; } else this.mv = -to * .6; }
      else { if (q < .3 && f.en >= 30) this.btn = 'S'; else this.mv = to; }
      this.at = 0;
    }
    this.at = (this.at || 0) + 1; inp.x = this.fw || this.mv || 0; inp.y = this.at < 12 ? this.y || 0 : 0;
    if (this.btn && this.at > 2) { if (this.at < 6) inp[this.btn] = true; else if (this.rep > 1 && f.hitConn && this.at > 11) { this.at = 2; this.rep--; this.wait += 8; } else if (this.at > 14) this.btn = null; }
    if (this.y > 0 && f.st === 'jump' && f.vy < 1 && d < 1.6) inp.K = true;
    return this.inp = inp;
  }
}
