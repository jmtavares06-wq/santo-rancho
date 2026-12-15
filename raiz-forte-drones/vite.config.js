import { defineConfig } from 'vite';
import { readdirSync } from 'node:fs';
import sharp from 'sharp';
import { config } from './src/config.js';
import { gerarHead, gerarPagina } from './src/template.js';

// Lê as dimensões das fotos tratadas em public/fotos para preencher
// width/height de cada imagem (evita a página "pular" enquanto carrega).
async function lerDimensoes() {
  const pasta = 'public/fotos';
  const arquivos = readdirSync(pasta);
  const dims = {};
  for (const arq of arquivos) {
    const m = arq.match(/^(.*)-1600\.webp$/);
    if (!m) continue;
    const nome = m[1];
    const meta = await sharp(`${pasta}/${arq}`).metadata();
    dims[nome] = { w: meta.width, h: meta.height };
    const grande = arquivos.find((a) => new RegExp(`^${nome}-(2[0-9]{3})\\.webp$`).test(a));
    if (grande) dims[nome].grande = Number(grande.match(/-(\d+)\.webp$/)[1]);
    if (arquivos.includes(`${nome}-retrato-900.webp`)) {
      const r = await sharp(`${pasta}/${nome}-retrato-900.webp`).metadata();
      dims[nome].retrato = { w: r.width, h: r.height };
    }
  }
  return dims;
}

function paginaDoConfig() {
  return {
    name: 'pagina-do-config',
    async transformIndexHtml(html) {
      const dims = await lerDimensoes();
      return html.replace('<!--HEAD-->', gerarHead(config)).replace('<!--PAGINA-->', gerarPagina(config, dims));
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [paginaDoConfig()],
  build: {
    assetsInlineLimit: 0,
  },
});
