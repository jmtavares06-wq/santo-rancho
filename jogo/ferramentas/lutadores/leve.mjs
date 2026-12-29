// Versões leves das malhas: de longe (luta) e mínima (sombra e reflexo). Só acrescenta índices; os vértices são os mesmos.
// Uso, numa pasta com `npm i meshoptimizer`: node leve.mjs entrada/ saida/   (arquivos .txt em base64)
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { pathToFileURL } from 'url';
const req = createRequire(path.join(process.cwd(), 'x.js')), { MeshoptSimplifier: S } = await import(pathToFileURL(req.resolve('meshoptimizer')).href); await S.ready;
const [, , IN, OUT] = process.argv, FIOS = ['fios', 'barba'], L1 = { teeth: .14, eye: .35, brow: 1, lash: 1, tab: .8, gemaA: 1, gema: 1 }, POUCO = 500;
for (const f of fs.readdirSync(IN).filter(f => f.endsWith('.txt')).sort()) {
  const b = Buffer.from(fs.readFileSync(path.join(IN, f), 'utf8').trim(), 'base64'), n = b.readUInt32LE(0), meta = JSON.parse(b.subarray(4, 4 + n)), base = 4 + n; if (meta.prims[0].l2) { console.log(f, 'já tem versões leves'); continue; }
  let body = b.subarray(base); const extra = []; let fim = body.length; const soma = [0, 0, 0];
  const grava = a => { const pad = (4 - fim % 4) % 4; if (pad) { extra.push(Buffer.alloc(pad)); fim += pad; } const o = fim; extra.push(Buffer.from(a.buffer, a.byteOffset, a.byteLength)); fim += a.byteLength; return [o, a.length]; };
  const u16 = (o, q) => new Uint16Array(body.buffer.slice(body.byteOffset + o, body.byteOffset + o + q * 2));
  for (const p of meta.prims) {
    const T = p.i / 3; soma[0] += T; if (FIOS.includes(p.mat)) { soma[1] += T * .45; continue; }
    const q = u16(p.op, p.n * 3), uq = u16(p.ou, p.n * 2), nn = new Int8Array(body.buffer.slice(body.byteOffset + p.on, body.byteOffset + p.on + p.n * 3)), idx = Uint32Array.from(u16(p.oi, p.i)), pos = new Float32Array(p.n * 3), at = new Float32Array(p.n * 5);
    for (let i = 0; i < p.n; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = p.lo[k] + q[i * 3 + k] / 65535 * (p.hi[k] - p.lo[k]); at[i * 5 + k] = nn[i * 3 + k] / 127; } at[i * 5 + 3] = uq[i * 2] / 65535; at[i * 5 + 4] = uq[i * 2 + 1] / 65535; }
    const faz = (k, err, fl) => { const alvo = Math.max(Math.min(T, POUCO * (fl ? 1 : .2)), T * k) * 3 | 0; if (alvo >= p.i * .97) return idx; return S.simplifyWithAttributes(idx, pos, 3, at, 5, fl ? [.6, .6, .6, .8, .8] : [.1, .1, .1, 0, 0], null, alvo - alvo % 3, err, fl)[0]; };
    const a = faz(L1[p.mat] ?? .5, .012, ['LockBorder']), c = ['teeth', 'brow', 'lash', 'eye'].includes(p.mat) ? new Uint32Array(0) : faz(.10, .08, []);
    p.l1 = grava(Uint16Array.from(a)); p.l2 = grava(Uint16Array.from(c)); soma[1] += a.length / 3; soma[2] += c.length / 3;
  }
  let h = Buffer.from(JSON.stringify(meta)); h = Buffer.concat([h, Buffer.alloc((4 - h.length % 4) % 4, 32)]); const len = Buffer.alloc(4); len.writeUInt32LE(h.length);
  const o = Buffer.concat([len, h, body, ...extra]).toString('base64'); fs.writeFileSync(path.join(OUT, f), o); console.log(f, 'triângulos', soma.map(Math.round).join(' → '), 'KB', o.length >> 10);
}
