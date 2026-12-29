import { FIGHTERS, byId } from './data.js';
import { Sim, Bot, DT } from './sim.js';
import { View } from './view.js';
import { ARENAS } from './arenas.js';
import { ICO, Pad, keys } from './controles.js';
import { Placar } from './placar.js';
import * as A from './audio.js';
import { CREDITOS } from './creditos.js';
import { Rede, Netluta, novaSala, limpaSala, temRede } from './rede.js';
const SITE = 'https://furia-elemental.vercel.app/';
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
  sairOnline(); fecharLuta(); A.music('menu');
  on(show(`<section class="tit"><div><h1><span>Fúria</span><span>elemental</span></h1><button class="bt r" data-a="on">Jogar online</button><button class="bt" data-a="1">Contra a máquina</button><button class="bt" data-a="2">Dois no mesmo celular</button><div class="lk"><button data-a="como">Como jogar</button><button data-a="aj">Ajustes</button><button data-a="cr">Créditos</button></div></div></section>`), a => { if (a === 'on') { full(); online(); } else if (a === '2') { full(); modo = 2; escolha(); } else if (a === '1') { full(); modo = 1; dificuldade(); } else if (a === 'como') comoJogar(titulo); else if (a === 'aj') ajustes(titulo); else creditos(); });
}
function dificuldade() { on(show(`<section class="pau" style="background:var(--ink)"><div><h2>Dificuldade</h2><button class="bt" data-a="0">Fácil</button><button class="bt o" data-a="1">Normal</button><button class="bt" data-a="2">Difícil</button><button class="bt" data-a="v">Voltar</button></div></section>`), a => { if (a === 'v') return titulo(); nivel = +a; escolha(); }); }
const topo = t => `<div class="topo"><h2>${t}</h2><button class="bt" data-a="v">Voltar</button></div>`;
function comoJogar(volta) {
  const r = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;
  on(show(`<section class="pg"><div>${topo('Como jogar')}
  <p>No jogo online cada pessoa usa o próprio celular: um cria a sala e manda o convite, o outro toca no link. Jogue com o celular deitado para a luta ficar maior.</p>
  <div class="ic">${[["P", "Soco"], ["K", "Chute"], ["B", "Defesa"], ["G", "Agarrar"], ["S", "Poder"], ["X", "Fúria"]].map(([k, t]) => `<span>${ICO[k]}${t}</span>`).join("")}</div><p>O direcional não tem lugar fixo: encoste o dedo em qualquer ponto livre do lado esquerdo e arraste. Todos os lutadores têm a mesma vida e o mesmo dano em cada golpe. O que muda são os poderes.</p>
  <h3>Movimento</h3><table>${r('Para os lados', 'Andar. Dois toques rápidos para o mesmo lado: arrancada.')}${r('Para cima', 'Pular. Pulo + Chute passa por cima da defesa agachada.')}${r('Para baixo', 'Agachar. Escapa de golpes altos e de agarrões.')}</table>
  <h3>Golpes</h3><table>${r('Soco, Soco, Soco', 'Sequência. Pode digitar tudo de uma vez e misturar com Chute.')}${r('Baixo + Soco', 'Gancho que joga para o alto. Emende outros golpes antes de o rival cair.')}${r('Baixo + Chute', 'Rasteira. Passa pela defesa em pé: defenda agachado.')}${r('Frente + Soco ou Chute', 'Golpe pesado.')}${r('Agarrar', 'Agarra e arremessa, mesmo quem está defendendo. Aperte Agarrar na mesma hora para escapar.')}</table>
  <h3>Poderes</h3><table>${r('Poder', 'Cada lutador tem quatro: parado, frente, trás e baixo + Poder. O nome aparece em cima dos botões.')}${r('Poder fortalecido', 'Toque duas vezes em Poder: gasta um quarto da Fúria e o golpe sai maior e mais forte.')}${r('Fúria cheia', 'Especial máximo, com raio-X do impacto.')}${r('Fúria pela metade', 'Apanhando, toque em Fúria para escapar da sequência.')}${r('Acabe com ele!', 'Depois de vencer o último round, toque em Fúria para o golpe final.')}</table>
  <h3>Defesa</h3><table>${r('Segurar Defesa', 'Bloqueia quase tudo, mas gasta a guarda. Se ela acabar, você fica tonto.')}${r('Defesa no instante do golpe', 'Aparo perfeito: o rival fica aberto.')}</table>
  <h3>Poderes de cada um</h3><table>${FIGHTERS.map(f => r(f.name, `<b>Poder</b> ${f.S.name}. <b>Frente</b> ${f.fS.name}. <b>Baixo</b> ${f.dS.name}. <b>Trás</b> ${f.bS.name}: ${f.bS.info.toLowerCase()}. <b>Fúria</b> ${f.X.name}.`)).join('')}</table>
  <h3>Dois no mesmo celular</h3><p>Deitado, lado a lado; em pé sobre a mesa, frente a frente. Nesse modo, agarrar é Soco + Chute juntos.</p>
  <h3>Teclado</h3><table>${r('Sozinho ou online', 'Setas ou W A S D para mover. J soco, K chute, L poder, I defesa, U agarrar, O fúria.')}${r('Dois no mesmo computador', 'Vermelho: W A S D, F soco, G chute, H poder, R defesa, E agarrar, T fúria. Azul: setas, J, K, L, I, U, O.')}</table></div></section>`), a => a === 'v' && volta());
}
function ajustes(volta) {
  const D = [['som', 'Efeitos sonoros', [[true, 'Sim'], [false, 'Não']]], ['musica', 'Música', [[true, 'Sim'], [false, 'Não']]], ['vibra', 'Vibração', [[true, 'Sim'], [false, 'Não']]], ['rounds', 'Rounds para vencer', [[1, '1'], [2, '2'], [3, '3']]], ['tempo', 'Tempo do round', [[60, '60 s'], [90, '90 s'], [999, 'Livre']]], ['ctrl', 'Controles na tela', [['disc', 'Discretos'], ['inv', 'Invisíveis']]], ['qual', 'Imagem', [['auto', 'Automática'], ['alta', 'Alta'], ['leve', 'Leve']]]];
  const s = show(`<section class="pg"><div>${topo('Ajustes')}${D.map(([k, t, o]) => `<div class="op"><span>${t}</span><span>${o.map((v, i) => `<button data-a="${k}:${i}" aria-pressed="${cfg[k] === v[0]}">${v[1]}</button>`).join('')}</span></div>`).join('')}<p style="margin-top:14px">Rounds e tempo valem a partir da próxima luta.</p></div></section>`);
  on(s, (a, b) => { if (a === 'v') return volta(); const [k, i] = a.split(':'); cfg[k] = D.find(d => d[0] === k)[2][i][0]; for (const q of b.parentNode.children) q.setAttribute('aria-pressed', q === b); if (k === 'qual') { delete cfg.niv; AQ.quedas = 0; AQ.para = false; AQ.teto = TOPO; } save(); aplica(); });
}
// Qualidade automática: desce um degrau quando o aparelho não acompanha e volta a subir quando sobra folga, sem insistir no degrau que já falhou.
const TOPO = 5, INI = 4, AQ = { quedas: 0, base: 0, teto: TOPO, bom: 0, para: false }; delete cfg.esc; delete cfg.q0;
function adapta(ms) {
  M.ft += (Math.min(ms, 60) - M.ft) * .06; /* um engasgo isolado não conta */  if (AQ.para || ++M.slowN < (M.ft > 30 ? 30 : 50)) return;
  const muda = n => { view.setQuality(n); M.slowN = 0; M.ft = 17; AQ.bom = 0; cfg.niv = n; save(); };
  if (M.ft > 20.5 && view.nivel > 0) { if (!AQ.quedas) AQ.base = M.ft; const lento = M.ft; AQ.quedas++; AQ.teto = Math.max(0, view.nivel - 1);
    if (AQ.quedas > 3 && lento > AQ.base * .93) { AQ.para = true; AQ.teto = TOPO; return muda(INI); } // baixar a imagem não adiantou (economia de bateria trava em 30 quadros): melhor bonita
    return muda(Math.max(0, view.nivel - (lento > 34 ? 2 : 1))); }
  if (M.ft < 17.6) AQ.bom++; else AQ.bom = 0;
  if (AQ.bom > 420 && view.nivel < AQ.teto && M.sim.phase !== 'fight') muda(view.nivel + 1); // sobe só entre os rounds, para não engasgar a luta
}
const nivelQ = () => cfg.qual === 'leve' ? 0 : cfg.qual === 'alta' ? TOPO : cfg.niv >= 0 && cfg.niv <= TOPO ? cfg.niv : INI;
function aplica() { A.setSound(cfg.som); A.setMusic(cfg.musica); jogo.classList.toggle('inv', cfg.ctrl === 'inv'); if (view) { const n = nivelQ(); if (view.nivel !== n) view.setQuality(n); if (M && !M.run) view.frame(M.sim, 0, 0, 0); } }
function creditos() { on(show(`<section class="pg"><div>${topo('Créditos')}${CREDITOS}</div></section>`), a => a === 'v' && titulo()); }

function escolha() {
  fecharLuta(); A.music('menu'); const on3 = modo === 3, eu = on3 ? O.eu : 0, pronto = [false, false], pn = i => `<div class="pn p${i + 1}${i && modo === 2 ? ' rot' : ''}${on3 && i !== eu ? ' outro' : ''}" data-i="${i}"><img class="foto" alt=""><div class="tx"><span class="who">${modo === 2 ? 'Jogador ' + (i + 1) : i !== eu ? 'Adversário' : 'Você'}</span><h2></h2><div class="es"></div><ul></ul></div><div class="gr">${FIGHTERS.map(f => `<button data-a="${f.id}" aria-label="${f.name}"><img src="assets/ui/${f.id}_m.webp" alt=""></button>`).join('')}<button class="ok" data-a="ok">Pronto</button></div></div>`;
  const s = show(`<section class="sel${on3 ? ' on3' : ''}">${pn(0)}${pn(1)}<button class="vlt" data-a="v">Voltar</button></section>`), P = [...s.querySelectorAll('.pn')];
  const draw = i => { const p = P[i], f = byId[pick[i]]; p.classList.toggle('rdy', pronto[i]); p.querySelector('.foto').src = `assets/ui/${f.id}.webp`; p.querySelector('h2').textContent = f.name; p.querySelector('.es').textContent = `${f.style}. ${f.title}`; p.querySelector('ul').innerHTML = `<li><b>Poder</b> ${f.S.name}</li><li><b>Frente + Poder</b> ${f.fS.name}</li><li><b>Baixo + Poder</b> ${f.dS.name}</li><li><b>Trás + Poder</b> ${f.bS.name}</li><li><b>Fúria</b> ${f.X.name}</li>`; for (const b of p.querySelectorAll('.gr button')) b.classList.toggle('on', b.dataset.a === f.id); p.querySelector('.ok').textContent = pronto[i] ? 'Trocar' : 'Pronto'; if (on3) p.querySelector('.who').textContent = (i === eu ? 'Você' : 'Adversário') + (pronto[i] ? ': pronto' : ''); };
  if (on3) { const diz = () => O && O.r.manda({ t: 'pick', id: pick[eu], ok: pronto[eu] }); O.diz = diz; O.pick = m => { if (!s.isConnected) return; pick[1 - eu] = m.id; pronto[1 - eu] = m.ok; draw(1 - eu); segue(); }; }
  const segue = () => { if (pronto[0] && pronto[1]) setTimeout(() => { if (!pronto[0] || !pronto[1] || !s.isConnected) return; if (on3 && !O.r.host) espera('O outro jogador está escolhendo a arena'); else arena(); }, 380); };
  draw(0); draw(1);
  // toque direto (não "click"): os dois podem escolher ao mesmo tempo
  s.addEventListener('pointerdown', e => { const b = e.target.closest('.pn [data-a]'); if (!b) return; e.preventDefault(); toque(b); }); s.addEventListener('keydown', e => { const b = e.target.closest?.('.pn [data-a]'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toque(b); } });
  function toque(b) { const i = +b.closest('.pn').dataset.i, a = b.dataset.a; A.unlock(); if (on3 && i !== eu) return; if (a === 'ok') { pronto[i] = !pronto[i]; A.play(pronto[i] ? 'pick' : 'ui'); if (pronto[i]) vib(20); draw(i); segue(); } else if (!pronto[i]) { pick[i] = a; A.play('ui'); draw(i); } if (on3) O.diz(); }
  s.querySelector('.vlt').addEventListener('click', () => { A.play('ui'); titulo(); }); s.addEventListener('click', () => A.unlock());
}
function arena() { on(show(`<section class="pg"><div>${topo('Onde vai ser?')}<div class="ar">${ARENAS.map(a => `<button data-a="${a.id}"><img src="assets/ui/a_${a.id}.webp" alt=""><span>${a.nome}</span></button>`).join('')}<button data-a="?"><span>Sortear</span></button></div></div></section>`), a => { if (modo === 3) { if (!O) return titulo(); if (a === 'v') { O.r.manda({ t: 'troca' }); return escolha(); } return O.lanca(a === '?' ? ARENAS[Math.random() * ARENAS.length | 0].id : a); } if (a === 'v') return escolha(); lutar(a === '?' ? ARENAS[Math.random() * ARENAS.length | 0].id : a); }); }

// ---------- luta
let token = 0;
async function lutar(arenaId, ini) {
  fecharLuta(); const my = ++token; full(); const s = show(`<section class="car"><div class="d">Preparando a arena</div><i><b></b></i></section>`), bar = s.querySelector('b'), pr = v => bar.style.transform = `scaleX(${v})`; pr(.12); A.music('');
  try {
    if (!view) { view = new View(gl, { q: nivelQ() }); gl.addEventListener('webglcontextlost', e => { e.preventDefault(); if (M) pausa(true); }); gl.addEventListener('webglcontextrestored', () => { if (view && view.arena) { const a = view.arena.id; view.arena = null; view.setArena(a); } }); }
    await Promise.all([view.setArena(arenaId).then(() => pr(.45)), view.setFighters(byId[pick[0]], byId[pick[1]])]); pr(.8); if (my !== token) return;
    await new Promise(r => setTimeout(r, 30)); iniciar(arenaId, ini); view.frame(M.sim, 0, 0, 0); if (view.r.compileAsync) await view.r.compileAsync(view.scene, view.cam).catch(() => { }); if (my !== token) return; view.frame(M.sim, 0, .001, .001); pr(1);
  } catch (e) { console.error(e); if (my !== token) return; fecharLuta(); on(show(`<section class="pau" style="background:var(--ink)"><div><h2>Não deu para abrir a luta</h2><p>${view ? 'A conexão falhou ao baixar os lutadores. Verifique a internet e tente de novo.' : 'Este navegador não conseguiu iniciar os gráficos 3D (WebGL). Tente o Chrome ou o Safari atualizados.'}</p><button class="bt r" data-a="t">Tentar de novo</button><button class="bt" data-a="m">Menu</button></div></section>`), a => a === 't' ? lutar(arenaId, ini) : titulo()); return; }
  if (ini) return O && O.carregou();
  tela.innerHTML = ''; M.run = true; A.music('luta'); M.last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); if (document.hidden) pausa(true);
}

// ---------- online
let O = null;
function sairOnline() { if (!O) return; const r = O.r; r.manda({ t: 'tchau' }); setTimeout(() => r.fecha(), 200); O = null; if (modo === 3) modo = 1; try { history.replaceState(null, '', location.pathname); } catch (e) { } }
function espera(t, sub = '') { return show(`<section class="car"><div class="d">${t}</div><p>${sub}</p><button class="bt" data-a="v">Sair da sala</button></section>`).addEventListener('click', e => e.target.closest('[data-a]') && titulo()); }
function online(erro = '') {
  sairOnline(); fecharLuta(); A.music('menu');
  if (!temRede()) return on(show(`<section class="pg"><div>${topo('Jogar online')}<p>O modo online funciona no endereço próprio do jogo. Abra este link nos dois celulares:</p><p><a class="bt r" href="${SITE}" target="_blank" rel="noopener">${SITE.replace(/https:\/\/|\/$/g, '')}</a></p></div></section>`), a => a === 'v' && titulo());
  const s = show(`<section class="pg onl"><div>${topo('Jogar online')}${erro ? `<p class="err">${erro}</p>` : ''}<div class="du"><div><h3>Chamar um amigo</h3><p>Crie a sala e mande o convite. Cada um joga no próprio celular.</p><button class="bt r" data-a="cria">Criar sala</button></div><form><h3>Entrar em uma sala</h3><p>Digite o código de quatro letras que você recebeu.</p><input name="c" aria-label="Código da sala" maxlength="4" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="ABCD"><button class="bt o" data-a="entra">Entrar</button></form></div></div></section>`), inp = s.querySelector('input');
  inp.addEventListener('input', () => { inp.value = limpaSala(inp.value); }); s.querySelector('form').addEventListener('submit', e => { e.preventDefault(); vai(); });
  const vai = () => { const c = limpaSala(inp.value); if (c.length < 4) { inp.focus(); return aviso('O código tem quatro letras ou números.'); } sala(c, false); };
  on(s, a => { if (a === 'v') titulo(); else if (a === 'cria') sala(novaSala(), true); });
}
function sala(cod, host) {
  sairOnline(); fecharLuta(); const link = `${location.origin}/?sala=${cod}`; try { history.replaceState(null, '', '/?sala=' + cod); } catch (e) { }
  const o = O = { sala: cod, eu: host ? 0 : 1, n: 0, pr: 0, quero: 0, quer: 0, nd: 0 }, vivo = () => O === o;
  const tela1 = () => { const s = show(`<section class="pg sala"><div>${topo(host ? 'Sala criada' : 'Entrando na sala')}<div class="cod">${cod}</div>${host ? `<p>Mande o convite. Quando a outra pessoa abrir o link, a escolha de lutadores começa sozinha.</p><div class="du2"><button class="bt r" data-a="zap">Enviar convite</button><button class="bt" data-a="copia">Copiar link</button></div>` : ''}<p class="stt" role="status">Conectando…</p></div></section>`); on(s, async a => { if (a === 'v') return online(); const t = `Vem lutar comigo no Fúria elemental! Sala ${cod}`; if (a === 'zap' && navigator.share) { try { await navigator.share({ title: 'Fúria elemental', text: t, url: link }); return; } catch (e) { if (e.name === 'AbortError') return; } } try { await navigator.clipboard.writeText(a === 'zap' ? `${t}\n${link}` : link); aviso('Link copiado. Cole na conversa com a outra pessoa.'); } catch (e) { aviso(link); } }); };
  const stt = t => { const e = tela.querySelector('.stt'); if (e) e.textContent = t; };
  tela1(); clearTimeout(o.tm);
  o.sumiu = () => { clearTimeout(o.tm); o.tm = setTimeout(() => { if (!vivo() || o.r.outro === null) return; o.r.outro = null; fecharLuta(); tela1(); stt('A outra pessoa saiu. A sala continua aberta esperando.'); }, 20000); };
  o.lanca = arena => { const ini = { t: 'ini', n: o.nd = (o.nd + 1) & 255, seed: 1 + Math.random() * 1e9 | 0, arena, pick: [...pick], rounds: cfg.rounds, time: cfg.tempo }; o.r.manda(ini); o.abre(ini); };
  o.abre = ini => { const igual = M && M.arenaId === ini.arena && M.defs.every((d, i) => d.id === ini.pick[i]); o.n = ini.n; o.quero = o.quer = 0; o.eupr = 0; pick = [...ini.pick]; modo = 3; if (igual) { M.wake && M.wake.release().catch(() => { }); iniciar(ini.arena, ini); view.frame(M.sim, 0, 0, 0); o.carregou(); } else lutar(ini.arena, ini); };
  o.carregou = () => { o.eupr = 1; o.r.manda({ t: 'pronta', n: o.n }); if (o.pr === o.n) o.vale(); else espera('Esperando o outro jogador', 'O outro celular ainda está carregando a arena.'); };
  o.vale = () => { if (!M || !o.eupr) return; tela.innerHTML = ''; M.run = true; M.vivoT = M.last = performance.now(); A.music('luta'); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); };
  o.vaiRev = () => { if (o.quero && o.quer && o.r.host && M) o.lanca(M.arenaId); };
  o.r = new Rede(cod, host, {
    estado(e) {
      if (!vivo()) return; if (e === 'sala') stt('Esperando a outra pessoa entrar…');
      else if (e === 'par') { clearTimeout(o.tm); o.eu = o.r.host ? 0 : 1; o.nd = o.n = 0; o.pr = 0; modo = 3; A.play('pick'); vib(30); if (o.eu !== (host ? 0 : 1)) host = !host; escolha(); o.diz(); }
      else if (e === 'voltou' || e === 'direto') clearTimeout(o.tm); else if (e === 'saiu' || e === 'caiu') { if (o.r.outro) { aviso(e === 'saiu' ? 'O outro jogador perdeu a conexão. Esperando voltar…' : 'Sua conexão caiu. Reconectando…'); o.sumiu(); } else stt('Conectando…'); }
      else if (e === 'cheia') online('Esta sala já tem dois jogadores. Crie outra ou confira o código.'); else if (e === 'versao') online('Os dois celulares estão com versões diferentes do jogo. Recarregue a página nos dois.');
    },
    msg(m) {
      if (!vivo()) return; clearTimeout(o.tm);
      if (m.t === 'pick') { if (byId[m.id]) { pick[1 - o.eu] = m.id; o.pick && o.pick(m); } } else if (m.t === 'ini') { if (m.pick.every(p => byId[p]) && ARENAS.some(a => a.id === m.arena)) o.abre(m); }
      else if (m.t === 'pronta') { o.pr = m.n; if (o.eupr && m.n === o.n && M && !M.run) o.vale(); } else if (m.t === 'rev') { o.quer = 1; if (!o.quero) aviso('O outro jogador quer revanche!'); o.vaiRev(); }
      else if (m.t === 'troca') { escolha(); o.diz(); } else if (m.t === 'tchau') { o.r.outro = null; fecharLuta(); tela1(); stt('A outra pessoa saiu. A sala continua aberta esperando.'); } else if (m.t === 'oculto') aviso('O outro jogador minimizou o jogo.');
    },
    cmd(v) { if (vivo() && M && M.net) M.net.recebe(v); },
  });
}
function vigia(now) { // aviso discreto quando os comandos do outro celular param de chegar
  const p = now - M.vivoT > 900; if (p !== !!M.esp) { if (p) { M.esp = document.createElement('div'); M.esp.className = 'esp'; M.esp.textContent = 'Esperando o outro jogador…'; jogo.append(M.esp); } else { M.esp.remove(); M.esp = null; } }
  if (now - (M.pgT || 0) > 700) { M.pgT = now; M.huds[0].ping(O ? O.r.rtt : null); } if (M.net.dessinc && O && !M.avisou) { M.avisou = 1; aviso('Os dois celulares saíram de sincronia. Voltando para a escolha.'); if (O.r.host) { O.r.manda({ t: 'troca' }); setTimeout(escolha, 50); } }
}
function iniciar(arenaId, ini) {
  const defs = pick.map(p => byId[p]); M = { sim: new Sim(pick[0], pick[1], ini ? { rounds: ini.rounds, time: ini.time, seed: ini.seed } : { rounds: cfg.rounds, time: cfg.tempo, seed: 1 + Math.random() * 1e9 | 0 }), defs, arenaId, acc: 0, bot: modo === 1 ? new Bot(1, nivel) : null, run: false, pads: [], huds: [], ft: 16, slowN: 0, wake: null, rounds: ini ? ini.rounds : cfg.rounds, net: null, eu: ini ? O.eu : modo === 1 ? 0 : -1 }; if (ini) { M.net = new Netluta(M.sim, O.eu, O.r, ini.n); M.vivoT = performance.now(); }
  M.sim.ev.length = 0; view.vfx.clear(); view.f.forEach(f => f.reset()); jogo.hidden = false; layout(); try { navigator.wakeLock?.request('screen').then(w => { if (M) M.wake = w; else w.release(); }).catch(() => { }); } catch (e) { }
}
function layout() {
  if (!M) return; const W = innerWidth, H = innerHeight, P = portrait(), two = modo === 2, f2f = P && two, cs = getComputedStyle(document.documentElement), px = v => parseFloat(cs.getPropertyValue(v)) || 0; M.pads.forEach(p => p.clear()); jogo.textContent = '';
  const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;visibility:hidden;padding:var(--st) var(--sr) var(--sb) var(--sl)'; jogo.append(probe); const q = getComputedStyle(probe), [st, sr, sb, sl] = ['Top', 'Right', 'Bottom', 'Left'].map(k => parseFloat(q['padding' + k]) || 0); probe.remove();
  M.pads = [0, ...(two ? [1] : [])].map(i => { const q = modo === 3 ? O.eu : i; return new Pad(q, f2f && i === 1, M.defs[q].color, { solo: !two, def: M.defs[q] }); }); M.huds = [new Placar(M.defs, M.rounds, false, M.eu)]; if (f2f) M.huds.push(new Placar(M.defs, M.rounds, true)); const S = (e, o) => { for (const k in o) e.style[k] = typeof o[k] === 'number' ? o[k] + 'px' : o[k]; };
  let cv, inset = { t: 0, b: 0 }; const ph = P ? Math.round(Math.max(176, Math.min(230, H * .245))) : Math.min(H * .72, 250);
  if (f2f) { const a = ph + st, b = ph + sb, h = H - a - b, y = Math.floor(h / 2); cv = [0, a, W, y * 2]; S(M.pads[0].el, { left: 0, right: 0, bottom: 0, height: b, paddingBottom: sb }); S(M.pads[1].el, { left: 0, right: 0, top: 0, height: a, paddingBottom: st }); S(M.huds[0].el, { top: a + y, height: y }); S(M.huds[1].el, { top: a, height: y }); inset = { t: 46, b: 0 }; M.huds.forEach(h => h.el.classList.add('ff')); }
  else if (P) { const b = ph + sb + 20; cv = [0, 0, W, H - b]; S(M.pads[0].el, { left: 0, right: 0, bottom: 0, height: b, paddingBottom: sb }); S(M.huds[0].el, { top: st, height: H - b - st }); inset = { t: 60 + st, b: 0 }; }
  else { cv = [0, 0, W, H]; M.pads.forEach((p, i) => S(p.el, two ? { [i ? 'right' : 'left']: 0, width: W / 2, bottom: 0, height: ph + sb, paddingLeft: i ? 0 : sl, paddingRight: i ? sr : 0, paddingBottom: sb } : { left: 0, right: 0, bottom: 0, height: ph + sb, paddingLeft: sl, paddingRight: sr, paddingBottom: sb })); S(M.huds[0].el, { top: st, height: H - st, paddingLeft: sl, paddingRight: sr }); inset = { t: 44 + st, b: 54 + sb }; const g = document.createElement('div'); g.className = 'rodape'; g.style.height = 74 + sb + 'px'; jogo.append(g); }
  jogo.classList.toggle('inv', cfg.ctrl === 'inv'); jogo.classList.toggle('dois', two); M.pads.forEach(p => { p.solid = P; p.el.classList.toggle('solid', P); jogo.append(p.el); }); const vin = document.createElement('div'); vin.className = 'vin'; S(vin, { left: cv[0], top: cv[1], width: cv[2], height: cv[3] }); jogo.prepend(vin); M.huds.forEach(h => jogo.append(h.el)); S(gl, { left: cv[0], top: cv[1], width: cv[2], height: cv[3] }); view.inset = inset; view.resize(cv[2], cv[3], f2f);
  const pz = document.createElement('button'); pz.className = 'pz'; pz.setAttribute('aria-label', 'Pausar'); pz.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pausa(true); }); pz.addEventListener('click', () => pausa(true)); S(pz, f2f ? { left: W / 2 - 24, top: cv[1] + cv[3] / 2 - 22 } : { left: W / 2 - 24, top: st + 38 }); jogo.append(pz); M.pads.forEach(p => { p.measure(); p.status(M.sim.f[p.i], M.sim); }); M.fimEl = null; if (M.sim.phase === 'end') fim();
}
function fim() {
  if (!M || M.fimEl) return; M.fimEl = true; const P = portrait(), f2f = P && modo === 2; M.pads.forEach(p => { p.clear(); p.el.hidden = true; });
  for (const r of f2f ? [0, 1] : [0]) { const d = document.createElement('div'); d.className = 'fim' + (r ? ' rot' : '') + (P ? ' solid' : ''); d.style.cssText = `left:0;right:0;${r ? 'top' : 'bottom'}:0;height:${P ? M.pads[r].el.style.height : 'auto'};padding-bottom:calc(14px + var(--sb))`; d.innerHTML = '<button class="bt o" data-a="r">Revanche</button><button class="bt" data-a="t">Trocar lutadores</button><button class="bt" data-a="m">Menu</button>'; on(d, (a, b) => { if (modo === 3) { if (a === 'r') { b.textContent = 'Esperando o outro…'; O.quero = 1; O.r.manda({ t: 'rev' }); O.vaiRev(); } else if (a === 't') { O.r.manda({ t: 'troca' }); escolha(); } else titulo(); return; } if (a === 'r') { const id = M.arenaId, w = M.wake; w && w.release().catch(() => { }); iniciar(id); M.run = true; M.last = performance.now(); A.music('luta'); } else if (a === 't') escolha(); else titulo(); }); jogo.append(d); }
}
function menuOnline() { if (tela.querySelector('.pau')) return tela.innerHTML = ''; on(show(`<section class="pau lev"><div><h2>Sala ${O.sala}</h2><p>No jogo online a luta não para.</p><button class="bt o" data-a="c">Voltar à luta</button><button class="bt" data-a="m">Sair da sala</button></div></section>`), a => { if (a === 'c') tela.innerHTML = ''; else titulo(); }); }
function pausa(v) {
  if (M && M.net) return v && M.run && M.sim.phase !== 'end' ? menuOnline() : 0;
  if (!M || !M.run && v) return; if (v && M.sim.phase === 'end') return; M.run = !v; M.pads.forEach(p => p.clear()); if (!v) { A.suspend(false); tela.innerHTML = ''; M.last = performance.now(); return; }
  A.suspend(true); on(show(`<section class="pau"><div><h2>Pausa</h2><button class="bt o" data-a="c">Continuar</button><button class="bt" data-a="g">Como jogar</button><button class="bt" data-a="a">Ajustes</button><button class="bt" data-a="t">Trocar lutadores</button><button class="bt" data-a="m">Sair da luta</button></div></section>`), a => { const back = () => { M.run = true; pausa(true); }; if (a === 'c') pausa(false); else if (a === 'g') comoJogar(back); else if (a === 'a') ajustes(back); else { A.suspend(false); a === 't' ? escolha() : titulo(); } });
}
function fecharLuta() { token++; cancelAnimationFrame(raf); if (M) { M.wake && M.wake.release().catch(() => { }); M = null; } jogo.hidden = true; jogo.textContent = ''; A.suspend(false); }

const EV = {
  swing: e => A.play('swing', { heavy: e.special ? 2 : e.heavy, pitch: voz(e.i) }), hit: e => { A.play('hit', { p: e.p, elem: e.elem, pitch: voz(e.i) }); vib(e.p > 1 ? 45 : e.p ? 25 : 12); }, block: e => A.play('block'), parry: e => { A.play('parry'); vib(20); }, counter: e => A.play('parry'), gbreak: e => { A.play('gbreak'); vib([40, 30, 60]); M.huds.forEach(h => h.gn[e.i] = 80); },
  special: e => M.huds.forEach(h => h.special(e.i, e.name)), forte: e => { M.huds.forEach(h => h.special(e.i, e.name + ' +')); A.play('super'); vib(35); }, super: e => { A.play('super'); vib(60); }, spawn: e => e.ent.k !== 'zone' && e.ent.k !== 'fx' && A.play('elem', { elem: e.ent.elem }), erupt: e => A.play('elem', { elem: e.ent.elem }), burst: () => { }, clash: () => A.play('gbreak'), heal: e => e.drain || A.play('heal'), freeze: () => A.play('freeze'), thaw: () => A.play('freeze'), blink: e => e.out || A.play('elem', { elem: M.defs[e.i].elem === 'alma' ? 'alma' : 'sombra' }), land: e => A.play('land', { hard: e.hard }), wall: () => A.play('land', { hard: 1 }), dash: () => A.play('swing', { heavy: 0 }), deny: e => { if (M.eu < 0 || e.i === M.eu) A.play('deny'); }, grab: () => A.play('block'), tech: () => A.play('parry'), escape: () => { A.play('super'); vib(50); }, buff: e => A.play('elem', { elem: M.defs[e.i].elem }), possui: () => A.play('elem', { elem: 'alma' }), xray: () => { A.play('gbreak'); vib([60, 40, 90]); }, finish: () => { A.play('ko'); vib([80, 40, 80]); }, fatal: () => A.play('super'), fatalHit: e => { A.play('elem', { elem: e.elem }); A.play('ko'); vib([120, 50, 200]); }, fight: () => A.play('gong'), ko: () => { A.play('ko'); vib([90, 40, 120]); }, timeup: () => A.play('bell'), roundEnd: () => A.play('crowd', { d: 2.2, g: .3 }), matchEnd: () => A.play('gong'),
}, voz = i => ({ seco: .62, loira: 1.95, cramunhao: .60, saco: .56, yuki: 1.75, nox: 1.6, iara: 1.65, rocha: .74, zhen: .92, volt: 1.08 }[M.defs[i].id] || 1);
function mostra(ev) { const s = M.sim; if (ev.length) { for (const e of ev) if (EV[e.e]) EV[e.e](e); view.handle(ev, s); if (ev.some(e => e.e === 'matchEnd')) fim(); } }
function stepNet() { // um quadro da luta online; false = falta o comando do outro celular
  const s = M.sim, an = s.f.map(f => f.x + f.vx / 60), ev = M.net.passo(() => M.pads[0].read()); if (!ev) return false; M.vivoT = performance.now(); M.huds.forEach(h => h.tick());
  if (ev.refez) { view.vfx.concilia(s.ents); s.f.forEach((f, i) => { const d = an[i] - f.x; if (Math.abs(d) > .015 && Math.abs(d) < 1.2) view.f[i].desl += d; }); } mostra(ev); if (ev.refez) view.vfx.concilia(s.ents); return true;
}
function step() {
  const s = M.sim, inp = [M.pads[0].read(), M.bot ? M.bot.think(s) : M.pads[1].read()]; s.tick(inp); M.huds.forEach(h => h.tick());
  mostra(s.ev.splice(0));
}
function loop(now) {
  raf = requestAnimationFrame(loop); if (!M || !M.run) return; let raw = (now - M.last) / 1000; M.last = now; const dt = Math.min(.05, Math.max(0, raw)), s = M.sim, sc = s.phase === 'ko' && s.pt < 46 && s.f.some(f => f.hp <= 0) && !s.fatalizou || s.phase === 'finish' && s.pt < 26 ? .34 : 1; let n = 0;
  if (M.net) { const ad = M.net.adianta(); M.acc += dt * sc * (ad > 1 ? 1 - Math.min(.12, (ad - 1) * .03) : 1); while (M.acc >= DT && n < 5) { if (!stepNet()) { M.acc = Math.min(M.acc, DT); break; } if (!M) return; M.acc -= DT; n++; } vigia(now); }
  else { M.acc += dt * sc; while (M.acc >= DT && n < 4) { step(); if (!M) return; M.acc -= DT; n++; } } if (n >= 4) M.acc = Math.min(M.acc, DT * .5);
  // o ajuste de resolução vem antes do desenho: redimensionar apaga a tela
  if (cfg.qual === 'auto' && raw < .25) adapta(raw * 1000);
  view.frame(s, M.acc / DT, s.sfr > 0 ? dt * .35 : dt * sc, dt); M.huds.forEach(h => h.update(s)); M.pads.forEach(p => p.status(s.f[p.i], s));
}
addEventListener('pointerup', () => A.unlock(), { passive: true });
let rs = 0; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { if (M) { layout(); if (!M.run) view.frame(M.sim, 0, 0, 0); } }, 90); });
document.addEventListener('visibilitychange', () => { if (O) O.r.manda({ t: document.hidden ? 'oculto' : 'volta' }); if (document.hidden) { if (M && M.run && !M.net) pausa(true); A.suspend(true); } else if (!M || M.run) A.suspend(false); });
addEventListener('keydown', e => { if (e.code === 'Escape' && M) { if (M.run) pausa(true); else if (tela.querySelector('.pau')) pausa(false); } });
for (const n of ['touchstart', 'touchmove']) jogo.addEventListener(n, e => { if (e.cancelable && !e.target.closest('button')) e.preventDefault(); }, { passive: false }); for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault());
addEventListener('contextmenu', e => { if (e.target.closest('#jogo, #gl, .sel')) e.preventDefault(); });
window.__jogo = { get M() { return M; }, get view() { return view; }, lutar, set pick(v) { pick = v; }, set modo(v) { modo = v; }, set nivel(v) { nivel = v; } };
aplica(); { const c = limpaSala(new URLSearchParams(location.search).get('sala')); if (c.length === 4 && temRede()) sala(c, false); else titulo(); }
