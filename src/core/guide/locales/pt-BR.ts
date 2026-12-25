import type { GuideLocaleBundle } from '../types';

export const GUIDE_PT_BR: GuideLocaleBundle = {
  ui: {
    modalAriaLabel: 'Central de Guias',
    headerTitle: 'Central de Guias e Tutoriais Interativos',
    headerSubtitle: '{topics} tópicos de operação do estúdio · {completed}/{total} guias ao vivo concluídos',
    closeBtn: 'Fechar',
    searchPlaceholder: 'Buscar tópicos, tokens, estúdio...',
    emptySearch: 'Nenhum tópico de guia encontrado.',
    walkthroughCompletedTooltip: 'Guia ao vivo concluído',
    walkthroughAvailableTooltip: 'Guia interativo disponível',
    startWalkthrough: 'Iniciar guia ao vivo',
    replayWalkthrough: 'Repetir guia ao vivo',
    watchConceptVideo: 'Assistir vídeo explicativo',
    whatItDoesHeading: 'O que este sistema faz?',
    whyItMattersHeading: 'Por que importa',
    stepsHeading: 'Passo a passo',
    rulesHeading: 'Regras essenciais',
    mistakesHeading: 'Erros comuns para evitar',
    relatedTopicsHeading: 'Tópicos relacionados',
    walkthroughBadge: 'Guia ao vivo · Passo {step}/{total}',
    walkthroughExitTooltip: 'Sair do guia (Esc)',
    walkthroughOpenTargetPanel: 'Abrir painel correspondente',
    walkthroughBack: 'Voltar',
    walkthroughNext: 'Próximo',
    walkthroughFinish: 'Concluir',
    hintGuideBtn: 'Guia',
    hintDismissTooltip: 'Dispensar dica',
    windowGuideBtn: 'Guia',
    windowGuideTooltip: 'Abrir guia contextual deste painel',
    objectiveLabel: 'Objetivo',
    objectiveOpenGuideAria: 'Abrir guia do objetivo',
    glossaryExplainerBadge: 'Vídeo explicativo 16:9',
    glossaryTakeawaysHeading: 'Aplicações práticas no estúdio',
  },
  windowHints: {
    work: 'Pegue turnos para juntar capital inicial e depois migre para produtos de IA escaláveis.',
    development: 'Escolha o escopo do projeto e uma conta de IA saudável — o pipeline conclui todas as 10 etapas automaticamente.',
    products: 'Analise notas públicas e principais reclamações para planejar upgrades e marketing de alto retorno.',
    ai_agents: 'Acompanhe aqui cota de 5h, limite semanal, crédito pré-pago de API e teto mensal — projetos pausados retomam sozinhos.',
    studio: 'Expanda Espaço Físico, Estúdio Virtual, hardware e servidores conforme sua base de usuários cresce.',
    academy: 'Combine XP prático do estúdio com 6 laboratórios interativos e 15 vídeos explicativos.',
  },
  demoObjectives: {
    demoCompleteTitle: 'Demo concluída — 2/2 produtos lançados',
    demoCompleteDetail: 'Você criou e lançou dois produtos de software! Confira seus relatórios ou adicione o jogo completo à sua Lista de Desejos na Steam.',
    demoCompleteCta: 'Ver produtos e relatórios',
    activeProduct1Title: 'Desenvolver Produto #1: {title}',
    activeProduct2Title: 'Criar e lançar Produto #2: {title}',
    activeProductDetail: 'Conduza planejamento, UI/UX, implementação, correções de QA e decisões de lançamento até publicar seu produto.',
    activeProductCta: 'Abrir projeto ativo',
    firstProductTitle: 'Crie e lance seu primeiro Site ou App Mobile',
    firstProductDetail: 'Escolha uma ideia de Site ou App Mobile, selecione conta e modelo de IA e comece o Produto #1.',
    firstProductCta: 'Abrir ideias de produto',
    academyLessonDetail: 'Conclua uma aula selecionada da Academia para fortalecer Design, Técnica, Produto, Negócios ou IA antes do Produto #2.',
    secondProductTitle: 'Crie e lance seu segundo Site ou App Mobile',
    secondProductDetail: 'Aplique o que aprendeu no Produto #1 para lançar o segundo produto e concluir a Demo.',
  },
  academyNav: {
    tabHub: '5 Academias de Ensino',
    tabSkills: 'Perfil de Habilidades e XP',
    tabLabs: 'Laboratórios Interativos (6)',
    tabGlossary: 'Vídeos do Glossário ({count})',
    lessonsCompleted: 'Aulas concluídas',
    openPracticalAcademies: 'Abrir 5 Academias Práticas',
  },
  topics: {
    getting_started: {
      category: 'Ciclo Principal',
      title: 'Primeiros Passos e Ciclo Principal',
      summary: 'Entenda como empregos, upgrades do estúdio, capacidade de IA e lançamentos formam uma startup de IA sustentável.',
      whatItDoes: 'Vibe Code Simulator simula toda a jornada de freelancer solo até um estúdio multiagente automatizado de produtos de IA.',
      whyItMatters: 'O caixa inicial financia seu primeiro plano de IA e upgrades de oficina, liberando produção autônoma e receita recorrente.',
      steps: [
        'Faça turnos em “Trabalhos” para gerar capital inicial cuidando da sua energia pessoal.',
        'Ative uma assinatura de IA ou conta de API em “IA & Ops” para rodar seus projetos.',
        'Inicie seu primeiro software em “Criar” e entregue-o em “Produtos”.',
        'Acompanhe o caixa no “Livro Financeiro” e reinvista o lucro em upgrades do estúdio e marketing.',
      ],
      rules: [
        'Trabalhos manuais gastam energia; descanse ou durma pelo painel do relógio para recuperá-la.',
        'Os projetos avançam continuamente com a simulação ativa (0,5x a 4x) e capacidade de IA disponível.',
        'Observe o HUD superior: Caixa, Capacidade IA e Energia resumem a saúde do estúdio.',
      ],
      mistakes: [
        'Deixar a simulação pausada esperando que projetos ou receita avancem.',
        'Lançar um produto sem corrigir bugs de QA nem atrair usuários com marketing.',
      ],
    },
    physical_space: {
      category: 'Mundo e Estúdio',
      title: 'Espaço Físico e Mapa do Estúdio',
      summary: 'Seu estúdio 2.5D evolui de uma mesa apertada no quarto até um campus completo conforme você expande o espaço.',
      whatItDoes: 'O espaço físico define o nível do estúdio, capacidade de estações e o ambiente visual no mapa principal.',
      whyItMatters: 'Expandir o espaço remove gargalos de hardware, eleva o prestígio e libera oficinas e infraestrutura maiores.',
      steps: [
        'Abra “Estúdio” na barra inferior e clique na aba “Espaço Físico”.',
        'Verifique o dinheiro e os marcos exigidos para o próximo nível de imóvel.',
        'Clique em “Aprimorar” quando estiver pronto — o mapa 2.5D atualiza na hora.',
      ],
      rules: [
        'Espaços maiores aumentam o aluguel mensal fixo registrado no livro financeiro.',
        'Com as janelas fechadas, você pode mover e dar zoom livremente no mapa 2.5D.',
      ],
      mistakes: [
        'Mudar para um escritório caro antes que a receita recorrente dos produtos cubra o aluguel mensal.',
      ],
    },
    jobs_daily_life: {
      category: 'Ciclo Principal',
      title: 'Trabalhos, Energia e Rotina',
      summary: 'Garanta capital inicial estável com turnos, freelas e boa gestão diária de energia.',
      whatItDoes: 'O painel “Trabalhos” oferece tarefas pagas na hora que transformam tempo e energia do fundador em dinheiro e XP.',
      whyItMatters: 'Enquanto o estúdio não tem receita recorrente — ou se o caixa cair — os trabalhos evitam falência sem empréstimos.',
      steps: [
        'Abra “Trabalhos” pela barra inferior.',
        'Escolha um turno ou contrato freelancer compatível com sua energia e habilidades.',
        'Monitore a barra de energia no topo e clique em “Dormir” quando ela ficar baixa.',
      ],
      rules: [
        'Trabalhos manuais consomem energia; dormir avança até a manhã seguinte e recupera 100% dela.',
        'Contratos freelancer mais bem pagos são liberados conforme suas habilidades e reputação crescem.',
      ],
      mistakes: [
        'Ficar apenas em trabalhos manuais indefinidamente em vez de migrar para produtos de IA escaláveis.',
      ],
    },
    ai_factory_hq: {
      category: 'Mundo e Estúdio',
      title: 'Sede Vibe Studio e Organização',
      summary: 'Escale de uma mesa individual para departamentos de IA coordenados com funções especializadas e supervisão.',
      whatItDoes: 'A sede Vibe Studio une hardware físico, módulos virtuais de departamento e agentes de IA em uma só linha de produção.',
      whyItMatters: 'Departamentos coordenados produzem software melhor mais rápido e reduzem falhas após o lançamento.',
      steps: [
        'Evolua seu Espaço Físico e os estágios do Estúdio Virtual na janela “Estúdio”.',
        'Atribua agentes e políticas de roteamento em “IA & Ops”.',
        'Use aprovações humanas em marcos críticos para garantir a qualidade do lançamento.',
      ],
      rules: [
        'A produtividade depende tanto dos papéis dos agentes quanto da capacidade ativa das contas de IA.',
        'Abra o Mapa Virtual no “Estúdio” para visualizar seu layout organizacional em tempo real.',
      ],
      mistakes: [
        'Ativar agentes demais ao mesmo tempo em uma única conta de cota pequena sem contingência.',
      ],
    },
    virtual_studio: {
      category: 'Mundo e Estúdio',
      title: 'Estúdio Virtual e Módulos de Departamento',
      summary: 'Desbloqueie andares virtuais para organizar agentes de Desenvolvimento, Design, Pesquisa, QA, Marketing e Estratégia.',
      whatItDoes: 'Os estágios do Estúdio Virtual ampliam sua hierarquia de IA de um módulo compacto até uma sede com 6 departamentos.',
      whyItMatters: 'Cada estágio libera bônus de coordenação e torna a colaboração multiagente muito mais eficiente.',
      steps: [
        'Abra “Estúdio” e clique na aba “Estúdio Virtual”.',
        'Confira o custo do próximo estágio e os módulos de departamento desbloqueados.',
        'Desbloqueie os estágios em ordem e abra o Mapa Virtual para ver os módulos ativos.',
      ],
      rules: [
        'Os estágios virtuais são liberados em sequência (Estágio 0 → 1 → 2 → 3).',
        'São investimentos únicos mantidos permanentemente no seu save.',
      ],
      mistakes: [
        'Desbloquear módulos virtuais e esquecer de associar agentes ativos em “IA & Ops”.',
      ],
    },
    build_studio: {
      category: 'Mundo e Estúdio',
      title: 'Build Studio: Construção Isométrica 32×32',
      summary: 'Projete salas, coloque portas e janelas, monte estações de trabalho e atribua departamentos na grade 32×32.',
      whatItDoes: 'O Build Studio divide-se em 3 áreas: barra superior de estrutura, catálogo esquerdo com 6 categorias e filtros, e inspetor contextual à direita.',
      whyItMatters: 'Agentes de IA precisam de portas acessíveis, salas atribuídas e mesas desobstruídas para render no máximo sem travar.',
      steps: [
        'Use a barra superior (Sala, Parede, Porta, Janela, Piso) ou a aba Estrutura para desenhar salas e passagens no lote 32×32.',
        'Explore Móveis, Equipamentos, Utilidades ou Decoração à esquerda (filtrando por função ou departamento) e veja a prévia na grade.',
        'Pressione R (ou Girar) para alinhar os itens. Quadrados verdes indicam posição válida; vermelhos sinalizam colisão ou bloqueio.',
        'Use “Selecionar” para editar itens colocados (Mover, Girar 90° ou Vender com 70% de reembolso) ou salas (Departamento, piso/paredes, tamanho, dividir ou unir).',
      ],
      rules: [
        'Camadas importam: itens de piso precisam de chão livre, monitores/notebooks encaixam em mesas, itens de parede vão em muros e tapetes ficam sob móveis.',
        'Vender qualquer objeto reembolsa na hora 70% do valor; Desfazer / Refazer (Ctrl+Z / Ctrl+Y) protege seus testes.',
        'Pressione Esc uma vez para cancelar seleção/colocação e outra vez (ou Concluir) para sair do Build Studio.',
      ],
      mistakes: [
        'Fechar uma sala sem colocar ao menos uma porta — os agentes não conseguem entrar.',
        'Colocar mesas coladas à porta bloqueando o acesso à estação de trabalho.',
      ],
    },
    workshops_upgrades: {
      category: 'Mundo e Estúdio',
      title: 'Oficinas, Hardware e Servidores',
      summary: 'Invista em upgrades de hardware e hospedagem para aumentar qualidade, velocidade e limite de usuários ativos.',
      whatItDoes: 'Upgrades do Estúdio oferecem bônus permanentes (bancadas de QA, estações dev), e Servidores sustentam o tráfego online.',
      whyItMatters: 'Sem servidor suficiente, apps populares sofrem quedas e notas baixas; upgrades de hardware melhoram todo projeto futuro.',
      steps: [
        'Abra “Estúdio” e alterne entre “Upgrades do Estúdio” e “Servidores e Hosting”.',
        'Compre cedo upgrades de alto impacto como equipamentos de QA e estações de trabalho.',
        'Confira a carga do servidor em relação aos usuários ativos antes de campanhas de marketing.',
      ],
      rules: [
        'Cada upgrade melhora permanentemente o atributo indicado (qualidade, velocidade, confiabilidade ou capacidade).',
        'Planos de servidor maiores têm custos recorrentes registrados no livro financeiro.',
      ],
      mistakes: [
        'Rodar marketing pesado quando a capacidade dos servidores já está quase esgotada.',
      ],
    },
    product_development: {
      category: 'Criar e Lançar',
      title: 'Pipeline de Desenvolvimento de Produto',
      summary: 'Conduza projetos por 10 etapas reais de engenharia, de requisitos e arquitetura até QA e entrega.',
      whatItDoes: 'A janela “Criar” executa pipelines onde modelos de IA realizam cada etapa, acumulam qualidade e eliminam bugs antes do lançamento.',
      whyItMatters: 'Alta qualidade interna e zero defeitos abertos geram avaliações 4,5★–5,0★, retenção e assinantes pagantes.',
      steps: [
        'Abra “Criar” na barra inferior e inicie um novo projeto ou upgrade de produto.',
        'Escolha tipo de produto, público-alvo, escopo de recursos e conta/modelo de IA disponível.',
        'Acompanhe as 10 etapas; se a cota acabar, troque a conta ou recarregue créditos para continuar.',
        'Finalize a Entrega para publicar a versão no portfólio de “Produtos”.',
      ],
      rules: [
        'Modelos de código e raciocínio geram mais qualidade e menos bugs durante implementação e correções.',
        'Cada versão mantém seu próprio histórico de tokens, qualidade e defeitos.',
      ],
      mistakes: [
        'Escolher um modelo barato demais para uma arquitetura complexa e gastar mais tokens depois consertando bugs.',
      ],
    },
    audience_features: {
      category: 'Criar e Lançar',
      title: 'Público-Alvo e Escopo de Recursos',
      summary: 'Combine categoria, estilo visual e recursos com aquilo que o seu público realmente valoriza.',
      whatItDoes: 'Suas escolhas na criação e nos upgrades moldam a satisfação esperada, o gasto em tokens e o potencial de receita.',
      whyItMatters: 'Exagerar nos recursos no início esgota caixa e cotas; upgrades focados nas reclamações dos usuários trazem o maior retorno.',
      steps: [
        'Comece a v1.0 com um MVP enxuto para lançar rápido e ouvir o mercado.',
        'Após lançar, confira Avaliações e Reclamações acionáveis em “Produtos”.',
        'Clique em “Criar Upgrade” nas principais reclamações para lançar uma v2.0+ com nota maior.',
      ],
      rules: [
        'Mais recursos aumentam o consumo de tokens e a complexidade técnica nas 10 etapas.',
        'Resolver reclamações recorrentes eleva tanto as estrelas quanto a retenção.',
      ],
      mistakes: [
        'Ignorar reclamações enquanto investe alto em marketing — usuários insatisfeitos abandonam rápido.',
      ],
    },
    ai_agents: {
      category: 'Infraestrutura de IA',
      title: 'Agentes de IA e Orquestração',
      summary: 'Configure agentes especializados, roteamento e operações pós-lançamento para automatizar a entrega do estúdio.',
      whatItDoes: '“IA & Ops” gerencia agentes de IA, ordem de prioridade dos modelos e operações automáticas nos produtos ativos.',
      whyItMatters: 'Uma boa orquestração evita paradas quando uma conta bate na cota de 5h, desviando o fluxo para contas reservas.',
      steps: [
        'Abra “IA & Ops” pela barra inferior.',
        'Confira contas ativas, prioridades e chaves de contingência (failover).',
        'Atribua modelos adequados para código, revisão e operação contínua de produtos.',
      ],
      rules: [
        'Contas Prioridade #1 recebem tráfego primeiro; reservas assumem quando o failover está ativo.',
        'Operações de IA em produtos ativos consomem tokens contínuos em troca de qualidade e suporte automáticos.',
      ],
      mistakes: [
        'Deixar uma conta bloqueada sem conferir o motivo (cota de 5h, crédito de API ou teto mensal).',
      ],
    },
    providers_models: {
      category: 'Infraestrutura de IA',
      title: 'Provedores, Planos e Modelos de IA',
      summary: 'Entenda a diferença entre provedores, assinaturas fixas vs. API pré-paga e famílias de modelos especializados.',
      whatItDoes: 'Provedores hospedam contas e planos; cada plano libera motores específicos (Rápido, Código, Raciocínio, Multimodal).',
      whyItMatters: 'Ajustar o modelo à complexidade maximiza o lucro: modelos rápidos economizam em tarefas simples e fortes brilham nos carros-chefe.',
      steps: [
        'Abra “IA & Ops” e consulte o catálogo de Provedores e Contas.',
        'Compare assinaturas fixas (cotas previsíveis de 5h + semanal) com API por uso (crédito pré-pago flexível).',
        'Use a barra de modelos para comparar velocidade, força em código e preço por token.',
      ],
      rules: [
        'Contas por assinatura recarregam em ciclos fixos de 5 horas e 7 dias.',
        'Contas de API descontam do saldo pré-pago e respeitam o teto mensal de gastos.',
      ],
      mistakes: [
        'Achar que uma conta de API continua rodando após atingir o teto mensal de gastos.',
      ],
    },
    tokens_api_credit: {
      category: 'Infraestrutura de IA',
      title: 'Tokens, Cotas, Crédito de API e Recuperação',
      summary: 'Domine cotas de 5h, limite semanal, crédito pré-pago de API, teto mensal e retomada imediata de projetos.',
      whatItDoes: 'Cada chamada de IA consome tokens de entrada e saída. O estúdio acompanha uso, elegibilidade e motivos de pausa em tempo real.',
      whyItMatters: 'Saber o motivo exato da pausa permite resolver tudo com um clique: Recarregar, Aumentar teto mensal ou Trocar conta.',
      steps: [
        'Clique no indicador Capacidade IA no HUD superior sempre que surgir aviso ou bloqueio vermelho.',
        'Confira cota de 5h, pool semanal, crédito pré-pago e teto mensal.',
        'Se o crédito for $0, recarregue; se o gasto do mês atingiu o teto, aumente o limite mensal.',
        'Projetos pausados voltam automaticamente assim que a conta atribuída fica elegível.',
      ],
      rules: [
        'Uma conta API precisa de AMBOS: Crédito pré-pago > $0 E Gasto mensal < Teto mensal.',
        'A recarga automática pode repor crédito com dinheiro do estúdio quando o saldo cair abaixo de $25.',
        'Trocar um projeto pausado para outra conta saudável retoma o trabalho na hora.',
      ],
      mistakes: [
        'Recarregar crédito pré-pago esquecendo que o gasto mensal já bateu no teto configurado.',
      ],
    },
    product_business: {
      category: 'Crescimento e Finanças',
      title: 'Produtos, Versões, Avaliações e Operações',
      summary: 'Gerencie seu portfólio ativo, acompanhe notas públicas, lance upgrades, faça rollback e rode operações de IA.',
      whatItDoes: 'A janela “Produtos” é o painel central de cada lançamento: usuários ativos, pagantes, avaliações e ROI de tokens.',
      whyItMatters: 'Grandes estúdios não param na v1.0: iterar com base em reclamações reais transforma estreias simples em sucessos rentáveis.',
      steps: [
        'Abra “Produtos” na barra inferior e escolha qualquer app ativo.',
        'Observe os 4 KPIs principais: Qualidade IA, Nota Pública, Usuários Ativos e Tokens & Custo.',
        'Leia as reclamações acionáveis e clique em “Criar Upgrade” para corrigir prioridades.',
        'Use “Versões e Rollback” se precisar comparar ou restaurar uma versão anterior.',
      ],
      rules: [
        'Qualidade IA interna e Nota Pública são métricas distintas — ambas importam para crescer no longo prazo.',
        'Arquivar encerra a operação de forma limpa sem apagar o histórico financeiro.',
      ],
      mistakes: [
        'Lançar 10 apps v1.0 abandonados em vez de lapidar 2 ou 3 carros-chefe muito bem avaliados.',
      ],
    },
    finance_ledger: {
      category: 'Crescimento e Finanças',
      title: 'Livro Financeiro e Fluxo de Caixa',
      summary: 'Audite cada receita e despesa: trabalhos, assinaturas de produtos, contas de IA, servidores e upgrades.',
      whatItDoes: 'Clicar no seu saldo no HUD superior abre o livro financeiro com categorias, lucro líquido e registro completo de transações.',
      whyItMatters: 'Perceber se gastos com API ou servidores superam a receita permite reagir antes do caixa secar.',
      steps: [
        'Clique no seu saldo no HUD superior a qualquer momento para abrir o livro financeiro.',
        'Filtre entradas e saídas e verifique custos fixos mensais (aluguel, assinaturas, servidores).',
        'Compare o fluxo diário líquido com o preço dos upgrades antes de comprar.',
      ],
      rules: [
        'Todas as transações — inclusive recargas de API e recargas automáticas — ficam registradas com horário exato.',
        'Lucro recorrente positivo dos produtos é o marco para deixar os trabalhos manuais para trás.',
      ],
      mistakes: [
        'Gastar todo o caixa em um upgrade logo antes do vencimento do aluguel ou das assinaturas de IA.',
      ],
    },
    marketing: {
      category: 'Crescimento e Finanças',
      title: 'Marketing e Aquisição de Usuários',
      summary: 'Execute campanhas direcionadas em cada produto para expandir usuários ativos, conversões e reputação.',
      whatItDoes: 'Na aba “Negócios e Marketing” de cada produto ativo, lance campanhas ajustadas ao seu orçamento e maturidade.',
      whyItMatters: 'Mesmo um produto 99/100 cresce devagar sem divulgação — marketing inteligente multiplica o ROI de ótimos lançamentos.',
      steps: [
        'Abra “Produtos”, selecione um produto bem polido e entre em “Negócios e Marketing”.',
        'Verifique a capacidade de servidor em “Estúdio → Servidores e Hosting” antes de grandes campanhas.',
        'Inicie a campanha e acompanhe o crescimento de usuários ativos e pagantes.',
      ],
      rules: [
        'Avaliações com mais estrelas aumentam muito a taxa de conversão das campanhas.',
        'O custo da campanha é descontado na hora e lançado no livro financeiro.',
      ],
      mistakes: [
        'Anunciar um produto cheio de bugs e nota baixa — novos usuários deixam avaliações ruins e derrubam sua reputação.',
      ],
    },
    academy: {
      category: 'Maestria e Sistema',
      title: 'Academia, Laboratórios e Vídeos do Glossário',
      summary: 'Evolua habilidades práticas de engenharia de IA em 5 academias, 6 laboratórios interativos e 15 vídeos explicativos.',
      whatItDoes: 'A Academia une XP prático do estúdio com cursos estruturados, simulações de tokens/roteamento e vídeos curtos.',
      whyItMatters: 'Habilidades mais altas (Design, Técnica, Produto, Negócios e Domínio de IA) elevam qualidade, velocidade e desbloqueios.',
      steps: [
        'Abra “Academia” pela barra inferior.',
        'Navegue entre 5 Academias, Perfil de Habilidades e XP, Laboratórios Interativos e Vídeos do Glossário.',
        'Assista aos vídeos 16:9 para dominar a arquitetura real de sistemas de IA.',
      ],
      rules: [
        'Prática gera domínio: lançar produtos reais concede XP prático junto com as aulas.',
        'Você também pode abrir vídeos relacionados do glossário diretamente nos tópicos desta Central de Guias.',
      ],
      mistakes: [
        'Pular os laboratórios interativos ao aprender sobre tokens, janelas de contexto e roteamento.',
      ],
    },
    saves_settings: {
      category: 'Maestria e Sistema',
      title: 'Saves, Velocidade, Idioma e Configurações',
      summary: 'Controle a velocidade, troque entre 15 idiomas e 23 moedas a qualquer hora, gerencie saves e reinicie com segurança.',
      whatItDoes: 'O HUD superior, o relógio no canto inferior direito e o menu de pausa (Esc) mantêm os controles organizados sem poluir a tela.',
      whyItMatters: 'Separar bem os controles evita resets acidentais e permite testar estratégias usando vários slots de save.',
      steps: [
        'Use o relógio no canto inferior direito para pausar, acelerar (0,5x–4x) ou dormir para recuperar energia.',
        'Pressione Esc ou o ícone de Menu no topo direito para salvar, carregar, abrir a Central de Guias ou reiniciar.',
        'Troque o idioma ou silencie o som instantaneamente no topo direito, e escolha uma moeda independente nas Configurações.',
      ],
      rules: [
        'O salvamento automático roda periodicamente e você também pode criar saves manuais no menu de pausa.',
        'Esc fecha janelas abertas ou abre o menu de pausa.',
      ],
      mistakes: [
        'Esquecer de salvar um backup manual antes de testar uma expansão arriscada.',
      ],
    },
  },
  walkthroughs: {
    walkthrough_first_job: {
      title: 'Seu Primeiro Turno e o HUD Principal',
      steps: {
        fj_top_hud: {
          title: 'Leia seus 3 indicadores essenciais',
          instruction: 'A barra superior mostra Caixa, Capacidade IA e Energia rapidamente. Fique de olho na Energia durante os turnos.',
          tip: 'Clique no Caixa a qualquer momento para abrir o livro financeiro.',
        },
        fj_open_jobs: {
          title: 'Abra o painel Trabalhos',
          instruction: 'Clique em “Trabalhos” na barra inferior para ver turnos e contratos freelance de capital inicial.',
        },
        fj_time_sleep: {
          title: 'Controle velocidade e sono',
          instruction: 'O relógio no canto inferior direito pausa, acelera até 4x e permite dormir quando sua energia baixar.',
          tip: 'Você pode reabrir este guia quando quiser pelo botão “Guia” no topo.',
        },
      },
    },
    walkthrough_workshop_upgrade: {
      title: 'Aprimore Estúdio, Hardware e Módulos Virtuais',
      steps: {
        wu_open_studio: {
          title: 'Abra a janela Estúdio',
          instruction: 'Clique em “Estúdio” abaixo para gerenciar Espaço Físico, Estúdio Virtual, Hardware e Servidores.',
        },
        wu_review_studio_window: {
          title: 'Ajuda contextual em cada painel',
          instruction: 'Cada janela principal tem o botão “? Guia” no cabeçalho que abre diretamente o guia daquela área.',
          tip: 'Aprimorar QA e estações cedo aumenta a nota de todos os seus projetos futuros.',
        },
        wu_check_cash: {
          title: 'Equilibre upgrades e fluxo de caixa',
          instruction: 'Antes de comprar escritórios ou servidores maiores, clique no Caixa para confirmar que os custos fixos cabem no orçamento.',
        },
      },
    },
    walkthrough_create_product: {
      title: 'Inicie e Lance Seu Primeiro Produto de IA',
      steps: {
        cp_check_ai: {
          title: 'Confira sua Capacidade IA primeiro',
          instruction: 'Verifique Capacidade IA no topo. Se aparecer sem plano ou bloqueio vermelho, clique para ativar ou recarregar.',
        },
        cp_open_build: {
          title: 'Abra Criar (pipeline de produto)',
          instruction: 'Clique em “Criar” abaixo para iniciar um novo software e acompanhar as 10 etapas de engenharia.',
        },
        cp_open_products: {
          title: 'Gerencie lançamentos em Produtos',
          instruction: 'Quando a Entrega terminar, clique em “Produtos” para ver notas, reclamações, marketing e upgrades v2.0.',
        },
      },
    },
    walkthrough_ai_accounts: {
      title: 'Gerencie Contas de IA, Crédito API e Recuperação',
      steps: {
        ai_hud_chip: {
          title: 'Status de IA ao vivo e bloqueios',
          instruction: 'Passe o mouse em Capacidade IA para ver cota 5h, pool semanal, crédito e teto mensal; clique para gerenciar contas.',
        },
        ai_dock_ops: {
          title: 'Central de Controle IA & Ops',
          instruction: 'Configure em “IA & Ops” assinaturas, crédito pré-pago de API, tetos mensais e failover prioritário.',
          tip: 'Se um projeto pausar por crédito ou teto mensal, recarregar ou aumentar o teto o retoma automaticamente.',
        },
        ai_academy_videos: {
          title: 'Domine tokens e roteamento na Academia',
          instruction: 'Visite “Academia” para aproveitar 6 laboratórios interativos e 15 vídeos sobre tokens, janela de contexto e balanceamento.',
        },
      },
    },
    walkthrough_finance_business: {
      title: 'Acompanhe Caixa, Avaliações e Crescimento',
      steps: {
        fb_ledger: {
          title: 'Inspecione o Livro Financeiro',
          instruction: 'Clique no seu saldo no HUD superior para auditar ganhos diários, contas de API, aluguel, servidores e lucro líquido.',
        },
        fb_products: {
          title: 'Aumente a receita em Produtos',
          instruction: 'Abra “Produtos” para lançar campanhas de marketing, ler avaliações e transformar queixas em upgrades rentáveis.',
        },
        fb_guide_btn: {
          title: 'Volte à Central de Guias quando quiser',
          instruction: 'Use o botão “Guia” no topo direito sempre que quiser instruções claras, vídeos do glossário ou um novo guia ao vivo.',
        },
      },
    },
  },
};
