import { FIGHTERS, byId } from './data.js';
import { Sim, Bot, DT } from './sim.js';
import { View } from './view.js';
import { ARENAS } from './arenas.js';
import { ICO, Pad, keys } from './controles.js';
import { Placar } from './placar.js';
import * as A from './audio.js';
import { CREDITOS } from './creditos.js';
const $ = s => document.querySelector(s), tela = $('#tela'), jogo = $('#jogo'), gl = $('#gl');
const cfg = { som: true, musica: true, vibra: true, rounds: 2, tempo: 60, qual: 'auto', ctrl: 'disc' }; try { Object.assign(cfg, JSON.parse(localStorage.getItem('furia') || '{}')); } catch (e) { }
const save = () => { try { localStorage.setItem('furia', JSON.stringify(cfg)); } catch (e) { } };
let view = null, M = null, modo = 2, nivel = 1, pick = ['brasa', 'yuki'], raf = 0;
const portrait = () => innerHeight > innerWidth, vib = p => { if (cfg.vibra && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { } };
function show(html) { tela.innerHTML = html; tela.scrollTop = 0; return tela.firstElementChild; }
function aviso(t) { const a = $('#aviso'); a.textContent = t; a.hidden = false; clearTimeout(aviso.t); aviso.t = setTimeout(() => a.hidden = true, 3200); }
const on = (root, fn) => root.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { A.unlock(); A.play('ui'); fn(b.dataset.a, b); } });
function full() { try { const d = document.documentElement; if (!document.fullscreenElement && d.requestFullscreen && matchMedia('(pointer: coarse)').matches) d.requestFullscreen({ navigationUI: 'hide' }).catch(() => { }); } catch (e) { } }

// ---------- telas
function titulo() {
  fecharLuta(); A.music('menu');
  on(show(`<section class="tit"><div><h1><span>Fúria</span><span>elemental</span></h1><button class="bt r" data-a="2">Dois jogadores</button><button class="bt" data-a="1">Contra a máquina</button><button class="bt" data-a="como">Como jogar</button><div class="lk"><button data-a="aj">Ajustes</button><button data-a="cr">Créditos</button></div></div></section>`), a => { if (a === '2') { full(); modo = 2; escolha(); } else if (a === '1') { full(); modo = 1; dificuldade(); } else if (a === 'como') comoJogar(titulo); else if (a === 'aj') ajustes(titulo); else creditos(); });
}
function dificuldade() { on(show(`<section class="pau" style="background:var(--ink)"><div><h2>Dificuldade</h2><button class="bt" data-a="0">Fácil</button><button class="bt o" data-a="1">Normal</button><button class="bt" data-a="2">Difícil</button><button class="bt" data-a="v">Voltar</button></div></section>`), a => { if (a === 'v') return titulo(); nivel = +a; escolha(); }); }
const topo = t => `<div class="topo"><h2>${t}</h2><button class="bt" data-a="v">Voltar</button></div>`;
function comoJogar(volta) {
  const r = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;
  on(show(`<section class="pg"><div>${topo('Como jogar')}
  <p>Celular deitado: os dois jogadores ficam lado a lado. Celular em pé, sobre a mesa: um de frente para o outro, e a imagem aparece virada para cada um. Basta girar o aparelho.</p>
  <div class="ic">${[["P", "Soco"], ["K", "Chute"], ["B", "Defesa"], ["S", "Poder"], ["X", "Fúria"]].map(([k, t]) => `<span>${ICO[k]}${t}</span>`).join("")}</div><p>Os botões ficam em uma única linha no rodapé, sem cobrir a luta. O direcional não tem lugar fixo: encoste o dedo em qualquer ponto livre do seu lado e arraste. Em Ajustes dá para deixar os controles invisíveis.</p>
  <h3>Movimento</h3><table>${r('Arrastar para os lados', 'Andar. Dois toques rápidos para o mesmo lado: arrancada.')}${r('Arrastar para cima', 'Pular.')}${r('Arrastar para baixo', 'Agachar. Golpes altos passam por cima.')}</table>
  <h3>Golpes</h3><table>${r('Soco, Soco, Soco', 'Sequência. Dá para misturar com Chute.')}${r('Na direção do rival + Soco ou Chute', 'Golpe pesado, que derruba ou empurra.')}${r('Baixo + Soco', 'Gancho que joga para o alto.')}${r('Baixo + Chute', 'Rasteira.')}${r('Pulo + Soco ou Chute', 'Golpe aéreo.')}</table>
  <h3>Poderes</h3><table>${r('Poder', 'Ataque à distância. Gasta energia, que volta sozinha.')}${r('Na direção do rival + Poder', 'Investida.')}${r('Baixo + Poder', 'Poder de área, contra-ataque ou cura.')}${r('Fúria', 'O botão dourado aparece na mesma linha quando a barra enche. Dar e receber golpes enche a barra.')}</table>
  <h3>Defesa</h3><table>${r('Segurar Defesa', 'Bloqueia, mas gasta a guarda. Se ela acabar, você fica tonto.')}${r('Defesa no instante do golpe', 'Aparo perfeito: o rival fica aberto.')}</table>
  <h3>Teclado</h3><table>${r('Vermelho', 'W A S D para mover, F soco, G chute, H poder, R defesa, T fúria.')}${r('Azul', 'Setas para mover, J soco, K chute, L poder, I defesa, O fúria.')}</table></div></section>`), a => a === 'v' && volta());
}
function ajustes(volta) {
  const D = [['som', 'Efeitos sonoros', [[true, 'Sim'], [false, 'Não']]], ['musica', 'Música', [[true, 'Sim'], [false, 'Não']]], ['vibra', 'Vibração', [[true, 'Sim'], [false, 'Não']]], ['rounds', 'Rounds para vencer', [[1, '1'], [2, '2'], [3, '3']]], ['tempo', 'Tempo do round', [[60, '60 s'], [90, '90 s'], [999, 'Livre']]], ['ctrl', 'Controles na tela', [['disc', 'Discretos'], ['inv', 'Invisíveis']]], ['qual', 'Imagem', [['auto', 'Automática'], ['alta', 'Alta'], ['leve', 'Leve']]]];
  const s = show(`<section class="pg"><div>${topo('Ajustes')}${D.map(([k, t, o]) => `<div class="op"><span>${t}</span><span>${o.map((v, i) => `<button data-a="${k}:${i}" aria-pressed="${cfg[k] === v[0]}">${v[1]}</button>`).join('')}</span></div>`).join('')}<p style="margin-top:14px">Rounds e tempo valem a partir da próxima luta.</p></div></section>`);
  on(s, (a, b) => { if (a === 'v') return volta(); const [k, i] = a.split(':'); cfg[k] = D.find(d => d[0] === k)[2][i][0]; for (const q of b.parentNode.children) q.setAttribute('aria-pressed', q === b); save(); aplica(); });
}
function aplica() { A.setSound(cfg.som); A.setMusic(cfg.musica); jogo.classList.toggle('inv', cfg.ctrl === 'inv'); if (view) { view.setQuality(cfg.qual === 'leve' ? 0 : 1); if (M && !M.run) view.frame(M.sim, 0, 0, 0); } }
function creditos() { on(show(`<section class="pg"><div>${topo('Créditos')}${CREDITOS}</div></section>`), a => a === 'v' && titulo()); }

function escolha() {
  fecharLuta(); A.music('menu'); const pronto = [false, false], pn = i => `<div class="pn p${i + 1}${i && modo === 2 ? ' rot' : ''}" data-i="${i}"><img class="foto" alt=""><div class="tx"><span class="who">${modo === 2 ? 'Jogador ' + (i + 1) : i ? 'Adversário' : 'Você'}</span><h2></h2><div class="es"></div><ul></ul></div><div class="gr">${FIGHTERS.map(f => `<button data-a="${f.id}" aria-label="${f.name}"><img src="assets/ui/${f.id}_m.webp" alt=""></button>`).join('')}<button class="ok" data-a="ok">Pronto</button></div></div>`;
  const s = show(`<section class="sel">${pn(0)}${pn(1)}<button class="vlt" data-a="v">Voltar</button></section>`), P = [...s.querySelectorAll('.pn')];
  const draw = i => { const p = P[i], f = byId[pick[i]]; p.classList.toggle('rdy', pronto[i]); p.querySelector('.foto').src = `assets/ui/${f.id}.webp`; p.querySelector('h2').textContent = f.name; p.querySelector('.es').textContent = `${f.style}. ${f.title}`; p.querySelector('ul').innerHTML = `<li><b>Poder</b> ${f.S.name}</li><li><b>Frente + Poder</b> ${f.fS.name}</li><li><b>Baixo + Poder</b> ${f.dS.name}</li><li><b>Fúria</b> ${f.X.name}</li>`; for (const b of p.querySelectorAll('.gr button')) b.classList.toggle('on', b.dataset.a === f.id); p.querySelector('.ok').textContent = pronto[i] ? 'Trocar' : 'Pronto'; };
  draw(0); draw(1);
  // toque direto (não "click"): os dois podem escolher ao mesmo tempo
  s.addEventListener('pointerdown', e => { const b = e.target.closest('.pn [data-a]'); if (!b) return; e.preventDefault(); toque(b); }); s.addEventListener('keydown', e => { const b = e.target.closest?.('.pn [data-a]'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toque(b); } });
  function toque(b) { const i = +b.closest('.pn').dataset.i, a = b.dataset.a; A.unlock(); if (a === 'ok') { pronto[i] = !pronto[i]; A.play(pronto[i] ? 'pick' : 'ui'); if (pronto[i]) vib(20); draw(i); if (pronto[0] && pronto[1]) setTimeout(() => { if (pronto[0] && pronto[1] && s.isConnected) arena(); }, 380); } else if (!pronto[i]) { pick[i] = a; A.play('ui'); draw(i); } }
  s.querySelector('.vlt').addEventListener('click', () => { A.play('ui'); titulo(); }); s.addEventListener('click', () => A.unlock());
}
function arena() { on(show(`<section class="pg"><div>${topo('Onde vai ser?')}<div class="ar">${ARENAS.map(a => `<button data-a="${a.id}"><img src="assets/ui/a_${a.id}.webp" alt=""><span>${a.nome}</span></button>`).join('')}<button data-a="?"><span>Sortear</span></button></div></div></section>`), a => { if (a === 'v') return escolha(); lutar(a === '?' ? ARENAS[Math.random() * ARENAS.length | 0].id : a); }); }

// ---------- luta
let token = 0;
async function lutar(arenaId) {
  fecharLuta(); const my = ++token; full(); const s = show(`<section class="car"><div class="d">Preparando a arena</div><i><b></b></i></section>`), bar = s.querySelector('b'), pr = v => bar.style.transform = `scaleX(${v})`; pr(.12); A.music('');
  try {
    if (!view) { view = new View(gl, { q: cfg.qual === 'leve' ? 0 : 1 }); gl.addEventListener('webglcontextlost', e => { e.preventDefault(); if (M) pausa(true); }); gl.addEventListener('webglcontextrestored', () => { if (view && view.arena) { const a = view.arena.id; view.arena = null; view.setArena(a); } }); }
    await Promise.all([view.setArena(arenaId).then(() => pr(.45)), view.setFighters(byId[pick[0]], byId[pick[1]])]); pr(.8); if (my !== token) return;
    await new Promise(r => setTimeout(r, 30)); iniciar(arenaId); view.frame(M.sim, 0, 0, 0); if (view.r.compileAsync) await view.r.compileAsync(view.scene, view.cam).catch(() => { }); if (my !== token) return; view.frame(M.sim, 0, .001, .001); pr(1);
  } catch (e) { console.error(e); if (my !== token) return; fecharLuta(); on(show(`<section class="pau" style="background:var(--ink)"><div><h2>Não deu para abrir a luta</h2><p>${view ? 'A conexão falhou ao baixar os lutadores. Verifique a internet e tente de novo.' : 'Este navegador não conseguiu iniciar os gráficos 3D (WebGL). Tente o Chrome ou o Safari atualizados.'}</p><button class="bt r" data-a="t">Tentar de novo</button><button class="bt" data-a="m">Menu</button></div></section>`), a => a === 't' ? lutar(arenaId) : titulo()); return; }
  tela.innerHTML = ''; M.run = true; A.music('luta'); M.last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); if (document.hidden) pausa(true);
}
function iniciar(arenaId) {
  const defs = pick.map(p => byId[p]); M = { sim: new Sim(pick[0], pick[1], { rounds: cfg.rounds, time: cfg.tempo, seed: 1 + Math.random() * 1e9 | 0 }), defs, arenaId, acc: 0, bot: modo === 1 ? new Bot(1, nivel) : null, run: false, pads: [], huds: [], ft: 16, slowN: 0, wake: null };
  M.sim.ev.length = 0; view.vfx.clear(); view.f.forEach(f => f.reset()); jogo.hidden = false; layout(); try { navigator.wakeLock?.request('screen').then(w => { if (M) M.wake = w; else w.release(); }).catch(() => { }); } catch (e) { }
}
function layout() {
  if (!M) return; const W = innerWidth, H = innerHeight, P = portrait(), two = modo === 2, f2f = P && two, cs = getComputedStyle(document.documentElement), px = v => parseFloat(cs.getPropertyValue(v)) || 0; M.pads.forEach(p => p.clear()); jogo.textContent = '';
  const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;visibility:hidden;padding:var(--st) var(--sr) var(--sb) var(--sl)'; jogo.append(probe); const q = getComputedStyle(probe), [st, sr, sb, sl] = ['Top', 'Right', 'Bottom', 'Left'].map(k => parseFloat(q['padding' + k]) || 0); probe.remove();
  M.pads = [0, ...(two ? [1] : [])].map(i => new Pad(i, f2f && i === 1, M.defs[i].color)); M.huds = [new Placar(M.defs, cfg.rounds, false)]; if (f2f) M.huds.push(new Placar(M.defs, cfg.rounds, true)); const S = (e, o) => { for (const k in o) e.style[k] = typeof o[k] === 'number' ? o[k] + 'px' : o[k]; };
  let cv, inset = { t: 0, b: 0 }; const ph = P ? Math.round(Math.max(176, Math.min(230, H * .245))) : Math.min(H * .72, 250);
  if (f2f) { const a = ph + st, b = ph + sb, h = H - a - b, y = Math.floor(h / 2); cv = [0, a, W, y * 2]; S(M.pads[0].el, { left: 0, right: 0, bottom: 0, height: b, paddingBottom: sb }); S(M.pads[1].el, { left: 0, right: 0, top: 0, height: a, paddingBottom: st }); S(M.huds[0].el, { top: a + y, height: y }); S(M.huds[1].el, { top: a, height: y }); inset = { t: 46, b: 0 }; M.huds.forEach(h => h.el.classList.add('ff')); }
  else if (P) { const b = ph + sb + 20; cv = [0, 0, W, H - b]; S(M.pads[0].el, { left: 0, right: 0, bottom: 0, height: b, paddingBottom: sb }); S(M.huds[0].el, { top: st, height: H - b - st }); inset = { t: 60 + st, b: 0 }; }
  else { cv = [0, 0, W, H]; M.pads.forEach((p, i) => S(p.el, two ? { [i ? 'right' : 'left']: 0, width: W / 2, bottom: 0, height: ph + sb, paddingLeft: i ? 0 : sl, paddingRight: i ? sr : 0, paddingBottom: sb } : { left: 0, right: 0, bottom: 0, height: ph + sb, paddingLeft: sl, paddingRight: sr, paddingBottom: sb })); S(M.huds[0].el, { top: st, height: H - st, paddingLeft: sl, paddingRight: sr }); inset = { t: 44 + st, b: 54 + sb }; const g = document.createElement('div'); g.className = 'rodape'; g.style.height = 74 + sb + 'px'; jogo.append(g); }
  jogo.classList.toggle('inv', cfg.ctrl === 'inv'); jogo.classList.toggle('dois', two); M.pads.forEach(p => { p.solid = P; p.el.classList.toggle('solid', P); jogo.append(p.el); }); const vin = document.createElement('div'); vin.className = 'vin'; S(vin, { left: cv[0], top: cv[1], width: cv[2], height: cv[3] }); jogo.prepend(vin); M.huds.forEach(h => jogo.append(h.el)); S(gl, { left: cv[0], top: cv[1], width: cv[2], height: cv[3] }); view.inset = inset; view.resize(cv[2], cv[3], f2f);
  const pz = document.createElement('button'); pz.className = 'pz'; pz.setAttribute('aria-label', 'Pausar'); pz.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pausa(true); }); pz.addEventListener('click', () => pausa(true)); S(pz, f2f ? { left: W / 2 - 24, top: cv[1] + cv[3] / 2 - 22 } : { left: W / 2 - 24, top: st + 38 }); jogo.append(pz); M.pads.forEach(p => { p.measure(); p.status(M.sim.f[p.i]); }); M.fimEl = null; if (M.sim.phase === 'end') fim();
}
function fim() {
  if (!M || M.fimEl) return; M.fimEl = true; const P = portrait(), f2f = P && modo === 2; M.pads.forEach(p => { p.clear(); p.el.hidden = true; });
  for (const r of f2f ? [0, 1] : [0]) { const d = document.createElement('div'); d.className = 'fim' + (r ? ' rot' : '') + (P ? ' solid' : ''); d.style.cssText = `left:0;right:0;${r ? 'top' : 'bottom'}:0;height:${P ? M.pads[r].el.style.height : 'auto'};padding-bottom:calc(14px + var(--sb))`; d.innerHTML = '<button class="bt o" data-a="r">Revanche</button><button class="bt" data-a="t">Trocar lutadores</button><button class="bt" data-a="m">Menu</button>'; on(d, a => { if (a === 'r') { const id = M.arenaId, w = M.wake; w && w.release().catch(() => { }); iniciar(id); M.run = true; M.last = performance.now(); A.music('luta'); } else if (a === 't') escolha(); else titulo(); }); jogo.append(d); }
}
function pausa(v) {
  if (!M || !M.run && v) return; if (v && M.sim.phase === 'end') return; M.run = !v; M.pads.forEach(p => p.clear()); if (!v) { A.suspend(false); tela.innerHTML = ''; M.last = performance.now(); return; }
  A.suspend(true); on(show(`<section class="pau"><div><h2>Pausa</h2><button class="bt o" data-a="c">Continuar</button><button class="bt" data-a="g">Como jogar</button><button class="bt" data-a="a">Ajustes</button><button class="bt" data-a="t">Trocar lutadores</button><button class="bt" data-a="m">Sair da luta</button></div></section>`), a => { const back = () => { M.run = true; pausa(true); }; if (a === 'c') pausa(false); else if (a === 'g') comoJogar(back); else if (a === 'a') ajustes(back); else { A.suspend(false); a === 't' ? escolha() : titulo(); } });
}
function fecharLuta() { token++; cancelAnimationFrame(raf); if (M) { M.wake && M.wake.release().catch(() => { }); M = null; } jogo.hidden = true; jogo.textContent = ''; A.suspend(false); }

const EV = {
  swing: e => A.play('swing', { heavy: e.special ? 2 : e.heavy, pitch: voz(e.i) }), hit: e => { A.play('hit', { p: e.p, elem: e.elem, pitch: voz(e.i) }); vib(e.p > 1 ? 45 : e.p ? 25 : 12); }, block: e => A.play('block'), parry: e => { A.play('parry'); vib(20); }, counter: e => A.play('parry'), gbreak: e => { A.play('gbreak'); vib([40, 30, 60]); M.huds.forEach(h => h.gn[e.i] = 80); },
  special: e => M.huds.forEach(h => h.special(e.i, e.name)), super: e => { A.play('super'); vib(60); }, spawn: e => e.ent.k !== 'zone' && e.ent.k !== 'fx' && A.play('elem', { elem: e.ent.elem }), erupt: e => A.play('elem', { elem: e.ent.elem }), burst: () => { }, clash: () => A.play('gbreak'), heal: e => e.drain || A.play('heal'), freeze: () => A.play('freeze'), thaw: () => A.play('freeze'), blink: e => e.out || A.play('elem', { elem: M.defs[e.i].elem === 'alma' ? 'alma' : 'sombra' }), land: e => A.play('land', { hard: e.hard }), wall: () => A.play('land', { hard: 1 }), dash: () => A.play('swing', { heavy: 0 }), deny: () => A.play('deny'), fight: () => A.play('gong'), ko: () => { A.play('ko'); vib([90, 40, 120]); }, timeup: () => A.play('bell'), roundEnd: () => A.play('crowd', { d: 2.2, g: .3 }), matchEnd: () => A.play('gong'),
}, voz = i => ({ seco: .62, loira: 1.95, cramunhao: .60, saco: .56, yuki: 1.75, nox: 1.6, iara: 1.65, rocha: .74, zhen: .92, volt: 1.08 }[M.defs[i].id] || 1);
function step() {
  const s = M.sim, inp = [M.pads[0].read(), M.bot ? M.bot.think(s) : M.pads[1].read()]; s.tick(inp); M.huds.forEach(h => h.tick());
  if (s.ev.length) { const ev = s.ev.splice(0); for (const e of ev) if (EV[e.e]) EV[e.e](e); view.handle(ev, s); if (ev.some(e => e.e === 'matchEnd')) fim(); }
}
function loop(now) {
  raf = requestAnimationFrame(loop); if (!M || !M.run) return; let raw = (now - M.last) / 1000; M.last = now; const dt = Math.min(.05, Math.max(0, raw)), s = M.sim, sc = s.phase === 'ko' && s.pt < 46 && s.f.some(f => f.hp <= 0) ? .34 : 1; M.acc += dt * sc; let n = 0; while (M.acc >= DT && n < 4) { step(); if (!M) return; M.acc -= DT; n++; } if (n === 4) M.acc = 0;
  // o ajuste de resolução vem antes do desenho: redimensionar apaga a tela
  if (cfg.qual === 'auto' && raw < .25) { M.ft += (raw * 1000 - M.ft) * .04; if (++M.slowN > 75) { if (M.ft > 21 && view.scale > .5) { view.scale = Math.max(.5, view.scale * .84); view.resize(view.w, view.h); M.slowN = 0; M.ft = 17; } else if (M.ft > 26 && view.q > 0) { view.setQuality(0); view.scale = .7; view.resize(view.w, view.h); M.slowN = 0; M.ft = 17; } } }
  view.frame(s, M.acc / DT, s.sfr > 0 ? dt * .35 : dt * sc, dt); M.huds.forEach(h => h.update(s)); M.pads.forEach(p => p.status(s.f[p.i]));
}
addEventListener('pointerup', () => A.unlock(), { passive: true });
let rs = 0; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { if (M) { layout(); if (!M.run) view.frame(M.sim, 0, 0, 0); } }, 90); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (M && M.run) pausa(true); A.suspend(true); } else if (!M || M.run) A.suspend(false); });
addEventListener('keydown', e => { if (e.code === 'Escape' && M) { if (M.run) pausa(true); else if (tela.querySelector('.pau')) pausa(false); } });
for (const n of ['touchstart', 'touchmove']) jogo.addEventListener(n, e => { if (e.cancelable && !e.target.closest('button')) e.preventDefault(); }, { passive: false }); for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault());
addEventListener('contextmenu', e => { if (e.target.closest('#jogo, #gl, .sel')) e.preventDefault(); });
window.__jogo = { get M() { return M; }, get view() { return view; }, lutar, set pick(v) { pick = v; }, set modo(v) { modo = v; }, set nivel(v) { nivel = v; } };
aplica(); titulo();
