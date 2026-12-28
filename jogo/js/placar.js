// Placar de um lado da mesa. Tudo é calculado a partir do estado da luta.
const set = (n, k, v) => { if (n['_' + k] !== v) { n['_' + k] = v; if (k === 't') n.textContent = v; else if (k === 'h') n.innerHTML = v; else if (k === 's') n.style.transform = `scaleX(${v})`; else n.classList.toggle(k, v); } };
export class Placar {
  constructor(defs, rounds, rot, eu = -1) {
    const e = this.el = document.createElement('div'); e.className = 'hud' + (rot ? ' rot' : ''); const L = (d, c, i) => `<div class="lado ${c}"><img class="ro" src="assets/ui/${d.id}_m.webp" alt=""><div class="nm"><span>${d.name}${i === eu ? '<em>Você</em>' : ''}</span><span class="pip">${'<i></i>'.repeat(rounds)}</span></div><div class="vd"><i class="ds"></i><i class="hp"></i></div><div class="fi g"><i></i></div><div class="fi f"><i></i></div></div>`;
    e.innerHTML = `<div class="bar">${L(defs[0], 'a', 0)}<div class="rel"></div>${L(defs[1], 'b', 1)}</div><div class="cb a"></div><div class="cb z"></div><div class="gp a"></div><div class="gp z"></div><div class="es a"></div><div class="es z"></div><div class="ping"></div><div class="an" aria-live="off"></div>`;
    const q = s => [...e.querySelectorAll(s)]; this.side = q('.lado'); this.hp = q('.hp'); this.ds = q('.ds'); this.gd = q('.fi.g'); this.fu = q('.fi.f'); this.pip = this.side.map(s => [...s.querySelectorAll('.pip i')]); this.rel = q('.rel')[0]; this.cb = q('.cb'); this.gp = q('.gp'); this.an = q('.an')[0]; this.es = q('.es'); this.png = q('.ping')[0]; this.d = defs; this.R = rounds; this.last = ['', '']; this.lt = [0, 0]; this.ct = [0, 0]; this.cn = [0, 0]; this.gn = [0, 0];
  }
  special(i, name) { this.last[i] = name; this.lt[i] = 80; }
  tick() { for (let i = 0; i < 2; i++) { if (this.lt[i] > 0) this.lt[i]--; if (this.ct[i] > 0) this.ct[i]--; if (this.gn[i] > 0) this.gn[i]--; } }
  text(s) {
    const n = i => this.d[i].name; if (s.sfr > 0) return s.sfrF.c.X.name;
    if (s.phase === 'intro') { if (s.round === 1) { if (s.pt < 75) return `<span class="ap">${n(0)}<small>${this.d[0].title}</small></span>`; if (s.pt < 150) return `<span class="ap z">${n(1)}<small>${this.d[1].title}</small></span>`; return 'Round 1'; } return s.wins[0] === this.R - 1 && s.wins[1] === this.R - 1 ? 'Round final' : 'Round ' + s.round; }
    if (s.phase === 'fight') return s.pt < 42 ? 'Lutem!' : '';
    if (s.phase === 'finish') { const f = s.f[s.fat].o, ela = ['yuki', 'nox', 'iara', 'loira'].includes(f.c.id); return s.pt > 24 && s.pt < 320 ? `<span class="san">Acabe com ${ela ? 'ela' : 'ele'}!</span>` : ''; }
    if (s.phase === 'fatal') return s.pt > 110 ? `<span class="san">Golpe final</span>` : '';
    if (s.phase === 'ko') { if (s.pt < 74 && s.fatalizou) return ''; if (s.pt < 74) return s.f.some(f => f.hp <= 0) ? 'Nocaute' : 'Tempo!'; if (s.winner < 0) return 'Empate'; const f = s.f[s.winner]; return `${f.c.name} vence<small>${f.hp >= f.max ? 'Vitória perfeita' : 'Round ' + s.round}</small>`; }
    if (s.phase === 'end') return s.over === -2 ? 'Empate' : `${s.f[s.over].c.name} venceu<small>${s.f[s.over].c.fala}</small>`; return '';
  }
  ping(ms, dir) { const t = ms === null ? '' : Math.round(ms) + ' ms'; set(this.png, 't', t); set(this.png, 'ruim', ms > 160); }
  update(s) {
    for (let i = 0; i < 2; i++) {
      const f = s.f[i]; set(this.hp[i], 's', +(f.hp / f.max).toFixed(3)); set(this.ds[i], 's', +(Math.max(f.hp, f.shown) / f.max).toFixed(3)); set(this.gd[i].firstChild, 's', +(f.guard / 100).toFixed(2)); set(this.gd[i], 'cr', f.guard < 35); set(this.fu[i].firstChild, 's', +(f.fury / 100).toFixed(2)); set(this.fu[i], 'mx', f.fury >= 100); set(this.side[i], 'low', f.hp / f.max < .25 && f.hp > 0); set(this.fu[i], 'me', f.fury >= 50);
      this.pip[i].forEach((p, k) => set(p, 'v', k < s.wins[i])); if (f.combo > 1 && f.combo !== this.cn[i]) this.ct[i] = 55; this.cn[i] = f.combo > 1 || !this.ct[i] ? f.combo : this.cn[i]; set(this.cb[i], 'h', this.ct[i] > 0 && this.cn[i] > 1 ? `<b>${this.cn[i]}</b>golpes` : ''); { const E = []; if (s.phase === 'fight') { if (f.inverte > 0) E.push('Controles invertidos'); if (f.bFogo > 0) E.push('Punhos em brasa'); if (f.bRaio > 0) E.push('Sobrecarga'); if (f.bPedra > 0) E.push('Pele de pedra ' + f.bPedra); if (f.bSumir > 0) E.push('Invisível'); if (f.burn > 0) E.push('Queimando'); } set(this.es[i], 't', E.join('  ')); } set(this.gp[i], 't', this.lt[i] > 0 && !(s.sfr > 0) ? this.last[i] : this.gn[i] > 0 ? 'Defesa quebrada' : '');
    }
    set(this.rel, 't', s.opt.time > 900 ? '∞' : String(Math.ceil(s.timer))); const t = this.text(s); if (t !== this._tx) { this._tx = t; this.an.classList.toggle('lo', s.phase === 'end' || s.phase === 'ko' && s.pt >= 74); this.an.innerHTML = t ? `<div>${t}</div>` : ''; this.an.classList.remove('in'); void this.an.offsetWidth; this.an.classList.add('in'); }
  }
}
