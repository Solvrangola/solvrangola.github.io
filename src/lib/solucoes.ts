export type Solucao = {
  id: string;
  color: string;
  number: string;
  name: string;
  lead: string;
  body: string;
  bullets: string[];
};

export const SOLUCOES: Solucao[] = [
  {
    id: "inovacao",
    color: "#0c57b8",
    number: "01",
    name: "Inovação",
    lead: "Plataformas de dados, automação e produtos digitais desenhados para operações reais.",
    body: "Começamos pelo problema, não pela tecnologia. Mapeamos processos, ligamos fontes de dados e construímos as ferramentas que faltam — com entregas em ciclos curtos e formação das equipas.",
    bullets: [
      "Desenvolvimento de aplicações web e desktop",
      "Integração de sistemas e APIs",
      "Automação de processos e painéis de gestão",
      "Modernização de sistemas legados",
    ],
  },
  {
    id: "protecao",
    color: "#e00a18",
    number: "02",
    name: "Proteção",
    lead: "Segurança gerida, monitorização contínua e resposta a incidentes com equipa dedicada.",
    body: "Protegemos endpoints, servidores, redes e identidades. O nosso centro de operações acompanha alertas, valida incidentes e coordena a remediação com a equipa de TI do cliente.",
    bullets: [
      "Monitorização e deteção 24/7",
      "Gestão de vulnerabilidades",
      "Proteção de identidades e acessos",
      "Planos de resposta e continuidade",
    ],
  },
  {
    id: "financa",
    color: "#c98a00",
    number: "03",
    name: "Finança",
    lead: "Faturação certificada, tesouraria e conformidade com trilhas de auditoria completas.",
    body: "Sistemas financeiros que aguentam auditoria: séries documentais assinadas, retenção legal, conciliação bancária e mapas de gestão atualizados ao dia.",
    bullets: [
      "Faturação e documentos certificados",
      "Tesouraria e conciliação bancária",
      "Controlo de inventário e custos",
      "Relatórios para direção e auditores",
    ],
  },
  {
    id: "acessibilidade",
    color: "#00a651",
    number: "04",
    name: "Acessibilidade",
    lead: "Tecnologia inclusiva, auditada segundo as WCAG, para chegar a todas as pessoas.",
    body: "Avaliamos sites e aplicações, apontamos barreiras concretas e acompanhamos a correção. Incluímos leitura assistida, navegação por teclado e legendas automáticas.",
    bullets: [
      "Auditoria WCAG 2.2 (A e AA)",
      "Planos de correção priorizados",
      "Leitura assistida e contraste ajustável",
      "Formação de equipas em inclusão digital",
    ],
  },
];
