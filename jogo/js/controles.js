// Controles: um painel por jogador, cada dedo acompanhado separadamente; teclado para computador.
import { emptyInput } from './sim.js';
const el = (c, h = '') => { const e = document.createElement('div'); e.className = c; e.innerHTML = h; return e; };
const KEYS = [{ KeyA: 'l', KeyD: 'r', KeyW: 'u', KeyS: 'd', KeyF: 'P', KeyG: 'K', KeyH: 'S', KeyR: 'B', KeyT: 'X', KeyE: 'G' }, { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', KeyJ: 'P', KeyK: 'K', KeyL: 'S', KeyI: 'B', KeyO: 'X', KeyU: 'G' }];
export const keys = [new Set(), new Set()], tapped = [new Set(), new Set()];
addEventListener('keydown', e => { if (e.repeat) return; KEYS.forEach((m, i) => { const k = m[e.code]; if (k) { keys[i].add(k); tapped[i].add(k); if (e.code.startsWith('Arrow')) e.preventDefault(); } }); });
addEventListener('keyup', e => KEYS.forEach((m, i) => m[e.code] && keys[i].delete(m[e.code])));
addEventListener('blur', () => keys.forEach(k => k.clear()));

const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const ICO = {
  G: svg('<path d="M3 9.500l4.200-4.200c.8-.8 2-.8 2.700 0l1.600 1.500 1.700-1.700c.7-.7 1.900-.7 2.600 0L21 10.300v5.200l-6.300 5.200c-.9.7-2.100.7-3 0L3 13.800zm4.900.4l-2.400 2.300 6.900 6c.4.4.9.4 1.300 0l5-4.200v-2.600l-4.300-4.200-3.600 3.500c-.9.9-2.200.9-2.900 0z"/>'),
  P: svg('<path d="M4 6.6a2 2 0 0 1 4 0V10H4zM8.7 5.2a2 2 0 0 1 4 0V10h-4zM13.400 5.700a1.900 1.900 0 0 1 3.800 0V10h-3.800zM17.900 7.200a1.600 1.600 0 0 1 3.200 0V13h-3.200zM4 10.900h8.600a1.900 1.900 0 0 1 0 3.800H9.500v1h3.100c1.700 0 2.900-1.200 2.900-2.800 0-.8-.3-1.500-.8-2h2.500V14h3.900v1.500c0 3.200-2.600 5.500-5.900 5.500H10c-3.500 0-6-2.300-6-5.700z"/>'),
  K: svg('<path d="M6.500 2.500h6.300l.5 9 6 3.300c1.600.9 2.400 2 2.400 3.700v.5H6zM5.900 20h15.800v1.700H5.900z"/>'),
  B: svg('<path d="M12 2l8.200 3v6.200c0 5-3.300 8.800-8.200 10.800-4.900-2-8.200-5.800-8.200-10.800V5zm0 2.500L6.100 6.600v4.600c0 3.700 2.300 6.500 5.900 8.200z"/>'),
  S: svg('<path d="M12.800 1.800c.8 4.300 6.400 6.600 6.400 12.400A7.100 7.100 0 0 1 12 21.800a7.100 7.100 0 0 1-7.200-7.400c0-3.200 1.700-5.200 3.300-6.600.1 2 .8 3.200 2 3.600.9-3.200.2-6.600 2.700-9.600zM12 13.300c-1.500 1.500-2.500 2.600-2.500 4.200A2.500 2.500 0 0 0 12 20a2.500 2.500 0 0 0 2.500-2.500c0-1.600-1-2.700-2.500-4.200z"/>'),
  X: svg('<path d="M12 .8l2.700 6.300 6-2.300-2.300 6 4.800 3.300-6.500 1.400.5 6.900L12 18l-5.200 4.400.5-6.900L.8 14.100l4.800-3.300-2.300-6 6 2.300z"/>'),
};

export class Pad {
  constructor(i, rot, color, o = {}) {
    this.solo = !!o.solo; this.def = o.def;
    this.i = i; this.rot = rot; this.ptr = new Map(); this.x = this.y = 0; this.latch = new Set(); this.held = new Set(); this.base = null; this.upAt = -1e9; this.R = 34;
    const e = this.el = el('pad p' + (i + 1) + (rot ? ' rot' : '') + (o.solo ? ' solo' : '')); this.stk = el('stk'); this.bs = el('bs', '<i></i>'); this.knob = this.bs.firstChild; this.stk.append(this.bs); this.bts = el('bts'); this.k = {};
    for (const [k, t] of [['P', 'Soco'], ['K', 'Chute'], ['B', 'Defesa'], ['S', 'Poder'], ['G', 'Agarrar'], ['X', 'Fúria']]) { const b = this.k[k] = el('k k' + k, ICO[k] + `<span>${t}</span>`); b.dataset.k = k; this.bts.append(b); }
    this.k.S.style.setProperty('--e', color); if (!this.solo) this.k.X.hidden = this.k.G.hidden = true; this.nome = el('nome'); this.bts.append(this.nome); e.append(this.stk, this.bts);
    e.addEventListener('pointerdown', q => this.down(q)); e.addEventListener('pointermove', q => this.move(q)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(n, q => this.up(q)); e.addEventListener('contextmenu', q => q.preventDefault());
  }
  measure() { const c = n => { const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; }; this.C = {}; for (const k in this.k) if (!this.k[k].hidden) this.C[k] = c(this.k[k]); const s = this.sr = this.stk.getBoundingClientRect(); const g = this.solo ? this.C.K : this.C.P; this.home = this.solid ? { x: s.left + s.width / 2, y: s.top + s.height * (this.rot ? .42 : .58) } : { x: s.left + (this.solo ? 34 : 0) + Math.min((s.width - (!this.solo && (this.i || s.width < 300) ? 50 : 0)) / 2, 86), y: g.y }; this.piso = this.rot ? 0 : innerHeight; if (!this.base) this.place(this.home); this.draw(); }
  place(p) { const s = this.sr, a = this.rot ? s.right - p.x : p.x - s.left, b = this.rot ? s.bottom - p.y : p.y - s.top; this.bs.style.left = a + 'px'; this.bs.style.top = b + 'px'; this.at = p; }
  near(x, y) { let b = null, d = 2.3; for (const k in this.C) { const c = this.C[k], q = Math.hypot(x - c.x, y - c.y) / c.r; if (q < d && (k !== 'X' || q < (this.solo ? 1.5 : 1.12))) { d = q; b = k; } } return b; }
  down(q) {
    q.preventDefault(); if (q.pointerType === 'mouse' && q.button) return; try { this.el.setPointerCapture(q.pointerId); } catch (e) { }
    const s = this.sr, x = q.clientX, y = q.clientY, inS = x >= s.left && x <= s.right, k = this.near(x, y);
    if (inS && (this.solo || k !== 'X')) {
      if (this.base) return; const again = q.timeStamp - this.upAt < 320 && Math.hypot(x - this.at.x, y - this.at.y) < 70;
      if (!again) this.place({ x, y }); this.base = q.pointerId; this.stick(x, y);
    } else { this.ptr.set(q.pointerId, k); this.sync(k); }
  }
  move(q) { if (q.pointerId === this.base) this.stick(q.clientX, q.clientY); else if (this.ptr.has(q.pointerId)) { const k = this.near(q.clientX, q.clientY); if (k !== this.ptr.get(q.pointerId)) { this.ptr.set(q.pointerId, k); this.sync(k); } } }
  up(q) { if (q.pointerId === this.base) { this.base = null; this.upAt = q.timeStamp; this.x = this.y = 0; this.draw(); } else if (this.ptr.delete(q.pointerId)) this.sync(); }
  stick(px, py) { // a base acompanha o dedo quando ele se afasta: inverter a direção é sempre imediato
    const ax = px - this.at.x, al = Math.abs(ax), lim = this.R * 1.5; if (al > lim) this.place({ x: this.at.x + Math.sign(ax) * (al - lim), y: this.at.y });
    let dx = px - this.at.x, dy = this.at.y - py; if (this.rot) { dx = -dx; dy = -dy; } if (dy < 0) dy *= Math.max(1, Math.min(2.6, this.R / Math.max(8, Math.abs(this.piso - this.at.y) - 6))); /* perto da borda da tela, agachar pede menos curso */ const l = Math.hypot(dx, dy), m = Math.min(1, l / this.R); if (l < 9) this.x = this.y = 0; else { this.x = dx / l * m; this.y = dy / l * m; if (Math.abs(dy) < Math.abs(dx) * .68) this.y = 0; if (Math.abs(dx) < Math.abs(dy) * .36) this.x = 0; } this.kx = dx / (l || 1) * Math.min(l, 30); this.ky = -dy / (l || 1) * Math.min(l, 30); this.draw(); }
  draw() { const on = this.base !== null; this.knob.style.transform = on ? `translate(${this.kx || 0}px,${this.ky || 0}px)` : ''; this.bs.classList.toggle('on', on); if (!on && this.home && this.at !== this.home) this.volta = setTimeout(() => { if (this.base === null) this.place(this.home); }, 340); }
  sync(fresh) { this.held = new Set([...this.ptr.values()].filter(Boolean)); if (fresh) this.latch.add(fresh); for (const k in this.k) this.k[k].classList.toggle('on', this.held.has(k)); }
  clear() { this.ptr.clear(); this.base = null; this.x = this.y = 0; this.latch.clear(); this.sync(); this.draw(); }
  // comando deste quadro (toques curtíssimos ficam guardados até serem lidos)
  read() {
    const o = emptyInput(), Q = this.solo ? [0, 1] : [this.i], h = k => this.held.has(k) || this.latch.has(k) || Q.some(i => keys[i].has(k) || tapped[i].has(k)); o.x = this.x || (h('r') ? 1 : 0) - (h('l') ? 1 : 0); o.y = this.y || (h('u') ? 1 : 0) - (h('d') ? 1 : 0); for (const k of 'PKSBXG') o[k] = h(k); this.latch.clear(); Q.forEach(i => tapped[i].clear()); return this.ult = o;
  }
  status(f, sim) { const e = Math.round(f.en), n = e < 30; if (e !== this._e) { this._e = e; this.k.S.style.setProperty('--en', e); this.k.S.classList.toggle('no', n); } const apanha = f.st === 'hit' || f.st === 'fly', fin = sim.phase === 'finish' && f.hp > 0, x = f.fury >= 100 || fin || apanha && f.fury >= 50 && sim.phase === 'fight';
    if (this.solo) { if (x !== this._x) { this._x = x; this.k.X.classList.toggle('pronta', x); } const q = Math.round(f.fury); if (q !== this._f) { this._f = q; this.k.X.style.setProperty('--en', q); } } else if (x === this.k.X.hidden) { this.k.X.hidden = !x; this.measure(); }
    const t = fin ? 'Finalizar' : apanha && x ? 'Escapar' : 'Fúria'; if (t !== this._t) { this._t = t; this.k.X.lastChild.textContent = t; }
    if (this.def) { const i = this.ult || {}, s = Math.abs(i.x || 0) > .34 ? Math.sign(i.x) * f.dir * (f.inverte > 0 ? -1 : 1) : 0, p = i.y < -.45 ? 'dS' : s > 0 ? 'fS' : s < 0 ? 'bS' : 'S'; if (p !== this._p) { this._p = p; this.nome.textContent = this.def[p].name; } } }
}
