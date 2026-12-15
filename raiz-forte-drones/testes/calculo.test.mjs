// Testes da calculadora. Rodar com: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { config } from '../src/config.js';
import { calcularOrcamento, lerHectares, validarHectares, montarMensagem, linkWhatsApp, textoFaixa } from '../src/calculo.js';

const calc = config.calculadora;
const pulv = config.servicos.find((s) => s.id === 'pulverizacao');
const soja = config.culturas.find((c) => c.id === 'soja');
const milho = config.culturas.find((c) => c.id === 'milho');

test('lê números em formatos brasileiros', () => {
  assert.equal(lerHectares('120'), 120);
  assert.equal(lerHectares('12,5'), 12.5);
  assert.equal(lerHectares('12.5'), 12.5);
  assert.equal(lerHectares('1.200'), 1200);
  assert.equal(lerHectares('1.200,5'), 1200.5);
  assert.equal(lerHectares(' 80 '), 80);
  assert.ok(Number.isNaN(lerHectares('')));
  assert.ok(Number.isNaN(lerHectares('abc')));
  assert.ok(Number.isNaN(lerHectares('10ha')));
  assert.equal(lerHectares('-5'), -5);
});

test('valida campo vazio, zero, negativo e muito alto', () => {
  assert.match(validarHectares(NaN, calc).erro, /Informe a área/);
  assert.match(validarHectares(0, calc).erro, /maior que zero/);
  assert.match(validarHectares(-5, calc).erro, /negativa/);
  const alto = validarHectares(calc.hectaresMaxCalculo + 1, calc);
  assert.equal(alto.ok, false);
  assert.equal(alto.grande, true);
  assert.equal(validarHectares(calc.hectaresMaxCalculo, calc).ok, true);
  assert.equal(validarHectares(50, calc).ok, true);
});

test('hectares x preço x fator, com faixa de 10%', () => {
  const r = calcularOrcamento({ hectares: 100, servico: pulv, cultura: milho, calc });
  const base = 100 * pulv.precoHectare * milho.fator;
  assert.equal(r.base, base);
  assert.equal(r.aplicouMinimo, false);
  assert.equal(r.minimo, Math.round((base * 0.9) / 10) * 10);
  assert.equal(r.maximo, Math.round((base * 1.1) / 10) * 10);
});

test('respeita o valor mínimo', () => {
  const r = calcularOrcamento({ hectares: 2, servico: pulv, cultura: soja, calc });
  assert.equal(r.aplicouMinimo, true);
  assert.equal(r.base, calc.valorMinimo);
  assert.equal(textoFaixa(r).replace(/\s/g, ' '), `R$ ${calc.valorMinimo.toLocaleString('pt-BR')}`.replace(/\s/g, ' '));
});

test('mensagem do WhatsApp codificada e sem emojis', () => {
  const r = calcularOrcamento({ hectares: 50, servico: pulv, cultura: soja, calc });
  const msg = montarMensagem({ empresa: config.empresa, servico: pulv, cultura: soja, hectares: 50, cidade: 'Santa Helena de Goiás', resultado: r });
  const link = linkWhatsApp(config.empresa.whatsapp, msg);
  assert.ok(link.startsWith(`https://wa.me/${config.empresa.whatsapp}?text=`));
  const texto = decodeURIComponent(link.split('?text=')[1]);
  assert.equal(texto, msg);
  assert.match(texto, /Serviço: Pulverização/);
  assert.match(texto, /Área: 50 ha/);
  assert.match(texto, /Cidade: Santa Helena de Goiás/);
  assert.ok(!/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(texto), 'sem emojis');
  assert.ok(!/[ &#]/.test(link.split('?text=')[1]), 'caracteres especiais codificados');
});
