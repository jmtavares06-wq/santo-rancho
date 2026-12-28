// Cada arena é um cenário 3D modelado para o jogo e renderizado com traçado de luz em panorama.
// h/z: altura e distância da câmera do panorama; R: distância da parede de projeção (m); az/el: ângulos cobertos.
const B = { h: 1.35, z: 6.8, R: 12, az: 112, el: [44, -52], env: .9 };
export const ARENAS = [
  { ...B, id: 'galpao', nome: 'Galpão', key: [0xffe2bd, 2.6, [-2.5, 7, 3.5]], rim: [0x9fc0ff, 2, [2, 4, -5]], sh: .5, dust: [.62, .6, .56] },
  { ...B, id: 'dojo', nome: 'Dojo', key: [0xffe0b8, 2.5, [3, 7, 3.5]], rim: [0xffe9cf, 1.8, [-2, 4, -5]], sh: .45, dust: [.6, .5, .38] },
  { ...B, id: 'ruinas', nome: 'Ruínas', key: [0xffb673, 2.8, [5, 4.6, 2.2]], rim: [0xff9a55, 2.4, [4, 3, -5]], sh: .5, dust: [.62, .48, .34] },
  { ...B, id: 'cidade', nome: 'Terraço', key: [0xffe3c4, 2.3, [-3.5, 6, 3]], rim: [0xff5a78, 2.6, [3, 4, -5]], sh: .5, dust: [.45, .45, .5] },
  { ...B, id: 'praia', nome: 'Praia', key: [0xffc592, 2.5, [-3, 6, 4]], rim: [0xffa060, 2.6, [1, 3, -5]], sh: .45, dust: [.66, .5, .36] },
];
