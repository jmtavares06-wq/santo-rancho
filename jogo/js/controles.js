// Controles: um painel por jogador, cada dedo acompanhado separadamente; teclado para computador.
import { emptyInput } from './sim.js';
const el = (c, h = '') => { const e = document.createElement('div'); e.className = c; e.innerHTML = h; return e; };
const KEYS = [{ KeyA: 'l', KeyD: 'r', KeyW: 'u', KeyS: 'd', KeyF: 'P', KeyG: 'K', KeyH: 'S', KeyR: 'B', KeyT: 'X' }, { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', KeyJ: 'P', KeyK: 'K', KeyL: 'S', KeyI: 'B', KeyO: 'X' }];
export const keys = [new Set(), new Set()], tapped = [new Set(), new Set()];
addEventListener('keydown', e => { if (e.repeat) return; KEYS.forEach((m, i) => { const k = m[e.code]; if (k) { keys[i].add(k); tapped[i].add(k); if (e.code.startsWith('Arrow')) e.preventDefault(); } }); });
addEventListener('keyup', e => KEYS.forEach((m, i) => m[e.code] && keys[i].delete(m[e.code])));
addEventListener('blur', () => keys.forEach(k => k.clear()));

export class Pad {
  constructor(i, rot, color) {
    this.i = i; this.rot = rot; this.ptr = new Map(); this.x = this.y = 0; this.latch = new Set(); this.held = new Set(); this.base = null; this.upAt = -1e9; this.R = 40;
    const e = this.el = el('pad p' + (i + 1) + (rot ? ' rot' : '')); this.stk = el('stk'); this.bs = el('bs', '<i></i>'); this.knob = this.bs.firstChild; this.stk.append(this.bs); this.bts = el('bts'); this.k = {};
    for (const [k, t] of [['P', 'Soco'], ['K', 'Chute'], ['B', 'Defesa'], ['S', 'Poder'], ['X', 'Fúria']]) { const b = this.k[k] = el('k k' + k, t); b.dataset.k = k; this.bts.append(b); }
    this.k.S.style.setProperty('--e', color); this.k.X.hidden = true; e.append(this.stk, this.bts);
    e.addEventListener('pointerdown', q => this.down(q)); e.addEventListener('pointermove', q => this.move(q)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(n, q => this.up(q)); e.addEventListener('contextmenu', q => q.preventDefault());
  }
  measure() { const c = n => { const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; }; this.C = {}; for (const k in this.k) if (!this.k[k].hidden) this.C[k] = c(this.k[k]); const s = this.sr = this.stk.getBoundingClientRect(); this.home = { x: s.left + s.width / 2, y: s.top + s.height * (this.rot ? .42 : .58) }; if (!this.base) this.place(this.home); this.draw(); }
  place(p) { const s = this.sr, a = this.rot ? s.right - p.x : p.x - s.left, b = this.rot ? s.bottom - p.y : p.y - s.top; this.bs.style.left = a + 'px'; this.bs.style.top = b + 'px'; this.at = p; }
  near(x, y) { let b = null, d = 1.75; for (const k in this.C) { const c = this.C[k], q = Math.hypot(x - c.x, y - c.y) / c.r; if (q < d) { d = q; b = k; } } return b; }
  down(q) {
    q.preventDefault(); if (q.pointerType === 'mouse' && q.button) return; try { this.el.setPointerCapture(q.pointerId); } catch (e) { }
    const s = this.sr, x = q.clientX, y = q.clientY, inS = x >= s.left && x <= s.right, k = this.near(x, y);
    if (inS && !(k === 'X' && this.near(x, y) && Math.hypot(x - this.C.X.x, y - this.C.X.y) < this.C.X.r * 1.15)) {
      if (this.base) return; const again = q.timeStamp - this.upAt < 320 && Math.hypot(x - this.at.x, y - this.at.y) < 80, m = 44;
      if (!again) this.place({ x: Math.max(s.left + m, Math.min(s.right - m, x)), y: Math.max(s.top + m, Math.min(s.bottom - m, y)) }); this.base = q.pointerId; this.stick(x, y);
    } else { this.ptr.set(q.pointerId, k); this.sync(k); }
  }
  move(q) { if (q.pointerId === this.base) this.stick(q.clientX, q.clientY); else if (this.ptr.has(q.pointerId)) { const k = this.near(q.clientX, q.clientY); if (k !== this.ptr.get(q.pointerId)) { this.ptr.set(q.pointerId, k); this.sync(k); } } }
  up(q) { if (q.pointerId === this.base) { this.base = null; this.upAt = q.timeStamp; this.x = this.y = 0; this.draw(); } else if (this.ptr.delete(q.pointerId)) this.sync(); }
  stick(px, py) { let dx = px - this.at.x, dy = this.at.y - py; if (this.rot) { dx = -dx; dy = -dy; } const l = Math.hypot(dx, dy), m = Math.min(1, l / this.R); if (l < 9) this.x = this.y = 0; else { this.x = dx / l * m; this.y = dy / l * m; if (Math.abs(dy) < Math.abs(dx) * .68) this.y = 0; if (Math.abs(dx) < Math.abs(dy) * .36) this.x = 0; } this.kx = dx / (l || 1) * Math.min(l, 40); this.ky = -dy / (l || 1) * Math.min(l, 40); this.draw(); }
  draw() { const on = this.base !== null; this.knob.style.transform = on ? `translate(${this.kx || 0}px,${this.ky || 0}px)` : ''; this.bs.style.opacity = on ? 1 : .5; }
  sync(fresh) { this.held = new Set([...this.ptr.values()].filter(Boolean)); if (fresh) this.latch.add(fresh); for (const k in this.k) this.k[k].classList.toggle('on', this.held.has(k)); }
  clear() { this.ptr.clear(); this.base = null; this.x = this.y = 0; this.latch.clear(); this.sync(); this.draw(); }
  // comando deste quadro (toques curtíssimos ficam guardados até serem lidos)
  read() {
    const o = emptyInput(), K = keys[this.i], T = tapped[this.i], h = k => this.held.has(k) || this.latch.has(k) || K.has(k) || T.has(k); o.x = this.x || (h('r') ? 1 : 0) - (h('l') ? 1 : 0); o.y = this.y || (h('u') ? 1 : 0) - (h('d') ? 1 : 0); for (const k of 'PKSBX') o[k] = h(k); this.latch.clear(); T.clear(); return o;
  }
  status(f) { const e = Math.round(f.en), n = e < 30; if (e !== this._e) { this._e = e; this.k.S.style.setProperty('--en', e); this.k.S.classList.toggle('no', n); } const x = f.fury >= 100; if (x === this.k.X.hidden) { this.k.X.hidden = !x; this.measure(); } }
}
