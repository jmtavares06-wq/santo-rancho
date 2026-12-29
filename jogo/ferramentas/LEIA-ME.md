# Ferramentas do jogo

Nada daqui é carregado pelo jogo; serve para refazer os arquivos de `assets/` e testar as regras.

- `arenas/`: cenários em Python para o Blender (`pip install bpy`, Python 3.13). `python arena.py ruinas p` faz a prévia, `e` faz o mapa de iluminação e um número (ex.: `36`) faz o panorama final com essa quantidade de amostras. O galpão usa imagens `pub_<lutador>.png` como público, na pasta `arenas/`.
- `lutadores/`: monta os corpos a partir dos dados CC0 do MakeHuman (pacote npm `ara3d-data`; indique a pasta com a variável `ARA3D`). `python build.py saida brasa yuki` refaz só os lutadores citados. `chars.py` descreve o corpo e o rosto, `novo.py` o visual de batalha (armadura, máscara, faixa, cabelo, músculos), `armadura.py` e `armadura2.py` moldam e pintam as peças de metal, couro, osso e tecido, `fios.py` planta cabelo e barba fio a fio e `gear.py` cria cristais, pedras, joias e contas.
- `simtest.mjs`: `node simtest.mjs 3` joga centenas de lutas entre robôs e mostra travamentos e equilíbrio.
- `justica.mjs`: confere que todos os lutadores têm a mesma vida e causam o mesmo dano em cada golpe.
- `volta.mjs`: volta e refaz quadros da luta e compara o resultado (base do jogo online).
- `redetest.mjs 90 40 0.05`: simula dois celulares com atraso (ms), variação (ms) e perda de pacotes.

## Poder fortalecido

Tocar Poder duas vezes gasta um quarto da Fúria e solta a versão `.e` do golpe (`fortifica` em `js/data.js`): 35% mais dano para todos, área maior e efeito mais longo.

## Jogo online

`js/rede.js` liga os dois celulares: caminho direto (WebRTC) quando dá e, se não der, pelo servidor `api/ws.js` na Vercel. Só os botões viajam pela internet; cada celular calcula a mesma luta (`js/sim.js`) e refaz os últimos quadros quando um comando chega atrasado. Ao mudar as regras da luta, aumente `VERSAO` em `js/rede.js`.

## Desempenho e imagem
- `lutadores/leve.mjs`: rode depois do `build.py` (numa pasta com `npm i meshoptimizer`). Acrescenta a cada `.txt` as versões leves da malha: luta, e mínima para sombra e reflexo. Sem ela o jogo abre, mas sem sombra dos lutadores.
- `js/view.js`, `NIVEIS`: degraus de qualidade. O modo automático (`adapta` em `js/main.js`) desce quando o aparelho não acompanha e sobe entre os rounds. A resolução é a última coisa a cair, e o acabamento (`js/post.js`) amplia com nitidez.

## Física
- `js/sim.js`: regras iguais nos dois celulares (gravidade, atrito, quiques, parede, empurrão). Se mudar algo aqui, aumente `VERSAO` em `js/rede.js`.
- `js/fisica.js`: braços e pernas soltos no ar, no chão e ao apanhar. Só aparência, não altera a luta.
