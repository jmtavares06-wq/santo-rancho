// Cálculo do orçamento e montagem da mensagem do WhatsApp.
// Usado pela página (navegador) e pela geração do HTML (build).

export const formatoReal = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
});

export const formatoNumero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
export const formatoFator = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

export function arredondar(valor, passo = 10) {
  return Math.round(valor / passo) * passo;
}

/**
 * Lê o texto digitado no campo de hectares.
 * Aceita vírgula ou ponto como decimal e ignora pontos de milhar ("1.200").
 */
export function lerHectares(texto) {
  const limpo = String(texto ?? '').trim().replace(/\s/g, '');
  if (limpo === '') return NaN;
  let normal = limpo;
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(limpo)) normal = limpo.replace(/\./g, '').replace(',', '.');
  else normal = limpo.replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(normal)) return NaN;
  return Number(normal);
}

/**
 * Valida a área. Retorna { ok, erro, aviso }.
 */
export function validarHectares(ha, calc) {
  if (Number.isNaN(ha)) return { ok: false, erro: 'Informe a área em hectares, só com números. Exemplo: 120.' };
  if (ha < 0) return { ok: false, erro: 'A área não pode ser negativa. Informe quantos hectares quer aplicar.' };
  if (ha === 0) return { ok: false, erro: 'A área precisa ser maior que zero.' };
  if (ha > calc.hectaresMaxCalculo)
    return {
      ok: false,
      grande: true,
      erro: `Para mais de ${formatoNumero.format(calc.hectaresMaxCalculo)} ha, o preço é negociado direto com a equipe. Envie pelo WhatsApp que respondemos com uma proposta.`,
    };
  return { ok: true };
}

/**
 * hectares x preço por hectare do serviço x fator da cultura,
 * respeitando o valor mínimo. Devolve a faixa de preço.
 */
export function calcularOrcamento({ hectares, servico, cultura, calc }) {
  const bruto = hectares * servico.precoHectare * cultura.fator;
  const aplicouMinimo = bruto < calc.valorMinimo;
  const base = aplicouMinimo ? calc.valorMinimo : bruto;
  if (aplicouMinimo) {
    return { base, minimo: base, maximo: base, aplicouMinimo, porHectare: base / hectares };
  }
  return {
    base,
    minimo: arredondar(base * (1 - calc.margem)),
    maximo: arredondar(base * (1 + calc.margem)),
    aplicouMinimo,
    porHectare: servico.precoHectare * cultura.fator,
  };
}

export function textoFaixa(r) {
  if (r.aplicouMinimo) return formatoReal.format(r.base);
  return `${formatoReal.format(r.minimo)} a ${formatoReal.format(r.maximo)}`;
}

export function montarMensagem({ empresa, servico, cultura, hectares, cidade, resultado }) {
  const linhas = [`Olá, ${empresa.nome}. Quero um orçamento de aplicação com drone.`, ''];
  if (servico) linhas.push(`Serviço: ${servico.nome}`);
  if (cultura) linhas.push(`Cultura: ${cultura.nome}`);
  if (hectares && !Number.isNaN(hectares) && hectares > 0) linhas.push(`Área: ${formatoNumero.format(hectares)} ha`);
  if (cidade) linhas.push(`Cidade: ${cidade}`);
  if (resultado) {
    linhas.push(`Estimativa vista no site: ${textoFaixa(resultado)}`);
    if (resultado.aplicouMinimo) linhas.push('(valor mínimo do atendimento)');
  }
  linhas.push('', 'Podem avaliar minha área?');
  return linhas.join('\n');
}

export function linkWhatsApp(numero, mensagem) {
  return `https://wa.me/${String(numero).replace(/\D/g, '')}?text=${encodeURIComponent(mensagem)}`;
}
