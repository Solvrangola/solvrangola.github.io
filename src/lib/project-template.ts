import { generateProjectCover, newId, slugify } from "./db";
import type { ProjectRecord } from "./types";

type Draft = Pick<
  ProjectRecord,
  | "title"
  | "slug"
  | "client"
  | "clientType"
  | "sector"
  | "year"
  | "summary"
  | "description"
  | "cover"
  | "accent"
  | "tags"
  | "results"
  | "services"
  | "gallery"
>;

type Template = {
  title: (client: string) => string;
  summary: string;
  problem: string;
  solution: string;
  outcome: string;
  results: { label: string; value: string }[];
  services: string[];
  tags: string[];
  accent: string;
};

const TEMPLATES: Record<string, Template> = {
  Saúde: {
    title: () => "Marcações e processo clínico digital",
    summary:
      "Portal de marcações, triagem e processo clínico numa só plataforma, com histórico do utente e acessibilidade verificada.",
    problem:
      "As marcações eram feitas por telefone, em folhas de cálculo separadas por unidade. O utente repetia os mesmos dados em cada visita e a equipa clínica não tinha histórico consolidado.",
    solution:
      "Implementámos um portal de marcações com triagem por especialidade, ficha clínica partilhada entre unidades e notificações automáticas. O acesso foi auditado segundo as regras WCAG, com navegação por teclado e leitura assistida.",
    outcome:
      "A equipa administrativa deixou de gerir marcações manualmente e o utente passou a acompanhar o seu processo num único sítio, com menos deslocações e menos faltas.",
    results: [
      { label: "Marcações online", value: "78%" },
      { label: "Tempo de espera", value: "-40%" },
      { label: "Unidades ligadas", value: "4" },
    ],
    services: ["Descoberta e requisitos", "Portal do utente", "Processo clínico digital", "Auditoria de acessibilidade"],
    tags: ["Saúde", "Acessibilidade", "Processo clínico"],
    accent: "#00A651",
  },
  Educação: {
    title: () => "Plataforma de gestão académica",
    summary:
      "Matrículas, avaliações e comunicação entre escola, alunos e famílias numa plataforma única, com relatórios por turma.",
    problem:
      "A informação estava dispersa entre cadernos, folhas de cálculo e grupos de mensagens. Faltavam indicadores fiáveis sobre assiduidade e aproveitamento.",
    solution:
      "Construímos uma plataforma de gestão académica com matrículas, pautas, assiduidade e comunicação institucional. Professores lançam notas num ecrã e as famílias recebem o resumo por email.",
    outcome:
      "A direção passou a acompanhar indicadores por turma em tempo real e o professor reduziu o trabalho administrativo de fim de período.",
    results: [
      { label: "Tempo de lançamento", value: "-55%" },
      { label: "Turmas cobertas", value: "32" },
      { label: "Adesão das famílias", value: "91%" },
    ],
    services: ["Levantamento de processos", "Plataforma académica", "Formação de equipas", "Relatórios de gestão"],
    tags: ["Educação", "Gestão", "Relatórios"],
    accent: "#0C57B8",
  },
  "Finanças": {
    title: () => "Faturação e tesouraria integradas",
    summary:
      "Emissão de faturas, conciliação bancária e mapas de tesouraria num fluxo único, com aprovações e histórico auditável.",
    problem:
      "A faturação era emitida em ferramentas separadas da contabilidade. A conciliação bancária consumia dias e os erros só apareciam no fecho do mês.",
    solution:
      "Implementámos faturação com séries e retenções, aprovações por nível, conciliação automática de extratos e mapas de tesouraria. Cada documento guarda o rasto de quem emitiu e aprovou.",
    outcome:
      "O fecho mensal passou a fechar em dias em vez de semanas, com menos correções e visibilidade diária de tesouraria.",
    results: [
      { label: "Fecho mensal", value: "3 dias" },
      { label: "Erros de conciliação", value: "-62%" },
      { label: "Documentos/mês", value: "1 400" },
    ],
    services: ["Faturação certificada", "Conciliação bancária", "Aprovações e auditoria", "Formação financeira"],
    tags: ["Finanças", "Tesouraria", "Auditoria"],
    accent: "#FFC107",
  },
  Logística: {
    title: () => "Torre de controlo de operações",
    summary:
      "Visibilidade em tempo real da frota, previsão de atrasos e faturação automática por entrega concluída.",
    problem:
      "A operação era seguida por chamadas e mensagens. O cliente perguntava pelo estado da entrega e ninguém tinha a resposta num só sítio.",
    solution:
      "Ligámos os dispositivos da frota a uma torre de controlo com mapa, alertas de desvio e previsão de chegada. Cada entrega gera automaticamente o documento de faturação.",
    outcome:
      "A equipa antecipa atrasos antes de o cliente reclamar e o departamento financeiro deixou de reconstruir entregas no fim do mês.",
    results: [
      { label: "Viaturas monitorizadas", value: "240" },
      { label: "Atrasos evitados", value: "-31%" },
      { label: "Faturação automática", value: "100%" },
    ],
    services: ["Integração de frota", "Torre de controlo", "Alertas e previsão", "Faturação por entrega"],
    tags: ["Logística", "Tempo real", "Integrações"],
    accent: "#0C57B8",
  },
  Retalho: {
    title: () => "Loja online e catálogo de marca",
    summary:
      "Loja online com catálogo editorial, pagamentos locais e gestão de encomendas ligada ao stock real.",
    problem:
      "As vendas aconteciam por mensagens diretas. O stock era confirmado à mão e as encomendas perdiam-se entre conversas.",
    solution:
      "Criámos uma loja online rápida, com catálogo por coleções, stock sincronizado, pagamentos locais e aviso automático ao cliente em cada mudança de estado.",
    outcome:
      "A marca passou a vender sem depender de conversa a conversa e a equipa sabe sempre o que está por expedir.",
    results: [
      { label: "Encomendas/mês", value: "+2,1×" },
      { label: "Tempo de carregamento", value: "1,2 s" },
      { label: "Canais ligados", value: "3" },
    ],
    services: ["Loja online", "Catálogo e identidade", "Pagamentos e logística", "Painel de encomendas"],
    tags: ["Retalho", "Comércio eletrónico", "Marca"],
    accent: "#FFC107",
  },
  Tecnologia: {
    title: () => "Plataforma de operação e dados",
    summary:
      "Plataforma que junta dados de produto, faturação e suporte numa só vista, com indicadores em tempo real e alertas automáticos.",
    problem:
      "Os dados de produto, faturação e suporte viviam em ferramentas separadas. Cada reunião de gestão começava com uma folha de cálculo montada à mão.",
    solution:
      "Consolidámos as fontes num modelo de dados único, construímos os painéis de operação e ligámos alertas às equipas. A configuração ficou nas mãos do cliente, sem depender de programação.",
    outcome:
      "A equipa passou a decidir com números atualizados ao minuto e os desvios críticos chegam por alerta antes de afetarem clientes.",
    results: [
      { label: "Fontes integradas", value: "9" },
      { label: "Relatórios manuais", value: "-80%" },
      { label: "Deteção de desvios", value: "< 5 min" },
    ],
    services: ["Arquitetura de dados", "Painéis de operação", "Alertas e automação", "Formação das equipas"],
    tags: ["Tecnologia", "Dados", "Automação"],
    accent: "#0C57B8",
  },
  Indústria: {
    title: () => "Controlo de produção e manutenção",
    summary:
      "Ordens de produção, paragens e manutenção num só painel, com consumos por linha e histórico de equipamentos.",
    problem:
      "A produção era registada em papel no fim do turno e a manutenção só reagia a avarias. Não havia forma fiável de saber onde se perdia tempo.",
    solution:
      "Ligámos as linhas a um registo digital de ordens e paragens, com motivo obrigatório e manutenção preventiva por contador de horas. Os consumos passaram a ser calculados por lote.",
    outcome:
      "As paragens não planeadas caíram e a equipa de manutenção passou a intervir antes da falha, com peças e tempo reservados.",
    results: [
      { label: "Paragens não planeadas", value: "-28%" },
      { label: "Ordens digitais", value: "100%" },
      { label: "Custos por lote", value: "visíveis" },
    ],
    services: ["Diagnóstico de produção", "Registo de ordens", "Manutenção preventiva", "Indicadores por linha"],
    tags: ["Indústria", "Produção", "Manutenção"],
    accent: "#0C57B8",
  },
  Energia: {
    title: () => "Gestão de consumo e faturas de energia",
    summary:
      "Leituras, consumos e faturação num portal único, com deteção de anomalias e simulação de cenários tarifários.",
    problem:
      "As leituras chegavam em formatos diferentes e a faturação era revista manualmente. Consumos anómalos só eram encontrados meses depois.",
    solution:
      "Construímos um portal que normaliza leituras de contadores, calcula consumo por instalação e sinaliza desvios face ao histórico. A faturação passou a ser gerada a partir dos dados medidos.",
    outcome:
      "Os desvios passaram a ser detetados no mês corrente e a equipa deixou de reconstruir faturas em folhas de cálculo.",
    results: [
      { label: "Leituras automáticas", value: "96%" },
      { label: "Erros de faturação", value: "-62%" },
      { label: "Instalações ligadas", value: "1 200" },
    ],
    services: ["Integração de contadores", "Portal de consumo", "Deteção de anomalias", "Faturação automática"],
    tags: ["Energia", "Medição", "Faturação"],
    accent: "#FFC107",
  },
  Telecomunicações: {
    title: () => "Gestão de clientes e rede de telecomunicações",
    summary:
      "Adesões, avarias e apoio ao cliente ligados ao estado real da rede, com histórico por assinante e prazos medidos.",
    problem:
      "O apoio ao cliente não via o estado da rede e reencaminhava avarias que já tinham resolução em curso. Cada chamada recomeçava do zero.",
    solution:
      "Implementámos um registo único de assinantes, avarias e intervenções, com prazos por tipo de ocorrência e aviso automático ao cliente em cada mudança de estado.",
    outcome:
      "As chamadas repetidas caíram e o tempo de resolução passou a ser medido por zona e por equipa técnica.",
    results: [
      { label: "Chamadas repetidas", value: "-38%" },
      { label: "Tempo de resolução", value: "-26%" },
      { label: "Assinantes geridos", value: "18 000" },
    ],
    services: ["Registo de assinantes", "Gestão de avarias", "Portal de apoio", "Indicadores por zona"],
    tags: ["Telecomunicações", "Apoio ao cliente", "Operações"],
    accent: "#0C57B8",
  },
  Agricultura: {
    title: () => "Rastreio agrícola e gestão de produtores",
    summary:
      "Parcelas, campanhas e entregas registadas no campo, com rastreio por lote e pagamento aos produtores calculado a partir dos dados.",
    problem:
      "As entregas eram pesadas e anotadas em papel, muitas vezes em zonas sem rede. O pagamento ao produtor dependia de reconciliação manual no fim da campanha.",
    solution:
      "Criámos uma aplicação que funciona sem ligação e sincroniza depois, com registo por parcela, qualidade e lote. O cálculo do pagamento passou a ser automático e auditável.",
    outcome:
      "Os produtores recebem mais depressa e a cooperativa consegue provar a origem de cada lote até à parcela.",
    results: [
      { label: "Registos no campo", value: "100%" },
      { label: "Tempo de pagamento", value: "-55%" },
      { label: "Lotes rastreados", value: "3 400" },
    ],
    services: ["Aplicação de campo", "Rastreio por lote", "Pagamento a produtores", "Painel da campanha"],
    tags: ["Agricultura", "Rastreio", "Funciona offline"],
    accent: "#00A651",
  },
  Segurança: {
    title: () => "Centro de operações de segurança e videovigilância",
    summary:
      "Ocorrências, rondas e videovigilância num centro de operações comum, com escalonamento automático e relatórios por local.",
    problem:
      "Os alertas chegavam por telefone e grupos de mensagens. Não havia registo único das ocorrências nem prova do que foi feito.",
    solution:
      "Centralizámos alertas, rondas e imagens num centro de operações com regras de escalonamento, registo de intervenções e relatórios por local e por turno.",
    outcome:
      "O tempo de resposta passou a ser medido e o cliente recebe, no fim do mês, um relatório com tudo o que aconteceu nas suas instalações.",
    results: [
      { label: "Tempo de resposta", value: "-34%" },
      { label: "Ocorrências registadas", value: "100%" },
      { label: "Locais monitorizados", value: "150" },
    ],
    services: ["Centro de operações", "Escalonamento de alertas", "Registo de rondas", "Relatórios por cliente"],
    tags: ["Segurança", "Videovigilância", "Operações"],
    accent: "#E00A18",
  },
  Governo: {
    title: () => "Balcão digital de atendimento",
    summary:
      "Pedidos, documentos e prazos num balcão digital com autenticação, rasto de auditoria e indicadores de serviço.",
    problem:
      "Os pedidos chegavam em papel e por email, sem estado partilhado. O cidadão não sabia em que ponto estava o seu processo.",
    solution:
      "Implementámos um balcão digital com formulários por serviço, upload de documentos, prazos automáticos e histórico de decisões. Cada ação fica registada para auditoria.",
    outcome:
      "O atendimento presencial caiu e o tempo médio de resposta passou a ser medido e publicado internamente.",
    results: [
      { label: "Pedidos digitais", value: "84%" },
      { label: "Tempo de resposta", value: "-47%" },
      { label: "Serviços integrados", value: "12" },
    ],
    services: ["Desenho de serviço", "Balcão digital", "Autenticação e auditoria", "Indicadores de desempenho"],
    tags: ["Setor público", "Serviços digitais", "Auditoria"],
    accent: "#E00A18",
  },
};

const DEFAULT_TEMPLATE: Template = {
  title: () => "Plataforma de operação digital",
  summary:
    "Sistema à medida para consolidar processos, reduzir trabalho manual e dar visibilidade à operação em tempo real.",
  problem:
    "Os processos estavam dispersos por ficheiros e ferramentas que não comunicavam entre si. Cada relatório exigia recolha manual de dados.",
  solution:
    "Desenhámos o fluxo com a equipa, construímos a plataforma à medida e integrámos as ferramentas existentes. Os indicadores passaram a ser calculados a partir da operação real.",
  outcome:
    "A equipa trabalha sobre uma única fonte de verdade, com menos retrabalho e decisões apoiadas em dados atualizados.",
  results: [
    { label: "Trabalho manual", value: "-45%" },
    { label: "Processos integrados", value: "6" },
    { label: "Disponibilidade", value: "99,9%" },
  ],
  services: ["Diagnóstico e requisitos", "Desenvolvimento à medida", "Integrações", "Acompanhamento"],
  tags: ["Transformação digital", "Processos", "Integrações"],
  accent: "#0C57B8",
};

export function buildProjectDraft(input: {
  client: string;
  sector: string;
  clientType: string;
  year?: string;
}): ProjectRecord {
  const template = TEMPLATES[input.sector] ?? DEFAULT_TEMPLATE;
  const year = input.year || String(new Date().getFullYear());
  const title = template.title(input.client);
  const now = new Date().toISOString();

  return {
    id: newId("proj"),
    slug: slugify(`${title}-${input.client}`) || `projeto-${Date.now().toString(36)}`,
    title,
    client: input.client,
    clientType: input.clientType || "Empresa",
    sector: input.sector || "Tecnologia",
    year,
    summary: template.summary,
    description: [template.problem, template.solution, template.outcome].join("\n\n"),
    cover: generateProjectCover(input.client || title, input.sector),
    accent: template.accent,
    tags: template.tags,
    results: template.results,
    services: template.services,
    gallery: [
      { src: generateProjectCover(`${input.client} · operação`, input.sector), caption: "Painel de operação" },
      { src: generateProjectCover(`${input.client} · indicadores`, input.sector), caption: "Indicadores de gestão" },
    ],
    url: "",
    published: false,
    featured: false,
    createdAt: now,
    updatedAt: now,
  };
}
