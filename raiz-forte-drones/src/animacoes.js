// Animações (GSAP + ScrollTrigger).
// Só é carregado quando o visitante não pediu movimento reduzido.
// Tudo anima apenas transform, opacity e clip-path.

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const formato = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });

export function iniciarAnimacoes() {
  entradaTopo();
  passadaDoDrone();
  parallax();
  servicos();
  quando();
  numeros();
  cidades();
  etapas();
  tituloFinal();
  window.addEventListener('load', () => ScrollTrigger.refresh());
  // A fonte muda a altura dos textos: recalcula as posições quando ela chegar
  if (document.fonts?.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
}

// -----------------------------------------------------------------------------
// Topo: a foto abre com uma máscara e o título sobe linha por linha (até 1,2 s)
// -----------------------------------------------------------------------------
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function separarLinhas(el) {
  const original = el.textContent;
  const palavras = original.trim().split(/\s+/);
  el.innerHTML = palavras.map((p) => `<span class="palavra" style="display:inline-block">${esc(p)}</span>`).join(' ');
  const linhas = [];
  let topoAtual = null;
  el.querySelectorAll('.palavra').forEach((s) => {
    if (s.offsetTop !== topoAtual) {
      topoAtual = s.offsetTop;
      linhas.push([]);
    }
    linhas[linhas.length - 1].push(s.textContent);
  });
  el.setAttribute('aria-label', original);
  el.innerHTML = linhas
    .map((l) => `<span class="linha" aria-hidden="true"><span>${esc(l.join(' '))}</span></span>`)
    .join('');
  return () => {
    el.textContent = original;
    el.removeAttribute('aria-label');
  };
}

function entradaTopo() {
  const midia = document.querySelector('[data-topo-midia]');
  const titulo = document.querySelector('.topo__titulo');
  const sobe = document.querySelectorAll('[data-topo-sobe]');
  if (!midia || !titulo) return;
  if (window.scrollY > window.innerHeight * 0.5) return; // página aberta no meio

  const desfazer = separarLinhas(titulo);
  const linhas = titulo.querySelectorAll('.linha > span');
  const img = midia.querySelector('img');

  const tl = gsap.timeline({
    defaults: { ease: 'power3.out' },
    onComplete: desfazer, // devolve o texto original (quebra natural ao redimensionar)
  });
  tl.fromTo(midia, { clipPath: 'inset(10% 8% 18% 8%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.05, ease: 'power3.inOut' }, 0)
    .fromTo(img, { scale: 1.14 }, { scale: 1, duration: 1.15, clearProps: 'transform' }, 0)
    .fromTo(linhas, { yPercent: 108 }, { yPercent: 0, duration: 0.7, stagger: 0.08 }, 0.25)
    .fromTo(sobe, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.08, clearProps: 'all' }, 0.62);
}

// -----------------------------------------------------------------------------
// A passada do drone: seção fixa, faixas de ida e volta, contador de hectares
// -----------------------------------------------------------------------------
function passadaDoDrone() {
  const secao = document.querySelector('[data-passada]');
  if (!secao) return;
  const faixas = [...secao.querySelectorAll('[data-faixa]')];
  const contador = secao.querySelector('[data-contador]');
  const final = secao.querySelector('[data-passada-final]');
  const alvo = Number(contador?.dataset.alvo || 0);

  // Em telas baixas (celular deitado) a seção fixa não cabe: fica pronta, sem animar
  if (window.innerHeight < 560) return;

  secao.classList.add('is-animada');

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: secao,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.4,
      invalidateOnRefresh: true,
    },
  });

  const estado = { ha: 0 };
  contador.textContent = '0';
  gsap.set(final, { opacity: 0, y: 12 });

  const porFaixa = 1;
  faixas.forEach((faixa, i) => {
    const tinta = faixa.querySelector('.faixa__tinta');
    const bico = faixa.querySelector('.faixa__bico');
    const volta = faixa.classList.contains('faixa--volta');
    const fim = () => faixa.clientHeight - bico.offsetHeight;
    const t = i * porFaixa;
    tl.fromTo(tinta, { scaleY: 0 }, { scaleY: 1, duration: porFaixa }, t)
      .set(bico, { opacity: 1 }, t)
      .fromTo(bico, { y: volta ? fim : 0 }, { y: volta ? 0 : fim, duration: porFaixa }, t)
      .set(bico, { opacity: 0 }, t + porFaixa);
  });

  tl.to(
    estado,
    {
      ha: alvo,
      duration: faixas.length * porFaixa,
      onUpdate: () => {
        contador.textContent = formato.format(Math.round(estado.ha));
      },
    },
    0
  );
  tl.to(final, { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out' }, faixas.length * porFaixa + 0.1);
  tl.to({}, { duration: 0.6 }); // pausa curta no fim, antes de soltar a seção
}

// -----------------------------------------------------------------------------
// Fotos com leve deslocamento na rolagem
// -----------------------------------------------------------------------------
function parallax() {
  document.querySelectorAll('[data-parallax]').forEach((caixa) => {
    const img = caixa.querySelector('img');
    if (!img) return;
    gsap.fromTo(
      img,
      { yPercent: -5, scale: 1.12 },
      {
        yPercent: 5,
        scale: 1.12,
        ease: 'none',
        scrollTrigger: { trigger: caixa, start: 'top bottom', end: 'bottom top', scrub: true },
      }
    );
  });
}

// Serviços: a linha de cada item se desenha da esquerda para a direita
function servicos() {
  document.querySelectorAll('.servico').forEach((item) => {
    const linha = gsap.timeline({ scrollTrigger: { trigger: item, start: 'top 88%', once: true } });
    linha
      .fromTo(item, { '--linha': 0 }, { '--linha': 1, duration: 0.8, ease: 'power2.out' })
      .fromTo(item.children, { opacity: 0 }, { opacity: 1, duration: 0.6, stagger: 0.06 }, 0.15);
  });
}

// Quando usar: a foto abre de cima para baixo e, no computador, o item
// ativo acompanha a leitura
function quando() {
  const fotos = document.querySelector('[data-quando-fotos]');
  if (!fotos) return;
  gsap.matchMedia().add('(min-width: 900px)', () => {
    document.querySelectorAll('[data-quando-item]').forEach((item) => {
      const botao = item.querySelector('button');
      ScrollTrigger.create({
        trigger: item,
        start: 'top 60%',
        end: 'bottom 60%',
        onEnter: () => botao.click(),
        onEnterBack: () => botao.click(),
      });
    });
  });
  gsap.fromTo(
    fotos,
    { clipPath: 'inset(0% 0% 100% 0%)' },
    {
      clipPath: 'inset(0% 0% 0% 0%)',
      duration: 1,
      ease: 'power3.inOut',
      scrollTrigger: { trigger: fotos, start: 'top 85%', once: true },
    }
  );
}

// Final: o título sobe linha por linha quando entra na tela
function tituloFinal() {
  const titulo = document.querySelector('[data-linhas-rolagem]');
  if (!titulo) return;
  // Já visível ao carregar (página aberta no fim): não anima
  if (titulo.getBoundingClientRect().top < window.innerHeight) return;
  gsap.set(titulo, { opacity: 0 });
  ScrollTrigger.create({
    trigger: titulo,
    start: 'top 85%',
    once: true,
    onEnter: () => {
      const desfazer = separarLinhas(titulo);
      gsap.set(titulo, { opacity: 1 });
      gsap.fromTo(
        titulo.querySelectorAll('.linha > span'),
        { yPercent: 108 },
        { yPercent: 0, duration: 0.8, stagger: 0.09, ease: 'power3.out', onComplete: desfazer }
      );
    },
  });
}

// Resultados: números contam até o valor
function numeros() {
  document.querySelectorAll('[data-conta]').forEach((el) => {
    const alvo = Number(el.dataset.conta);
    const estado = { v: 0 };
    ScrollTrigger.create({
      trigger: el,
      start: 'top 90%',
      once: true,
      onEnter: () =>
        gsap.to(estado, {
          v: alvo,
          duration: 1.2,
          ease: 'power2.out',
          onUpdate: () => (el.textContent = formato.format(Math.round(estado.v))),
        }),
    });
  });
}

// Região: cidades entram da esquerda, uma a uma
function cidades() {
  const itens = document.querySelectorAll('.cidade');
  if (!itens.length) return;
  gsap.fromTo(
    itens,
    { xPercent: -6, opacity: 0 },
    {
      xPercent: 0,
      opacity: 1,
      duration: 0.7,
      ease: 'power3.out',
      stagger: 0.07,
      scrollTrigger: { trigger: '.cidades', start: 'top 85%', once: true },
    }
  );
}

// Como funciona: cada número se revela de baixo para cima ao entrar na tela
function etapas() {
  document.querySelectorAll('.etapa__num').forEach((num) => {
    gsap.fromTo(
      num,
      { clipPath: 'inset(100% 0% 0% 0%)' },
      {
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: 0.6,
        ease: 'power2.out',
        scrollTrigger: { trigger: num, start: 'top 85%', once: true },
      }
    );
  });
}
