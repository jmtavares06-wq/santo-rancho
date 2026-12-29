// Golpes (dados de combate) e lutadores. dur = quadros; act = janela em que acerta; r = alcance (m); y = faixa vertical (m).
const mv = (anim, dur, act, dmg, r, y, o = {}) => ({ anim, dur, act, dmg, r, y, hit: 'H', kb: 2, stun: 18, bstun: 12, gd: dmg * 1.5, ...o });
export const N = { // normais
  jab: mv('jab', 17, [5, 7], 3, 1.04, [1.28, 1.7], { kb: 1.1, stun: 17, bstun: 11, cancel: 7, limb: 'ha', step: [1, 6, 1.6] }),
  cross: mv('cross', 23, [8, 10], 4.5, 1.10, [1.22, 1.7], { kb: 1.5, stun: 20, cancel: 11, limb: 'hb', step: [2, 8, 2.0] }),
  hook: mv('hook', 31, [11, 14], 7, 1.0, [1.1, 1.75], { min: 0.76, kb: 3.4, stun: 26, bstun: 14, heavy: 1, limb: 'ha', step: [4, 11, 2.2], cancel: 16 }),
  over: mv('over', 40, [14, 17], 11, 1.12, [.8, 1.8], { min: 0.8, kb: 4.6, stun: 32, bstun: 18, kd: 1, heavy: 2, over: 1, limb: 'hb', step: [8, 15, 3.4], gd: 30 }),
  upper: mv('upper', 38, [10, 16], 9, 1.0, [.5, 2.3], { kb: 1.6, launch: 7.8, up: 1, heavy: 2, limb: 'hb', step: [6, 12, 2.2], gd: 20 }),
  round: mv('round', 36, [11, 14], 8, 1.24, [.95, 1.75], { min: 0.98, kb: 2.8, stun: 25, bstun: 15, heavy: 1, limb: 'fb', step: [4, 11, 1.4], cancel: 17 }),
  side: mv('side', 42, [14, 18], 10, 1.36, [.75, 1.45], { min: 1.14, hit: 'M', kb: 7, stun: 30, bstun: 18, heavy: 2, limb: 'fb', step: [6, 14, 2.4], gd: 26 }),
  front: mv('front', 34, [11, 14], 6.5, 1.26, [.7, 1.4], { min: 1.04, hit: 'M', kb: 3.6, stun: 23, bstun: 14, heavy: 1, limb: 'fb', step: [4, 11, 1.6], cancel: 16 }),
  low: mv('low', 30, [11, 14], 5, 1.14, [.1, .8], { min: 0.92, hit: 'L', kb: 1.4, stun: 21, cancel: 16, limb: 'fb', step: [4, 11, 1.4] }),
  sweep: mv('sweep', 40, [13, 19], 7.5, 1.3, [0, .5], { hit: 'L', low: 1, kb: 1.6, kd: 1, heavy: 1, limb: 'fb', gd: 14, crouch: 1 }),
  spin: mv('spin', 42, [15, 18], 12, 1.24, [1.0, 1.9], { min: 1.02, kb: 5.2, kd: 1, heavy: 2, limb: 'fb', step: [6, 15, 2.2], gd: 30 }),
  knee: mv('knee', 30, [10, 13], 8, .86, [.6, 1.4], { hit: 'M', kb: 2.4, stun: 28, heavy: 1, limb: null, step: [3, 11, 3.0], cancel: 16 }),
  palmA: mv('palmA', 18, [5, 7], 3, 1.0, [1.2, 1.7], { kb: 1.1, stun: 17, bstun: 11, cancel: 7, limb: 'ha', step: [1, 6, 1.6] }),
  palmB: mv('palmB', 25, [9, 11], 4.5, 1.08, [1.0, 1.65], { kb: 1.5, stun: 21, cancel: 12, limb: 'hb', step: [2, 8, 2.0] }),
  palm2: mv('palm2', 38, [14, 18], 9, 1.0, [.8, 1.6], { min: 0.84, hit: 'M', kb: 7.4, stun: 30, bstun: 18, heavy: 2, limb: 'ha', step: [8, 15, 3.0], gd: 26 }),
  smash: mv('smash', 46, [17, 20], 13, 1.02, [.5, 2.0], { min: 0.84, kb: 2.6, kd: 1, heavy: 2, over: 1, limb: 'ha', step: [10, 17, 2.8], gd: 34 }),
  slap: mv('slap', 32, [12, 15], 7.5, 1.04, [1.1, 1.8], { kb: 3.6, stun: 27, heavy: 1, limb: 'hb', step: [6, 13, 2.2], cancel: 17 }),
  meialua: mv('meialua', 36, [14, 17], 8.5, 1.24, [.8, 1.8], { min: 1.0, kb: 3.0, stun: 26, heavy: 1, limb: 'fb', step: [6, 14, 1.4], cancel: 19 }),
  airP: mv('airP', 34, [9, 16], 7, 1.05, [.4, 1.7], { kb: 2.4, stun: 26, heavy: 1, limb: 'hb', air: 1, over: 1 }),
  airK: mv('airK', 36, [8, 22], 7, 1.2, [.1, 1.4], { kb: 4.4, stun: 28, heavy: 1, limb: 'fb', air: 1, over: 1 }),
  grab: mv('grab', 30, [6, 9], 0, 1.02, [.6, 1.8], { step: [1, 8, 2.6], limb: null, grab: 1 }),
};
const sp = (anim, dur, o) => ({ anim, dur, act: null, dmg: 0, r: 0, y: [0, 2], hit: 'H', kb: 3, stun: 26, bstun: 16, gd: 18, special: 1, ...o });
const rush = (anim, dur, act, dmg, r, o) => sp(anim, dur, { act, dmg, r, y: [.3, 1.9], elem: 1, heavy: 2, kd: 1, ...o });
const proj = (kind, o) => ({ spawn: 'proj', kind, v: 7, y: 1.28, dmg: 9, rad: .28, life: 110, kb: 3, stun: 28, ...o });
const buff = (q, n) => ({ spawn: 'buff', q, n });
const zone = (kind, o) => ({ spawn: 'zone', kind, dx: 1.4, w: .5, h: 2.2, delay: 0, life: 30, dmg: 10, launch: 5, kb: 1, ...o });

const BASE = { P: ['jab', 'cross', 'hook'], fP: 'over', dP: 'upper', K: ['round'], fK: 'side', dK: 'sweep', aP: 'airP', aK: 'airK' };
export const FIGHTERS = [
  { id: 'brasa', name: 'Brasa', title: 'Punho de Fogo', style: 'Boxe', color: '#ff6a1c', elem: 'fogo', stance: 'boxe', win: 'boxe', bio: 'Campeão de rua do Recôncavo. Quanto mais apanha, mais quente fica.', fala: 'Quem brinca com fogo já sabe como termina.',
    speed: 1.0,
    N: { ...BASE, K: ['round', 'knee'] },
    S: { name: 'Bola de Fogo', m: sp('cast1', 42, { ev: [[18, proj('fire', { burn: 3 })]] }) },
    fS: { name: 'Voo da Fênix', m: rush('superman', 42, [15, 21], 13, 1.12, { step: [8, 17, 9.5], burn: 4, kb: 5, limb: 'hb' }) },
    dS: { name: 'Coluna de Lava', m: sp('pound', 50, { ev: [[19, zone('firepillar', { dx: 1.5, w: .55, life: 34, dmg: 11, burn: 4 })]] }) },
    bS: { name: 'Punhos em Brasa', info: 'Cinco segundos com os golpes pegando fogo', m: sp('aura', 40, { ev: [[14, buff('fogo', 320)]] }) },
    X: { name: 'Inferno Total', m: sp('superCast', 112, { super: 1, ev: [[44, { spawn: 'beam', kind: 'fire', life: 48, dmg: 3.6, every: 5 }]] }) } },
  { id: 'yuki', name: 'Yuki', title: 'Lâmina de Gelo', style: 'Karatê', color: '#7fd8ff', elem: 'gelo', stance: 'karate', win: 'calma', bio: 'Treinou descalça na neve de Hokkaido até o frio obedecer a ela.', fala: 'O frio não perdoa. Eu também não.',
    speed: 1.05,
    N: { ...BASE, P: ['jab', 'cross', 'front'], K: ['round', 'spin'] },
    S: { name: 'Estilhaço Glacial', m: sp('cast1', 42, { ev: [[18, proj('ice', { v: 8, dmg: 6.5, freeze: 52, rad: .22 })]] }) },
    fS: { name: 'Deslize Polar', m: rush('slide', 48, [12, 28], 9, 1.0, { y: [0, .7], hit: 'L', step: [8, 28, 6.4], kb: 2, slow: 90, limb: 'fb', crouch: 1 }) },
    dS: { name: 'Estalagmites', m: sp('pound', 50, { ev: [[19, zone('icespikes', { dx: 1.1, w: .45, dmg: 5, life: 40 })], [25, zone('icespikes', { dx: 1.95, w: .5, dmg: 7, life: 40 })]] }) },
    bS: { name: 'Muralha de Gelo', info: 'Congela quem encostar e para projéteis', m: sp('raise', 46, { ev: [[16, { spawn: 'trap', kind: 'icespikes', dx: 1.15, w: .5, life: 230, dmg: 7, freeze: 58, launch: 0 }]] }) },
    X: { name: 'Nevasca Eterna', m: sp('superPound', 112, { super: 1, ev: [[44, { spawn: 'blizzard', kind: 'blizzard', life: 70, dmg: 30 }]] }) } },
  { id: 'volt', name: 'Volt', title: 'Fúria Elétrica', style: 'Kickboxing', color: '#ffe14a', elem: 'raio', stance: 'boxe', win: 'bracos', bio: 'Sobreviveu a três raios. O quarto ele guardou.', fala: 'Nem deu tempo de ouvir o trovão.',
    speed: 1.1,
    N: { ...BASE, P: ['jab', 'cross', 'round'], K: ['low', 'round', 'spin'], fK: 'side' },
    S: { name: 'Raio Direto', m: sp('cast1', 42, { ev: [[18, { spawn: 'bolt', kind: 'bolt', len: 4.6, dmg: 8, life: 14, stunx: 34 }]] }) },
    fS: { name: 'Passo Relâmpago', m: rush('cross', 30, [9, 13], 10, 1.1, { step: [2, 9, 19], inv: [2, 9], kb: 4.5, limb: 'hb', trail: 1 }) },
    dS: { name: 'Campo de Força', m: sp('aura', 48, { ev: [[16, zone('shock', { dx: 0, w: 1.25, h: 2.1, life: 26, dmg: 10, launch: 3.6, kb: 4, stunx: 20 })]], inv: [10, 22] }) },
    bS: { name: 'Sobrecarga', info: 'Cinco segundos muito mais rápido', m: sp('aura', 36, { ev: [[12, buff('raio', 310)]] }) },
    X: { name: 'Tempestade', m: sp('superCast', 112, { super: 1, ev: [0, 1, 2, 3, 4, 5].map(i => [42 + i * 9, { spawn: 'strike', kind: 'strike', delay: 8, w: .5, life: 16, dmg: i < 5 ? 5 : 9, launch: i < 5 ? 1.6 : 6, stunx: 26 }]) }) } },
  { id: 'rocha', name: 'Rocha', title: 'A Montanha', style: 'Luta livre', color: '#e8a35a', glow: '#ff5a0a', elem: 'terra', stance: 'bruto', win: 'rugido', bio: 'Pedreiro, dois metros de altura. Quebra concreto com a testa.', fala: 'Montanha não cai. Quem cai é você.',
    speed: 0.9,
    N: { ...BASE, P: ['jab', 'slap', 'smash'], fP: 'smash', K: ['front', 'knee'], fK: 'side' },
    S: { name: 'Arremesso de Rochedo', m: sp('throwR', 54, { ev: [[31, proj('rock', { v: 6.4, vy: 2.4, g: 7, y: 1.55, dmg: 13, rad: .36, kd: 1, kb: 4 })]] }) },
    fS: { name: 'Avalanche', m: rush('charge', 50, [12, 32], 14, .92, { step: [10, 32, 6.6], armor: [4, 32], kb: 7 }) },
    dS: { name: 'Abalo Sísmico', m: sp('pound', 52, { ev: [[19, { spawn: 'quake', kind: 'quake', v: 7.5, life: 42, dmg: 10, launch: 4.2 }]], armor: [4, 19] }) },
    bS: { name: 'Pele de Pedra', info: 'Os próximos 3 golpes não param a Rocha', m: sp('aura', 40, { armor: [2, 14], ev: [[14, buff('pedra', 420)]] }) },
    X: { name: 'Terremoto', m: sp('superPound', 112, { super: 1, armor: [0, 112], ev: [0, 1, 2, 3, 4].map(i => [44 + i * 7, zone('rockpillar', { dx: .9 + i * 1.05, w: .62, h: 2.6, life: 46, dmg: 12, launch: 5.5, kb: 2.2, all: 1 })]) }) } },
  { id: 'nox', name: 'Nox', title: 'Filha da Noite', style: 'Ninjutsu', color: '#b45cff', elem: 'sombra', stance: 'sombra', win: 'bracos', bio: 'Ninguém a vê chegar. Poucos lembram de tê-la visto sair.', fala: 'Você olhou para o lado errado.',
    speed: 1.12,
    N: { ...BASE, P: ['jab', 'cross', 'knee'], K: ['round', 'spin'] },
    S: { name: 'Orbe do Vazio', m: sp('cast', 44, { ev: [[19, proj('shadow', { v: 4.4, dmg: 9, homing: 1, life: 150, rad: .32 })]] }) },
    fS: { name: 'Passagem Sombria', m: rush('over', 40, [14, 18], 12, 1.12, { blink: 7, kb: 4.6, limb: 'hb', inv: [4, 11] }) },
    dS: { name: 'Garras do Abismo', m: sp('pound', 50, { ev: [[17, { spawn: 'zone', kind: 'claws', track: 1, dx: 1.6, w: .5, h: 1.6, delay: 16, life: 50, dmg: 8, hold: 46, launch: 0, kb: 0 }]] }) },
    bS: { name: 'Sumir na Sombra', info: 'Cinco segundos quase invisível', m: sp('raise', 36, { inv: [2, 18], ev: [[14, buff('sumir', 310)]] }) },
    X: { name: 'Eclipse', m: sp('flurry', 98, { super: 1, blink: 3, melee: 1, act: [4, 6], hitsAt: [6, 12, 18, 24, 30, 36, 42, 48, 54, 69], dmg: 2.9, last: 9, r: 1.3, y: [.2, 1.9], step: [4, 60, 1.6], limb: 'hb', elem: 1 }) } },
  { id: 'iara', name: 'Iara', title: 'Senhora das Águas', style: 'Jiu-jítsu e correnteza', color: '#28e0cc', elem: 'agua', stance: 'agua', win: 'calma', bio: 'Do fundo do Rio Negro. O rio luta por ela.', fala: 'O rio sempre cobra a sua parte.',
    speed: 1.02,
    N: { ...BASE, P: ['palmA', 'palmB', 'round'], fP: 'palm2', K: ['front', 'round'] },
    S: { name: 'Jato d’Água', m: sp('cast', 44, { ev: [[19, proj('water', { v: 8.6, dmg: 8, kb: 6.5, rad: .3 })]] }) },
    fS: { name: 'Crista da Onda', m: rush('palm2', 40, [12, 24], 11, 1.1, { step: [6, 22, 6.8], kb: 6, limb: 'ha', trail: 1 }) },
    dS: { name: 'Fonte da Vida', m: sp('raise', 52, { ev: [[18, { spawn: 'heal', kind: 'heal', amount: 9 }], [20, zone('geyser', { dx: 1.2, w: .5, dmg: 7, life: 34, launch: 5.4 })]] }) },
    bS: { name: 'Bolha', info: 'Prende o rival dentro da água', m: sp('cast', 46, { ev: [[19, proj('water', { v: 4.6, dmg: 6, hold: 78, bolha: 1, kb: 0, rad: .42, life: 120 })]] }) },
    X: { name: 'Pororoca', m: sp('superCast', 112, { super: 1, ev: [[42, { spawn: 'wave', kind: 'wave', v: 5.2, life: 100, dmg: 30 }]] }) } },
  { id: 'zhen', name: 'Mestre Zhen', title: 'O Sol Interior', style: 'Kung fu', color: '#ffd36b', elem: 'chi', stance: 'kungfu', win: 'calma', bio: 'Setenta e quatro anos. Ainda procura um adversário que o faça suar.', fala: 'Volte daqui a trinta anos. Eu espero.',
    speed: 1.0,
    N: { ...BASE, P: ['palmA', 'palmB', 'palm2'], fP: 'palm2', K: ['front', 'spin'] },
    S: { name: 'Palma do Sol', m: sp('cast', 42, { ev: [[18, proj('chi', { v: 7.6, dmg: 9.5 })]] }) },
    fS: { name: 'Mil Passos', m: rush('palmB', 34, [8, 16], 11, 1.12, { step: [2, 13, 9.5], kb: 7, limb: 'hb', trail: 1 }) },
    dS: { name: 'Espelho de Jade', m: sp('counter', 48, { counter: [4, 38], ev: [[4, { spawn: 'fx', kind: 'shield', life: 34 }]] }) },
    bS: { name: 'Respiração do Dragão', info: 'Enche energia e defesa e soma Fúria', m: sp('counter', 44, { ev: [[4, { spawn: 'fx', kind: 'shield', life: 26 }], [22, buff('energia', 1)]] }) },
    X: { name: 'Punho do Alvorecer', m: sp('superCast', 112, { super: 1, ev: [[44, { spawn: 'beam', kind: 'chi', life: 46, dmg: 3.7, every: 5 }]] }) } },
  { id: 'zefir', name: 'Zefir', title: 'Pé de Vento', style: 'Capoeira', color: '#7dffb0', elem: 'vento', stance: 'capoeira', win: 'boxe', bio: 'Mestre de roda em Salvador. Dizem que o vento aprendeu a gingar com ele.', fala: 'Caiu na roda, tem que dançar.',
    speed: 1.08,
    N: { ...BASE, P: ['jab', 'cross', 'meialua'], K: ['meialua', 'spin'], fK: 'side' },
    S: { name: 'Redemoinho', m: sp('raise', 48, { ev: [[18, proj('tornado', { v: 4.8, dmg: 8, launch: 5, rad: .42, y: .9, life: 100 })]] }) },
    fS: { name: 'Helicóptero', m: rush('heli', 44, [12, 32], 4.6, 1.2, { step: [6, 32, 4.4], hitsAt: [12, 20, 28], last: 6, kb: 2.4, stun: 22, kd: 0, limb: 'fb', trail: 1, y: [.7, 1.9] }) },
    dS: { name: 'Corrente Ascendente', m: sp('aura', 48, { ev: [[15, zone('updraft', { dx: .7, w: .95, h: 2.6, life: 26, dmg: 9, launch: 6.4 })]] }) },
    bS: { name: 'Sucção', info: 'Puxa o rival de qualquer distância', m: sp('cast', 44, { ev: [[17, { spawn: 'bolt', kind: 'suck', len: 5.4, dmg: 5, life: 26, kb: -9.5, stunx: 38 }]] }) },
    X: { name: 'Furacão', m: sp('superCast', 112, { super: 1, ev: [[42, { spawn: 'hurricane', kind: 'hurricane', life: 88, dmg: 3.4, every: 9 }]] }) } },
  { id: 'seco', name: 'Corpo-Seco', title: 'O Que a Terra Cuspiu', style: 'Desmorto', color: '#a6d84a', glow: '#8fd020', elem: 'podre', stance: 'morto', win: 'morto', bio: 'Foi tão ruim em vida que nem o céu, nem o inferno, nem o chão quiseram ficar com ele.', fala: 'Fome… ainda… fome…',
    speed: 0.93,
    N: { ...BASE, P: ['palmA', 'palmB', 'slap'], fP: 'over', K: ['low', 'knee'], fK: 'side' },
    S: { name: 'Bafo da Cova', m: sp('vomit', 46, { scream: 1, ev: [[18, proj('bile', { v: 6.2, vy: 2.0, g: 6.4, y: 1.5, dmg: 8, burn: 4, slow: 80, rad: .30 })]] }) },
    fS: { name: 'Bote Faminto', m: rush('superman', 44, [15, 22], 11, 1.12, { step: [8, 18, 9], kb: 3, limb: 'hb', drain: .5 }) },
    dS: { name: 'Mãos da Terra', m: sp('pound', 50, { ev: [[17, { spawn: 'zone', kind: 'hands', track: 1, dx: 1.6, w: .55, h: 1.6, delay: 17, life: 52, dmg: 8, hold: 44, launch: 0, kb: 0 }]] }) },
    bS: { name: 'Cova Rasa', info: 'Some no chão e sai debaixo do rival', m: sp('raise', 58, { blink: 14, inv: [6, 26], ev: [[26, zone('hands', { dx: .7, w: .75, life: 46, dmg: 10, launch: 6.2 })]] }) },
    X: { name: 'Procissão dos Mortos', m: sp('superPound', 112, { super: 1, ev: [0, 1, 2, 3, 4].map(i => [44 + i * 8, zone('hands', { dx: .8 + i * 1.05, w: .66, h: 2.6, life: 52, dmg: 12, launch: 5, kb: 2.2, drain: .15, all: 1 })]) }) } },
  { id: 'loira', name: 'Loira', title: 'A Moça do Espelho', style: 'Assombração', color: '#a9dcf2', elem: 'alma', stance: 'fantasma', win: 'susto', bio: 'Três batidas na porta, três descargas e o nome dela. Alguém sempre chama.', fala: 'Você me chamou. Agora eu fico.',
    speed: 1.06,
    N: { ...BASE, P: ['palmA', 'palmB', 'slap'], fP: 'palm2', K: ['round', 'spin'] },
    S: { name: 'Grito', m: sp('scream', 44, { scream: 1, ev: [[17, proj('scream', { v: 9.5, dmg: 8, kb: 5.5, rad: .42, life: 44, y: 1.42 })]] }) },
    fS: { name: 'Outro Lado do Espelho', m: rush('slap', 36, [13, 18], 11.5, 1.14, { blink: 7, kb: 4.4, limb: 'hb', inv: [4, 11] }) },
    dS: { name: 'Espelho Partido', m: sp('raise', 50, { ev: [[18, zone('glass', { dx: 1.3, w: .6, life: 38, dmg: 11, launch: 4.8 })]] }) },
    bS: { name: 'Possessão', info: 'Inverte os controles do rival', m: sp('scream', 46, { scream: 1, ev: [[17, proj('scream', { v: 5.6, homing: 1, dmg: 6, kb: 1.2, rad: .4, life: 110, y: 1.42, invert: 280 })]] }) },
    X: { name: 'Três Batidas', m: sp('scream3', 112, { scream: 1, super: 1, ev: [0, 1, 2].map(i => [44 + i * 19, { spawn: 'strike', kind: 'glass', delay: 9, w: .75, life: 40, dmg: i < 2 ? 11 : 15, launch: i < 2 ? 3 : 7, big: 1, stunx: 30 }]) }) } },
  { id: 'cramunhao', name: 'Cramunhão', title: 'O Dono do Pacto', style: 'Encruzilhada', color: '#ff4a22', glow: '#ff3a08', elem: 'inferno', stance: 'demonio', win: 'risada', bio: 'Atende à meia-noite, na encruzilhada. O preço vem escrito em letra miúda.', fala: 'Está no contrato. Você assinou.',
    speed: 1.0,
    N: { ...BASE, P: ['palmA', 'cross', 'hook'], K: ['front', 'spin'] },
    S: { name: 'Fogo Negro', m: sp('cast1', 42, { ev: [[18, proj('hellfire', { v: 6.6, dmg: 9.5, burn: 3, rad: .30 })]] }) },
    fS: { name: 'Chifrada', m: rush('charge', 46, [12, 30], 12, .95, { step: [10, 30, 7.4], armor: [6, 18], kb: 2.4, launch: 5.4 }) },
    dS: { name: 'Pacto de Sangue', m: sp('aura', 48, { ev: [[16, zone('hellpillar', { dx: .55, w: .95, h: 2.2, life: 30, dmg: 9, launch: 4.4, drain: .55 })]] }) },
    bS: { name: 'Contrato', info: 'Paga 8 de vida e ganha metade da Fúria', m: sp('aura', 44, { ev: [[18, buff('pacto', 1)]] }) },
    X: { name: 'Meia-Noite', m: sp('superCast', 112, { super: 1, ev: [0, 1, 2, 3, 4, 5].map(i => [42 + i * 9, { spawn: 'strike', kind: 'hellpillar', delay: 9, w: .55, life: 26, dmg: i < 5 ? 5 : 9, launch: i < 5 ? 1.6 : 6, stunx: 26 }]) }) } },
  { id: 'saco', name: 'Homem do Saco', title: 'Ele Sabe Onde Você Mora', style: 'Carrasco', color: '#d9b066', glow: '#ffb040', elem: 'praga', stance: 'saco', win: 'espreita', bio: 'Anda devagar porque nunca precisou correr. O saco volta sempre mais pesado.', fala: 'Cabe mais um.',
    speed: 0.9,
    N: { ...BASE, P: ['jab', 'slap', 'smash'], fP: 'smash', K: ['front', 'knee'], fK: 'side' },
    S: { name: 'Gancho', m: sp('cast1', 46, { ev: [[17, { spawn: 'bolt', kind: 'chain', len: 4.0, dmg: 6, life: 24, kb: -8.5, stunx: 36 }]] }) },
    fS: { name: 'Pega e Leva', m: rush('slap', 48, [13, 24], 14, 1.02, { step: [7, 23, 6.4], armor: [4, 24], kb: 5.5, launch: 4.6, limb: 'hb' }) },
    dS: { name: 'Enxame', m: sp('raise', 48, { ev: [[18, proj('swarm', { v: 3.6, dmg: 8, burn: 4, homing: 1, life: 150, rad: .38, y: 1.35 })]] }) },
    bS: { name: 'Ensacar', info: 'Agarrão que nenhuma defesa segura', m: sp('grab', 40, { grab: 1, act: [8, 15], r: 1.5, y: [.4, 1.8], step: [2, 14, 5.2] }) },
    X: { name: 'Dentro do Saco', m: sp('flurry', 98, { super: 1, armor: [0, 70], melee: 1, act: [4, 6], hitsAt: [6, 12, 18, 24, 30, 36, 42, 48, 54, 69], dmg: 2.9, last: 9, r: 1.45, y: [.2, 1.9], step: [2, 60, 3.0], limb: 'hb', elem: 1 }) } },
];
// ---- Regra de justiça: todos têm a mesma vida e o mesmo dano em cada tipo de golpe. O que muda são as habilidades.
export const VIDA = 100, DANO = { P: [3, 4.5, 7], K: [7, 7, 7], fP: 10, fK: 10, dP: 11, dK: 7, aP: 7, aK: 7, G: 12, S: 9, fS: 11, dS: 10, X: 34 };
const QUEIMA = .5; // dano por marca de fogo, já descontado do golpe
const comDano = (m, d, k) => { const o = { ...m, dmg: d, gd: Math.min(30, d * 2), slot: k }; return o; };
const divide = (m, total) => { // reparte o total entre todos os acertos do poder
  if (m.hitsAt) { const w = m.dmg * (m.hitsAt.length - 1) + m.last, k = total / w; return { ...m, dmg: m.dmg * k, last: m.last * k }; }
  if (m.act && !m.grab) return { ...m, dmg: total - (m.burn || 0) * QUEIMA };
  if (!m.ev) return m; const hits = e => e.spawn === 'beam' ? Math.ceil((e.life - 4) / e.every) : e.spawn === 'hurricane' ? Math.ceil((e.life - 5) / e.every) : 1, L = m.ev.map(e => e[1]).filter(e => e.dmg);
  const alvo = m.super ? L : L, w = alvo.reduce((a, e) => a + e.dmg * hits(e), 0), q = Math.max(0, ...alvo.map(e => (e.burn || 0) * QUEIMA)); return { ...m, ev: m.ev.map(([t, e]) => [t, e.dmg ? { ...e, dmg: e.dmg * (total - q) / w } : e]) };
};
for (const f of FIGHTERS) {
  f.hp = VIDA; f.atk = 1; f.M = { G: N.grab }; for (const k in f.N) f.M[k] = Array.isArray(f.N[k]) ? f.N[k].map((n, i) => comDano(N[n], DANO[k][i], k)) : comDano(N[f.N[k]], DANO[k], k);
  for (const k of ['S', 'fS', 'dS', 'X']) f[k].m = divide(f[k].m, DANO[k]);
}
// Poder fortalecido: segundo toque em Poder gasta 25 de Fúria. O dano sobe na mesma proporção para todos; o alcance e o efeito crescem.
export const FORTE = 25, FORCA = 1.35;
const x = (v, k) => v === undefined ? undefined : v * k, limpa = o => { for (const k in o) if (o[k] === undefined) delete o[k]; return o; };
const fortifica = m => {
  const n = { ...m, forte: 1 }; if (m.dmg && !m.grab) n.dmg = m.dmg * FORCA; if (m.last) n.last = m.last * FORCA;
  if (m.act) { n.r = m.r + .12; n.kb = x(m.kb, 1.15); if (!m.grab) n.armor = m.armor || [2, m.act[0] + 2]; if (m.step) n.step = [m.step[0], m.step[1], m.step[2] * 1.18]; if (m.slow) n.slow = m.slow * 1.4; if (m.grab) n.r = m.r + .5; }
  if (m.counter) n.counter = [m.counter[0], m.dur - 2];
  if (m.ev) n.ev = m.ev.map(([t, e]) => [t, limpa({ ...e, forte: 1, dmg: x(e.dmg, FORCA), rad: x(e.rad, 1.45), v: x(e.v, e.homing ? 1.05 : 1.2), w: x(e.w, 1.3), len: x(e.len, 1.25), launch: x(e.launch, 1.15), freeze: x(e.freeze, 1.2), hold: x(e.hold, 1.15), slow: x(e.slow, 1.4), invert: x(e.invert, 1.35), amount: x(e.amount, 1.6), n: e.n > 1 ? e.n * 1.5 : e.n, life: e.spawn === 'trap' ? e.life * 1.5 : e.life })]);
  return n;
};
for (const f of FIGHTERS) for (const k of ['S', 'fS', 'dS', 'bS']) f[k].e = fortifica(f[k].m);
export const byId = Object.fromEntries(FIGHTERS.map(f => [f.id, f]));
