// Física do corpo por cima da animação: braços e pernas têm massa. No ar e no chão ficam soltos (gravidade, inércia, chão e
// limites das juntas); ao apanhar, atrasam e balançam; quando o lutador retoma o controle, voltam para a animação.
import * as THREE from '../lib/three.module.min.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), { clamp } = THREE.MathUtils;
const a0 = V(), b0 = V(), c0 = V(), u0 = V(), l0 = V(), u1 = V(), l1 = V(), hx = V(), t = V(), qu = Q(), ql = Q(), qw = Q(), qp = Q(), qr = Q();
const FL = 1 / 120, G = 15.5;
export class Corpo {
  constructor(model) {
    const B = model.byName; this.B = B; this.m = [0, 0];
    this.L = [['L', 0], ['R', 0], ['L', 1], ['R', 1]].map(([s, p]) => ({ p, a: B[(p ? 'upperleg01.' : 'upperarm01.') + s], u2: B[(p ? 'upperleg02.' : 'upperarm02.') + s], b: B[(p ? 'lowerleg01.' : 'lowerarm01.') + s], c: B[(p ? 'foot.' : 'wrist.') + s], pb: V(), pc: V(), vb: V(), vc: V(), eb: V(), ec: V(), h: V(1, 0, 0), chao: p ? .075 : .05 }));
    this.novo = true;
  }
  zera() { this.novo = true; this.m[0] = this.m[1] = 0; }
  // braco/perna: 0 = só animação, 1 = solto; raiz: grupo do lutador; go: 0 durante o congelamento do impacto
  passo(dt, braco, perna, raiz, go) {
    const m = this.m, sobe = 1 - Math.exp(-26 * dt), desce = 1 - Math.exp(-9 * dt); m[0] += (braco - m[0]) * (braco > m[0] ? sobe : desce); m[1] += (perna - m[1]) * (perna > m[1] ? sobe : desce);
    const h = go ? Math.min(dt, .034) : 0, n = Math.max(1, Math.round(h / FL)), dh = h / n; let mexeu = false;
    for (const L of this.L) {
      a0.setFromMatrixPosition(L.a.matrixWorld); b0.setFromMatrixPosition(L.b.matrixWorld); c0.setFromMatrixPosition(L.c.matrixWorld); const k = m[L.p], l = b0.distanceTo(a0), r = c0.distanceTo(b0);
      if (this.novo || k < .012 || L.pb.distanceToSquared(b0) > 1.4) { // acompanha a animação e guarda a velocidade, para o corpo sair voando com o embalo do golpe
        if (dt > 0 && !this.novo && k < .012) { L.vb.lerp(t.copy(b0).sub(L.pb).divideScalar(dt).clampLength(0, 7), .5); L.vc.lerp(t.copy(c0).sub(L.pc).divideScalar(dt).clampLength(0, 9), .5); } else { L.vb.set(0, 0, 0); L.vc.set(0, 0, 0); }
        L.pb.copy(b0); L.pc.copy(c0); L.eb.copy(b0); L.ec.copy(c0); continue;
      }
      if (h > 0) {
        const mola = 34 + 900 * (1 - k) ** 2, freio = 2 * Math.sqrt(mola) * .34 + 1.2, g = G * k;
        for (let i = 1; i <= n; i++) {
          const f = i / n; // alvo desliza ao longo do quadro
          for (const [p, v, e, q, mm] of [[L.pb, L.vb, L.eb, b0, 1.35], [L.pc, L.vc, L.ec, c0, 1]]) { t.copy(e).lerp(q, f).sub(p); v.addScaledVector(t, mola * mm * dh); v.multiplyScalar(Math.exp(-freio * dh)); v.y -= g * dh; v.clampLength(0, 14); t.copy(p); p.addScaledVector(v, dh); }
          u1.copy(L.pb).sub(a0).setLength(l); hx.copy(L.pb); L.pb.copy(a0).add(u1); L.vb.addScaledVector(hx.subVectors(L.pb, hx), .6 / dh).clampLength(0, 14);
          if (L.pb.y < L.chao) { L.pb.y = L.chao; if (L.vb.y < 0) L.vb.y *= -.22; L.vb.x *= .8; L.vb.z *= .8; }
          l1.copy(L.pc).sub(L.pb).setLength(r); hx.copy(L.pc); L.pc.copy(L.pb).add(l1); L.vc.addScaledVector(hx.subVectors(L.pc, hx), .6 / dh).clampLength(0, 14);
          if (L.pc.y < L.chao) { L.pc.y = L.chao; if (L.vc.y < 0) L.vc.y *= -.28; L.vc.x *= .74; L.vc.z *= .74; }
        }
        L.eb.copy(b0); L.ec.copy(c0);
      }
      // direções finais, com os limites das juntas
      u0.copy(b0).sub(a0).normalize(); l0.copy(c0).sub(b0).normalize(); u1.copy(L.pb).sub(a0).normalize(); const lim = L.p ? 1.15 : 1.5, an = u0.angleTo(u1); if (an > lim) u1.lerp(u0, 1 - lim / an).normalize();
      qu.setFromUnitVectors(u0, u1); hx.crossVectors(u0, l0); if (hx.lengthSq() > .012) L.h.copy(hx.normalize()).applyQuaternion(qr.copy(raiz.quaternion).invert()); else hx.copy(L.h).applyQuaternion(raiz.quaternion);
      hx.addScaledVector(u0, -hx.dot(u0)).normalize().applyQuaternion(qu); l1.copy(L.pc).sub(L.pb).normalize(); let lado = l1.dot(hx), x = l1.dot(u1), y = t.crossVectors(hx, u1).dot(l1), fl = clamp(Math.atan2(y, x), .04, L.p ? 2.3 : 2.45); if (y < 0 && x < 0) fl = 2.2; lado = clamp(lado, -.25, .25) * (L.p ? .3 : 1);
      l1.copy(u1).multiplyScalar(Math.cos(fl)).addScaledVector(t, Math.sin(fl)).addScaledVector(hx, lado).normalize();
      // aplica: gira a coxa/braço inteiro e depois a canela/antebraço, mantendo as torções da animação
      L.a.getWorldQuaternion(qw); L.b.getWorldQuaternion(ql); L.a.parent.getWorldQuaternion(qp).invert(); L.a.quaternion.copy(qp).multiply(qr.copy(qu).multiply(qw)); L.a.updateMatrixWorld(true);
      t.copy(l0); qr.setFromUnitVectors(t, l1).multiply(ql); L.u2.getWorldQuaternion(qp).invert(); L.b.quaternion.copy(qp).multiply(qr); L.b.updateMatrixWorld(true); mexeu = true;
    }
    this.novo = false; return mexeu;
  }
}
