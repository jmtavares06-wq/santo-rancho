// Trata as fotos de fotos-originais/ e gera as versões WebP em public/fotos/.
// Uso: npm run fotos
//
// Todas as fotos recebem o mesmo tratamento de cor (saturação um pouco menor,
// contraste leve e um toque quente) para parecerem do mesmo ensaio.
// Para um novo cliente: troque os arquivos em fotos-originais/ mantendo os nomes
// e rode o comando de novo.

import sharp from 'sharp';
import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';

const ORIGEM = 'fotos-originais';
const DESTINO = 'public/fotos';

// Larguras geradas para todas as fotos
const LARGURAS = [800, 1600];

// Fotos que ganham versão extra grande e recorte vertical para celular.
// "x" é a posição horizontal do recorte (0 = esquerda, 0.5 = centro, 1 = direita).
const QUALIDADE_PADRAO = 70;
// Fotos com muita textura fina, que pesam mais
const QUALIDADE = { 'cultura-milho': 58 };

const ESPECIAIS = {
  'topo-drone-pulverizando': { grande: 2400, retrato: { x: 0.52 } },
  // Textura muito detalhada: qualidade menor para manter o arquivo leve
  'lavoura-vista-aerea': { grande: 2000, retrato: { x: 0.5 }, qualidade: 50, suavizar: 0.8 },
  'final-entardecer': { grande: 2400, retrato: { x: 0.5 } },
};

function tratamento(img, suavizar) {
  if (suavizar) img = img.blur(suavizar);
  return img
    .modulate({ saturation: 0.86, brightness: 1.0 })
    .linear(1.06, -6)
    .recomb([
      [1.03, 0.0, 0.0],
      [0.0, 1.0, 0.0],
      [0.0, 0.0, 0.94],
    ]);
}

await mkdir(DESTINO, { recursive: true });
const arquivos = (await readdir(ORIGEM)).filter((f) => /\.(jpe?g|png|webp)$/i.test(f));

for (const arquivo of arquivos) {
  const nome = path.parse(arquivo).name;
  const entrada = path.join(ORIGEM, arquivo);
  const meta = await sharp(entrada).metadata();
  const especial = ESPECIAIS[nome];
  const larguras = [...LARGURAS];
  if (especial?.grande) larguras.push(especial.grande);
  const q = especial?.qualidade ?? QUALIDADE[nome] ?? QUALIDADE_PADRAO;

  for (const w of larguras) {
    const largura = Math.min(w, meta.width);
    await tratamento(sharp(entrada).resize({ width: largura }), especial?.suavizar)
      .webp({ quality: q, effort: 5 })
      .toFile(path.join(DESTINO, `${nome}-${w}.webp`));
  }

  if (especial?.retrato) {
    // Recorte 3:5 usando a altura inteira da foto
    const h = meta.height;
    const w = Math.round((h * 3) / 5);
    const left = Math.max(0, Math.min(meta.width - w, Math.round(meta.width * especial.retrato.x - w / 2)));
    await tratamento(sharp(entrada).extract({ left, top: 0, width: w, height: h }).resize({ width: 900 }), especial.suavizar)
      .webp({ quality: q, effort: 5 })
      .toFile(path.join(DESTINO, `${nome}-retrato-900.webp`));
  }
  console.log('ok', nome);
}

// Imagem de compartilhamento (1200x630)
await tratamento(sharp(path.join(ORIGEM, 'topo-drone-pulverizando.jpg')).resize(1200, 630, { fit: 'cover' }))
  .jpeg({ quality: 80 })
  .toFile('public/compartilhar.jpg');
console.log('ok compartilhar.jpg');
