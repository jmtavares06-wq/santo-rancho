// =============================================================================
// CONFIGURAÇÃO DO CLIENTE
// Tudo o que muda de um cliente para outro fica aqui. Depois de editar, a
// página de desenvolvimento recarrega sozinha (npm run dev).
//
// Itens marcados com "VALOR DE EXEMPLO: confirmar com o cliente" são
// fictícios e precisam ser trocados antes de publicar.
// =============================================================================

export const config = {
  // ---------------------------------------------------------------------------
  // Empresa
  // ---------------------------------------------------------------------------
  empresa: {
    nome: 'Raiz Forte Drones',
    nomeCurto: 'Raiz Forte',
    cidade: 'Rio Verde',
    uf: 'GO',
    // Somente números, com 55 + DDD. VALOR DE EXEMPLO: confirmar com o cliente
    whatsapp: '5564999990000',
    // Como o número aparece escrito na página
    telefoneExibicao: '(64) 99999-0000',
    // VALOR DE EXEMPLO: confirmar com o cliente
    email: 'contato@raizfortedrones.com.br',
    // VALOR DE EXEMPLO: confirmar com o cliente
    endereco: 'Rio Verde - GO',
    horario: 'Segunda a sábado, 6h às 18h',
  },

  // ---------------------------------------------------------------------------
  // Site
  // ---------------------------------------------------------------------------
  site: {
    // Endereço final do site, sem barra no fim (usado no compartilhamento)
    url: 'https://raizfortedrones.com.br',
    titulo: 'Raiz Forte Drones | Pulverização com drone em Rio Verde - GO',
    descricao:
      'Pulverização, adubação e semeadura com drone em Rio Verde e região. Informe a área e receba uma estimativa de preço por hectare na hora.',
    // true = pede aos buscadores para não indexar (manter enquanto for demonstração)
    noindex: true,
    // true = mostra os avisos "Conteúdo de demonstração" e "Empresa fictícia"
    demonstracao: true,
  },

  // ---------------------------------------------------------------------------
  // Topo da página
  // ---------------------------------------------------------------------------
  topo: {
    titulo: 'Pulverização no ponto certo, mesmo com o solo molhado.',
    texto:
      'Atendemos lavouras e pastagens em Rio Verde e região. Informe a área e receba uma estimativa na hora.',
    botao: 'Calcular meu orçamento',
    link: 'Ver como funciona',
    // 'foto' ou 'video'. Com 'video', coloque os arquivos em public/video/.
    // A foto continua sendo usada como capa enquanto o vídeo carrega.
    midia: 'foto',
    video: {
      mp4: '/video/topo.mp4',
      webm: '', // opcional
    },
  },

  // ---------------------------------------------------------------------------
  // "A passada do drone"
  // ---------------------------------------------------------------------------
  passada: {
    titulo: 'Uma passada, uma faixa.',
    texto:
      'O drone segue a rota planejada no mapa da área, em faixas paralelas. Cada faixa recebe a mesma dose, e nenhuma roda entra na lavoura.',
    // Hectares mostrados no contador ao fim da animação
    hectares: 48,
    // Largura de faixa citada no texto. VALOR DE EXEMPLO: confirmar com o cliente
    larguraFaixa: '7 a 9 m',
    fraseFinal: 'Aplicação uniforme em todo o talhão, sem amassar uma planta.',
  },

  // ---------------------------------------------------------------------------
  // Quando o drone vale a pena
  // ---------------------------------------------------------------------------
  situacoes: [
    {
      titulo: 'Solo encharcado',
      texto:
        'Depois da chuva, o trator atola ou compacta o solo. O drone decola da carreadora e aplica sem tocar no talhão.',
      foto: 'situacao-carreador',
      alt: 'Drone agrícola decolando de uma estrada de terra ao lado de uma lavoura verde',
    },
    {
      titulo: 'Lavoura alta',
      texto:
        'Com a cultura fechada, cada passada de pulverizador terrestre derruba plantas. Pelo ar, a perda por amassamento é zero.',
      foto: 'situacao-lavoura-alta',
      alt: 'Drone agrícola pulverizando sobre uma lavoura de cereal já alta',
    },
    {
      titulo: 'Terreno inclinado ou de difícil acesso',
      texto:
        'Morro, grota, beira de mata e áreas recortadas. O drone segue o relevo e chega onde a máquina não chega com segurança.',
      foto: 'cultura-pastagem',
      alt: 'Pastagem em terreno ondulado com gado e morros ao fundo',
    },
    {
      titulo: 'Focos localizados',
      texto:
        'Reboleira de praga, mancha de daninha ou falha de plantio. Aplicamos só no foco, sem gastar produto na área toda.',
      foto: 'drone-de-perto',
      alt: 'Drone agrícola de perto, liberando a calda pelos bicos de pulverização',
    },
  ],
  avisoHonesto:
    'Em áreas grandes e planas, com solo firme, o pulverizador terrestre ou o avião podem sair mais em conta. Nesses casos, a gente diz isso antes de fechar e ajuda a escolher o melhor jeito de aplicar.',

  // ---------------------------------------------------------------------------
  // Serviços e preços
  // precoHectare: valor em reais por hectare
  // ---------------------------------------------------------------------------
  servicos: [
    {
      id: 'pulverizacao',
      nome: 'Pulverização',
      frase: 'Defensivos, fungicidas, inseticidas e foliares aplicados por faixa, com rota e dose registradas.',
      paraQuem: 'Soja, milho, cana e pastagem, do início ao fechamento da cultura.',
      precoHectare: 95, // VALOR DE EXEMPLO: confirmar com o cliente
    },
    {
      id: 'adubacao',
      nome: 'Adubação a lanço',
      frase: 'Fertilizante granulado distribuído pelo ar, sem compactar o solo nem abrir rastro.',
      paraQuem: 'Cobertura em milho e pastagem, e áreas onde a máquina não entra.',
      precoHectare: 110, // VALOR DE EXEMPLO: confirmar com o cliente
    },
    {
      id: 'semeadura',
      nome: 'Semeadura de pastagem',
      frase: 'Sementes de capim e plantas de cobertura lançadas com taxa constante em toda a área.',
      paraQuem: 'Reforma de pasto, integração lavoura-pecuária e sobressemeadura.',
      precoHectare: 120, // VALOR DE EXEMPLO: confirmar com o cliente
    },
    {
      id: 'mapeamento',
      nome: 'Mapeamento',
      frase: 'Voo com câmera para gerar o mapa da área, contar falhas e localizar focos antes de aplicar.',
      paraQuem: 'Quem quer planejar a aplicação ou medir a área com precisão.',
      precoHectare: 35, // VALOR DE EXEMPLO: confirmar com o cliente
    },
  ],

  // ---------------------------------------------------------------------------
  // Culturas
  // fator: multiplica o preço por hectare (1 = sem ajuste)
  // ---------------------------------------------------------------------------
  culturas: [
    {
      id: 'soja',
      nome: 'Soja',
      fator: 1.0, // VALOR DE EXEMPLO: confirmar com o cliente
      texto: 'Fungicida para ferrugem e manejo de percevejo na reta final do ciclo.',
      foto: 'cultura-soja',
      alt: 'Vista aérea de colheita de soja com colheitadeiras na lavoura',
    },
    {
      id: 'milho',
      nome: 'Milho',
      fator: 1.1, // VALOR DE EXEMPLO: confirmar com o cliente
      texto: 'Cigarrinha e doenças foliares com o milho já alto, onde o trator derruba planta.',
      foto: 'cultura-milho',
      alt: 'Lavoura de milho em linhas vista do alto',
    },
    {
      id: 'pastagem',
      nome: 'Pastagem',
      fator: 0.9, // VALOR DE EXEMPLO: confirmar com o cliente
      texto: 'Controle de invasoras, adubação e semeadura em pasto com relevo.',
      foto: 'cultura-pastagem',
      alt: 'Gado em pastagem verde com morros ao fundo',
    },
    {
      id: 'cana',
      nome: 'Cana',
      fator: 1.15, // VALOR DE EXEMPLO: confirmar com o cliente
      texto: 'Maturador e controle de broca no canavial fechado.',
      foto: 'cultura-cana',
      alt: 'Colmos de cana-de-açúcar no canavial',
    },
  ],

  // ---------------------------------------------------------------------------
  // Calculadora
  // ---------------------------------------------------------------------------
  calculadora: {
    // Valor mínimo cobrado por atendimento, em reais. VALOR DE EXEMPLO: confirmar com o cliente
    valorMinimo: 1500,
    // Faixa mostrada ao redor do valor calculado (0.1 = 10% abaixo e 10% acima)
    margem: 0.1,
    hectaresInicial: 50,
    // Limite do controle deslizante (o campo numérico aceita mais)
    hectaresMaxSlider: 1000,
    // Acima disso, a página pede contato direto
    hectaresMaxCalculo: 5000,
    aviso: 'Estimativa inicial. O valor final depende da avaliação da área.',
  },

  // ---------------------------------------------------------------------------
  // Região atendida
  // ---------------------------------------------------------------------------
  cidades: ['Rio Verde', 'Jataí', 'Santa Helena de Goiás', 'Montividiu', 'Acreúna', 'Quirinópolis'],
  // VALOR DE EXEMPLO: confirmar com o cliente
  raioAtendimento: 'Outras cidades num raio de 150 km sob consulta.',

  // ---------------------------------------------------------------------------
  // Como funciona
  // ---------------------------------------------------------------------------
  etapas: [
    {
      titulo: 'Conversa e localização da área',
      texto: 'Você manda pelo WhatsApp a cultura, o tamanho e a localização. Pode ser o pin do mapa ou o KML do talhão.',
    },
    {
      titulo: 'Avaliação e planejamento',
      texto: 'Conferimos relevo, obstáculos e receituário. Montamos a rota, a dose por hectare e a data conforme o clima.',
    },
    {
      titulo: 'Aplicação',
      texto: 'A equipe chega com drone, gerador e preparo de calda. Aplicamos dentro da janela de vento, umidade e temperatura.',
    },
    {
      titulo: 'Relatório do serviço',
      texto: 'Você recebe o mapa das faixas aplicadas, área, volume de calda e horário de cada voo.',
    },
  ],

  // ---------------------------------------------------------------------------
  // Resultados (conteúdo de demonstração: substituir pelos dados reais)
  // ---------------------------------------------------------------------------
  numeros: [
    { valor: 12400, sufixo: ' ha', rotulo: 'aplicados na safra 2025/26' },
    { valor: 86, sufixo: '', rotulo: 'produtores atendidos' },
    { valor: 60, sufixo: ' ha', rotulo: 'por dia, por equipe, em média' },
  ],
  depoimentos: [
    {
      texto:
        'Choveu uma semana seguida e a ferrugem não ia esperar. Com o drone a gente aplicou os 300 hectares sem esperar a terra secar.',
      nome: 'Marcos A.',
      local: 'Soja, Montividiu',
    },
    {
      texto:
        'No milho alto o trator derrubava muita planta na passada. Agora aplico sem perder linha e recebo o mapa do que foi feito.',
      nome: 'Luciana P.',
      local: 'Milho safrinha, Rio Verde',
    },
  ],

  // ---------------------------------------------------------------------------
  // Regularização e segurança
  // Não inventar números. Preencher com os dados reais do cliente.
  // ---------------------------------------------------------------------------
  registros: [
    { rotulo: 'Registro da empresa no MAPA', valor: '' },
    { rotulo: 'Cadastro das aeronaves na ANAC (SISANT)', valor: '' },
    { rotulo: 'Habilitação do piloto para aplicação aeroagrícola remota', valor: '' },
    { rotulo: 'Responsável técnico (engenheiro agrônomo)', valor: '' },
    { rotulo: 'Seguro de responsabilidade civil', valor: '' },
  ],

  // ---------------------------------------------------------------------------
  // Perguntas frequentes
  // confirmar: true = resposta precisa ser validada com o cliente
  // ---------------------------------------------------------------------------
  perguntas: [
    {
      pergunta: 'Qual a área mínima para atender?',
      resposta:
        'Atendemos a partir de 10 hectares. Abaixo disso, cobramos o valor mínimo do atendimento, que cobre deslocamento e preparo.',
      confirmar: true,
    },
    {
      pergunta: 'Quem fornece o produto?',
      resposta:
        'O produto é do produtor, com receituário agronômico. A gente cuida do preparo da calda, da água e da aplicação.',
      confirmar: true,
    },
    {
      pergunta: 'E se ventar ou chover no dia?',
      resposta:
        'Só aplicamos dentro dos limites de vento, umidade e temperatura. Fora disso, remarcamos sem custo, de preferência no mesmo dia ou no seguinte.',
      confirmar: true,
    },
    {
      pergunta: 'Qual o prazo para atender na safra?',
      resposta:
        'Na maior parte do tempo, de 1 a 3 dias após a confirmação. No pico da safra, a agenda é por ordem de pedido, então vale chamar cedo.',
      confirmar: true,
    },
    {
      pergunta: 'Quais as formas de pagamento?',
      resposta: 'Pix, boleto e transferência. Para áreas maiores, dá para combinar parte no pedido e o restante após o relatório.',
      confirmar: true,
    },
  ],

  // ---------------------------------------------------------------------------
  // Final da página
  // ---------------------------------------------------------------------------
  final: {
    titulo: 'Mande a área. A gente responde com valor e data.',
    botao: 'Pedir orçamento pelo WhatsApp',
  },

  // Mensagem usada nos botões de WhatsApp fora da calculadora
  mensagemPadrao: 'Olá, vim pelo site e gostaria de um orçamento de aplicação com drone.',
};
