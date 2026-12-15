# Raiz Forte Drones: página de venda (modelo de demonstração)

Landing page para empresa de pulverização com drone. A empresa é fictícia; o modelo foi feito para ser adaptado a cada cliente.

Tecnologia: Vite, HTML, CSS e JavaScript puros, GSAP com ScrollTrigger. Fontes e fotos ficam no próprio projeto.

## Como rodar

Requer Node.js 20 ou mais novo.

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm run build    # gera a versão final em dist/
npm run preview  # confere a versão final em http://localhost:4173
npm test         # testa os cálculos da calculadora e a mensagem do WhatsApp
npm run arquivo-unico  # gera arquivo-unico/raiz-forte-drones.html, tudo em um arquivo só
```

### Arquivo único (para mostrar no celular ou mandar por WhatsApp)

O `index.html` de `dist/` não abre sozinho: ele depende das pastas `assets/` e `fotos/`. Para apresentar a um cliente sem hospedar, use `npm run arquivo-unico`. Ele gera `arquivo-unico/raiz-forte-drones.html` (cerca de 4 MB) com estilos, fontes, scripts e fotos embutidos. Esse arquivo abre com um toque no celular ou dois cliques no computador.

Para publicar em hospedagem, continue usando `dist/`, que carrega fotos menores no celular.

A pasta `dist/` pode ser enviada para qualquer hospedagem de site estático (Netlify, Vercel, hospedagem comum). Os caminhos são relativos, então também funciona dentro de uma subpasta.

## Adaptar para um novo cliente

Quase tudo se resolve em dois arquivos:

| O que trocar | Onde |
|---|---|
| Nome, WhatsApp, e-mail, cidade, horário | `src/config.js` → `empresa` |
| Título e descrição do site, endereço final | `src/config.js` → `site` |
| Textos do topo | `src/config.js` → `topo` |
| Serviços e preço por hectare | `src/config.js` → `servicos` |
| Culturas e fator de preço | `src/config.js` → `culturas` |
| Valor mínimo e margem da estimativa | `src/config.js` → `calculadora` |
| Cidades atendidas | `src/config.js` → `cidades` |
| Números e depoimentos | `src/config.js` → `numeros` e `depoimentos` |
| Registros (MAPA, ANAC, piloto etc.) | `src/config.js` → `registros` |
| Perguntas frequentes | `src/config.js` → `perguntas` |
| Cores e fontes | `src/styles/tokens.css` |

Todo valor fictício tem o comentário `VALOR DE EXEMPLO: confirmar com o cliente`. Procure por esse texto antes de publicar.

### WhatsApp

Em `empresa.whatsapp`, use só números: `55` + DDD + número. Exemplo: `5564999990000`. Em `telefoneExibicao`, escreva como deve aparecer na página.

### Preços

O cálculo é `hectares x precoHectare do serviço x fator da cultura`. Se o resultado ficar abaixo de `calculadora.valorMinimo`, a página mostra o valor mínimo. A faixa mostrada vai de 10% abaixo a 10% acima (ajuste em `calculadora.margem`).

Áreas acima de `calculadora.hectaresMaxCalculo` (5.000 ha no exemplo) não recebem estimativa: a página pede contato direto.

### Registros e certificados

Em `registros`, deixe `valor: ''` enquanto não tiver o dado real. A página mostra "Inserir registro do cliente". Nunca preencha com número inventado.

### Perguntas frequentes

Cada pergunta tem `confirmar: true`. No HTML gerado, elas aparecem com `data-confirmar="sim"` e o comentário `<!-- CONFIRMAR COM O CLIENTE -->`. Depois de validar a resposta com o cliente, troque para `confirmar: false`.

### Sair do modo demonstração

Em `src/config.js` → `site`:

- `noindex: false` libera os buscadores para indexar o site.
- `demonstracao: false` remove os avisos "Conteúdo de demonstração" e "Site de demonstração. Empresa fictícia."

Troque também `site.url` pelo endereço final (usado na imagem de compartilhamento e nos dados estruturados).

## Fotos

1. Coloque as fotos originais (JPG, de preferência com 2400 px de largura ou mais) em `fotos-originais/`, **mantendo os mesmos nomes de arquivo**.
2. Rode `npm run fotos`. O script aplica o mesmo tratamento de cor em todas e gera as versões WebP em `public/fotos/` (800 e 1600 px, mais 2000/2400 px e recorte vertical para celular nas fotos de tela cheia). Também gera `public/compartilhar.jpg`.
3. Atualize `CREDITOS.md` com autor, link e licença.

Os textos alternativos (descrição das fotos para leitores de tela) ficam em `src/config.js` (situações e culturas) e em `src/template.js` (demais fotos). Se trocar a foto, troque a descrição.

Para mudar o tratamento de cor ou o ponto do recorte vertical, edite o início de `scripts/processar-fotos.mjs`.

Se uma foto estiver faltando, a página mostra um bloco listrado "Foto pendente" no lugar, com a proporção certa.

### Vídeo no topo

Em `src/config.js` → `topo`, troque `midia: 'foto'` por `midia: 'video'` e coloque o arquivo em `public/video/topo.mp4` (opcionalmente também `topo.webm`). Recomendações: até 15 segundos, sem áudio, 1280 px de largura, até 3 MB. A foto continua aparecendo enquanto o vídeo carrega e no lugar dele quando o visitante pede movimento reduzido ou usa economia de dados.

## Estrutura

```
index.html                 casca da página (o conteúdo é gerado do config)
vite.config.js             gera o HTML a partir de src/config.js na compilação
src/config.js              TODOS os dados do cliente
src/template.js            HTML de cada seção
src/calculo.js             cálculo do orçamento e mensagem do WhatsApp
src/calculadora.js         comportamento da calculadora na página
src/interacoes.js          menu, lista "Quando usar", culturas, vídeo
src/animacoes.js           animações GSAP (carregadas à parte)
src/styles/tokens.css      cores e fontes
src/styles/main.css        restante do visual
scripts/processar-fotos.mjs tratamento e conversão das fotos
fotos-originais/           fotos originais
public/fotos/              fotos tratadas (geradas)
testes/                    testes da calculadora
```

O HTML é montado na compilação a partir do `config.js`. Por isso o conteúdo aparece completo mesmo se o JavaScript falhar, e a calculadora já chega com um valor inicial calculado.

## Animação e acessibilidade

- Com "reduzir movimento" ligado no aparelho, a página aparece pronta, sem a seção fixa da passada do drone.
- As animações só mexem em `transform`, `opacity` e `clip-path`, e não alteram a velocidade da rolagem.
- Navegação por teclado com foco visível, rótulos em todos os campos, contraste AA.
