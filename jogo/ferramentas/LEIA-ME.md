# Ferramentas do jogo

Nada daqui é carregado pelo jogo; serve para refazer os arquivos de `assets/` e testar as regras.

- `arenas/`: cenários em Python para o Blender (`pip install bpy`, Python 3.13). `python arena.py ruinas p` faz a prévia, `e` faz o mapa de iluminação e um número (ex.: `36`) faz o panorama final com essa quantidade de amostras. O galpão usa imagens `pub_<lutador>.png` como público, na pasta `arenas/`.
- `lutadores/`: monta os corpos a partir dos dados CC0 do MakeHuman (pacote npm `ara3d-data`; indique a pasta com a variável `ARA3D`). `gear.py` cria as peças presas ao corpo (cristais, pedras, joias, contas).
- `simtest.mjs`: `node simtest.mjs 3` joga centenas de lutas entre robôs e mostra travamentos e equilíbrio.
- `justica.mjs`: confere que todos os lutadores têm a mesma vida e causam o mesmo dano em cada golpe.
- `volta.mjs`: volta e refaz quadros da luta e compara o resultado (base do jogo online).
- `redetest.mjs 90 40 0.05`: simula dois celulares com atraso (ms), variação (ms) e perda de pacotes.

## Jogo online

`js/rede.js` liga os dois celulares: caminho direto (WebRTC) quando dá e, se não der, pelo servidor `api/ws.js` na Vercel. Só os botões viajam pela internet; cada celular calcula a mesma luta (`js/sim.js`) e refaz os últimos quadros quando um comando chega atrasado. Ao mudar as regras da luta, aumente `VERSAO` em `js/rede.js`.
