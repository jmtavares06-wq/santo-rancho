// Pose do corpo inteiro por alvos: pélvis, coluna, mãos e pés. Braços e pernas são resolvidos por cinemática inversa,
// então os pés ficam plantados no chão e os golpes chegam onde devem chegar.
import * as THREE from '../lib/three.module.min.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Q = () => new THREE.Quaternion();
const { clamp, lerp } = THREE.MathUtils;
const X = V(1), Y = V(0, 1), Z = V(0, 0, 1);

// Pose: unidades relativas ao corpo de referência (quadril a 0,95 m). Eixos do lutador: x = esquerda dele, y = cima, z = frente.
// Lado A = perna/mão da frente; lado B = de trás. A pose é escrita com A = esquerda e espelhada quando necessário.
export const DEF = {
  px: 0, py: .90, pz: 0, ry: 0, rx: 0, rz: 0,          // pélvis: posição e rotação (graus)
  sy: 0, sx: 0, sz: 0,                                  // tronco em relação à pélvis
  hy: 0, hx: 0, hz: 0,                                  // cabeça em relação ao tronco (0 = olhar para frente)
  ha: [.17, 1.42, .38], hb: [-.14, 1.36, .24], has: 0, hbs: 0, // mãos; *s: 0 = espaço do corpo, 1 = espaço do tronco
  ea: [.6, -.8, -.25], eb: [-.6, -.8, -.25],            // direção do cotovelo
  pa: [-1, 0, 0], pb: [1, 0, 0],                        // direção da palma
  wa: 0, wb: 0,                                         // dobra do punho (graus, + = para o dorso)
  ca: 1, cb: 1,                                         // dedos fechados 0..1
  fa: [.10, 0, .22], fb: [-.13, 0, -.24], fas: 0, fbs: 0, // tornozelos (y = altura acima do chão); s 1 = espaço da pélvis
  ka: [-.1, 0, 1], kb: [-.6, 0, .8],                    // direção do joelho
  look: 1,                                              // 1 = cabeça mira o adversário; 0 = segue o tronco
  ta: 0, tb: 0, ya: -12, yb: -55,                        // pé: inclinação (+ = ponta para baixo) e giro (graus)
};
const KEYS = Object.keys(DEF);
export function mixPose(out, a, b, t) {
  for (const k of KEYS) {
    const p = a[k], q = b[k];
    if (typeof p === 'number') out[k] = p + (q - p) * t;
    else { const o = out[k] || (out[k] = [0, 0, 0]); for (let i = 0; i < 3; i++) o[i] = p[i] + (q[i] - p[i]) * t; }
  }
  return out;
}
export const pose = (base, o) => ({ ...base, ...o });
export const blankPose = () => mixPose({}, DEF, DEF, 0);

const m4 = new THREE.Matrix4(), t1 = V(), t2 = V(), t3 = V(), t4 = V(), qa = Q(), qb = Q(), qc = Q(), qd = Q(), e = new THREE.Euler();
const D = Math.PI / 180;
function basis(dir, pole, out) { // x = dir, y = pole ortogonalizado
  t1.copy(dir).normalize(); t2.copy(pole).addScaledVector(t1, -pole.dot(t1));
  if (t2.lengthSq() < 1e-8) t2.set(-t1.y, t1.x, 0).addScaledVector(t1, 1e-3);
  t2.normalize(); t3.crossVectors(t1, t2);
  return out.setFromRotationMatrix(m4.makeBasis(t1, t2, t3));
}

export class Rig {
  constructor(model) {
    this.model = model; const B = this.B = model.byName, r = n => B[n].rest;
    this.hip = r('upperleg01.L').y; this.k = this.hip / .95;
    this.arm = {}; this.leg = {};
    for (const [s, sg] of [['L', 1], ['R', -1]]) {
      const S = r('upperarm01.' + s), E = r('lowerarm01.' + s), H = r('wrist.' + s), tips = model.meta.tips;
      const kn = V(...tips['h' + s]), ix = V(...tips['i' + s]), pk = V(...tips['p' + s]);
      const hd = kn.clone().sub(H).normalize(), across = ix.clone().sub(pk);
      const palm = V().crossVectors(across, hd).multiplyScalar(s === 'L' ? 1 : -1).normalize();
      const ua = E.clone().sub(S), fa = H.clone().sub(E);
      // plano do cotovelo no repouso: para trás e levemente para baixo
      const pole = V(0, -.15, -1);
      const a = this.arm[s] = { S, E, H, l1: ua.length(), l2: fa.length(), hand: kn.distanceTo(H), sg };
      a.uInv = basis(ua, pole, Q()).invert(); a.fInv = basis(fa, palm, Q()).invert(); a.fpInv = basis(fa, pole, Q()).invert(); a.hInv = basis(hd, palm, Q()).invert();
      a.cl = S.clone().sub(r('clavicle.' + s));
      // eixos de dobra dos dedos
      a.fing = [];
      for (let f = 1; f <= 5; f++) for (let j = 1; j <= 3; j++) {
        const b = B[`finger${f}-${j}.${s}`], c = B[`finger${f}-${j + 1}.${s}`] || null;
        const d = (c ? c.rest.clone().sub(b.rest) : b.rest.clone().sub(B[`finger${f}-${j - 1}.${s}`].rest)).normalize();
        const ax = f === 1 ? V().crossVectors(d, across.clone().multiplyScalar(-1).addScaledVector(palm, .9)).normalize() : V().crossVectors(d, palm).normalize();
        a.fing.push({ b, ax, max: f === 1 ? [28, 38, 52][j - 1] : [82, 98, 62][j - 1], rel: f === 1 ? 6 : [14, 18, 12][j - 1] });
      }
      const Hp = r('upperleg01.' + s), K = r('lowerleg01.' + s), An = r('foot.' + s), To = r('toe.' + s);
      const l = this.leg[s] = { Hp, K, An, l1: Hp.distanceTo(K), l2: K.distanceTo(An), h: An.y };
      l.uInv = basis(K.clone().sub(Hp), Z, Q()).invert(); l.lInv = basis(An.clone().sub(K), Z, Q()).invert();
      l.restYaw = Math.atan2(To.x - An.x, To.z - An.z);
    }
    this.w = {}; for (const b of model.bones) this.w[b.name] = Q();
    this.sh = (this.arm.L.S.y); this.armK = (this.arm.L.l1 + this.arm.L.l2) / .53;
    this.snap = null; this.pel = V();
  }
  // Congela a pose atual para transicionar suavemente para a próxima.
  capture() { this.snap = this.model.bones.map(b => b.quaternion.clone()); this.snapP = this.B.root.position.clone(); }
  setW(name, q, parent) { const b = this.B[name]; this.w[name].copy(q); b.quaternion.copy(this.w[parent]).invert().multiply(q); }

  // p: pose; mir: espelhar; add: deslocamentos físicos {sx,sy,sz,hx,hy,hz,py}; blend: 0..1 da pose congelada para a nova
  solve(p, mir, add, blend = 1) {
    const { B, w, k } = this, sg = mir ? -1 : 1;
    const eul = (x, y, z, o) => o.setFromEuler(e.set(x * D, y * sg * D, z * sg * D, 'YXZ'));
    const pel = this.pel.set(p.px * k * sg, (p.py + (add.py || 0)) * k, p.pz * k);
    // pélvis: o osso raiz fica atrás do quadril; mantém o centro dos quadris no alvo
    const hipC = t4.copy(this.leg.L.Hp).add(this.leg.R.Hp).multiplyScalar(.5).sub(B.root.rest);
    const qp = eul(p.rx, p.ry, p.rz, w.root);
    B.root.quaternion.copy(qp); B.root.position.copy(pel).sub(hipC.applyQuaternion(qp));
    // coluna distribuída em 4 vértebras
    const sp = ['spine04', 'spine03', 'spine02', 'spine01'], wt = [.2, .3, .3, .2]; let par = 'root';
    for (let i = 0; i < 4; i++) {
      eul((p.sx + (add.sx || 0)) * wt[i], (p.sy + (add.sy || 0)) * wt[i], (p.sz + (add.sz || 0)) * wt[i], qa);
      this.setW(sp[i], qb.copy(w[par]).multiply(qa), par); par = sp[i];
    }
    const chest = w.spine01;
    // cabeça: olha para frente no espaço do corpo, com parte do balanço do tronco
    eul(p.hx + (add.hx || 0), p.hy + (add.hy || 0), p.hz + (add.hz || 0), qa);
    const look = p.look;
    qc.copy(Q().identity()).slerp(chest, 1 - .88 * look).multiply(qa);
    const ang = qc.angleTo(chest); if (ang > 1.25) qc.copy(qd.copy(chest).slerp(qc, 1.25 / ang));
    this.setW('neck01', qb.copy(chest).slerp(qc, .3), 'spine01'); this.setW('neck02', qb.copy(chest).slerp(qc, .65), 'neck01'); this.setW('head', qb.copy(qc), 'neck02');

    this.B.root.updateMatrix(); // posições no espaço do lutador
    const pos = {}; const place = (n, pn) => { const b = B[n]; const o = pos[n] = V().copy(b.position).applyQuaternion(w[pn]).add(pos[pn]); return o; };
    pos.root = V().copy(B.root.position); par = 'root'; for (const s of sp) { place(s, par); par = s; }
    // referência do tronco: ombros
    for (const [side, c] of [[mir ? 'R' : 'L', 'a'], [mir ? 'L' : 'R', 'b']]) {
      const A = this.arm[side], ck = 'clavicle.' + side; place(ck, 'spine01');
      const h = p['h' + c], hs = p['h' + c + 's'];
      const kA = this.sh / 1.44;
      const tgt = V(h[0] * sg * kA, h[1] * kA, h[2] * this.armK);
      if (hs > 0) {
        const loc = V((h[0]) * sg * kA, (h[1] - 1.36) * kA, h[2] * this.armK).applyQuaternion(chest).add(V(0, (this.sh - B.spine01.rest.y) * .72, 0).applyQuaternion(chest)).add(pos.spine01);
        tgt.lerp(loc, hs);
      } else tgt.add(V(p.px * sg * k, (p.py - .9) * k, p.pz * k));
      // clavícula acompanha o braço
      const s0 = V().copy(A.cl).applyQuaternion(chest).add(pos[ck]), to = V().copy(tgt).sub(s0), L = A.l1 + A.l2, dist = to.length();
      const reach = clamp((dist / L - .72) / .35, 0, 1) * .34, up = clamp(to.y / L, 0, 1) * .42;
      qa.setFromUnitVectors(t1.copy(A.cl).applyQuaternion(chest).normalize(), t2.copy(A.cl).applyQuaternion(chest).normalize().lerp(to.clone().normalize(), reach + up).normalize());
      this.setW(ck, qb.copy(qa).multiply(chest), 'spine01');
      const S = place('upperarm01.' + side, ck);
      to.copy(tgt).sub(S); let d = clamp(to.length(), .12, L * .995); to.normalize();
      const el = p['e' + c], pole = V(el[0] * sg, el[1], el[2]); if (hs > 0) pole.lerp(V().copy(pole).applyQuaternion(chest), hs);
      pole.addScaledVector(to, -pole.dot(to)).normalize();
      const ca = clamp((A.l1 * A.l1 + d * d - A.l2 * A.l2) / (2 * A.l1 * d), -1, 1), el_ = V().copy(S).addScaledVector(to, A.l1 * ca).addScaledVector(pole, A.l1 * Math.sqrt(1 - ca * ca));
      const H = V().copy(S).addScaledVector(to, d), uDir = V().copy(el_).sub(S), fDir = V().copy(H).sub(el_);
      basis(uDir, pole, qa).multiply(A.uInv);
      qb.copy(w[ck]).slerp(qa, .0); // metade da torção no primeiro segmento
      const sw = qc.setFromUnitVectors(t1.copy(A.E).sub(A.S).normalize().applyQuaternion(w[ck]), t2.copy(uDir).normalize()).multiply(w[ck]);
      this.setW('upperarm01.' + side, qd.copy(sw).slerp(qa, .55), ck); this.setW('upperarm02.' + side, qa, 'upperarm01.' + side);
      const pv = p['p' + c], palm = V(pv[0] * sg, pv[1], pv[2]); if (hs > 0) palm.lerp(V().copy(palm).applyQuaternion(chest), hs);
      const f0 = basis(fDir, pole, Q()).multiply(A.fpInv), f1 = basis(fDir, palm, Q()).multiply(A.fInv);
      this.setW('lowerarm01.' + side, qb.copy(f0).slerp(f1, .35), 'upperarm02.' + side); this.setW('lowerarm02.' + side, qb.copy(f0).slerp(f1, .85), 'lowerarm01.' + side);
      // punho alinhado ao antebraço + dobra pedida
      const wrist = p['w' + c], hd = fDir.clone().normalize(), pn = palm.clone().addScaledVector(hd, -palm.dot(hd)).normalize();
      const h2 = hd.clone().multiplyScalar(Math.cos(wrist * D)).addScaledVector(pn, -Math.sin(wrist * D)), p2 = pn.clone().multiplyScalar(Math.cos(wrist * D)).addScaledVector(hd, Math.sin(wrist * D));
      this.setW('wrist.' + side, basis(h2, p2, Q()).multiply(A.hInv), 'lowerarm02.' + side);
      const cu = p['c' + c]; for (const f of A.fing) f.b.quaternion.setFromAxisAngle(f.ax, lerp(f.rel, f.max, clamp(cu, 0, 1)) * D);
    }
    for (const [side, c] of [[mir ? 'R' : 'L', 'a'], [mir ? 'L' : 'R', 'b']]) {
      const l = this.leg[side], f = p['f' + c], fs = p['f' + c + 's'], n = 'upperleg01.' + side;
      const Hp = place(n, 'root');
      const yaw = p['y' + c] * sg * D, tilt = p['t' + c] * D;
      const lift = Math.max(0, Math.sin(tilt)) * .13 * k + Math.max(0, -Math.sin(tilt)) * .05 * k;
      const tgt = V(f[0] * sg * k, f[1] * k + l.h + lift, f[2] * k);
      if (fs > 0) tgt.lerp(V(f[0] * sg * k, f[1] * k, f[2] * k).applyQuaternion(w.root).add(pel), fs);
      const to = V().copy(tgt).sub(Hp), L = l.l1 + l.l2, d = clamp(to.length(), .2, L * .997); to.normalize();
      const kp = p['k' + c], pole = V(kp[0] * sg, kp[1], kp[2]); if (fs > 0) pole.lerp(V().copy(pole).applyQuaternion(w.root), fs);
      pole.addScaledVector(to, -pole.dot(to)).normalize();
      const ca = clamp((l.l1 * l.l1 + d * d - l.l2 * l.l2) / (2 * l.l1 * d), -1, 1), K = V().copy(Hp).addScaledVector(to, l.l1 * ca).addScaledVector(pole, l.l1 * Math.sqrt(1 - ca * ca)), A = V().copy(Hp).addScaledVector(to, d);
      basis(V().copy(K).sub(Hp), pole, qa).multiply(l.uInv);
      const sw = qc.setFromUnitVectors(t1.copy(l.K).sub(l.Hp).normalize().applyQuaternion(w.root), t2.copy(K).sub(Hp).normalize()).multiply(w.root);
      this.setW(n, qd.copy(sw).slerp(qa, .5), 'root'); this.setW('upperleg02.' + side, qa, n);
      basis(V().copy(A).sub(K), pole, qa).multiply(l.lInv); this.setW('lowerleg01.' + side, qa, 'upperleg02.' + side);
      // pé: giro e inclinação próprios, ou acompanhando a canela quando no ar
      const ground = Q().setFromEuler(e.set(tilt, yaw - l.restYaw, 0, 'YXZ')), air = Q().copy(qa).multiply(qb.setFromAxisAngle(X, tilt));
      const airK = clamp(fs + clamp((f[1] - .10) / .18, 0, 1), 0, 1);
      ground.slerp(air, airK); this.setW('foot.' + side, ground, 'lowerleg01.' + side);
      this.B['toe.' + side].quaternion.setFromAxisAngle(X, -clamp(tilt * (1 - airK), 0, 1) * .9);
    }
    if (this.snap && blend < 1) {
      const t = blend * blend * (3 - 2 * blend); this.model.bones.forEach((b, i) => { b.quaternion.slerpQuaternions(this.snap[i], b.quaternion, t); }); B.root.position.lerpVectors(this.snapP, B.root.position, t);
    }
  }
}
