// Monta o HTML da página a partir do config.js.
// Roda na compilação (vite.config.js), então o conteúdo já chega pronto no
// navegador e continua visível mesmo se o JavaScript falhar.

import {
  calcularOrcamento,
  formatoFator,
  formatoNumero,
  formatoReal,
  linkWhatsApp,
  montarMensagem,
  textoFaixa,
} from './calculo.js';

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const icone = {
  seta: '<svg class="icone" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  setaBaixo: '<svg class="icone" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
  menu: '<svg class="icone" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 7h18M3 12h18M3 17h18"/></svg>',
  fechar: '<svg class="icone" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 5l14 14M19 5L5 19"/></svg>',
  mais: '<svg class="icone icone--mais" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14"/></svg>',
};

/**
 * <picture> com versões para celular e computador.
 * dims: mapa { nome: { w, h, retrato?: {w,h}, grande?: largura } }
 */
function foto(dims, nome, { alt = '', sizes = '100vw', classe = '', prioridade = false, retrato = false } = {}) {
  const d = dims[nome];
  if (!d) {
    return `<div class="foto-faltando ${classe}" style="aspect-ratio:3/2" role="img" aria-label="Foto pendente: ${esc(alt)}"><span>Foto pendente: ${esc(nome)}</span></div>`;
  }
  const srcset = [`fotos/${nome}-800.webp 800w`, `fotos/${nome}-1600.webp 1600w`];
  if (d.grande) srcset.push(`fotos/${nome}-${d.grande}.webp ${d.grande}w`);
  const fonteRetrato =
    retrato && d.retrato
      ? `<source media="(max-width: 699px) and (orientation: portrait)" srcset="fotos/${nome}-retrato-900.webp" width="${d.retrato.w}" height="${d.retrato.h}">`
      : '';
  const carga = prioridade ? 'fetchpriority="high" loading="eager"' : 'loading="lazy"';
  return `<picture class="${classe}">${fonteRetrato}<img src="fotos/${nome}-1600.webp" srcset="${srcset.join(', ')}" sizes="${sizes}" width="${d.w}" height="${d.h}" alt="${esc(alt)}" decoding="async" ${carga}></picture>`;
}

function seloDemo(cfg, texto = 'Conteúdo de demonstração') {
  return cfg.site.demonstracao ? `<p class="selo-demo">${esc(texto)}</p>` : '';
}

export function gerarHead(cfg) {
  const { site, empresa, cidades } = cfg;
  const dados = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: empresa.nome,
    description: site.descricao,
    url: site.url,
    image: `${site.url}/compartilhar.jpg`,
    telephone: `+${empresa.whatsapp}`,
    email: empresa.email,
    address: {
      '@type': 'PostalAddress',
      addressLocality: empresa.cidade,
      addressRegion: empresa.uf,
      addressCountry: 'BR',
    },
    areaServed: cidades.map((c) => ({ '@type': 'City', name: `${c} - ${empresa.uf}` })),
    makesOffer: cfg.servicos.map((s) => ({
      '@type': 'Offer',
      itemOffered: { '@type': 'Service', name: s.nome, description: s.frase },
    })),
  };
  return `
    <title>${esc(site.titulo)}</title>
    <meta name="description" content="${esc(site.descricao)}">
    ${site.noindex ? '<meta name="robots" content="noindex, nofollow">' : ''}
    <link rel="canonical" href="${esc(site.url)}/">
    <meta property="og:type" content="website">
    <meta property="og:locale" content="pt_BR">
    <meta property="og:title" content="${esc(site.titulo)}">
    <meta property="og:description" content="${esc(site.descricao)}">
    <meta property="og:url" content="${esc(site.url)}/">
    <meta property="og:image" content="${esc(site.url)}/compartilhar.jpg">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta name="twitter:card" content="summary_large_image">
    <script type="application/ld+json">${JSON.stringify(dados)}</script>`;
}

export function gerarPagina(cfg, dims) {
  const { empresa, topo, passada, calculadora: calc } = cfg;
  const wa = linkWhatsApp(empresa.whatsapp, cfg.mensagemPadrao);

  // Estado inicial da calculadora (já calculado, para funcionar sem JS)
  const s0 = cfg.servicos[0];
  const c0 = cfg.culturas[0];
  const r0 = calcularOrcamento({ hectares: calc.hectaresInicial, servico: s0, cultura: c0, calc });
  const msg0 = montarMensagem({
    empresa,
    servico: s0,
    cultura: c0,
    hectares: calc.hectaresInicial,
    cidade: cfg.cidades[0],
    resultado: r0,
  });

  const faixas = 8;

  return `
<a class="pular" href="#conteudo">Pular para o conteúdo</a>

<header class="cabecalho" data-cabecalho>
  <div class="cabecalho__barra">
    <a class="marca" href="#topo" aria-label="${esc(empresa.nome)}, voltar ao início">${esc(empresa.nome)}</a>
    <nav class="nav" id="menu" aria-label="Principal" data-menu>
      <ul class="nav__lista">
        <li><a href="#quando-usar">Quando usar</a></li>
        <li><a href="#servicos">Serviços</a></li>
        <li><a href="#como-funciona">Como funciona</a></li>
        <li><a href="#regiao">Região</a></li>
      </ul>
      <a class="botao botao--amarelo botao--p" href="#orcamento">Pedir orçamento</a>
    </nav>
    <button class="menu-botao" type="button" aria-expanded="false" aria-controls="menu" data-menu-botao hidden>
      <span class="menu-botao__abrir">${icone.menu}<span class="sr">Abrir menu</span></span>
      <span class="menu-botao__fechar">${icone.fechar}<span class="sr">Fechar menu</span></span>
    </button>
  </div>
</header>

<main id="conteudo">

<!-- TOPO -->
<section class="topo" id="topo" aria-labelledby="topo-titulo">
  <div class="topo__midia" data-topo-midia>
    ${foto(dims, 'topo-drone-pulverizando', {
      alt: 'Drone agrícola de pulverização em voo, aplicando calda sobre a lavoura',
      prioridade: true,
      retrato: true,
      classe: 'topo__foto',
    })}
    ${
      topo.midia === 'video'
        ? `<video class="topo__video" data-topo-video muted loop playsinline preload="none" aria-hidden="true">
            ${topo.video.webm ? `<source src="${esc(topo.video.webm.replace(/^\//, ''))}" type="video/webm">` : ''}
            <source src="${esc(topo.video.mp4.replace(/^\//, ''))}" type="video/mp4">
          </video>`
        : ''
    }
  </div>
  <div class="topo__conteudo envoltorio">
    <h1 class="topo__titulo" id="topo-titulo" data-linhas>${esc(topo.titulo)}</h1>
    <p class="topo__texto" data-topo-sobe>${esc(topo.texto)}</p>
    <div class="topo__acoes" data-topo-sobe>
      <a class="botao botao--amarelo" href="#orcamento">${esc(topo.botao)} ${icone.seta}</a>
      <a class="link-claro" href="#passada">${esc(topo.link)} ${icone.setaBaixo}</a>
    </div>
    <ul class="topo__fatos" data-topo-sobe>
      <li><strong>${formatoReal.format(cfg.servicos[0].precoHectare)}/ha</strong> referência de ${esc(cfg.servicos[0].nome.toLowerCase())}</li>
      <li><strong>${cfg.cidades.length} municípios</strong> atendidos a partir de ${esc(empresa.cidade)}</li>
      <li><strong>Sem amassar</strong> nem compactar o solo</li>
    </ul>
  </div>
</section>

<!-- A PASSADA DO DRONE -->
<section class="passada" id="passada" aria-labelledby="passada-titulo" data-passada>
  <div class="passada__fixa">
    <div class="passada__campo" data-passada-campo>
      ${foto(dims, 'lavoura-vista-aerea', {
        alt: 'Lavoura vista de cima, com as linhas de plantio paralelas',
        retrato: true,
        classe: 'passada__foto',
      })}
      <div class="passada__faixas" aria-hidden="true">
        ${Array.from({ length: faixas }, (_, i) => `<span class="faixa faixa--${i % 2 ? 'volta' : 'ida'}" data-faixa><i class="faixa__tinta"></i><i class="faixa__bico"></i></span>`).join('')}
      </div>
    </div>
    <div class="passada__painel envoltorio">
      <div class="passada__texto">
        <h2 class="titulo-2" id="passada-titulo">${esc(passada.titulo)}</h2>
        <p>${esc(passada.texto)} Largura de faixa de ${esc(passada.larguraFaixa)}.</p>
      </div>
      <p class="passada__contador">
        <span class="passada__numero" data-contador data-alvo="${passada.hectares}" aria-hidden="true">${passada.hectares}</span>
        <span class="passada__unidade" aria-hidden="true">hectares aplicados</span>
        <span class="sr">${passada.hectares} hectares aplicados</span>
      </p>
      <p class="passada__final" data-passada-final>${esc(passada.fraseFinal)}</p>
    </div>
  </div>
</section>

<!-- QUANDO O DRONE VALE A PENA -->
<section class="quando secao" id="quando-usar" aria-labelledby="quando-titulo">
  <div class="envoltorio quando__grade">
    <div class="quando__cabeca">
      <h2 class="titulo-2" id="quando-titulo">Quando o drone vale a pena</h2>
      <p class="lead">Quatro situações em que a aplicação pelo ar resolve o que a máquina no chão não resolve.</p>
    </div>
    <div class="quando__fotos" data-quando-fotos>
      ${cfg.situacoes
        .map(
          (s, i) =>
            `<figure class="quando__foto${i === 0 ? ' is-ativa' : ''}" data-quando-foto="${i}">${foto(dims, s.foto, {
              alt: s.alt,
              sizes: '(min-width: 900px) 50vw, 100vw',
            })}</figure>`
        )
        .join('')}
    </div>
    <ol class="quando__lista" data-quando-lista>
      ${cfg.situacoes
        .map(
          (s, i) => `
      <li class="quando__item${i === 0 ? ' is-ativo' : ''}" data-quando-item="${i}">
        <h3 class="quando__titulo"><button type="button" class="quando__botao" aria-pressed="${i === 0}" data-quando-botao="${i}">${esc(s.titulo)}</button></h3>
        <p class="quando__texto">${esc(s.texto)}</p>
      </li>`
        )
        .join('')}
    </ol>
    <p class="quando__honesto"><strong>Nem sempre é o drone.</strong> ${esc(cfg.avisoHonesto)}</p>
  </div>
</section>

<!-- FOTO DE PONTA A PONTA -->
<figure class="faixa-foto" data-parallax>
  ${foto(dims, 'equipe-preparando-drone', { alt: 'Dois operadores preparando o drone de pulverização no campo, ao lado da lavoura' })}
  <figcaption class="envoltorio">Preparo do drone na borda do talhão, antes do primeiro voo.</figcaption>
</figure>

<!-- SERVIÇOS -->
<section class="servicos secao" id="servicos" aria-labelledby="servicos-titulo">
  <div class="envoltorio">
    <div class="servicos__cabeca">
      <h2 class="titulo-2" id="servicos-titulo">Serviços</h2>
      <p class="lead">Um drone de pulverização, uma equipe treinada e o mapa de cada aplicação.</p>
    </div>
    <ul class="servicos__lista">
      ${cfg.servicos
        .map(
          (s) => `
      <li class="servico" data-revela-linha>
        <h3 class="servico__nome">${esc(s.nome)}</h3>
        <p class="servico__frase">${esc(s.frase)}</p>
        <p class="servico__quem"><span>Para quem</span> ${esc(s.paraQuem)}</p>
        <p class="servico__preco">a partir de <strong>${formatoReal.format(s.precoHectare)}</strong>/ha</p>
      </li>`
        )
        .join('')}
    </ul>
  </div>
</section>

<!-- CULTURAS -->
<section class="culturas" id="culturas" aria-labelledby="culturas-titulo">
  <div class="envoltorio culturas__cabeca">
    <h2 class="titulo-2" id="culturas-titulo">Culturas que atendemos</h2>
    <p class="lead culturas__dica">Toque em uma cultura para ver o uso mais comum.</p>
  </div>
  <div class="culturas__palco" data-culturas>
    ${cfg.culturas
      .map(
        (c, i) => `
    <div class="cultura${i === 0 ? ' is-ativa' : ''}" data-cultura="${i}" style="--i:${i}">
      ${foto(dims, c.foto, { alt: c.alt, sizes: '(min-width: 900px) 70vw, 100vw', classe: 'cultura__foto' })}
      <div class="cultura__info">
        <h3 class="cultura__nome"><button type="button" class="cultura__botao" aria-expanded="${i === 0}" data-cultura-botao="${i}">${esc(c.nome)}</button></h3>
        <p class="cultura__texto">${esc(c.texto)}</p>
      </div>
    </div>`
      )
      .join('')}
  </div>
</section>

<!-- CALCULADORA -->
<section class="orcamento secao secao--escura" id="orcamento" aria-labelledby="orcamento-titulo">
  <div class="envoltorio orcamento__grade">
    <div class="orcamento__cabeca">
      <h2 class="titulo-2" id="orcamento-titulo">Quanto custa na sua área</h2>
      <p class="lead">Escolha o serviço, a cultura e o tamanho. O valor aparece na hora e vai pronto para o WhatsApp.</p>
    </div>

    <div class="calc" data-calc role="group" aria-labelledby="orcamento-titulo">
      <div class="campo">
        <label class="campo__rotulo" for="calc-servico">Serviço</label>
        <select class="campo__controle" id="calc-servico" name="servico" data-calc-servico>
          ${cfg.servicos.map((s, i) => `<option value="${esc(s.id)}"${i === 0 ? ' selected' : ''}>${esc(s.nome)}</option>`).join('')}
        </select>
      </div>
      <div class="campo">
        <label class="campo__rotulo" for="calc-cultura">Cultura</label>
        <select class="campo__controle" id="calc-cultura" name="cultura" data-calc-cultura>
          ${cfg.culturas.map((c, i) => `<option value="${esc(c.id)}"${i === 0 ? ' selected' : ''}>${esc(c.nome)}</option>`).join('')}
        </select>
      </div>
      <div class="campo campo--area">
        <label class="campo__rotulo" for="calc-hectares">Área em hectares</label>
        <div class="area">
          <input class="area__deslizante" type="range" id="calc-hectares-deslizante" min="1" max="${calc.hectaresMaxSlider}" step="1" value="${calc.hectaresInicial}" aria-label="Área em hectares, controle deslizante" data-calc-deslizante>
          <div class="area__numero">
            <input class="campo__controle" type="text" inputmode="decimal" autocomplete="off" id="calc-hectares" name="hectares" value="${calc.hectaresInicial}" aria-describedby="calc-erro" data-calc-hectares>
            <span class="area__unidade" aria-hidden="true">ha</span>
          </div>
        </div>
        <p class="campo__erro" id="calc-erro" role="alert" data-calc-erro></p>
      </div>
      <div class="campo">
        <label class="campo__rotulo" for="calc-cidade">Cidade</label>
        <select class="campo__controle" id="calc-cidade" name="cidade" data-calc-cidade>
          ${cfg.cidades.map((c, i) => `<option${i === 0 ? ' selected' : ''}>${esc(c)}</option>`).join('')}
          <option value="Outra cidade">Outra cidade</option>
        </select>
      </div>
    </div>

    <div class="resultado" data-calc-resultado>
      <p class="sr" aria-live="polite" data-calc-anuncio></p>
      <p class="resultado__rotulo" data-calc-rotulo>${r0.aplicouMinimo ? 'Valor mínimo do atendimento' : 'Estimativa para a área'}</p>
      <p class="resultado__valor" data-calc-valor aria-hidden="true">${textoFaixa(r0)}</p>
      <p class="resultado__detalhe" data-calc-detalhe>${formatoNumero.format(calc.hectaresInicial)} ha x ${formatoReal.format(s0.precoHectare)}/ha${c0.fator !== 1 ? ` x fator ${formatoFator.format(c0.fator)} (${esc(c0.nome)})` : ''}</p>
      <p class="resultado__aviso">${esc(calc.aviso)}</p>
      <a class="botao botao--amarelo botao--grande" href="${esc(linkWhatsApp(empresa.whatsapp, msg0))}" target="_blank" rel="noopener" data-calc-whatsapp>Enviar pelo WhatsApp ${icone.seta}</a>
      <p class="resultado__nota">Abre o WhatsApp com a mensagem pronta. Você revisa antes de enviar.</p>
    </div>
  </div>
</section>

<!-- COMO FUNCIONA -->
<section class="como secao" id="como-funciona" aria-labelledby="como-titulo">
  <div class="envoltorio como__grade">
    <div class="como__cabeca">
      <h2 class="titulo-2" id="como-titulo">Como funciona</h2>
      <figure class="como__foto" data-parallax>
        ${foto(dims, 'piloto-radio-controle', {
          alt: 'Piloto segurando o rádio controle do drone',
          sizes: '(min-width: 900px) 40vw, 100vw',
        })}
      </figure>
    </div>
    <ol class="etapas">
      ${cfg.etapas
        .map(
          (e, i) => `
      <li class="etapa">
        <span class="etapa__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
        <div>
          <h3 class="etapa__titulo">${esc(e.titulo)}</h3>
          <p class="etapa__texto">${esc(e.texto)}</p>
        </div>
      </li>`
        )
        .join('')}
    </ol>
  </div>
</section>

<!-- RESULTADOS -->
<section class="resultados" id="resultados" aria-labelledby="resultados-titulo">
  <div class="resultados__foto" data-parallax>
    ${foto(dims, 'resultado-aplicacao', { alt: 'Drone aplicando calda sobre lavoura, com a névoa da pulverização visível' })}
  </div>
  <div class="resultados__painel secao--escura">
    <div class="envoltorio">
      <div class="resultados__cabeca">
        <h2 class="titulo-2" id="resultados-titulo">Resultados</h2>
        ${seloDemo(cfg)}
      </div>
      <ul class="numeros">
        ${cfg.numeros
          .map(
            (n) => `
        <li class="numero">
          <span class="numero__valor"><span data-conta="${n.valor}">${formatoNumero.format(n.valor)}</span>${n.sufixo ? `<span class="numero__sufixo">${esc(n.sufixo.trim())}</span>` : ''}</span>
          <span class="numero__rotulo">${esc(n.rotulo)}</span>
        </li>`
          )
          .join('')}
      </ul>
      <div class="depoimentos">
        ${cfg.depoimentos
          .map(
            (d) => `
        <figure class="depoimento">
          <blockquote><p>${esc(d.texto)}</p></blockquote>
          <figcaption><strong>${esc(d.nome)}</strong> ${esc(d.local)}</figcaption>
        </figure>`
          )
          .join('')}
      </div>
    </div>
  </div>
</section>

<!-- REGULARIZAÇÃO E SEGURANÇA -->
<section class="registros secao" id="regularizacao" aria-labelledby="registros-titulo">
  <div class="envoltorio registros__grade">
    <div>
      <h2 class="titulo-2" id="registros-titulo">Regularização e segurança</h2>
      <p class="lead">Aplicação com drone exige empresa registrada, aeronave cadastrada e piloto habilitado. Os registros ficam aqui, à vista.</p>
    </div>
    <dl class="registros__lista">
      ${cfg.registros
        .map(
          (r) => `
      <div class="registro">
        <dt>${esc(r.rotulo)}</dt>
        <dd${r.valor ? '' : ' class="registro--pendente"'}>${r.valor ? esc(r.valor) : 'Inserir registro do cliente'}</dd>
      </div>`
        )
        .join('')}
    </dl>
  </div>
</section>

<!-- REGIÃO ATENDIDA -->
<section class="regiao secao" id="regiao" aria-labelledby="regiao-titulo">
  <div class="envoltorio">
    <h2 class="titulo-2" id="regiao-titulo">Região atendida</h2>
    <ul class="cidades">
      ${cfg.cidades
        .map((c, i) => `<li class="cidade${i === 0 ? ' cidade--base' : ''}">${esc(c)}${i === 0 ? '<span class="cidade__base">base</span>' : ''}</li>`)
        .join('')}
    </ul>
    <p class="regiao__nota">${esc(cfg.raioAtendimento)} <a href="${esc(wa)}" target="_blank" rel="noopener">Consultar pelo WhatsApp</a></p>
  </div>
</section>

<!-- PERGUNTAS FREQUENTES -->
<section class="faq secao" id="perguntas" aria-labelledby="faq-titulo">
  <div class="envoltorio faq__grade">
    <h2 class="titulo-2" id="faq-titulo">Perguntas frequentes</h2>
    <div class="faq__lista">
      ${cfg.perguntas
        .map(
          (p) => `${p.confirmar ? '<!-- CONFIRMAR COM O CLIENTE -->' : ''}
      <details class="pergunta"${p.confirmar ? ' data-confirmar="sim"' : ''}>
        <summary>${esc(p.pergunta)} ${icone.mais}</summary>
        <p>${esc(p.resposta)}</p>
      </details>`
        )
        .join('')}
    </div>
  </div>
</section>

<!-- FINAL -->
<section class="final" aria-labelledby="final-titulo">
  <div class="final__foto">
    ${foto(dims, 'final-entardecer', {
      alt: 'Lavoura ao entardecer, com o sol baixo no horizonte e máquinas no campo',
      retrato: true,
    })}
  </div>
  <div class="final__conteudo envoltorio">
    <h2 class="final__titulo" id="final-titulo" data-linhas-rolagem>${esc(cfg.final.titulo)}</h2>
    <a class="botao botao--amarelo botao--grande" href="${esc(wa)}" target="_blank" rel="noopener">${esc(cfg.final.botao)} ${icone.seta}</a>
  </div>
</section>

</main>

<footer class="rodape secao--escura">
  <div class="envoltorio rodape__grade">
    <div>
      <p class="rodape__marca">${esc(empresa.nome)}</p>
      <p>${esc(empresa.endereco)}</p>
    </div>
    <div>
      <h2 class="rodape__titulo">Contato</h2>
      <ul class="rodape__lista">
        <li><a href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp ${esc(empresa.telefoneExibicao)}</a></li>
        <li><a href="mailto:${esc(empresa.email)}">${esc(empresa.email)}</a></li>
        <li>${esc(empresa.horario)}</li>
      </ul>
    </div>
    <div>
      <h2 class="rodape__titulo">Cidades</h2>
      <ul class="rodape__lista">${cfg.cidades.map((c) => `<li>${esc(c)} - ${esc(empresa.uf)}</li>`).join('')}</ul>
    </div>
  </div>
  <div class="envoltorio rodape__base">
    ${cfg.site.demonstracao ? '<p class="rodape__aviso">Site de demonstração. Empresa fictícia.</p>' : ''}
    <p>Fotos: Pexels. Créditos completos no arquivo CREDITOS.md.</p>
  </div>
</footer>

<nav class="barra-celular" aria-label="Ações rápidas">
  <a class="barra-celular__item" href="#orcamento">Calcular</a>
  <a class="barra-celular__item barra-celular__item--wa" href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp</a>
</nav>
`;
}
