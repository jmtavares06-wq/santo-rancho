// Interações que não dependem de animação: menu, cabeçalho, lista de
// situações, faixas de culturas e vídeo do topo.

export function iniciarInteracoes() {
  menu();
  cabecalho();
  listaQuando();
  culturas();
  videoTopo();
}

function menu() {
  const cab = document.querySelector('[data-cabecalho]');
  const botao = document.querySelector('[data-menu-botao]');
  const nav = document.querySelector('[data-menu]');
  if (!cab || !botao || !nav) return;
  botao.hidden = false;

  const fechar = () => {
    cab.classList.remove('is-aberto');
    botao.setAttribute('aria-expanded', 'false');
  };
  botao.addEventListener('click', () => {
    const aberto = cab.classList.toggle('is-aberto');
    botao.setAttribute('aria-expanded', String(aberto));
  });
  nav.addEventListener('click', (e) => {
    if (e.target.closest('a')) fechar();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && cab.classList.contains('is-aberto')) {
      fechar();
      botao.focus();
    }
  });
}

function cabecalho() {
  const cab = document.querySelector('[data-cabecalho]');
  const topo = document.querySelector('.topo');
  if (!cab) return;
  let ultimo = window.scrollY;
  let pendente = false;

  const atualizar = () => {
    pendente = false;
    const y = window.scrollY;
    const alturaTopo = topo ? topo.offsetHeight - 80 : 200;
    cab.classList.toggle('is-solido', y > 40);
    const descendo = y > ultimo && y > alturaTopo;
    if (!cab.classList.contains('is-aberto') && !cab.contains(document.activeElement)) {
      cab.classList.toggle('is-escondido', descendo);
    }
    ultimo = y;
  };
  window.addEventListener(
    'scroll',
    () => {
      if (!pendente) {
        pendente = true;
        requestAnimationFrame(atualizar);
      }
    },
    { passive: true }
  );
  cab.addEventListener('focusin', () => cab.classList.remove('is-escondido'));
  atualizar();
}

function listaQuando() {
  const itens = [...document.querySelectorAll('[data-quando-item]')];
  const fotos = [...document.querySelectorAll('[data-quando-foto]')];
  if (!itens.length) return;

  const ativar = (i) => {
    itens.forEach((item, j) => {
      item.classList.toggle('is-ativo', i === j);
      item.querySelector('button').setAttribute('aria-pressed', String(i === j));
    });
    fotos.forEach((f, j) => f.classList.toggle('is-ativa', i === j));
  };

  itens.forEach((item, i) => {
    const botao = item.querySelector('button');
    botao.addEventListener('click', () => ativar(i));
    botao.addEventListener('focus', () => ativar(i));
    item.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') ativar(i);
    });
  });
}

function culturas() {
  const palco = document.querySelector('[data-culturas]');
  if (!palco) return;
  const paineis = [...palco.querySelectorAll('[data-cultura]')];
  const n = paineis.length;
  const TAM_ATIVO = 52;
  const tamOutro = (100 - TAM_ATIVO) / (n - 1);
  let ativo = 0;

  const aplicar = (i) => {
    ativo = i;
    let ini = 0;
    paineis.forEach((p, j) => {
      const tam = j === i ? TAM_ATIVO : tamOutro;
      p.style.setProperty('--ini', ini.toFixed(3));
      p.style.setProperty('--tam', tam.toFixed(3));
      p.classList.toggle('is-ativa', j === i);
      p.querySelector('[data-cultura-botao]').setAttribute('aria-expanded', String(j === i));
      ini += tam;
    });
  };

  paineis.forEach((p, i) => {
    p.querySelector('[data-cultura-botao]').addEventListener('click', () => aplicar(i));
  });

  // Toque ou clique em qualquer ponto da faixa ativa a cultura correspondente
  const indicePeloPonto = (e) => {
    const r = palco.getBoundingClientRect();
    const horizontal = window.matchMedia('(min-width: 900px)').matches;
    const pos = horizontal ? ((e.clientX - r.left) / r.width) * 100 : ((e.clientY - r.top) / r.height) * 100;
    let ini = 0;
    for (let j = 0; j < n; j++) {
      const tam = j === ativo ? TAM_ATIVO : tamOutro;
      if (pos < ini + tam) return j;
      ini += tam;
    }
    return n - 1;
  };

  palco.addEventListener('click', (e) => {
    if (e.target.closest('button')) return;
    aplicar(indicePeloPonto(e));
  });

  let espera = null;
  palco.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(espera);
    espera = setTimeout(() => {
      const i = indicePeloPonto(e);
      if (i !== ativo) aplicar(i);
    }, 90);
  });

  aplicar(0);
}

function videoTopo() {
  const video = document.querySelector('[data-topo-video]');
  if (!video) return;
  const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const economia = navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType));
  if (reduzido || economia) {
    video.remove();
    return;
  }
  video.preload = 'auto';
  video.addEventListener('playing', () => video.classList.add('is-tocando'), { once: true });
  video.play().catch(() => video.remove());
}
