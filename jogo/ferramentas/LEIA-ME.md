# Ferramentas do jogo

Nada daqui é carregado pelo jogo; serve para refazer os arquivos de `assets/` e testar as regras.

- `arenas/`: cenários em Python para o Blender (`pip install bpy`, Python 3.13). `python arena.py ruinas p` faz a prévia, `e` faz o mapa de iluminação e um número (ex.: `36`) faz o panorama final com essa quantidade de amostras. O galpão usa imagens `pub_<lutador>.png` como público, na pasta `arenas/`.
- `lutadores/`: monta os corpos a partir dos dados CC0 do MakeHuman (pacote npm `ara3d-data`; indique a pasta com a variável `ARA3D`). `gear.py` cria as peças presas ao corpo (cristais, pedras, joias, contas).
- `simtest.mjs`: `node simtest.mjs 3` joga centenas de lutas entre robôs e mostra travamentos e equilíbrio.
