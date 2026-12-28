// Apresentação 3D: arena fotográfica, luz, lutadores animados, câmera de transmissão.
import * as THREE from '../lib/three.module.min.js';
import { createModel, loadTex, evict } from './model.js';
import { Rig, pose, mixPose, blankPose } from './rig.js';
import { STANCE, POSES, ANIM, REACT, DOWN, FLY, GETUP, KOS, WIN, sample, length } from './moves.js';
import { VFX, Trail, ELEM } from './vfx.js';
import { ARENAS } from './arenas.js';
const { clamp, lerp, damp } = THREE.MathUtils, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

class Spring { constructor(k = 190, d = 13) { this.x = 0; this.v = 0; this.k = k; this.d = d; } hit(v) { this.v += v; } up(dt) { const n = 2, h = dt / n; for (let i = 0; i < n; i++) { this.v += (-this.k * this.x - this.d * this.v) * h; this.x += this.v * h; } return this.x; } }

class Fighter {
  constructor(view, model, def, i) {
    this.view = view; this.m = model; this.def = def; this.i = i; this.rig = new Rig(model); this.base = STANCE[def.stance]; this.tuck = POSES.TUCK; this.p = blankPose(); this.q = blankPose(); this.r = blankPose();
    this.sp = {}; for (const k of ['sx', 'sy', 'sz', 'hx', 'hy', 'hz', 'py']) this.sp[k] = new Spring(k[0] === 'h' ? 240 : 170, k[0] === 'h' ? 13 : 14);
    this.add = {}; this.tr = -1; this.bt = 1; this.bd = 8; this.phase = 0; this.clock = Math.random() * 9; this.blink = 2; this.yaw = (i ? -1 : 1) * Math.PI / 2; this.face = [0, 0, 0, 0]; this.fxA = 0; this.glow = 0; this.head = V(); this.hands = V(); this.limbs = {}; this.sweat = .12; this.x = 0; this.y = 0; this.desl = 0; this.dir = i ? -1 : 1;
    view.scene.add(model.root); const hx = ELEM[def.elem].hex; this.trail = new Trail(view.scene, hx); this.trail2 = new Trail(view.scene, hx);
  }
  reset() { this.tr = -1; this.bt = 1; this.trail.clear(); this.trail2.clear(); this.fxA = this.glow = 0; for (const s of Object.values(this.sp)) s.x = s.v = 0; this.rig.snap = null; }
  impulse(o) { for (const k in o) this.sp[k].hit(o[k]); }
  bone(n, out) { return out.setFromMatrixPosition(this.m.byName[n].matrixWorld); }
  // f: estado simulado; a: fração entre ticks; dt: tempo visual
  update(f, sim, a, dt, real) {
    const { rig, base, p } = this, B = this.m.root, go = sim.stop > 0 || (sim.sfr > 0 && sim.sfrF !== f) ? 0 : 1, t = f.t + a * go; this.clock += dt;
    if (f.tr !== this.tr) { if (this.tr >= 0) { rig.capture(); this.bt = 0; } this.bd = { atk: f.m && f.m.air ? 4 : 5, hit: 3, bhit: 3, fly: 4, frozen: 1, throw: 4, held: 4, block: 5, down: 5, getup: 7, dash: 5, jump: 5, win: 16, kneel: 5 }[f.st] || 9; this.tr = f.tr; }
    this.bt = Math.min(1, this.bt + dt * 60 / this.bd);
    this.desl *= Math.exp(-16 * dt); const ix = this.desl + f.x + f.vx / 60 * a * go * (sim.phase === 'end' ? 0 : 1), iy = Math.max(0, f.y + (f.y > 0 ? f.vy / 60 * a * go : 0)); this.x = ix; this.y = iy; this.dir = f.dir;
    const tgt = f.dir * Math.PI / 2, sgn = f.st === 'win' || (sim.phase === 'intro' && sim.round === 1) ? .72 : 1; this.yaw = damp(this.yaw, tgt * sgn, 22, dt); B.rotation.y = this.yaw; B.position.set(ix, iy, 0);
    const mir = f.dir < 0; let limb = null, frozen = false;
    switch (f.st) {
      case 'crouch': this.breathe(mixPose(this.q, POSES.CROUCH, POSES.CROUCH, 0), .6); break;
      case 'block': case 'bhit': mixPose(this.q, f.low ? POSES.CBLOCK : POSES.BLOCK, f.low ? POSES.CBLOCK : POSES.BLOCK, 0); this.breathe(this.q, .5); break;
      case 'jump': { const k = clamp(.5 + f.vy / 9, 0, 1); mixPose(this.q, pose(base, { fas: 1, fbs: 1, fa: [.11, -.78, .20], fb: [-.13, -.80, -.12], ta: 30, tb: 40 }), this.tuck, Math.sin(k * Math.PI)); break; }
      case 'dash': { const fw = f.dd === f.dir; mixPose(this.q, base, pose(base, fw ? { rx: 20, sx: 16, py: .84, fa: [.1, .10, .42], fb: [-.13, 0, -.42], tb: 50, ta: -10 } : { rx: -12, sx: 10, py: .88, fa: [.1, .07, .30], fb: [-.13, .03, -.40], ta: -8, tb: 30 }), Math.sin(clamp(t / 17, 0, 1) * Math.PI)); break; }
      case 'atk': { const K = ANIM[f.m.anim]; sample(K, t * length(K) / f.m.dur, f.m.air ? this.tuck : base, this.q); if (f.m.anim === 'heli' && t > 9 && t < 34) this.q.py += .06; if (f.m.anim === 'charge' && t > 12) this.gait(this.q, dt, 5.5); limb = f.m.limb; this.reach(f, t, limb); break; }
      case 'hit': { const K = REACT[f.react] || REACT.hitH, L = length(K); sample(K, t < 4 ? t : 4 + (t - 4) / Math.max(1, f.stunMax - 4) * (L - 4), base, this.q); break; }
      case 'throw': sample(ANIM.throwIt, t, base, this.q); break; case 'held': sample(REACT.held, t, base, this.q); break;
      case 'stun': { const u = t % 140; sample(REACT.stun, t < 90 ? t : 20 + Math.abs(((t - 90) % 140) - 70), base, this.q); if (f.stunMax - t < 14) mixPose(this.q, this.q, base, 1 - (f.stunMax - t) / 14); break; }
      case 'frozen': frozen = f.t > 3; if (!frozen) mixPose(this.q, base, base, 0); break;
      case 'fly': { const k = clamp(.5 - f.vy / 8, 0, 1); mixPose(this.q, pose(FLY, { rx: -28 }), pose(FLY, { rx: -84, py: .55, sx: 8 }), k); if (iy < .5 && f.vy < 0) mixPose(this.q, this.q, DOWN, 1 - iy / .5); break; }
      case 'down': mixPose(this.q, DOWN, DOWN, 0); if (f.hp > 0 || f.t < 30) this.q.sx += Math.sin(this.clock * 4) * 1.4; break;
      case 'getup': sample(GETUP, t, base, this.q); break;
      case 'kneel': sample(KOS.knees, t * .8, base, this.q); break;
      case 'win': { const K = WIN[this.def.win]; sample(K, t, base, this.q); this.breathe(this.q, 1); break; }
      default: { mixPose(this.q, base, base, 0); const v = Math.abs(f.vx), S = this.def.stance; if (S === 'fantasma') { const u = this.clock; this.lean = damp(this.lean || 0, f.moving ? f.vx * f.dir : 0, 6, dt); this.q.py += Math.sin(u * 1.6) * .018; this.q.rx += this.lean * 5; this.q.hx -= this.lean * 3; this.q.fa = [.06, .07 + Math.sin(u * 1.6) * .012, .02 - this.lean * .10]; this.q.fb = [-.05, .10 + Math.sin(u * 1.6 + .5) * .012, -.10 - this.lean * .12]; this.idle(this.q); } else if (f.moving && v > .25) this.gait(this.q, dt * Math.sign(f.vx * f.dir), v); else this.idle(this.q); this.breathe(this.q, 1); }
    }
    if (!frozen) {
      for (const k in this.sp) this.add[k] = this.sp[k].up(Math.min(dt, .033)); if (['down', 'fly', 'kneel'].includes(f.st)) for (const k in this.add) this.add[k] *= .3;
      if (['morto', 'fantasma', 'saco'].includes(this.def.stance) && !['down', 'fly', 'kneel'].includes(f.st) && dt > 0) this.tique(this.q, dt); if (this.def.win === 'risada' && f.st === 'win' && t > 26) { const u = Math.sin(this.clock * 21); this.q.sx += u * 3; this.q.hx += u * 4; this.q.ha = [this.q.ha[0], this.q.ha[1] + u * .015, this.q.ha[2]]; }
      this.f0 = f.st; rig.solve(this.q, mir, this.add, this.bt); if (dt > 0) this.capa(dt);
    }
    B.updateMatrixWorld(true);
    this.bone('head', this.head); this.head.y += .09; const w1 = this.bone('finger2-1.L', V()), w2 = this.bone('finger2-1.R', V()); this.hands.copy(w1).add(w2).multiplyScalar(.5); this.w1 = w1; this.w2 = w2;
    // rosto
    const act = f.st === 'atk', hard = act && (f.m.heavy > 1 || f.m.special) && t > 6, hurt = ['hit', 'fly', 'stun', 'frozen'].includes(f.st) || f.hp <= 0; this.blink -= dt; if (this.blink < -.13) this.blink = 1.5 + Math.random() * 4;
    const goal = [f.hp <= 0 && f.t > 20 ? 1 : this.blink < 0 && !hurt ? Math.sin(-this.blink / .13 * Math.PI) : 0, hard ? .95 : act && t > 3 && t < 16 ? .35 : act && f.m.scream && t > 12 && t < f.m.dur - 10 ? 1 : f.st === 'win' && (this.def.win === 'rugido' && t > 26 && t < 80 || this.def.win === 'risada' && t > 20 || ['susto', 'morto'].includes(this.def.win) && t > (this.def.win === 'susto' ? 68 : 56)) ? 1 : 0, hurt && f.hp > 0 ? .9 : f.hp <= 0 && f.t <= 20 ? .9 : 0, hurt || f.st === 'win' ? 0 : .6];
    for (let i = 0; i < 4; i++) { this.face[i] = i ? damp(this.face[i], goal[i], 18, dt) : goal[0]; this.m.face(i, this.face[i]); }
    // brilho das tatuagens, gelo, fogo, eletricidade
    const sup = f.fury >= 100 ? .45 + .3 * Math.sin(this.clock * 5) : 0, cast = act && f.m.special ? clamp(t / 12, 0, 1) * clamp((f.m.dur - t) / 14, 0, 1) * 1.7 : 0; this.glow = damp(this.glow, Math.max(sup, cast), 14, dt); this.m.glow(this.glow);
    const fx = this.m.fx, T = this.view.vfx; let ta = cast > .1 ? .04 + (f.m.super ? .10 : 0) : 0, col = ELEM[this.def.elem].hex; if (f.st === 'frozen') { ta = .82; col = 0x9fdcff; } else if (f.hitElem && f.t < 14 && f.st !== 'idle') { ta = (['podre', 'alma', 'praga'].includes(f.hitElem) ? .14 : .32) * (1 - f.t / 14); col = ELEM[f.hitElem].hex; }
    this.fxA = damp(this.fxA, ta, f.st === 'frozen' ? 30 : 12, dt); fx.amount.value = this.fxA; if (ta > .02) fx.color.value.set(col); this.sweat = damp(this.sweat, .10 + .75 * (1 - f.hp / f.max), .5, dt); fx.sweat.value = this.sweat;
    if (dt > 0 && real) {
      if (f.burn > 0 && Math.random() < .45) { const b = ['spine02', 'upperarm02.L', 'upperarm02.R', 'upperleg02.L', 'spine01', 'lowerarm01.R'][Math.random() * 6 | 0], q = this.bone(b, V()), oe = this.view.f[1 - this.i].def.elem; if (oe === 'podre') T.bile(q.x, q.y, 1, { v: .8 }); else if (oe === 'praga') T.flies(q.x, q.y, 7, .16); else if (oe === 'inferno') T.hell(q.x, q.y, 1, .24, 1.3, .05); else T.fire(q.x, q.y, 1, .22, 1.3, .05); }
      // presença: um sinal sutil do elemento acompanha o lutador o tempo todo
      if (dt > 0 && T.q > .4 && Math.random() < dt * 5 && f.st !== 'down') { const e = this.def.elem, h = Math.random() < .5 ? w1 : w2, s = this.bone('spine01', V()), x = s.x + Math.random() * .4 - .2, y = s.y + Math.random() * .3 - .1;
        switch (e) { case 'fogo': case 'inferno': T.embers(x, y, 1, .8); break; case 'gelo': T.nor.emit({ x: h.x, y: h.y, z: h.z, vy: -.18, life: .9, s: .10, s1: .32, sp: 2, c: [.75, .88, 1], a: .16, fi: .2 }); break; case 'raio': T.sparks(h.x, h.y, 1, [1.3, 1.1, .4], 1.2); break; case 'terra': T.chips(x, y, 1, [.22, .17, .12], .4); break; case 'sombra': T.nor.emit({ x, y: y - .3, z: -.12, vy: .25, life: 1, s: .16, s1: .5, sp: 2, c: [.10, .03, .16], a: .28, fi: .3 }); break; case 'praga': T.flies(x, y + .35, 2, .3); break; case 'alma': T.nor.emit({ x, y: .25 + Math.random() * .3, z: -.05, vy: .12, life: 1.3, s: .25, s1: .7, sp: 2, c: [.6, .75, .85], a: .13, fi: .3 }); break; case 'podre': T.nor.emit({ x, y, z: -.05, vy: .2, life: 1.1, s: .15, s1: .5, sp: 2, c: [.24, .34, .08], a: .16, fi: .3 }); break; default: { const c = ELEM[e].a; T.add.emit({ x, y, z: .1, vy: .35, vx: Math.random() * .3 - .15, life: 1, s: .035, sp: 0, c, a: .7, fi: .2 }); } } }
      if (f.slowT > 0 && Math.random() < .2) T.smoke(this.x, .3, 1, { s: .25, c: [.85, .95, 1], a: .25, up: .2 });
      if (cast > .4 && t < 30) { const e = this.def.elem, h = Math.random() < .5 ? w1 : w2; if (Math.random() < (e === 'fogo' || e === 'inferno' ? 1 : .55)) switch (e) { case 'fogo': T.fire(h.x, h.y, 2, .15, .9, .025); break; case 'raio': T.arc(h.clone(), h.clone().add(V(Math.random() * .5 - .25, Math.random() * .5 - .25, .05)), 0xffe680, .07, .05, .010); break; case 'gelo': T.smoke(h.x, h.y, 1, { s: .16, c: [.85, .95, 1], a: .3, up: -.2 }); break; case 'sombra': T.shadow(h.x, h.y, 1); break; case 'agua': T.water(h.x, h.y, 2, { v: 1 }); break; case 'terra': T.chips(this.x, .05, 1, undefined, 1.4); break; case 'vento': T.wind(h.x, h.y, 1); break; case 'podre': T.bile(h.x, h.y, 1, { v: .6 }); break; case 'alma': T.ghost(h.x, h.y, 1); break; case 'inferno': T.hell(h.x, h.y, 2, .11, .8, .02); break; case 'praga': T.flies(h.x, h.y, 6, .16); break; default: T.glowBurst(h.x, h.y, 1, ELEM.chi); T.add.emit({ x: h.x, y: h.y, z: .06, life: .1, s: .42, sp: 0, c: [1, .6, .18], a: .35 }); } const L = T.lights[2]; L.l.color.set(ELEM[e].hex); L.l.position.set(h.x, h.y, .5); L.k = Math.max(L.k, 1.8 * (e === 'terra' ? .2 : 1)); L.d = 8; }
    }
    // rastros
    const on = act && limb && f.m.act && t > f.m.act[0] - 6 && t < f.m.act[1] + 3, s = mir ? ['R', 'L'] : ['L', 'R'], n = on ? (limb[0] === 'h' ? 'finger3-1.' : 'toe.') + (limb[1] === 'a' ? s[0] : s[1]) : null; if (n) this.ln = n;
    const sp = f.m && f.m.special, hv = f.m && f.m.heavy; if (dt > 0) this.trail.push(this.bone(this.ln || 'head', V()), !!on, limb && limb[0] === 'f' ? .13 : .09, sp ? .4 : hv ? .26 : .14, sp ? ELEM[this.def.elem].hex : 0xffffff);
    this.trail2.m.visible = false;
  }
  tique(p, dt) { // assombrações: a cabeça estala de lado de vez em quando
    this.tw = (this.tw === undefined ? 1.5 : this.tw) - dt; if (this.tw < 0) { this.tw = this.tw < -.02 && Math.random() < .55 ? .09 + Math.random() * .12 : 1.2 + Math.random() * 2.8; this.th = this.tw > .5 ? [0, 0, 0] : [Math.random() * 26 - 13, Math.random() * 34 - 17, Math.random() * 30 - 15]; }
    const h = this.th || [0, 0, 0], o = this.to || (this.to = [0, 0, 0]); for (let i = 0; i < 3; i++) o[i] = damp(o[i], h[i], 34, dt); p.hx += o[0]; p.hy += o[1]; p.hz += o[2];
  }
  capa(dt) { // capa: quatro ossos encadeados que seguem o movimento com atraso
    const B = this.m.byName; if (!B.cape1) return; const st = this.f0, C = this.cp || (this.cp = [0, 0, 0, 0].map(() => ({ x: .1, vx: 0, z: 0, vz: 0 }))), vx = clamp((this.x - (this.px === undefined ? this.x : this.px)) / Math.max(dt, .001), -8, 8) * this.dir, vy = clamp((this.y - (this.py || 0)) / Math.max(dt, .001), -6, 6); this.px = this.x; this.py = this.y;
    const ch = this.rig.w.spine01, up = this._u || (this._u = V()); up.set(0, 1, 0).applyQuaternion(ch); const incl = Math.atan2(up.z, up.y), chao = ['down', 'fly', 'getup', 'kneel'].includes(st), h = Math.min(dt, .033);
    for (let i = 0; i < 4; i++) { const c = C[i], alvo = chao ? .02 : clamp((i ? .03 : incl * .92 + .10) + (vx * .085 - vy * .05) * (i ? .55 : 1) + Math.sin(this.clock * 2.1 - i * .9) * .025, i ? -.12 : .0, i ? .55 : 1.25), k = 70 - i * 9; c.vx += (k * (alvo - c.x) - 9 * c.vx) * h; c.x += c.vx * h; const az = Math.sin(this.clock * 1.4 - i) * .02; c.vz += (60 * (az - c.z) - 8 * c.vz) * h; c.z += c.vz * h; B['cape' + (i + 1)].rotation.set(c.x, 0, c.z); }
  }
  breathe(p, k) { const c = this.clock * 2.3, s = Math.sin(c) * k; p.sx += s * 1.3; p.py += s * .004; p.ha = [p.ha[0], p.ha[1] + s * .007, p.ha[2]]; p.hb = [p.hb[0], p.hb[1] + s * .008, p.hb[2]]; }
  idle(p) {
    const c = this.clock;
    if (this.def.stance === 'capoeira') { const u = c * 2.7, s = Math.sin(u), q = Math.cos(u); p.px += s * .10; p.pz += q * .05; p.py += -.03 + .03 * Math.cos(u * 2); p.ry += s * 24; p.sz += s * 6; p.fa = [p.fa[0] + Math.max(0, s) * .10, Math.max(0, q) * .03, p.fa[2] - Math.max(0, s) * .12]; p.fb = [p.fb[0] - Math.max(0, -s) * .10, Math.max(0, -q) * .03, p.fb[2] + .08 * s]; p.ha = [p.ha[0], p.ha[1] + s * .10, p.ha[2] - s * .06]; p.hb = [p.hb[0], p.hb[1] - s * .08, p.hb[2] + s * .10]; }
    else if (this.def.style === 'Boxe' || this.def.style === 'Kickboxing') { const u = c * 6.4, b = Math.abs(Math.sin(u / 2)); p.py += b * .022 - .008; p.tb += b * 6; p.ta += b * 7; p.px += Math.sin(u / 2) * .02; p.sz += Math.sin(u / 2) * 2; }
    else { const u = c * 1.7; p.px += Math.sin(u) * .018; p.pz += Math.cos(u * .8) * .014; p.sy += Math.sin(u) * 2.4; p.ha = [p.ha[0] + Math.sin(u) * .012, p.ha[1] + Math.cos(u * 1.2) * .014, p.ha[2]]; }
  }
  gait(p, sdt, v) { // passos com o pé de apoio travado no chão
    const D = .62 + v * .10; this.phase = (this.phase + sdt * v / D + 10) % 1; const step = u => { u = (u + 1) % 1; return u < .5 ? [D / 4 - u * D, 0] : [-D / 4 + (u - .5) * D, Math.sin((u - .5) * 2 * Math.PI) * .065]; }, a = step(this.phase), b = step(this.phase + .5), k = this.rig.k;
    p.fa = [p.fa[0], p.fa[1] + a[1], p.fa[2] + a[0] / k]; p.fb = [p.fb[0], p.fb[1] + b[1], p.fb[2] + b[0] / k]; p.py += Math.abs(Math.sin(this.phase * 2 * Math.PI)) * .014 - .008; p.sy += Math.sin(this.phase * 2 * Math.PI) * 4;
  }
  reach(f, t, limb) { // ajusta punho/pé para tocar de verdade o adversário
    const o = this.view.f[1 - this.i], m = f.m; if (!limb || !m.act || !o) return; const [a, b] = m.act, w = clamp((t - a + 4) / 4, 0, 1) * clamp((b + 5 - t) / 5, 0, 1); if (w <= 0) return;
    const d = (o.x - this.x) * f.dir; if (d < .3 || d > m.r + .35) return; const { rig, q } = this, k = rig.k, of = f.o; let y = m.hit === 'H' ? o.head.y - .02 : m.hit === 'M' ? o.y + 1.12 * o.rig.k : .30, back = m.hit === 'H' ? .13 : .17;
    if (of.st === 'down') return; if (m.anim === 'upper') y = o.head.y - .10; y -= this.y; const key = limb, cur = q[key];
    if (limb[0] === 'h') { const kA = rig.sh / 1.44, z = (d - back - .06) / rig.armK - q.pz * k / rig.armK, yy = y / kA - (q.py - .9) * k / kA; if (Math.abs(yy - cur[1]) < .6 && z - cur[2] < .4 && z > .05) { const c2 = cur[2]; q[key] = [lerp(cur[0], 0 - q.px, w * .7), lerp(cur[1], yy, w * .85), lerp(c2, z, w * .85)]; if (z < c2) { q.pz -= (c2 - z) * .25 * w; if (m.anim === 'palm2' || m.anim === 'smash') q.hb = [q.hb[0], lerp(q.hb[1], yy - .06, w * .85), Math.min(q.hb[2], lerp(q.hb[2], z, w * .85))]; } } }
    else if (m.anim !== 'sweep' && !m.hitsAt) { const z = (d - back) / k, yy = (y - .10) / k; if (Math.abs(yy - cur[1]) < .6 && z - cur[2] < .4 && z > .2) { q[key] = [cur[0], lerp(cur[1], yy, w * .8), lerp(cur[2], z, w * .8)]; if (z < cur[2]) q.pz -= (cur[2] - z) * .45 * w; } }
  }
  dispose() { this.m.dispose(); this.trail.m.removeFromParent(); this.trail2.m.removeFromParent(); }
}

function domeGeo(A) { // fotografia 360° projetada: parede distante + chão real em y = 0
  const nx = 150, ny = 140, pos = [], uv = [], id = [], o = V(0, A.h, A.z), d = V(), az = A.az * Math.PI / 180, e0 = A.el[0] * Math.PI / 180, e1 = A.el[1] * Math.PI / 180;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx * 1.44 - .22, v = j / ny * 1.36 - .1, /* sobra espelhada além das bordas */ a = (u - .5) * az, e = e0 + (e1 - e0) * v; d.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); let r = A.R; if (d.y < 0) r = Math.min(r, A.h / -d.y); pos.push(o.x + d.x * r, o.y + d.y * r - .002, o.z + d.z * r); uv.push(u, v); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; id.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); return g;
}

// Cor de cinema direto no tom do material (sem passe extra): contraste em S, sombras frias, luzes quentes, saturação contida
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
  vec3 c = ACESFilmicToneMapping( color ); float l = dot( c, vec3( .2126, .7152, .0722 ) );
  c = mix( vec3( l ), c, .93 ); c *= mix( vec3( .93, 1.0, 1.07 ), vec3( 1.04, 1.0, .95 ), smoothstep( .01, .35, l ) ); return clamp( c * ( .90 + .16 * smoothstep( .02, .45, l ) ), 0., 1. ); }`);
export class View {
  constructor(canvas, opt = {}) {
    this.opt = opt; this.canvas = canvas; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.keep || location.search === '?foto' }); r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.autoClear = false;
    const s = this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(30, 1, .1, 200); this.f = []; this.pm = new THREE.PMREMGenerator(r);
    this.key = new THREE.DirectionalLight(0xffffff, 2); this.key.castShadow = true; Object.assign(this.key.shadow.camera, { left: -5.6, right: 5.6, top: 3.4, bottom: -2.4, near: .5, far: 16 }); this.key.shadow.bias = -.0005; this.key.shadow.normalBias = .018; this.key.shadow.radius = 3; this.rim = new THREE.DirectionalLight(0xffffff, 1.5); this.fill = new THREE.HemisphereLight(0xffffff, 0x555555, .3); s.add(this.key, this.key.target, this.rim, this.fill);
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), new THREE.ShadowMaterial({ opacity: .5 })); this.shadow.rotation.x = -Math.PI / 2; this.shadow.position.set(0, .004, 0); this.shadow.receiveShadow = true; this.shadow.renderOrder = 1; s.add(this.shadow);
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.45, 'rgba(255,255,255,.42)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); this.soft = new THREE.CanvasTexture(c);
    const blob = (col, add) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.soft, color: col, transparent: true, depthWrite: false, opacity: .5, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.y = .006; m.renderOrder = 2; s.add(m); return m; };
    this.ao = Array.from({ length: 6 }, () => blob(0x000000)); this.pool = [0, 1, 2].map(() => blob(0xffffff, true)); this.vfx = new VFX(s, opt.q || 1); this.cp = V(0, 1.4, 7); this.ct = V(0, 1, 0); this.shake = 0; this.zoomK = 0; this.copy = null; this.two = false; this.setQuality(opt.q === undefined ? 1 : opt.q);
  }
  setQuality(q) { this.q = q; this.vfx.q = q >= 1 ? 1 : .55; const z = q >= 1 ? 2048 : 1024; if (this.key.shadow.mapSize.x !== z) { this.key.shadow.mapSize.set(z, z); if (this.key.shadow.map) { this.key.shadow.map.dispose(); this.key.shadow.map = null; } } this.pr = Math.min(devicePixelRatio || 1, q >= 1 ? 2 : 1.25); this.scale = 1; if (this.w) this.resize(this.w, this.h); }
  resize(w, h, two = this.two) { this.w = w; this.h = h; this.two = two; this.r.setPixelRatio(this.pr * this.scale); this.r.setSize(w, h, false); if (this.copy) { this.copy.tex.dispose(); this.copy = null; } }
  async setArena(id) {
    const A = ARENAS.find(a => a.id === id); if (this.arena === A) return; const [tx, en] = await Promise.all([loadTex(`assets/arenas/${id}.webp`), loadTex(`assets/arenas/${id}_env.webp`)]); tx.wrapS = tx.wrapT = THREE.MirroredRepeatWrapping; tx.needsUpdate = true; en.mapping = THREE.EquirectangularReflectionMapping; tx.anisotropy = 8;
    if (this.dome) { this.dome.removeFromParent(); this.dome.geometry.dispose(); this.dome.material.dispose(); } if (this.env) this.env.dispose();
    this.dome = new THREE.Mesh(domeGeo(A), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false, side: THREE.DoubleSide })); this.dome.material.color.setScalar(A.dim || 1); this.dome.renderOrder = -5; this.scene.add(this.dome);
    en.flipY = true; en.needsUpdate = true; this.env = this.pm.fromEquirectangular(en); this.scene.environment = this.env.texture; this.scene.environmentIntensity = A.env; this.scene.environmentRotation.set(0, 0, 0);
    this.key.color.set(A.key[0]); this.key.intensity = A.key[1]; this.key.position.set(...A.key[2]); this.rim.color.set(A.rim[0]); this.rim.intensity = A.rim[1]; this.rim.position.set(...A.rim[2]); this.fill.intensity = A.fill || .3; this.shadow.material.opacity = A.sh || .5; this.r.toneMappingExposure = A.exp || 1; this.arena = A; this.amb = 0;
  }
  async setFighters(a, b) { this.f.forEach(f => f.dispose()); this.f = []; evict([a.id, b.id]); const ms = await Promise.all([a, b].map(d => createModel(d.id, d.glow || d.color))); if (a === b) for (const k in ms[1].mats) if (/cloth|shell/.test(k)) ms[1].mats[k].color.setRGB(.42, .62, 1.25); this.vfx.clear(); this.f = ms.map((m, i) => new Fighter(this, m, [a, b][i], i)); }
  handle(ev, sim) { // eventos da simulação
    const X = this.vfx, F = this.f;
    for (const e of ev) switch (e.e) {
      case 'round': F.forEach(f => f.reset()); X.clear(); break;
      case 'hit': { const o = F[e.i], s = e.dir * sim.f[e.i].dir < 0 ? 1 : -1, k = 1 + e.p * .7, hi = e.y - sim.f[e.i].y > 1.3; sim.f[e.i].hitElem = e.elem; o.impulse(hi ? { hx: -210 * k * s, hy: (Math.random() - .5) * 260 * k, hz: (Math.random() - .5) * 160, sx: -90 * k * s, sy: (Math.random() - .5) * 160 * k } : { sx: 130 * k, sy: (Math.random() - .5) * 120, py: -.5 * k, hx: 120 * k }); const q = e.zone ? { x: o.x, y: o.y + 1 } : hi ? { x: o.head.x - e.dir * .12, y: o.head.y } : e; X.impact(q.x, q.y, e.p, e.elem, e.dir, false); this.shake = Math.max(this.shake, [.012, .035, .07][e.p]); break; }
      case 'block': F[e.i].impulse({ sx: -60 - e.p * 40, py: -.3 }); X.impact(F[e.i].x + F[e.i].dir * .34, clamp(e.y, .5, 1.45), e.p, e.elem, 1, true); this.shake = Math.max(this.shake, .008 + e.p * .012); break;
      case 'parry': case 'counter': X.ring(e.x, 1.35, [1.6, 1.7, 2], 2, .35); X.impact(e.x, 1.35, 1, e.e === 'counter' ? 'chi' : null, 1, true); break;
      case 'gbreak': X.ring(e.x, 1.2, [2, .7, .4], 2.4, .4); X.sparks(e.x, 1.2, 26, [1.8, .9, .5], 7); this.shake = .06; break;
      case 'freeze': X.shards(F[e.i].x, 1, 16); X.smoke(F[e.i].x, .8, 7, { s: .5, c: [.85, .95, 1], a: .35 }); break;
      case 'thaw': X.shards(F[e.i].x, 1, 26, 4); break;
      case 'land': X.dust(e.x, e.hard ? 12 : 5, this.arena.dust, e.hard ? 1.2 : .7); if (e.hard) this.shake = Math.max(this.shake, .035); break;
      case 'dash': X.dust(F[e.i].x, 5, this.arena.dust, .8); break; case 'jump': X.dust(F[e.i].x, 4, this.arena.dust, .6); break;
      case 'wall': X.sparks(e.x, e.y, 10, [1, .9, .8], 4); this.shake = Math.max(this.shake, .05); break;
      case 'blink': if (F[e.i].def.elem === 'alma') { for (const y of [.5, 1, 1.5]) X.ghost(e.x, y, 11); X.shards(e.x, 1.1, 9, 2.4); } else { X.shadow(e.x, 1, 18); X.shadow(e.x, .5, 10); X.shadow(e.x, 1.5, 8); } if (e.out) F[e.i].yaw = sim.f[e.i].dir * Math.PI / 2; break;
      case 'spawn': X.spawn(e.ent); break; case 'erupt': X.erupt(e.ent); this.shake = Math.max(this.shake, .03 + (e.ent.super ? .03 : 0)); break; case 'burst': X.burst(e.ent); break; case 'gone': X.gone(e.ent); break;
      case 'heal': if (e.drain) { const o = F[1 - e.i], me = F[e.i], c = ELEM[me.def.elem].a; for (let i = 0; i < 9; i++) { const k = .45; X.add.emit({ x: o.x + Math.random() * .3 - .15, y: o.y + .8 + Math.random() * .6, z: .15, vx: (me.x - o.x) / k + Math.random() - .5, vy: Math.random() * .8 - .2, life: k, s: .09, s1: .04, sp: 0, c: [c[0] * 1.4, c[1] * 1.1, c[2]], a: .9 }); } break; } for (let i = 0; i < 20; i++) X.add.emit({ x: F[e.i].x + Math.random() * .8 - .4, y: Math.random() * 1.2, z: Math.random() * .4, vy: .6 + Math.random(), life: 1, s: .07, sp: 0, c: [.5, 1.7, 1.2] }); break;
      case 'clash': X.ring(e.x, e.y, [1.5, 1.5, 1.6], 2.6, .4); this.shake = .05; break; case 'super': this.zoomK = 1; break; case 'superGo': this.shake = .05; if (['alma', 'podre', 'inferno', 'praga', 'sombra'].includes(F[e.i].def.elem)) { X.gloom = 1.7; } break; case 'ko': this.shake = .11; break;
    }
  }
  camera(sim, dt, mode) {
    const c = this.cam, A = this.arena, asp = c.aspect, tq = Math.tan(c.fov * Math.PI / 360), th = tq * asp, tv = tq * (this.useH || 1), [a, b] = this.f; let p = V(), t = V(), sp = 6;
    if (mode === 'title' || !sim) { const u = performance.now() / 1000; p.set(Math.sin(u * .13) * .5, 1.18, Math.max(1.75 / th, 1.30 / tv) + .5); t.set(0, 1.12, 0); sp = 2; }
    else {
      const mx = (a.x + b.x) / 2, sep = Math.abs(a.x - b.x), w = Math.max(3.3, sep + 1.75), top = Math.max(a.y, b.y), D = Math.max(w / 2 / th, (1.14 + top * .42) / tv); t.set(mx * .92, .98 + top * .34, 0); p.set(mx * .80, 1.18 + top * .2, D + .35);
      const foc = (f, d, y = .06, side = .3) => { t.set(f.head.x, f.head.y - y, f.head.z); p.set(f.head.x + f.dir * side, f.head.y + .02, d); };
      if (sim.phase === 'intro' && sim.round === 1) { const q = sim.pt; if (q < 150) { const f = q < 75 ? a : b, u = (q % 75) / 75; foc(f, Math.max(.62 / th, .52 / tv) + .3 + u * .25, .22, .55 - u * .4); t.x += f.dir * .1; if (q === 0 || q === 75 || this.cut !== (q < 75)) { this.cut = q < 75; this.cp.copy(p); this.ct.copy(t); } sp = 9; } else sp = 7; }
      else if (sim.sfr > 0) { const f = this.f[sim.sfrF.i]; foc(f, Math.max(.95 / th, .82 / tv), .32, .55); sp = 14; }
      else if (sim.phase === 'ko' && sim.winner >= 0 && sim.pt > 66 || sim.phase === 'end') { const f = this.f[sim.winner >= 0 ? sim.winner : 0]; foc(f, Math.max(1.05 / th, .98 / tv), .50, .35); sp = 2.6; }
    }
    p.z = Math.min(p.z, A.z + 3.2); this.cp.lerp(p, 1 - Math.exp(-sp * dt)); this.ct.lerp(t, 1 - Math.exp(-sp * 1.15 * dt)); this.shake *= Math.exp(-9 * dt); const s = this.shake, n = performance.now() / 1000; c.position.copy(this.cp); c.position.x += Math.sin(n * 71) * s; c.position.y += Math.sin(n * 93 + 1) * s; c.lookAt(this.ct.x + Math.sin(n * 83) * s * .5, this.ct.y + Math.sin(n * 67) * s * .6, this.ct.z); c.rotateZ(Math.sin(n * 59) * s * .12);
  }
  hands = i => this.f[i].hands;
  frame(sim, a, dt, rdt, mode) {
    if (!this.arena || !this.w || (sim && this.f.length < 2)) return; const { r, cam } = this;
    if (sim) for (const f of this.f) f.update(sim.f[f.i], sim, a, dt, true); const portrait = this.two, vh = portrait ? Math.floor(this.h / 2) : this.h; cam.aspect = this.w / vh; { const I = this.inset || { t: 0, b: 0 }; this.useH = (vh - I.t - I.b) / vh; cam.setViewOffset(this.w, vh, 0, (I.b - I.t) / 2, this.w, vh); }
    this.vfx.update(dt, this.hands, vh * this.pr * this.scale); this.camera(sim, rdt, mode);
    this.f.forEach((f, i) => { const y = f.y, B = f.m.byName; const pl = f.bone('root', V()), L = f.bone('foot.L', V()), R = f.bone('foot.R', V()), set = (m, q, s, o, h) => { m.position.x = q.x; m.position.z = q.z + .03; const k = clamp(1 - h, 0, 1); m.scale.setScalar(s * (1 + h)); m.material.opacity = o * k * k; }; set(this.ao[i * 3], pl, 1.15, .42, y * .6 + Math.max(0, pl.y - 1) * .3); set(this.ao[i * 3 + 1], L, .50, .55, (L.y - .07) * 2.2); set(this.ao[i * 3 + 2], R, .50, .55, (R.y - .07) * 2.2); });
    this.vfx.lights.forEach((L, i) => { const m = this.pool[i]; m.visible = L.k > .1; m.position.x = L.l.position.x; m.position.z = .1; m.material.color.copy(L.l.color); m.material.opacity = Math.min(.55, L.k * .06); m.scale.setScalar(4.2); });
    const dk = sim && sim.sfr > 0 ? .30 : this.vfx.gloom > 0 ? .42 : 1; if (dt > 0) this.vfx.gloom = Math.max(0, this.vfx.gloom - dt); if (dt > 0 && this.arena.fog && Math.random() < dt * 9 * this.vfx.q) this.vfx.nor.emit({ x: Math.random() * 9 - 4.5, y: .10 + Math.random() * .12, z: Math.random() * 2.6 - 1.5, vx: .22 + Math.random() * .25, life: 4 + Math.random() * 2, s: 1.1, s1: 2.4, sp: 2, c: this.arena.fog.map(v => v * .55), a: .13, fi: .35, vr: Math.random() * .2 - .1 }); this.dark = damp(this.dark === undefined ? 1 : this.dark, dk, 12, rdt); this.dome.material.color.setScalar((this.arena.dim || 1) * this.dark * (1 + this.vfx.flash * .6)); this.scene.environmentIntensity = this.arena.env * (.45 + .55 * this.dark);
    r.setRenderTarget(null); r.setClearColor(0x0a0708, 1);
    if (!portrait) { r.setScissorTest(false); r.setViewport(0, 0, this.w, this.h); r.clear(); r.render(this.scene, cam); }
    else { // mesma imagem para os dois lados da mesa: metade de cima girada 180°
      r.setScissorTest(false); r.setViewport(0, 0, this.w, this.h); r.clear(); r.setScissorTest(true); r.setScissor(0, 0, this.w, vh); r.setViewport(0, 0, this.w, vh); r.render(this.scene, cam);
      const px = this.pr * this.scale, W = Math.floor(this.w * px), H = Math.floor(vh * px); if (!this.copy) { const tex = new THREE.FramebufferTexture(W, H); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: tex } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){u=1.-uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t; varying vec2 u; void main(){gl_FragColor=vec4(texture2D(t,u).rgb,1.);}' })); q.frustumCulled = false; const s = new THREE.Scene(); s.add(q); this.copy = { tex, s, c: new THREE.Camera() }; }
      r.copyFramebufferToTexture(this.copy.tex); r.setScissor(0, vh, this.w, this.h - vh); r.setViewport(0, vh, this.w, this.h - vh); r.render(this.copy.s, this.copy.c); r.setScissorTest(false);
    }
  }
}
