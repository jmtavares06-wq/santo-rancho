// Jogo pela internet. A sala fica no servidor (api/ws.js); quando dá, os celulares conversam direto um com o outro (WebRTC),
// e o servidor vira só reserva. Pela rede passam apenas os comandos: cada aparelho calcula a luta inteira por conta própria.
import { pack, unpack, NEUTRO } from './sim.js';
const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', rid = n => { const b = crypto.getRandomValues(new Uint8Array(n)); return [...b].map(v => v % 36).map(v => v.toString(36)).join(''); };
export const novaSala = () => [...crypto.getRandomValues(new Uint8Array(4))].map(v => L[v % 32]).join('');
export const limpaSala = s => (s || '').toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, 4);
export const temRede = () => /\.vercel\.app$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);
export const VERSAO = 4;

export class Rede {
  constructor(sala, host, on) { this.sala = sala; this.host = host; this.on = on; this.id = rid(10); this.sid = this.id; this.ws = null; this.fim = false; this.fila = []; this.tenta = 0; this.rtt = 90; this.par = false; this.outro = null; this.ouvi = 0; this.liga(); this.rel = setInterval(() => this.pulso(), 500); }
  url() { return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/ws?sala=${this.sala}&id=${this.id}`; }
  liga() {
    if (this.fim) return; let w; try { w = new WebSocket(this.url()); } catch (e) { return this.depois(); } w.binaryType = 'arraybuffer'; w.nasc = performance.now(); const velho = this.ws; this.ws = w; w.par = false;
    w.onopen = () => { this.tenta = 0; if (velho && velho.readyState < 2) { velho.onclose = null; velho.close(); } };
    w.onmessage = e => { if (this.ws !== w) return; if (typeof e.data !== 'string') return this.bin(e.data); let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m.t === 'srv') this.on.estado?.('sala'); else if (m.t === 'par') { w.par = true; this.manda({ t: 'oi', sid: this.sid, host: this.host, v: VERSAO }, true); if (this.host) this.oferta(); this.esvazia(); } else if (m.t === 'saiu') { w.par = false; if (!this.direto()) this.on.estado?.('saiu'); } else this.msg(m); };
    w.onclose = e => { if (this.ws !== w || this.fim) return; if (e.code === 4001) { this.fecha(); return this.on.estado?.('cheia'); } if (!this.direto()) this.on.estado?.('caiu'); this.depois(); };
  }
  depois() { clearTimeout(this.tm); this.tm = setTimeout(() => this.liga(), Math.min(4000, 400 * 1.6 ** this.tenta++)); }
  direto() { return this.cd && this.cd.readyState === 'open' && this.rd && this.rd.readyState === 'open'; }
  pulso() {
    const a = performance.now(), w = this.ws; const b = new DataView(new ArrayBuffer(9)); b.setUint8(0, 2); b.setFloat64(1, a); this.envia(b.buffer);
    if (w && w.readyState === 1) { if (a - w.nasc > 240000 || this.outro && !w.par && !this.direto() && a - w.nasc > 5000) this.liga(); } // renova antes do limite do servidor
    if (this.host && this.outro && !this.direto() && w && w.par && a - (this.of || 0) > 9000 && (this.nof || 0) < 4) this.oferta();
  }
  // ---- mensagens de sala (JSON, garantidas)
  manda(m, soWs) { const s = JSON.stringify(m); if (!soWs && this.direto()) return this.cd.send(s); if (this.ws && this.ws.readyState === 1 && (soWs || this.ws.par)) return this.ws.send(s); if (!soWs) this.fila.push(m); }
  esvazia() { const f = this.fila.splice(0); f.forEach(m => this.manda(m)); }
  msg(m) {
    this.ouvi = performance.now();
    if (m.t === 'oi') { const novo = !this.outro || this.outro.sid !== m.sid; this.outro = m; if (m.v !== VERSAO) return this.on.estado?.('versao'); if (m.host === this.host) this.host = this.sid < m.sid; if (novo) this.on.estado?.('par'); else this.on.estado?.('voltou'); return; }
    if (m.t === 'rtc') return this.sinal(m).catch(() => { }); this.on.msg?.(m);
  }
  // ---- caminho direto entre os celulares
  novoPc() { this.pc?.close(); const pc = this.pc = new RTCPeerConnection({ iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] }); this.gelo = []; pc.onicecandidate = e => e.candidate && this.manda({ t: 'rtc', ice: e.candidate }, true); pc.ondatachannel = e => this.canal(e.channel); return pc; }
  canal(c) { c.binaryType = 'arraybuffer'; if (c.label === 'c') { this.cd = c; c.onmessage = e => { try { this.msg(JSON.parse(e.data)); } catch (x) { } }; } else { this.rd = c; c.onmessage = e => this.bin(e.data); } c.onopen = () => { if (this.direto()) { this.esvazia(); this.on.estado?.('direto'); } }; c.onclose = () => { if (!this.fim && !(this.ws && this.ws.par)) this.on.estado?.('caiu'); }; }
  async oferta() { if (typeof RTCPeerConnection === 'undefined' || this.direto()) return; this.of = performance.now(); this.nof = (this.nof || 0) + 1; try { const pc = this.novoPc(); this.canal(pc.createDataChannel('c')); this.canal(pc.createDataChannel('r', { ordered: false, maxRetransmits: 0 })); await pc.setLocalDescription(await pc.createOffer()); this.manda({ t: 'rtc', sdp: pc.localDescription }, true); } catch (e) { } }
  async sinal(m) {
    if (typeof RTCPeerConnection === 'undefined') return;
    if (m.sdp) { if (m.sdp.type === 'offer') { const pc = this.novoPc(); await pc.setRemoteDescription(m.sdp); await pc.setLocalDescription(await pc.createAnswer()); this.manda({ t: 'rtc', sdp: pc.localDescription }, true); } else if (this.pc) await this.pc.setRemoteDescription(m.sdp); const g = this.gelo || []; this.gelo = null; for (const c of g) await this.pc.addIceCandidate(c).catch(() => { }); }
    else if (m.ice && this.pc) { if (this.gelo && !this.pc.remoteDescription) this.gelo.push(m.ice); else await this.pc.addIceCandidate(m.ice).catch(() => { }); }
  }
  // ---- comandos (binário, rápido; cada pacote repete o que o outro ainda não confirmou)
  envia(b) { if (this.direto()) { if (this.rd.bufferedAmount < 4096) this.rd.send(b); } else if (this.ws && this.ws.readyState === 1 && this.ws.par && this.ws.bufferedAmount < 32768) this.ws.send(b); }
  bin(b) {
    this.ouvi = performance.now(); const v = new DataView(b), t = v.getUint8(0);
    if (t === 2) { v.setUint8(0, 3); this.envia(b); } else if (t === 3) { const r = performance.now() - v.getFloat64(1); this.rtt += (r - this.rtt) * (r < this.rtt ? .3 : .12); } else if (t === 1) this.on.cmd?.(v);
  }
  fecha() { this.fim = true; clearInterval(this.rel); clearTimeout(this.tm); try { this.pc?.close(); } catch (e) { } if (this.ws) { this.ws.onclose = null; this.ws.close(); } }
}

// ---- Luta sincronizada: mostra o próprio comando quase na hora, adivinha o do rival e corrige voltando no tempo quando erra.
const VOLTA = 10, chave = e => e.e + (e.i ?? '') + (e.ent ? e.ent.k + e.ent.own + (e.ent.kind || '') : '') + (e.name || '') + (e.out || '') + (e.w ?? '') + (e.n ?? '');
export class Netluta {
  constructor(sim, eu, rede, num) { this.s = sim; this.eu = eu; this.r = rede; this.num = num & 255; this.F = 0; this.D = rede.rtt < 45 ? 2 : rede.rtt < 110 ? 3 : 4; this.loc = new Map(); this.rem = new Map(); this.uso = new Map(); this.fot = new Map(); this.hs = new Map(); this.hr = new Map(); this.nR = this.D; this.nL = this.D; this.ok = 0; this.ruim = Infinity; this.rF = 0; this.rT = performance.now(); this.vistos = []; this.ult = NEUTRO; this.env = 0; this.parado = 0; this.volt = 0; this.dessinc = false; for (let i = 0; i < 8; i++) { this.loc.set(i, NEUTRO); this.rem.set(i, NEUTRO); } }
  inicio(d) { this.nR = d; } // atraso escolhido pelo outro lado
  recebe(v) {
    if (v.getUint8(1) !== this.num) return; const ack = v.getUint32(2), f = v.getUint32(6), a = v.getUint32(10), n = v.getUint8(14); if (f >= this.rF) { this.rF = f; this.rT = performance.now(); } if (ack > this.ok) this.ok = ack;
    for (let k = 0; k < n; k++) { const q = a + k, c = v.getUint16(15 + k * 2); if (q !== this.nR) continue; this.rem.set(q, c); this.nR++; this.ultR = c; const u = this.uso.get(q); if (u !== undefined && u !== c) this.ruim = Math.min(this.ruim, q); }
    const o = 15 + n * 2; if (v.byteLength >= o + 8) this.hr.set(v.getUint32(o), v.getUint32(o + 4));
  }
  manda(forca) {
    const a = this.ok, n = Math.min(60, this.nL - a); if (!forca && this.F - this.env < 3) return; this.env = this.F; const h = this.hOk, b = new DataView(new ArrayBuffer(15 + n * 2 + (h ? 8 : 0))); b.setUint8(0, 1); b.setUint8(1, this.num); b.setUint32(2, this.nR); b.setUint32(6, this.F); b.setUint32(10, a); b.setUint8(14, n);
    for (let k = 0; k < n; k++) b.setUint16(15 + k * 2, this.loc.get(a + k) ?? NEUTRO); if (h) { b.setUint32(15 + n * 2, h[0]); b.setUint32(19 + n * 2, h[1]); } this.r.envia(b.buffer);
  }
  adianta() { return this.F - (this.rF + (performance.now() - this.rT + this.r.rtt / 2) * .06); } // quadros à frente do outro celular
  quadro(q) { const p = this.rem.get(q), c = p === undefined ? (this.ultR ?? NEUTRO) : p; this.uso.set(q, c); const a = unpack(this.loc.get(q) ?? NEUTRO), b = unpack(c); this.fot.set(q, this.s.save()); if (q % 90 === 0) this.hs.set(q, this.s.hash()); this.s.tick(this.eu ? [b, a] : [a, b]); }
  // Devolve null se precisa esperar o outro; senão a lista de eventos novos para mostrar
  passo(ler) {
    if (this.F - this.nR >= VOLTA) { this.parado++; if (this.parado % 6 === 1) this.manda(true); if (this.ruim < this.F) return this.corrige([]); return null; } this.parado = 0;
    const c = pack(ler()), q = this.F + this.D; while (this.nL <= q) { this.loc.set(this.nL, c); this.nL++; } const mudou = c !== this.ult; this.ult = c;
    const ev = this.corrige([]); this.quadro(this.F); for (const e of this.s.ev.splice(0)) { this.vistos.push({ f: this.F, k: chave(e) }); ev.push(e); } this.F++; this.manda(mudou); this.limpa(); return ev;
  }
  corrige(ev) {
    if (this.ruim >= this.F) return ev; const s = this.s, ini = this.ruim; this.ruim = Infinity; s.load(this.fot.get(ini)); this.volt++; for (const v of this.vistos) v.u = false;
    for (let q = ini; q < this.F; q++) { this.quadro(q); for (const e of s.ev.splice(0)) { const k = chave(e), v = this.vistos.find(v => !v.u && v.k === k && Math.abs(v.f - q) < 12); if (v) { v.u = true; v.f = q; } else { this.vistos.push({ f: q, k, u: true }); ev.push(e); } } }
    ev.refez = true; return ev;
  }
  limpa() {
    const F = this.F, m = F - VOLTA - 6; this.fot.delete(m); this.uso.delete(m); this.rem.delete(m - 4); if (this.ok > 90) this.loc.delete(Math.min(this.ok, m) - 90); if (F % 30 === 0) this.vistos = this.vistos.filter(v => v.f > F - 40);
    const h = Math.floor((this.nR - 1) / 90) * 90; if (h > 0 && h < F && this.ruim > h && this.hs.has(h)) this.hOk = [h, this.hs.get(h)];
    for (const [f, x] of this.hr) { if (this.hOk && this.hOk[0] >= f) { const y = this.hs.get(f); if (y !== undefined && y !== x) this.dessinc = true; this.hr.delete(f); } } if (F % 90 === 0) this.hs.delete(F - 900);
  }
}
