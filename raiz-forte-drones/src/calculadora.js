import {
  calcularOrcamento,
  formatoFator,
  formatoNumero,
  formatoReal,
  lerHectares,
  linkWhatsApp,
  montarMensagem,
  textoFaixa,
  validarHectares,
} from './calculo.js';

const reduzido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function iniciarCalculadora(cfg) {
  const form = document.querySelector('[data-calc]');
  if (!form) return;
  const anuncio = document.querySelector('[data-calc-anuncio]');
  let esperaAnuncio = null;
  // Leitores de tela: anuncia só o valor final, depois que a pessoa para de digitar
  const anunciar = (texto) => {
    clearTimeout(esperaAnuncio);
    esperaAnuncio = setTimeout(() => {
      if (anuncio) anuncio.textContent = texto;
    }, 700);
  };

  const calc = cfg.calculadora;
  const el = {
    servico: form.querySelector('[data-calc-servico]'),
    cultura: form.querySelector('[data-calc-cultura]'),
    cidade: form.querySelector('[data-calc-cidade]'),
    hectares: form.querySelector('[data-calc-hectares]'),
    deslizante: form.querySelector('[data-calc-deslizante]'),
    erro: form.querySelector('[data-calc-erro]'),
    rotulo: document.querySelector('[data-calc-rotulo]'),
    valor: document.querySelector('[data-calc-valor]'),
    detalhe: document.querySelector('[data-calc-detalhe]'),
    whatsapp: document.querySelector('[data-calc-whatsapp]'),
  };

  // Valores exibidos agora (para animar a partir deles)
  let mostrado = { minimo: 0, maximo: 0 };
  let animacao = null;

  function atualizarDeslizante(ha) {
    const max = Number(el.deslizante.max);
    const v = Math.min(Math.max(ha, 1), max);
    el.deslizante.value = String(Math.round(v));
    el.deslizante.style.setProperty('--progresso', `${((v - 1) / (max - 1)) * 100}%`);
  }

  function escreverValor(r) {
    el.valor.classList.remove('is-indisponivel');
    const alvo = { minimo: r.aplicouMinimo ? r.base : r.minimo, maximo: r.aplicouMinimo ? r.base : r.maximo };
    if (animacao) cancelAnimationFrame(animacao);
    if (reduzido() || (mostrado.minimo === 0 && mostrado.maximo === 0)) {
      el.valor.textContent = textoFaixa(r);
      mostrado = alvo;
      return;
    }
    const de = { ...mostrado };
    const inicio = performance.now();
    const duracao = 420;
    const passo = (agora) => {
      const t = Math.min(1, (agora - inicio) / duracao);
      const e = 1 - Math.pow(1 - t, 3);
      const min = Math.round(de.minimo + (alvo.minimo - de.minimo) * e);
      const max = Math.round(de.maximo + (alvo.maximo - de.maximo) * e);
      el.valor.textContent =
        r.aplicouMinimo || min === max ? formatoReal.format(min) : `${formatoReal.format(min)} a ${formatoReal.format(max)}`;
      mostrado = { minimo: min, maximo: max };
      if (t < 1) animacao = requestAnimationFrame(passo);
      else el.valor.textContent = textoFaixa(r);
    };
    animacao = requestAnimationFrame(passo);
  }

  function atualizar({ deOnde } = {}) {
    const servico = cfg.servicos.find((s) => s.id === el.servico.value) ?? cfg.servicos[0];
    const cultura = cfg.culturas.find((c) => c.id === el.cultura.value) ?? cfg.culturas[0];
    const cidade = el.cidade.value;
    const ha = lerHectares(el.hectares.value);
    const v = validarHectares(ha, calc);

    if (deOnde !== 'deslizante' && !Number.isNaN(ha) && ha > 0) atualizarDeslizante(ha);

    if (!v.ok) {
      el.erro.textContent = v.erro;
      el.hectares.setAttribute('aria-invalid', 'true');
      el.rotulo.textContent = v.grande ? 'Área acima do limite da calculadora' : 'Estimativa para a área';
      el.valor.textContent = v.grande ? 'Orçamento sob medida' : 'Informe a área';
      el.valor.classList.add('is-indisponivel');
      el.detalhe.textContent = v.grande ? '' : 'Digite os hectares ou use o controle deslizante.';
      mostrado = { minimo: 0, maximo: 0 };
      const mensagem = montarMensagem({
        empresa: cfg.empresa,
        servico,
        cultura,
        hectares: v.grande ? ha : NaN,
        cidade,
        resultado: null,
      });
      el.whatsapp.href = linkWhatsApp(cfg.empresa.whatsapp, mensagem);
      anunciar(v.grande ? 'Área acima do limite. Orçamento sob medida pelo WhatsApp.' : '');
      return;
    }

    el.erro.textContent = '';
    el.hectares.removeAttribute('aria-invalid');

    const r = calcularOrcamento({ hectares: ha, servico, cultura, calc });
    el.rotulo.textContent = r.aplicouMinimo ? 'Valor mínimo do atendimento' : 'Estimativa para a área';
    escreverValor(r);

    const fator = cultura.fator !== 1 ? ` x fator ${formatoFator.format(cultura.fator)} (${cultura.nome})` : '';
    el.detalhe.textContent = r.aplicouMinimo
      ? `${formatoNumero.format(ha)} ha x ${formatoReal.format(servico.precoHectare)}/ha${fator} fica abaixo do mínimo de ${formatoReal.format(calc.valorMinimo)} por atendimento.`
      : `${formatoNumero.format(ha)} ha x ${formatoReal.format(servico.precoHectare)}/ha${fator}`;

    const mensagem = montarMensagem({ empresa: cfg.empresa, servico, cultura, hectares: ha, cidade, resultado: r });
    el.whatsapp.href = linkWhatsApp(cfg.empresa.whatsapp, mensagem);
    anunciar(`${el.rotulo.textContent}: ${textoFaixa(r)}`);
  }

  el.deslizante.addEventListener('input', () => {
    el.hectares.value = el.deslizante.value;
    atualizarDeslizante(Number(el.deslizante.value));
    atualizar({ deOnde: 'deslizante' });
  });
  el.hectares.addEventListener('input', () => atualizar());
  el.hectares.addEventListener('blur', () => {
    const ha = lerHectares(el.hectares.value);
    if (!Number.isNaN(ha) && ha > 0) el.hectares.value = formatoNumero.format(ha).replace(/\./g, '');
  });
  [el.servico, el.cultura, el.cidade].forEach((s) => s.addEventListener('change', () => atualizar()));

  atualizarDeslizante(calc.hectaresInicial);
  mostrado = { minimo: 0, maximo: 0 };
  atualizar();
  clearTimeout(esperaAnuncio); // não anuncia o valor inicial ao carregar
  el.hectares.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') el.hectares.blur();
  });
}
