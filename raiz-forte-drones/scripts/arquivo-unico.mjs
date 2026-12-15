// Gera um único arquivo HTML com tudo embutido (estilos, fontes, scripts e
// fotos), para abrir com dois cliques ou mandar por WhatsApp/e-mail.
// Uso: npm run arquivo-unico   ->   arquivo-unico/raiz-forte-drones.html
//
// Para publicar em hospedagem, prefira o "npm run build" (dist/): as fotos
// em vários tamanhos deixam o site mais leve no celular.

import { build } from 'vite';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';

const TEMP = 'dist-unico-temp';
const SAIDA = 'arquivo-unico';

await build({
  logLevel: 'warn',
  build: {
    outDir: TEMP,
    emptyOutDir: true,
    assetsInlineLimit: 100_000_000, // fontes viram base64 dentro do CSS
    cssCodeSplit: false,
    modulePreload: false,
    rolldownOptions: { output: { codeSplitting: false } },
  },
});

const dirAssets = path.join(TEMP, 'assets');
let html = readFileSync(path.join(TEMP, 'index.html'), 'utf8');

// CSS embutido
html = html.replace(/<link rel="stylesheet"[^>]*href="\.?\/?assets\/([^"]+\.css)"[^>]*>/g, (_, arq) => {
  const css = readFileSync(path.join(dirAssets, arq), 'utf8');
  return `<style>${css}</style>`;
});

// JavaScript embutido (vai para o fim do body)
const scripts = [];
html = html.replace(/<script type="module"[^>]*src="\.?\/?assets\/([^"]+\.js)"[^>]*><\/script>/g, (_, arq) => {
  scripts.push(readFileSync(path.join(dirAssets, arq), 'utf8').replace(/<\/script/gi, '<\\/script'));
  return '';
});
html = html.replace('</body>', `${scripts.map((js) => `<script type="module">${js}</script>`).join('\n')}\n</body>`);

// Fotos e ícone em base64
const cache = new Map();
const dataUri = (rel) => {
  if (!cache.has(rel)) {
    const arquivo = path.join('public', rel);
    const tipo = rel.endsWith('.svg') ? 'image/svg+xml' : rel.endsWith('.jpg') ? 'image/jpeg' : 'image/webp';
    cache.set(rel, `data:${tipo};base64,${readFileSync(arquivo).toString('base64')}`);
  }
  return cache.get(rel);
};

// <img>: fica só a versão de 1600 px
html = html.replace(/<img ([^>]*?)>/g, (tag, attrs) => {
  const src = attrs.match(/src="(fotos\/[^"]+)"/);
  if (!src) return tag;
  const novo = attrs
    .replace(/\s?srcset="[^"]*"/, '')
    .replace(/\s?sizes="[^"]*"/, '')
    .replace(src[0], `src="${dataUri(src[1])}"`);
  return `<img ${novo}>`;
});
// <source> do recorte vertical para celular
html = html.replace(/srcset="(fotos\/[^"\s]+-retrato-900\.webp)"/g, (_, rel) => `srcset="${dataUri(rel)}"`);
html = html.replace(/href="favicon\.svg"/, `href="${dataUri('favicon.svg')}"`);

mkdirSync(SAIDA, { recursive: true });
const destino = path.join(SAIDA, 'raiz-forte-drones.html');
writeFileSync(destino, html);
rmSync(TEMP, { recursive: true, force: true });

const restantes = html.match(/(src|srcset|href)="(fotos|assets)\/[^"]*"/g);
console.log(`ok ${destino} (${(Buffer.byteLength(html) / 1024 / 1024).toFixed(1)} MB)`);
if (restantes) console.warn('Referências externas que sobraram:', restantes);
