// Degraus de qualidade, do mais leve ao mais completo. Cortam primeiro o que quase não se vê; a nitidez é a última a cair.
// pr: limite de pixels por ponto; esc: resolução interna (o acabamento amplia com nitidez); am: suavização; refl: reflexo; som: mapa de sombra; fio: fios de cabelo; fx: partículas
export const NIVEIS = [
  { q: 0, pr: 1.5, esc: 1, am: 0, refl: 0, som: 1024, fio: 0, fx: .55 },
  { q: 1, pr: 2, esc: .66, am: 2, refl: 0, som: 1024, fio: 0, fx: .7 },
  { q: 1, pr: 2, esc: .78, am: 2, refl: 0, som: 1024, fio: 0, fx: .85 },
  { q: 1, pr: 2, esc: .90, am: 4, refl: 0, som: 1536, fio: 1, fx: 1 },
  { q: 1, pr: 2, esc: 1, am: 4, refl: 1, som: 2048, fio: 1, fx: 1 },
  { q: 1, pr: 2.6, esc: 1, am: 4, refl: 1, som: 2048, fio: 1, fx: 1 },
];
// Apresentação 3D: arena fotográfica, luz, lutadores animados, câmera de transmissão.
import * as THREE from '../lib/three.module.min.js';
import { createModel, loadTex, evict } from './model.js';
import { Rig, pose, mixPose, blankPose } from './rig.js';
import { STANCE, POSES, ANIM, REACT, DOWN, FLY, GETUP, KOS, WIN, sample, length } from './moves.js';
import { VFX, Trail, ELEM } from './vfx.js';
import { ARENAS } from './arenas.js';
import { Post } from './post.js';
import { RaioX } from './raiox.js';
import { Corpo } from './fisica.js';
const smooth = (x, a, b) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const { clamp, lerp, damp } = THREE.MathUtils, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

class Spring { constructor(k = 190, d = 13) { this.x = 0; this.v = 0; this.k = k; this.d = d; } hit(v) { this.v += v; } up(dt) { const n = 2, h = dt / n; for (let i = 0; i < n; i++) { this.v += (-this.k * this.x - this.d * this.v) * h; this.x += this.v * h; } return this.x; } }

class Fighter {
  constructor(view, model, def, i) {
    this.view = view; this.m = model; this.def = def; this.i = i; this.rig = new Rig(model); this.corpo = new Corpo(model); this.bal = V(); this.balV = V(); this.giro = [0, 0]; this.base = STANCE[def.stance]; this.tuck = POSES.TUCK; this.p = blankPose(); this.q = blankPose(); this.r = blankPose();
    this.sp = {}; for (const k of ['sx', 'sy', 'sz', 'hx', 'hy', 'hz', 'py']) this.sp[k] = new Spring(k[0] === 'h' ? 240 : 170, k[0] === 'h' ? 13 : 14);
    this.add = {}; this.tr = -1; this.bt = 1; this.bd = 8; this.phase = 0; this.clock = Math.random() * 9; this.blink = 2; this.yaw = (i ? -1 : 1) * Math.PI / 2; this.face = [0, 0, 0, 0]; this.fxA = 0; this.glow = 0; this.head = V(); this.hands = V(); this.limbs = {}; this.sweat = .12; this.x = 0; this.y = 0; this.desl = 0; this.dir = i ? -1 : 1;
    view.scene.add(model.root); const hx = ELEM[def.elem].hex; this.trail = new Trail(view.scene, hx); this.trail2 = new Trail(view.scene, hx);
  }
  limpaFx() { const x = this.m.fx; x.x.value = x.dis.value = x.some.value = 0; this.morte = null; this.desl = 0; this.m.root.visible = true; this.m.vulto.castShadow = true; if (this.rx) this.rx.mostra(0, 0, 0, 0, 0); }
  reset() { this.limpaFx(); this.tr = -1; this.bt = 1; this.trail.clear(); this.trail2.clear(); this.fxA = this.glow = 0; for (const s of Object.values(this.sp)) s.x = s.v = 0; this.rig.snap = null; this.corpo.zera(); this.bal.set(0, 0, 0); this.balV.set(0, 0, 0); this.vx0 = 0; }
  impulse(o) { for (const k in o) this.sp[k].hit(o[k]); }
  bone(n, out) { return out.setFromMatrixPosition(this.m.byName[n].matrixWorld); }
  // f: estado simulado; a: fração entre ticks; dt: tempo visual
  update(f, sim, a, dt, real) {
    const { rig, base, p } = this, B = this.m.root, go = sim.stop > 0 || sim.xr > 0 || (sim.sfr > 0 && sim.sfrF !== f) ? 0 : 1, t = f.t + a * go; this.clock += dt;
    if (f.tr !== this.tr) { if (this.tr >= 0) { rig.capture(); this.bt = 0; } if (f.st === 'fly' && f.y < .1) this.giro = [Math.random() * 44 - 22, Math.random() * 26 - 13]; this.bd = { atk: f.m && f.m.air ? 4 : 5, hit: 3, bhit: 3, fly: 4, frozen: 1, throw: 4, held: 4, block: 5, down: 5, getup: 7, dash: 5, jump: 5, win: 16, kneel: 5 }[f.st] || 9; this.tr = f.tr; }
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
      case 'x': break; case 'frozen': frozen = f.t > 3; if (!frozen) mixPose(this.q, base, base, 0); break;
      case 'fly': { const k = f.bounced ? 1 : clamp(.5 - f.vy / 8, 0, 1); mixPose(this.q, pose(FLY, { rx: -28 }), pose(FLY, { rx: -84, py: .55, sx: 8 }), k); if (iy < .5 && (f.vy < 0 || f.bounced)) mixPose(this.q, this.q, DOWN, 1 - iy / .5); { const u = clamp(iy / .9, 0, 1); this.q.ry += this.giro[0] * u; this.q.rz += this.giro[1] * u; } break; }
      case 'down': mixPose(this.q, DOWN, DOWN, 0); if (f.hp > 0 || f.t < 30) this.q.sx += Math.sin(this.clock * 4) * 1.4; break;
      case 'getup': sample(GETUP, t, base, this.q); break;
      case 'kneel': sample(KOS.knees, t * .8, base, this.q); break;
      case 'win': { const K = WIN[this.def.win]; sample(K, t, base, this.q); this.breathe(this.q, 1); break; }
      default: { mixPose(this.q, base, base, 0); const v = Math.abs(f.vx), S = this.def.stance; if (S === 'fantasma') { const u = this.clock; this.lean = damp(this.lean || 0, f.moving ? f.vx * f.dir : 0, 6, dt); this.q.py += Math.sin(u * 1.6) * .018; this.q.rx += this.lean * 5; this.q.hx -= this.lean * 3; this.q.fa = [.06, .07 + Math.sin(u * 1.6) * .012, .02 - this.lean * .10]; this.q.fb = [-.05, .10 + Math.sin(u * 1.6 + .5) * .012, -.10 - this.lean * .12]; this.idle(this.q); } else if (f.moving && v > .25) this.gait(this.q, dt * Math.sign(f.vx * f.dir), v); else this.idle(this.q); this.breathe(this.q, 1); }
    }
    if (!frozen) {
      for (const k in this.sp) this.add[k] = this.sp[k].up(Math.min(dt, .033)); if (['down', 'fly', 'kneel'].includes(f.st)) for (const k in this.add) this.add[k] *= .3;
      if (['morto', 'fantasma', 'saco'].includes(this.def.stance) && !['down', 'fly', 'kneel', 'held', 'throw'].includes(f.st) && dt > 0) this.tique(this.q, dt); if (this.def.win === 'risada' && f.st === 'win' && t > 26) { const u = Math.sin(this.clock * 21); this.q.sx += u * 3; this.q.hx += u * 4; this.q.ha = [this.q.ha[0], this.q.ha[1] + u * .015, this.q.ha[2]]; }
      this.f0 = f.st; rig.solve(this.q, mir, this.add, this.bt); if (dt > 0) this.capa(dt);
    }
    B.updateMatrixWorld(true); if (!frozen) { this.inercia(f, dt, go); const [bo, pe] = this.solto(f, t); this.corpo.passo(dt, bo, pe, B, go); this.saiote(dt); this.cabelo(dt); }
    this.bone('head', this.head); this.head.y += .09; const w1 = this.bone('finger2-1.L', V()), w2 = this.bone('finger2-1.R', V()); this.hands.copy(w1).add(w2).multiplyScalar(.5); this.w1 = w1; this.w2 = w2;
    this.extra(f, sim, dt);
    // rosto
    const act = f.st === 'atk', hard = act && (f.m.heavy > 1 || f.m.special) && t > 6, hurt = ['hit', 'fly', 'stun', 'frozen'].includes(f.st) || f.hp <= 0; this.blink -= dt; if (this.blink < -.13) this.blink = 1.5 + Math.random() * 4;
    const goal = [f.hp <= 0 && f.t > 20 ? 1 : this.blink < 0 && !hurt ? Math.sin(-this.blink / .13 * Math.PI) : 0, hard ? .95 : act && t > 3 && t < 16 ? .35 : act && f.m.scream && t > 12 && t < f.m.dur - 10 ? 1 : f.st === 'win' && (this.def.win === 'rugido' && t > 26 && t < 80 || this.def.win === 'risada' && t > 20 || ['susto', 'morto'].includes(this.def.win) && t > (this.def.win === 'susto' ? 68 : 56)) ? 1 : 0, hurt && f.hp > 0 ? .9 : f.hp <= 0 && f.t <= 20 ? .9 : 0, hurt || f.st === 'win' ? 0 : .6];
    for (let i = 0; i < 4; i++) { this.face[i] = i ? damp(this.face[i], goal[i], 18, dt) : goal[0]; this.m.face(i, this.face[i]); }
    // brilho das tatuagens, gelo, fogo, eletricidade
    const sup = f.fury >= 100 ? .45 + .3 * Math.sin(this.clock * 5) : 0, cast = act && f.m.special ? clamp(t / 12, 0, 1) * clamp((f.m.dur - t) / 14, 0, 1) * 1.7 : 0; this.glow = damp(this.glow, Math.max(sup, cast), 14, dt); this.m.glow(this.glow);
    const fx = this.m.fx, T = this.view.vfx; let ta = cast > .1 ? .04 + (f.m.super ? .10 : 0) : f.bPedra > 0 ? .34 : 0, col = ELEM[this.def.elem].hex; if (f.st === 'frozen') { ta = .82; col = 0x9fdcff; } else if (f.hitElem && f.t < 14 && f.st !== 'idle') { ta = (['podre', 'alma', 'praga'].includes(f.hitElem) ? .14 : .32) * (1 - f.t / 14); col = ELEM[f.hitElem].hex; }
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
  extra(f, sim, dt) { // raio-X, invisibilidade, bolha, golpe final e aura dos poderes temporários
    const X = this.m.fx, T = this.view.vfx, xr = sim.xr > 0 && this.view.xi === this.i; X.x.value = damp(X.x.value, xr ? 1 : 0, 22, dt || .016); if (X.x.value < .01) X.x.value = 0;
    if (xr || this.rx && this.rx.on) { if (!this.rx) this.rx = new RaioX(this.m); const p = this.view.xp; if (xr) { this.bone(this.view.xalto ? 'head' : 'spine02', p); if (this.view.xalto) p.y += .04; } const k = clamp((62 - sim.xr) / 62, 0, 1); this.rx.mostra(X.x.value, p.x, p.y, p.z, xr ? smooth(k, .12, .3) * (.75 + .25 * Math.sin(this.clock * 40)) : 0); }
    const some = f.bSumir > 0 ? (f.st === 'hit' || f.st === 'atk' ? .55 : .9) : 0; X.some.value = damp(X.some.value, some, 9, dt); if (X.some.value < .02) X.some.value = 0; if (some) X.color.value.set(ELEM[this.def.elem].hex);
    if (this.morte && dt > 0) { const m = this.morte, e = m.elem; m.t += dt; const k = m.t; X.borda.value.set(ELEM[e].hex); if (e === 'gelo') { if (k > .75 && !m.fim) { m.fim = 1; this.m.root.visible = false; for (const y of [.3, .8, 1.3, 1.65]) T.shards(this.x, y, 16, 5); T.smoke(this.x, .9, 14, { s: .9, c: [.85, .95, 1], a: .4 }); T.light(this.x, 1, 0x9fdcff, 30, 6); T.ring(this.x, 1, [1.2, 1.8, 2.4], 3.4, .5); this.view.shake = .1; } X.amount.value = 1; X.color.value.set(0x9fdcff); this.fxA = 1; }
      else { X.dis.value = clamp((k - .35) / 1.5, 0, 1); if (X.dis.value > .4) this.m.vulto.castShadow = false; if (k < 2.1 && k > .2) for (let i = 0; i < 3; i++) { const b = this.bone(['head', 'spine01', 'spine03', 'upperarm02.L', 'upperarm02.R', 'upperleg02.L', 'upperleg02.R', 'lowerleg01.L'][Math.random() * 8 | 0], V()), c = ELEM[e]; T.add.emit({ x: b.x + Math.random() * .2 - .1, y: b.y + Math.random() * .2 - .1, z: .1, vx: Math.random() * 1.2 - .6, vy: .5 + Math.random() * 1.6, g: -.6, drag: .8, life: .7 + Math.random() * .8, s: .05, s1: .015, sp: 0, c: c.a, c1: c.b, a: 1 }); if (Math.random() < .4) switch (e) { case 'fogo': T.fire(b.x, b.y, 2, .3, 1.8, .1); break; case 'inferno': T.hell(b.x, b.y, 2, .34, 1.8, .1); break; case 'sombra': T.shadow(b.x, b.y, 2); break; case 'raio': T.arc(b, b.clone().add(V(Math.random() - .5, Math.random() - .5, .1)), 0xffe680, .09, .08, .014); break; case 'agua': T.water(b.x, b.y, 5, { v: 2 }); break; case 'terra': T.chips(b.x, b.y, 3, undefined, 2); break; case 'vento': T.wind(b.x, b.y, 2); break; case 'podre': T.bile(b.x, b.y, 3, { v: 1.6 }); break; case 'alma': T.ghost(b.x, b.y, 2); break; case 'praga': T.flies(b.x, b.y, 14, .3); break; } } } }
    if (dt > 0 && f.bFogo > 0) for (const h of [this.w1, this.w2]) if (h) { T.fire(h.x, h.y, 1, .17, .8, .02); if (Math.random() < .15) T.embers(h.x, h.y, 1, 1); }
    if (dt > 0 && f.bRaio > 0 && Math.random() < .3) { const b = this.bone(['spine01', 'upperarm02.L', 'upperarm02.R', 'upperleg02.L', 'lowerleg01.R'][Math.random() * 5 | 0], V()); T.arc(b, b.clone().add(V(Math.random() * .5 - .25, Math.random() * .6 - .3, .1)), 0xffe680, .06, .06, .010); }
    if (dt > 0 && f.bRaio > 0 && Math.abs(f.vx) > 1.5) T.add.emit({ x: this.x, y: .5 + Math.random() * 1.1, z: -.1, life: .22, s: .5, s1: .1, sp: 0, c: [1.4, 1.1, .3], a: .3 });
    if (dt > 0 && f.inverte > 0 && Math.random() < .3) { const a = this.clock * 5 + Math.random() * .6; T.add.emit({ x: this.head.x + Math.cos(a) * .24, y: this.head.y + .16 + Math.random() * .05, z: this.head.z + Math.sin(a) * .24, life: .5, s: .10, s1: .03, sp: 0, c: [.8, 1.1, 1.4], a: .9 }); }
    const bol = f.bolha && f.st === 'stun', pd = f.bPedra > 0; if (bol && !this.bm) { this.bm = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshPhysicalMaterial({ color: 0x9ff2ff, roughness: .03, metalness: 0, transparent: true, opacity: .26, envMapIntensity: 2.4, emissive: 0x0c5a66, emissiveIntensity: .5, depthWrite: false })); this.bm.renderOrder = 6; this.view.scene.add(this.bm); } if (this.bm) { this.bk = damp(this.bk || 0, bol ? 1 : 0, 12, dt); this.bm.visible = this.bk > .03; const u = this.clock * 3; this.bm.scale.set(.82 * this.bk * (1 + Math.sin(u) * .03), 1.06 * this.bk * (1 + Math.cos(u * 1.2) * .03), .82 * this.bk); this.bm.position.set(this.x, 1.0, 0); }
    if (pd) { this.fxPedra = 1; X.color.value.set(0xc8874a); }
  }
  solto(f, t) { // quanto os membros obedecem à física em vez da animação: [braços, pernas]
    switch (f.st) {
      case 'fly': return [.92, .80]; case 'down': { const k = f.hp > 0 ? clamp((t - 22) / 10, 0, 1) : 0; return [.95 - k * .6, .90 - k * .6]; }
      case 'held': return [.5, .5]; case 'hit': { const k = clamp(1 - t / Math.max(12, f.stunMax * .8), 0, 1); return [.66 * k, 0]; } case 'bhit': return [.22, 0]; case 'stun': return [this.def.stance === 'fantasma' ? .2 : .42, 0]; case 'kneel': return [t > 12 ? .8 : .5, t > 46 ? .5 : 0]; default: return [0, 0];
    }
  }
  inercia(f, dt, go) { // freadas, batidas e aterrissagens empurram o tronco e a cabeça
    if (dt <= 0 || !go) return; const v = f.vx * f.dir, d = clamp(v - (this.vx0 || 0), -9, 9); this.vx0 = v; const ar = f.y > 0; if (Math.abs(d) > .35 && f.st !== 'atk') { this.sp.sx.hit(-d * 9); this.sp.hx.hit(-d * 13); }
    if (this.ar && !ar && f.st !== 'down') { const q = clamp(-(this.vy0 || 0) / 8, .2, 1.2); this.sp.py.hit(-1.7 * q); this.sp.sx.hit(110 * q); this.sp.hx.hit(90 * q); } this.ar = ar; this.vy0 = f.vy;
    if (!ar && ['hit', 'bhit', 'down'].includes(f.st) && Math.abs(f.vx) > 1.3 && Math.random() < dt * 40) this.view.vfx.dust(this.x - Math.sign(f.vx) * .1, 1, this.view.arena.dust, .45); // pés e corpo arrastando
  }
  cabelo(dt) { // cabelo solto: pende com a gravidade e atrasa em relação à cabeça
    const o = this.m.fx.bal.value, h = Math.min(dt, .033); if (h <= 0) return; const H = this.m.byName.head, p = this._h || (this._h = V()), q = this._hq || (this._hq = new THREE.Quaternion()), a = this._ha || (this._ha = V()); p.setFromMatrixPosition(H.matrixWorld); H.getWorldQuaternion(q).invert();
    if (!this.hp) { this.hp = p.clone(); this.hv = V(); } a.copy(p).sub(this.hp).divideScalar(dt).clampLength(0, 9); this.hp.copy(p); this.hv.lerp(a, 1 - Math.exp(-30 * dt)); // arrasto do ar contrário ao movimento
    a.set(-this.hv.x * .055, -1 - this.hv.y * .05, -this.hv.z * .055 + Math.sin(this.clock * 1.7) * .012).applyQuaternion(q); a.y += 1; a.multiplyScalar(.30); a.set(clamp(a.x, -.15, .15), clamp(a.y, -.02, .16), clamp(a.z, -.10, .20));
    const b = this.bal, v = this.balV; for (let i = 0; i < 2; i++) { v.addScaledVector(a, 120 * h / 2).addScaledVector(b, -120 * h / 2).multiplyScalar(Math.exp(-7 * h / 2)); b.addScaledVector(v, h / 2); } b.clampLength(0, .24); o.copy(b);
  }
  tique(p, dt) { // assombrações: a cabeça estala de lado de vez em quando
    this.tw = (this.tw === undefined ? 1.5 : this.tw) - dt; if (this.tw < 0) { this.tw = this.tw < -.02 && Math.random() < .55 ? .09 + Math.random() * .12 : 1.2 + Math.random() * 2.8; this.th = this.tw > .5 ? [0, 0, 0] : [Math.random() * 26 - 13, Math.random() * 34 - 17, Math.random() * 30 - 15]; }
    const h = this.th || [0, 0, 0], o = this.to || (this.to = [0, 0, 0]); for (let i = 0; i < 3; i++) o[i] = damp(o[i], h[i], 34, dt); p.hx += o[0]; p.hy += o[1]; p.hz += o[2];
  }
  saiote(dt) { // faixas do cinto: pêndulo duplo com gravidade, vento do movimento, coxas e chão
    const B = this.m.byName; if (!B.tabF1 && !B.tabT1) return; const q = this._q || (this._q = new THREE.Quaternion()), v = this._t || (this._t = V()), o = this._o || (this._o = V()), T = this.tb || (this.tb = { F: [0, 0, 0, 0], T: [0, 0, 0, 0] }), n = 2, h = Math.min(dt, .033) / n;
    B.root.getWorldQuaternion(q).invert(); const osso = (x, y, s) => { v.setFromMatrixPosition(B[y + s].matrixWorld).sub(o.setFromMatrixPosition(B[x + s].matrixWorld)).applyQuaternion(q); return Math.atan2(v.z, Math.max(.02, -v.y)); }, a = osso('upperleg01.', 'lowerleg01.', 'L'), b = osso('upperleg01.', 'lowerleg01.', 'R'), can = Math.max(osso('lowerleg01.', 'foot.', 'L') - a, osso('lowerleg01.', 'foot.', 'R') - b);
    const vx = dt > 0 ? clamp((this.x - (this.tx0 === undefined ? this.x : this.tx0)) / dt, -9, 9) : 0, vy = dt > 0 ? clamp((this.y - (this.ty0 === undefined ? this.y : this.ty0)) / dt, -9, 9) : 0; this.tx0 = this.x; this.ty0 = this.y; const baixo = o.setFromMatrixPosition(B.root.matrixWorld).y < .5;
    v.set(-vx * .16, -1 - vy * .17, 0).applyQuaternion(q); const f = Math.min(2, Math.hypot(v.y, v.z)), g = Math.atan2(v.z, -v.y) + Math.sin(this.clock * 2.4) * .03, puxa = d => Math.sin(clamp(d, -1.57, 1.57)) * f;
    for (const [k, s] of [['F', 1], ['T', -1]]) { const c = T[k], B1 = B['tab' + k + '1'], B2 = B['tab' + k + '2']; if (!B1) continue; const mx = s > 0 ? Math.max(a, b) : Math.min(a, b), lim = mx * .62 + (a + b - mx) * .28, m2 = s > 0 ? clamp(can, -1.3, -.05) : baixo ? -.12 : -.9, M2 = s > 0 ? .7 : baixo ? .12 : .9, fora = s > 0 ? 1.9 : baixo ? -.06 : -1.8;
      for (let i = 0; i < n && h > 0; i++) { c[1] += (95 * puxa(g - c[0]) - 8.5 * c[1]) * h; c[0] += c[1] * h; if (s > 0 ? c[0] < lim : c[0] > lim) { c[0] = lim; c[1] = 0; } if (s > 0 ? c[0] > fora : c[0] < fora) { c[0] = fora; c[1] = 0; } c[3] += (120 * puxa(g - c[0] - c[2]) - 9 * c[3] - 30 * c[2]) * h; c[2] = clamp(c[2] + c[3] * h, m2, M2); if (c[2] === m2 || c[2] === M2) c[3] = 0; }
      B1.rotation.x = -c[0]; B2.rotation.x = -c[2]; B1.updateMatrixWorld(true); }
  }
  capa(dt) { // capa: quatro ossos encadeados que seguem o movimento com atraso
    const B = this.m.byName; if (!B.cape1) return; const st = this.f0, C = this.cp || (this.cp = [0, 0, 0, 0].map(() => ({ x: .1, vx: 0, z: 0, vz: 0 }))), vx = clamp((this.x - (this.px === undefined ? this.x : this.px)) / Math.max(dt, .001), -8, 8) * this.dir, vy = clamp((this.y - (this.py || 0)) / Math.max(dt, .001), -6, 6); this.px = this.x; this.py = this.y;
    const ch = this.rig.w.spine01, up = this._u || (this._u = V()); up.set(0, 1, 0).applyQuaternion(ch); const incl = Math.atan2(up.z, up.y), chao = ['down', 'fly', 'getup', 'kneel'].includes(st), h = Math.min(dt, .033);
    for (let i = 0; i < 4; i++) { const c = C[i], cai = Math.max(0, incl), alvo = chao ? .02 : clamp((i ? .03 - cai * [0, .14, .30, .30][i] : .17 - incl * (incl > 0 ? .12 : .9)) + (vx * .085 - vy * .05) * (i ? .55 : 1) + Math.sin(this.clock * 2.1 - i * .9) * .025, i ? -.12 - cai * .3 : .04, i ? .55 : 1.25), k = 70 - i * 9; c.vx += (k * (alvo - c.x) - 9 * c.vx) * h; c.x += c.vx * h; const az = Math.sin(this.clock * 1.4 - i) * .02; c.vz += (60 * (az - c.z) - 8 * c.vz) * h; c.z += c.vz * h; B['cape' + (i + 1)].rotation.set(c.x, 0, c.z); }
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
  dispose() { this.rx?.dispose(); if (this.bm) { this.bm.removeFromParent(); this.bm.geometry.dispose(); this.bm.material.dispose(); } this.m.dispose(); this.trail.m.removeFromParent(); this.trail2.m.removeFromParent(); }
}

function domeGeo(A) { // fotografia 360° projetada: parede distante + chão real em y = 0
  const nx = 112, ny = 104, pos = [], uv = [], id = [], o = V(0, A.h, A.z), d = V(), az = A.az * Math.PI / 180, e0 = A.el[0] * Math.PI / 180, e1 = A.el[1] * Math.PI / 180;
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
    this.key = new THREE.DirectionalLight(0xffffff, 2); this.key.castShadow = true; Object.assign(this.key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: .5, far: 16 }); this.key.shadow.bias = -.0004; this.key.shadow.normalBias = .012; this.key.shadow.radius = 3; this.rim = new THREE.DirectionalLight(0xffffff, 1.5); this.fill = new THREE.HemisphereLight(0xffffff, 0x555555, .3); s.add(this.key, this.key.target, this.rim, this.fill); for (const l of [this.key, this.rim, this.fill]) l.layers.enable(1);
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), new THREE.ShadowMaterial({ opacity: .5 })); this.shadow.rotation.x = -Math.PI / 2; this.shadow.position.set(0, .004, 0); this.shadow.receiveShadow = true; this.shadow.renderOrder = 1; s.add(this.shadow);
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.45, 'rgba(255,255,255,.42)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); this.soft = new THREE.CanvasTexture(c);
    const blob = (col, add) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.soft, color: col, transparent: true, depthWrite: false, opacity: .5, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.y = .006; m.renderOrder = 2; s.add(m); return m; };
    this.ao = Array.from({ length: 6 }, () => blob(0x000000)); this.pool = [0, 1, 2].map(() => blob(0xffffff, true)); this.vfx = new VFX(s, opt.q || 1); this.vfx.lights.forEach(q => q.l.layers.enable(1)); this.post = new Post(r); this.xi = -1; this.xp = V(); this.vc = new THREE.PerspectiveCamera(); this.vc.layers.set(1); this.vc.matrixAutoUpdate = true; { this.tmx = new THREE.Matrix4(); this.agua = new THREE.Mesh(new THREE.PlaneGeometry(18, 7).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: null }, m: { value: this.tmx }, k: { value: .4 }, rug: { value: .5 } }, vertexShader: 'uniform mat4 m; varying vec4 q; varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; q=m*p; gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: `uniform sampler2D t; uniform float k,rug; varying vec4 q; varying vec3 w; float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);} float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} void main(){ vec2 u=q.xy/q.w; float a=n(w.xz*vec2(1.3,2.1)),b=n(w.xz*vec2(16.,34.)); u.x+=(b-.5)*.010*rug; vec4 c=vec4(0.); for(int i=0;i<6;i++){ float s=(float(i)-1.)*.0075*rug*(.4+b); c+=texture2D(t,u+vec2(0.,s)); } c/=6.; float po=mix(.62,1.,smoothstep(.35,.7,a)); gl_FragColor=vec4(c.rgb/max(c.a,.001),min(1.,c.a)*k*po); }` })); this.agua.position.set(0, .0035, .4); this.agua.renderOrder = .5; this.agua.visible = false; s.add(this.agua); } this.cp = V(0, 1.4, 7); this.ct = V(0, 1, 0); this.shake = 0; this.zoomK = 0; this.copy = null; this.two = false; this.setQuality(opt.q === undefined ? 4 : opt.q);
  }
  setQuality(n) { // n: degrau em NIVEIS
    n = clamp(n | 0, 0, NIVEIS.length - 1); if (!this.post.ok) n = 0; const N = this.niv = NIVEIS[n]; this.nivel = n; this.q = N.q; this.vfx.q = N.fx; const z = N.som;
    if (this.key.shadow.mapSize.x !== z) { this.key.shadow.mapSize.set(z, z); if (this.key.shadow.map) { this.key.shadow.map.dispose(); this.key.shadow.map = null; } } this.pr = Math.min(devicePixelRatio || 1, N.pr); this.scale = N.esc; if (this.w) this.resize(this.w, this.h); }
  detalhe(n) { // 0 = completo (câmera de perto), 1 = luta, 2 = mínimo (reflexo)
    for (const f of this.f) for (const m of f.m.malhas) { const g = m.geometry, F = g.userData.faixas; g.setDrawRange(...(n === 1 && g.userData.raro && !this.niv.fio ? [0, g.userData.raro[1]] : F[n])); } }
  sombra(sim) { // o mapa de sombra acompanha os dois lutadores bem de perto: sombra nítida gastando pouco
    const K = this.key, c = K.shadow.camera, L = this._L || (this._L = [V(), V(), V(), V()]), [d, r, u, m] = L, [a, b] = this.f; let s = 1.6, x = 0, y = 1; if (a) { x = (a.x + b.x) / 2; y = 1 + Math.max(a.y, b.y) * .45; s = Math.ceil((Math.abs(a.x - b.x) / 2 + 1.55 + Math.max(a.y, b.y) * .4) / .6) * .6; }
    d.set(...this.arena.key[2]).normalize(); r.crossVectors(m.set(0, 1, 0), d).normalize(); u.crossVectors(d, r); m.set(x, y, 0); const t = 2 * s / K.shadow.mapSize.x, p = m.dot(r), q = m.dot(u); m.addScaledVector(r, Math.round(p / t) * t - p).addScaledVector(u, Math.round(q / t) * t - q);
    K.target.position.copy(m); K.position.copy(m).addScaledVector(d, 8); if (c.right !== s) { c.left = c.bottom = -s; c.right = c.top = s; c.updateProjectionMatrix(); } }
  espelha() { // reflexo dos lutadores no chão molhado: segunda câmera por baixo do piso
    const c = this.cam, v = this.vc, r = this.r, w = Math.max(2, this.pxW * .4 | 0), h = Math.max(2, this.pxH * .4 | 0); if (!this.rf || this.rf.width !== w || this.rf.height !== h) { this.rf?.dispose(); this.rf = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }); this.agua.material.uniforms.t.value = this.rf.texture; }
    c.updateMatrixWorld(); const d = V(0, 0, -1).applyQuaternion(c.quaternion), up = V(0, 1, 0).applyQuaternion(c.quaternion); v.position.set(c.position.x, -c.position.y, c.position.z); v.up.set(up.x, -up.y, up.z).negate().multiplyScalar(-1); v.up.set(-up.x, up.y, -up.z); v.matrixWorldAutoUpdate = true; v.updateMatrixWorld(true); v.lookAt(c.position.x + d.x, -(c.position.y + d.y), c.position.z + d.z); v.updateMatrix(); v.matrixWorldAutoUpdate = false; v.matrixWorld.copy(v.matrix).premultiply(new THREE.Matrix4().makeScale(1, 1 / .5, 1)); v.matrixWorldInverse.copy(v.matrixWorld).invert(); v.projectionMatrix.copy(c.projectionMatrix); v.projectionMatrix.elements[9] *= -1; v.projectionMatrixInverse.copy(v.projectionMatrix).invert(); /* altura encurtada: cabe mais do corpo na faixa de chão visível */
    this.tmx.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse); const a = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = true; r.setRenderTarget(this.rf); r.setClearColor(0, 0); r.clear(); r.render(this.scene, v); r.shadowMap.autoUpdate = false; r.setRenderTarget(null); return a; }
  resize(w, h, two = this.two) { this.w = w; this.h = h; this.two = two; this.cpr = this.pr * (this.q >= 1 && this.post.ok && !this.semPost ? 1 : this.scale); this.r.setPixelRatio(this.cpr); this.r.setSize(w, h, false); if (this.copy) { this.copy.tex.dispose(); this.copy = null; } }
  async setArena(id) {
    const A = ARENAS.find(a => a.id === id); if (this.arena === A) return; const [tx, en] = await Promise.all([loadTex(`assets/arenas/${id}.webp`), loadTex(`assets/arenas/${id}_env.webp`)]); tx.wrapS = tx.wrapT = THREE.MirroredRepeatWrapping; tx.needsUpdate = true; en.mapping = THREE.EquirectangularReflectionMapping; tx.anisotropy = 8;
    if (this.dome) { this.dome.removeFromParent(); this.dome.geometry.dispose(); this.dome.material.dispose(); } if (this.env) this.env.dispose();
    this.dome = new THREE.Mesh(domeGeo(A), new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, uniforms: { t: { value: tx }, k: { value: 1 }, hdr: { value: 0 }, bl: { value: 1 }, neb: { value: new THREE.Vector3(...(A.neb || [.10, .10, .11])) }, T: { value: 0 }, relam: { value: 0 } },
      vertexShader: 'varying vec2 u; varying vec3 w; void main(){ u=uv; w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform sampler2D t; uniform float k,hdr,bl,T,relam; uniform vec3 neb; varying vec2 u; varying vec3 w;
        float gh(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); } float gn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y); }
        vec3 inv(vec3 y){ y=min(y,vec3(.955)); vec3 A=y*2.43-2.51,B=y*.59-.03,C=y*.14; return (-B-sqrt(max(B*B-4.*A*C,0.)))/(2.*A); }
        void main(){ float fundo=smoothstep(-1.2,-5.5,w.z)+smoothstep(.6,3.,w.y)*.4, frente=smoothstep(2.2,4.5,w.z), r=bl*(clamp(fundo,0.,1.)*.00045+frente*.0016); vec3 c; if(r<.0002) c=texture2D(t,u,-.7).rgb; else { vec2 o=vec2(.5,1.)*r; c=(texture2D(t,u+vec2(o.x,o.y*.4)).rgb+texture2D(t,u+vec2(-o.x,-o.y*.4)).rgb+texture2D(t,u+vec2(-o.x*.4,o.y)).rgb+texture2D(t,u+vec2(o.x*.4,-o.y)).rgb)*.25; }
          c+=clamp(c-texture2D(t,u,2.2).rgb,-.10,.10)*.55; if(w.y<.01){ vec2 g=w.xz*vec2(70.,70.); float px=max(length(dFdx(g)),length(dFdy(g))); c*=1.+(gn(g)*.6+gn(g*.37)*.4-.5)*.34*smoothstep(1.4,.35,px); } c=max(c,0.);
          c*=k; float hz=smoothstep(-2.,-7.,w.z)*exp(-max(w.y,0.)*.55); if(hdr>.5){ c=inv(c); c+=neb*hz*k; } else c+=neb*hz*.35*k; c+=vec3(.55,.7,1.)*relam*(.25+.75*smoothstep(1.,6.,w.y))*c*4.; gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }` })); this.esc = A.dim || 1; this.dome.renderOrder = -5; this.scene.add(this.dome);
    en.flipY = true; en.needsUpdate = true; this.env = this.pm.fromEquirectangular(en); this.scene.environment = this.env.texture; this.scene.environmentIntensity = A.env; this.scene.environmentRotation.set(0, 0, 0);
    this.key.color.set(A.key[0]); this.key.intensity = A.key[1];  this.rim.color.set(A.rim[0]); this.rim.intensity = A.rim[1]; this.rim.position.set(...A.rim[2]); this.fill.intensity = A.fill || .3; this.shadow.material.opacity = A.sh || .5; this.r.toneMappingExposure = A.exp || 1; this.arena = A; this.amb = 0;
  }
  async setFighters(a, b) { this.f.forEach(f => f.dispose()); this.f = []; evict([a.id, b.id]); const ms = await Promise.all([a, b].map(d => createModel(d.id, d.glow || d.color))); if (a === b) for (const k in ms[1].mats) if (/cloth|shell|tab|capuz/.test(k)) ms[1].mats[k].color.setRGB(.42, .62, 1.25); this.vfx.clear(); this.f = ms.map((m, i) => new Fighter(this, m, [a, b][i], i)); }
  handle(ev, sim) { // eventos da simulação
    const X = this.vfx, F = this.f;
    for (const e of ev) switch (e.e) {
      case 'round': F.forEach(f => f.reset()); X.clear(); this.xi = -1; break;
      case 'hit': { const o = F[e.i], s = e.dir * sim.f[e.i].dir < 0 ? 1 : -1, k = 1 + e.p * .7, hi = e.y - sim.f[e.i].y > 1.3; sim.f[e.i].hitElem = e.elem; o.impulse(hi ? { hx: -210 * k * s, hy: (Math.random() - .5) * 260 * k, hz: (Math.random() - .5) * 160, sx: -90 * k * s, sy: (Math.random() - .5) * 160 * k } : { sx: 130 * k, sy: (Math.random() - .5) * 120, py: -.5 * k, hx: 120 * k }); const q = e.zone ? { x: o.x, y: o.y + 1 } : hi ? { x: o.head.x - e.dir * .12, y: o.head.y } : e; X.impact(q.x, q.y, e.p, e.elem, e.dir, false); this.shake = Math.max(this.shake, [.014, .04, .075][e.p]); if (e.p > 1) this.onda(q.x, q.y, .45); break; }
      case 'block': F[e.i].impulse({ sx: -60 - e.p * 40, py: -.3 }); X.impact(F[e.i].x + F[e.i].dir * .34, clamp(e.y, .5, 1.45), e.p, e.elem, 1, true); this.shake = Math.max(this.shake, .008 + e.p * .012); break;
      case 'parry': case 'counter': X.ring(e.x, 1.35, [1.6, 1.7, 2], 2, .35); X.impact(e.x, 1.35, 1, e.e === 'counter' ? 'chi' : null, 1, true); break;
      case 'gbreak': X.ring(e.x, 1.2, [2, .7, .4], 2.4, .4); X.sparks(e.x, 1.2, 26, [1.8, .9, .5], 7); this.shake = .06; break;
      case 'xray': { const o = F[e.i]; this.xi = e.i; this.xalto = e.alto; this.xc = 1; o.bone(e.alto ? 'head' : 'spine02', this.xp); if (e.alto) this.xp.y += .04; X.flash = 1; this.shake = .05; this.post.ok && this.post.impacto(.5, .5, 1.2); break; }
      case 'gancho': { const o = F[e.i]; this.shake = .085; X.dust(o.x, 9, this.arena.dust, 1.2); this.onda(o.x, 1.4, .7); break; }
      case 'escape': this.onda(e.x, e.y, 1.3); X.ring(e.x, e.y, [2.4, 1.9, .8], 3.4, .4); X.ring(e.x, e.y, [2, 1.6, .8], 2, .3); X.sparks(e.x, e.y, 34, [2.4, 1.8, .7], 9, 3); X.light(e.x, e.y, 0xffd070, 26, 6); this.shake = .09; break;
      case 'tech': X.sparks(e.x, e.y, 16, [1.8, 1.7, 1.5], 5); X.ring(e.x, e.y, [1.4, 1.4, 1.5], 1.4, .25); break; case 'grab': X.dust(e.x, 4, this.arena.dust, .6); break;
      case 'buff': { const f = F[e.i], c = ELEM[f.def.elem]; X.light(f.x, 1, c.hex, 22, 4); X.ring(f.x, 1, c.a.map(v => v * 1.6), 2.8, .45); X.splash(f.def.elem, f.x, 1, 1.4); if (e.q === 'sumir') for (const y of [.4, 1, 1.5]) X.shadow(f.x, y, 12); if (e.q === 'pedra') X.chips(f.x, .2, 20, undefined, 4); break; }
      case 'special': { const f = F[e.i]; X.selo(f.x, f.def.elem, 1.25, .75); break; }
      case 'forte': { const f = F[e.i]; X.fortalece(f.x, 1.05, f.def.elem); this.onda(f.x, 1.05, 1.1); this.shake = Math.max(this.shake, .05); f.fxA = .5; break; }
      case 'possui': { const o = F[e.i]; for (const y of [.6, 1.1, 1.6]) X.ghost(o.x, y, 9); X.gloom = .5; break; }
      case 'finish': this.shake = .1; X.gloom = 6; break;
      case 'fatal': this.zoomK = 1; X.gloom = 4; break;
      case 'fatalHit': { const o = F[e.i], E = { gelo: 'icespikes', fogo: 'firepillar', inferno: 'hellpillar', terra: 'rockpillar', agua: 'geyser', alma: 'glass', podre: 'hands', sombra: 'claws' }[e.elem]; o.morte = { t: 0, elem: e.elem }; o.impulse({ hx: -300, sx: -160 }); if (E) X.erupt({ kind: E, elem: e.elem, x: o.x, w: .6, big: 1, super: 1, life: 60 }); if (e.elem === 'raio') X.erupt({ kind: 'strike', k: 'zone', elem: 'raio', x: o.x, w: .6 }); X.impact(o.x, 1.2, 2, e.elem, o.dir, false); X.light(o.x, 1.1, ELEM[e.elem].hex, 40, 7); this.onda(o.x, 1.1, 1.8); X.flash = 1; this.shake = .16; break; }
      case 'freeze': X.shards(F[e.i].x, 1, 16); X.smoke(F[e.i].x, .8, 7, { s: .5, c: [.85, .95, 1], a: .35 }); break;
      case 'thaw': X.shards(F[e.i].x, 1, 26, 4); break;
      case 'land': X.dust(e.x, e.hard ? 12 : 5, this.arena.dust, e.hard ? 1.2 : .7); if (e.hard) this.shake = Math.max(this.shake, .035); break;
      case 'dash': X.dust(F[e.i].x, 5, this.arena.dust, .8); break; case 'jump': X.dust(F[e.i].x, 4, this.arena.dust, .6); break;
      case 'wall': X.sparks(e.x, e.y, 10, [1, .9, .8], 4); this.shake = Math.max(this.shake, .05); break;
      case 'blink': if (F[e.i].def.elem === 'alma') { for (const y of [.5, 1, 1.5]) X.ghost(e.x, y, 11); X.shards(e.x, 1.1, 9, 2.4); } else { X.shadow(e.x, 1, 18); X.shadow(e.x, .5, 10); X.shadow(e.x, 1.5, 8); } if (e.out) F[e.i].yaw = sim.f[e.i].dir * Math.PI / 2; break;
      case 'spawn': X.spawn(e.ent); break; case 'erupt': X.erupt(e.ent); this.shake = Math.max(this.shake, .03 + (e.ent.super ? .03 : 0)); break; case 'burst': X.burst(e.ent); if (e.ent.k === 'proj') this.onda(e.ent.x, Math.max(.2, e.ent.y), e.ent.forte ? .9 : .5); break; case 'gone': X.gone(e.ent); break;
      case 'heal': if (e.drain) { const o = F[1 - e.i], me = F[e.i], c = ELEM[me.def.elem].a; for (let i = 0; i < 9; i++) { const k = .45; X.add.emit({ x: o.x + Math.random() * .3 - .15, y: o.y + .8 + Math.random() * .6, z: .15, vx: (me.x - o.x) / k + Math.random() - .5, vy: Math.random() * .8 - .2, life: k, s: .09, s1: .04, sp: 0, c: [c[0] * 1.4, c[1] * 1.1, c[2]], a: .9 }); } break; } for (let i = 0; i < 20; i++) X.add.emit({ x: F[e.i].x + Math.random() * .8 - .4, y: Math.random() * 1.2, z: Math.random() * .4, vy: .6 + Math.random(), life: 1, s: .07, sp: 0, c: [.5, 1.7, 1.2] }); break;
      case 'clash': X.ring(e.x, e.y, [1.5, 1.5, 1.6], 2.6, .4); this.shake = .05; break; case 'super': this.zoomK = 1; X.selo(F[e.i].x, F[e.i].def.elem, 2.6, 1.6); break; case 'superGo': this.shake = .05; if (['alma', 'podre', 'inferno', 'praga', 'sombra'].includes(F[e.i].def.elem)) { X.gloom = 1.7; } break; case 'ko': this.shake = .11; break;
    }
  }
  onda(x, y, k) { if (!this.post.ok) return; const v = V(x, y, 0).project(this.cam); this.post.impacto(v.x * .5 + .5, v.y * .5 + .5, k); }
  clima(sim, dt) { // vida própria de cada arena
    if (dt <= 0 || !sim) return; const X = this.vfx, q = X.q, A = this.arena, R = Math.random; this.relam = Math.max(0, (this.relam || 0) - dt * 3.2);
    const nv = (n, f) => { let k = n * dt * q; while (k > 0) { if (R() < k) f(); k--; } };
    switch (A.clima) {
      case 'poeira': nv(7, () => X.add.emit({ x: R() * 8 - 4, y: .3 + R() * 2.6, z: R() * 3 - 1.8, vx: .06 + R() * .08, vy: -.03 + R() * .06, life: 4, s: .018 + R() * .02, sp: 0, c: [1, .8, .5], a: .5, fi: .3 })); nv(.35, () => { const x = R() * 7 - 3.5; for (let i = 0; i < 14; i++) X.add.emit({ x, y: 3.4, z: -1.8, vx: R() * 1.6 - .8, vy: R() * .6 - .4, g: 7, life: .9, s: .045, sp: 0, c: [2.4, 1.5, .6], a: 1, floor: 1 }); }); break;
      case 'petalas': nv(5, () => X.nor.emit({ x: R() * 9 - 4.5, y: 3.2, z: R() * 3 - 1.8, vx: .3 + R() * .4, vy: -.45 - R() * .3, life: 6, s: .05 + R() * .03, sp: 9, c: [.95, .52, .60], a: .9, vr: R() * 4 - 2, floor: 1, fi: .1 })); nv(4, () => X.add.emit({ x: R() * 8 - 4, y: .3 + R() * 2.4, z: R() * 3 - 1.8, vx: .05, life: 4, s: .02, sp: 0, c: [1, .75, .4], a: .5, fi: .3 })); break;
      case 'brasas': nv(10, () => X.add.emit({ x: R() * 9 - 5, y: R() * 2, z: R() * 3.4 - 2, vx: .5 + R() * .8, vy: .25 + R() * .6, life: 2.6, s: .022 + R() * .028, sp: 0, c: [2.4, 1.0, .25], c1: [1.2, .2, .04], a: .95, fi: .15 })); nv(2, () => X.nor.emit({ x: R() * 9 - 5, y: .15, z: R() * 2.6 - 1.6, vx: .7 + R() * .5, vy: .05, life: 3, s: .8, s1: 1.9, sp: 2, c: [.5, .36, .24], a: .12, fi: .35 })); break;
      case 'chuva': nv(95, () => X.add.emit({ x: R() * 10 - 5, y: 3.6, z: R() * 3.8 - 2, vx: -.7, vy: -10.5, life: .36, s: .16, sp: 3, r: 1.5, c: [.55, .62, .85], a: .30, fade: .1 })); nv(34, () => { const x = R() * 9 - 4.5, z = R() * 3 - 1.6; X.add.emit({ x, y: .03, z, vy: .7, g: 6, life: .22, s: .03, sp: 0, c: [.6, .7, .95], a: .55 }); }); nv(.05, () => { this.relam = 1; }); break;
      case 'nevoa': nv(5, () => X.nor.emit({ x: R() * 10 - 5, y: .15 + R() * .3, z: R() * 3 - 1.8, vx: .25 + R() * .25, life: 5, s: 1.3, s1: 2.6, sp: 2, c: [.22, .27, .36], a: .15, fi: .35, vr: R() * .2 - .1 })); nv(.12, () => { this.relam = 1.2; }); nv(2.5, () => { const a = R() * 6; X.add.emit({ x: R() * 8 - 4, y: .4 + R() * 1.6, z: -1.2 + R(), vx: Math.cos(a) * .2, vy: Math.sin(a) * .12, life: 2.6, s: .05, sp: 0, c: [.45, 1.3, .9], a: .7, fi: .4 }); }); break;
      case 'mar': nv(9, () => X.add.emit({ x: R() * 9 - 4.5, y: R() * 2.4, z: R() * 3 - 1.8, vx: .4 + R() * .4, vy: .1 + R() * .2, life: 2.6, s: .02 + R() * .02, sp: 0, c: [2, 1.1, .5], a: .7, fi: .2 })); break;
    }
  }
  camera(sim, dt, mode) {
    const c = this.cam, A = this.arena, asp = c.aspect, tq = Math.tan(c.fov * Math.PI / 360), th = tq * asp, tv = tq * (this.useH || 1), [a, b] = this.f; let p = V(), t = V(), sp = 6;
    if (mode === 'title' || !sim) { const u = performance.now() / 1000; p.set(Math.sin(u * .13) * .5, 1.18, Math.max(1.75 / th, 1.30 / tv) + .5); t.set(0, 1.12, 0); sp = 2; }
    else {
      const mx = (a.x + b.x) / 2, sep = Math.abs(a.x - b.x), w = Math.max(2.5, sep + 1.2), top = Math.max(a.y, b.y), D = Math.max(w / 2 / th, (.94 + top * .5) / tv); t.set(mx * .94, .98 + top * .44, 0); p.set(mx * .84, 1.02 + top * .22, D + .16); sp = 7.5;
      const foc = (f, d, y = .06, side = .3) => { t.set(f.head.x, f.head.y - y, f.head.z); p.set(f.head.x + f.dir * side, f.head.y + .02, d); };
      if (sim.phase === 'intro' && sim.round === 1) { const q = sim.pt; if (q < 150) { const f = q < 75 ? a : b, u = (q % 75) / 75; foc(f, Math.max(.62 / th, .52 / tv) + .3 + u * .25, .22, .55 - u * .4); t.x += f.dir * .1; if (q === 0 || q === 75 || this.cut !== (q < 75)) { this.cut = q < 75; this.cp.copy(p); this.ct.copy(t); } sp = 9; } else sp = 7; }
      else if (sim.sfr > 0) { const f = this.f[sim.sfrF.i]; foc(f, Math.max(.95 / th, .82 / tv), .32, .55); sp = 14; }
      else if (sim.xr > 0 && this.xi >= 0) { const f = this.f[this.xi], k = 1 - sim.xr / 62, q = this.xp; t.set(q.x, q.y + .02, q.z); const lado = f.dir; p.set(q.x + lado * (.55 - k * .3), q.y + .10 - k * .08, Math.max(.62 / th, .46 / tv) + .25 - k * .15); if (this.xc) { this.xc = 0; this.cp.copy(p); this.ct.copy(t); } sp = 9; }
      else if (sim.phase === 'fatal') { const q = sim.pt, f = this.f[sim.fat], o = this.f[1 - sim.fat]; if (q < 44) { foc(f, Math.max(1.0 / th, .80 / tv), .30, .6 - q * .008); sp = 9; } else if (q < 62) sp = 12; else if (q < 150) { t.set(o.x, 1.0, 0); p.set(o.x + o.dir * .5 * (1 - (q - 62) / 88), .92, Math.max(1.15 / th, .98 / tv) + .2); sp = q < 70 ? 16 : 4; } else { foc(f, Math.max(1.05 / th, .98 / tv), .50, .35); sp = 3; } }
      else if (sim.phase === 'finish' && sim.pt < 40) sp = 4;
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
    const dk = sim && sim.xr > 0 ? .06 : sim && sim.sfr > 0 ? .22 : this.vfx.gloom > 0 ? .42 : 1; if (dt > 0) this.vfx.gloom = Math.max(0, this.vfx.gloom - dt); if (dt > 0 && this.arena.fog && Math.random() < dt * 9 * this.vfx.q) this.vfx.nor.emit({ x: Math.random() * 9 - 4.5, y: .10 + Math.random() * .12, z: Math.random() * 2.6 - 1.5, vx: .22 + Math.random() * .25, life: 4 + Math.random() * 2, s: 1.1, s1: 2.4, sp: 2, c: this.arena.fog.map(v => v * .55), a: .13, fi: .35, vr: Math.random() * .2 - .1 }); this.dark = damp(this.dark === undefined ? 1 : this.dark, dk, 12, rdt); { const U = this.dome.material.uniforms; U.k.value = (this.arena.dim || 1) * this.dark * (1 + this.vfx.flash * .6); U.T.value += dt; U.hdr.value = this.usaPost ? 1 : 0; U.bl.value = this.q >= 1 ? 1 : 0; U.relam.value = this.relam || 0; } this.scene.environmentIntensity = this.arena.env * (.45 + .55 * this.dark);
    const post = this.usaPost = this.q >= 1 && this.post.ok && !this.semPost, vhp = Math.floor(vh * this.pr * this.scale), wp = Math.floor(this.w * this.pr * this.scale); this.pxW = wp; this.pxH = vhp; const refl = post && this.niv.refl && (this.arena.molh || 0) > .15 && sim && !(sim.xr > 0); this.sombra(sim); this.agua.visible = false; r.shadowMap.autoUpdate = true;
    if (refl) { this.detalhe(2); this.espelha(); this.agua.visible = true; this.agua.material.uniforms.k.value = this.arena.molh; this.agua.material.uniforms.rug.value = this.arena.rug || .6; }
    { const d = this.cp.distanceTo(this.ct), px = vhp / (2 * Math.tan(cam.fov * Math.PI / 360) * d); this.detalhe(px > 400 && d < 3.4 ? 0 : 1); } this.clima(sim, dt); r.setRenderTarget(null); r.setClearColor(0x0a0708, 1);
    const cena = () => { if (!post) return r.render(this.scene, cam); const P = this.post, F = P.fin.uniforms, A = this.arena; P.size(wp, vhp, this.niv.am); P.tempo(rdt); r.setRenderTarget(P.rt); r.clear(); r.render(this.scene, cam); P.bloom(); F.ex.value = A.ex || 1; F.sat.value = A.sat || 1.06; F.rx.value = damp(F.rx.value, sim && sim.xr > 0 ? 1 : 0, 16, rdt); F.nit.value = this.scale < .95 ? .17 : .12; F.vg.value = .40 + (1 - this.dark) * .35; P.fecha(this.agora = (this.agora || 0) + rdt); };
    if (!portrait) { r.setScissorTest(false); r.setViewport(0, 0, this.w, this.h); r.clear(); cena(); }
    else { // mesma imagem para os dois lados da mesa: metade de cima girada 180°
      r.setScissorTest(false); r.setViewport(0, 0, this.w, this.h); r.clear(); r.setScissorTest(true); r.setScissor(0, 0, this.w, vh); r.setViewport(0, 0, this.w, vh); cena(); r.setScissorTest(true);
      const px = this.cpr, W = Math.floor(this.w * px), H = Math.floor(vh * px); if (!this.copy) { const tex = new THREE.FramebufferTexture(W, H); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: tex } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u; void main(){u=1.-uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t; varying vec2 u; void main(){gl_FragColor=vec4(texture2D(t,u).rgb,1.);}' })); q.frustumCulled = false; const s = new THREE.Scene(); s.add(q); this.copy = { tex, s, c: new THREE.Camera() }; }
      r.copyFramebufferToTexture(this.copy.tex); r.setScissor(0, vh, this.w, this.h - vh); r.setViewport(0, vh, this.w, this.h - vh); r.render(this.copy.s, this.copy.c); r.setScissorTest(false);
    }
  }
}
