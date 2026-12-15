import { config } from './config.js';
import { iniciarCalculadora } from './calculadora.js';
import { iniciarInteracoes } from './interacoes.js';

iniciarInteracoes(config);
iniciarCalculadora(config);

// Animações carregadas à parte: se falharem, a página continua completa.
const movimentoReduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!movimentoReduzido) {
  import('./animacoes.js')
    .then((m) => m.iniciarAnimacoes(config))
    .catch((erro) => console.warn('Animações desativadas:', erro));
}
