// Servidor de salas: junta dois celulares pelo código e repassa os comandos de um para o outro.
// Não guarda nada: a luta é calculada igual nos dois aparelhos.
const http = require('http'), { WebSocketServer } = require('ws');
const salas = new Map(), INST = Math.random().toString(36).slice(2, 8);
const server = http.createServer((q, r) => { r.setHeader('content-type', 'application/json'); r.setHeader('cache-control', 'no-store'); r.end(JSON.stringify({ ok: true, inst: INST, salas: salas.size })); });
const wss = new WebSocketServer({ server, maxPayload: 16 * 1024 });
const manda = (w, o) => { if (w.readyState === 1) w.send(JSON.stringify(o)); };
wss.on('connection', (w, q) => {
  const u = new URL(q.url, 'http://x'), sala = (u.searchParams.get('sala') || '').toUpperCase(), id = u.searchParams.get('id') || '';
  if (!/^[A-Z2-9]{4,8}$/.test(sala) || !/^[a-z0-9]{6,24}$/.test(id)) return w.close(4000, 'sala');
  let S = salas.get(sala); if (!S) salas.set(sala, S = new Map());
  const velho = S.get(id); if (!velho && S.size >= 2) return w.close(4001, 'cheia');
  S.set(id, w); if (velho) velho.close(4002, 'trocado');
  const outros = () => [...S].filter(([k]) => k !== id).map(([, x]) => x);
  manda(w, { t: 'srv', inst: INST, n: S.size }); if (S.size === 2) { manda(w, { t: 'par' }); outros().forEach(x => manda(x, { t: 'par' })); }
  let n = 0, t0 = Date.now(); w.vivo = true; w.on('pong', () => { w.vivo = true; });
  const bate = setInterval(() => { if (!w.vivo) return w.terminate(); w.vivo = false; w.ping(); }, 12000);
  w.on('message', (d, bin) => { const t = Date.now(); if (t - t0 > 1000) { t0 = t; n = 0; } if (++n > 400) return w.close(4003, 'excesso'); for (const x of outros()) if (x.readyState === 1 && x.bufferedAmount < 65536) x.send(d, { binary: bin }); });
  w.on('close', () => { clearInterval(bate); if (S.get(id) === w) { S.delete(id); outros().forEach(x => manda(x, { t: 'saiu' })); if (!S.size && salas.get(sala) === S) salas.delete(sala); } });
  w.on('error', () => { });
});
module.exports = server;
