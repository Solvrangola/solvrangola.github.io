import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { cache } from "react";
import { buildCoverSvg, buildIconSvg, buildMascotPortrait } from "./art";
import { buildDatasheetPdf } from "./pdf";
import { pgRead, pgWrite, postgresEnabled } from "./pg";
import { supabaseStorageEnabled, uploadToStorage } from "./supabase";
import type {
  AppRecord,
  Database,
  GalleryItem,
  GalleryPlacement,
  NewsRecord,
  ProjectRecord,
  SiteSettings,
} from "./types";
import { loadDeployConfig } from "./config";

loadDeployConfig();

function resolveDataDir() {
  const custom = process.env.SOLVRA_DATA_DIR?.trim();
  if (custom) return path.resolve(custom);
  if (process.env.VERCEL) return path.join(os.tmpdir(), "solvra-data");
  return path.join(process.cwd(), "data");
}

const DATA_DIR = resolveDataDir();
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const DB_PATH = path.join(DATA_DIR, "db.json");

let queue: Promise<unknown> = Promise.resolve();

export function dataDir() {
  return DATA_DIR;
}

export function uploadDir() {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  return UPLOAD_DIR;
}

export function defaultSettings(): SiteSettings {
  return {
    legalName: "SOLVRA - COMERCIO E PRESTACAO DE SERVICOS, (SU), LDA",
    nif: "5002645998",
    email: "",
    salesEmail: "",
    supportEmail: "",
    phone: "",
    address: "",
    city: "Luanda",
    country: "Angola",
    hours: "",
    timezone: "GMT+1",
    social: { linkedin: "", x: "", youtube: "", facebook: "", instagram: "" },
    partners: [],
    updatedAt: new Date().toISOString(),
  };
}

export function newId(prefix = "id") {
  return `${prefix}_${crypto.randomBytes(8).toString("hex")}`;
}

export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

function writeAsset(name: string, contents: string | Buffer) {
  uploadDir();
  fs.writeFileSync(path.join(UPLOAD_DIR, name), contents);
  return `/media/${name}`;
}

const MIME: Record<string, string> = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".pdf": "application/pdf",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
};

export function contentTypeFor(name: string) {
  return MIME[path.extname(name).toLowerCase()] ?? "application/octet-stream";
}

function assetPaths(db: Database) {
  const paths = new Set<string>();
  const add = (value?: string) => {
    if (value && value.startsWith("/media/")) paths.add(value);
  };

  for (const app of db.apps) {
    add(app.cover);
    add(app.icon);
    app.gallery.forEach((media) => add(media.src));
    app.downloads.forEach((download) => add(download.href));
    for (const block of app.blocks) {
      if (block.type === "image") add(block.src);
      if (block.type === "gallery") block.images.forEach((media) => add(media.src));
      if (block.type === "downloads") block.items.forEach((download) => add(download.href));
    }
  }
  db.news.forEach((item) => add(item.image));
  db.gallery.forEach((item) => add(item.src));
  db.settings.partners.forEach((partner) => add(partner.logo));
  return [...paths];
}

async function publishAssets(db: Database) {
  if (!supabaseStorageEnabled()) return false;

  const moved = new Map<string, string>();
  for (const source of assetPaths(db)) {
    const name = source.slice("/media/".length);
    const file = path.join(UPLOAD_DIR, name);
    if (!fs.existsSync(file)) continue;
    const url = await uploadToStorage(name, fs.readFileSync(file), contentTypeFor(name));
    if (url) moved.set(source, url);
  }
  if (moved.size === 0) return false;

  const swap = (value: string) => moved.get(value) ?? value;
  const swapMedia = <T extends { src: string }>(media: T): T => ({ ...media, src: swap(media.src) });

  db.apps = db.apps.map((app) => ({
    ...app,
    cover: swap(app.cover),
    icon: swap(app.icon),
    gallery: app.gallery.map(swapMedia),
    downloads: app.downloads.map((download) => ({ ...download, href: swap(download.href) })),
    blocks: app.blocks.map((block) => {
      if (block.type === "image") return { ...block, src: swap(block.src) };
      if (block.type === "gallery") return { ...block, images: block.images.map(swapMedia) };
      if (block.type === "downloads") {
        return { ...block, items: block.items.map((item) => ({ ...item, href: swap(item.href) })) };
      }
      return block;
    }),
  }));
  db.news = db.news.map((item) => ({ ...item, image: swap(item.image) }));
  db.gallery = db.gallery.map((item) => ({ ...item, src: swap(item.src) }));
  db.settings = {
    ...db.settings,
    partners: db.settings.partners.map((partner) => ({ ...partner, logo: swap(partner.logo) })),
  };
  return true;
}

const PALETTES = {
  inovacao: { from: "#0C57B8", to: "#00A651" },
  protecao: { from: "#0B1F4B", to: "#E00A18" },
  financa: { from: "#0C57B8", to: "#FFC107" },
  acessibilidade: { from: "#00A651", to: "#0C57B8" },
};

const CATEGORY_PALETTES: Record<string, { from: string; to: string }> = {
  Empresa: PALETTES.inovacao,
  Produtos: PALETTES.financa,
  Inovação: PALETTES.inovacao,
  Proteção: PALETTES.protecao,
  Finança: PALETTES.financa,
  Acessibilidade: PALETTES.acessibilidade,
};

// Nome determinístico: o mesmo título gera sempre o mesmo ficheiro, para que
// qualquer instância (Vercel) sirva a capa pedida por outra.
function assetSuffix(seed: string) {
  return crypto.createHash("sha1").update(seed).digest("hex").slice(0, 6);
}

export function generateNewsCover(title: string, category: string) {
  const palette = CATEGORY_PALETTES[category] ?? PALETTES.inovacao;
  const label = title.length > 34 ? `${title.slice(0, 33).trimEnd()}…` : title;
  const name = `capa-noticia-${slugify(label).slice(0, 40) || "solvra"}-${assetSuffix(`${label}${category}`)}.svg`;
  return writeAsset(name, buildCoverSvg({ label, ...palette, variant: 2 }));
}

type SeedApp = Omit<AppRecord, "id"> & { asset: string };

function seedApps(): SeedApp[] {
  const now = new Date();
  const stamp = now.toISOString();

  const pulseCover = writeAsset(
    "capa-solvra-pulse.svg",
    buildCoverSvg({ label: "Solvra Pulse", kicker: "Inovação", ...PALETTES.inovacao, variant: 1 }),
  );
  const pulseShot1 = writeAsset(
    "pulse-dashboard.svg",
    buildCoverSvg({ label: "Painel operacional", kicker: "Pulse", ...PALETTES.inovacao, variant: 2 }),
  );
  const pulseShot2 = writeAsset(
    "pulse-fluxos.svg",
    buildCoverSvg({ label: "Automação de fluxos", kicker: "Pulse", ...PALETTES.inovacao, variant: 3 }),
  );
  const shieldCover = writeAsset(
    "capa-solvra-shield.svg",
    buildCoverSvg({ label: "Solvra Shield", kicker: "Proteção", ...PALETTES.protecao, variant: 2 }),
  );
  const shieldShot = writeAsset(
    "shield-soc.svg",
    buildCoverSvg({ label: "Centro de operações", kicker: "Shield", ...PALETTES.protecao, variant: 1 }),
  );
  const ledgerCover = writeAsset(
    "capa-solvra-ledger.svg",
    buildCoverSvg({ label: "Solvra Ledger", kicker: "Finança", ...PALETTES.financa, variant: 3 }),
  );
  const ledgerShot = writeAsset(
    "ledger-tesouraria.svg",
    buildCoverSvg({ label: "Tesouraria", kicker: "Ledger", ...PALETTES.financa, variant: 2 }),
  );
  const accessCover = writeAsset(
    "capa-solvra-access.svg",
    buildCoverSvg({ label: "Solvra Access", kicker: "Acessibilidade", ...PALETTES.acessibilidade, variant: 4 }),
  );
  const accessShot = writeAsset(
    "access-leitura.svg",
    buildCoverSvg({ label: "Leitura assistida", kicker: "Access", ...PALETTES.acessibilidade, variant: 1 }),
  );

  writeAsset("sobre-solvra.svg", buildCoverSvg({ label: "SOLVRA", ...PALETTES.inovacao, variant: 2 }));

  const pulseIcon = writeAsset("icone-pulse.svg", buildIconSvg("P", "#0C57B8", "#00A651"));
  const shieldIcon = writeAsset("icone-shield.svg", buildIconSvg("S", "#0B1F4B", "#E00A18"));
  const ledgerIcon = writeAsset("icone-ledger.svg", buildIconSvg("L", "#0C57B8", "#FFC107"));
  const accessIcon = writeAsset("icone-access.svg", buildIconSvg("A", "#00A651", "#0C57B8"));

  const pulsePdf = writeAsset(
    "solvra-pulse-ficha-tecnica.pdf",
    buildDatasheetPdf("Solvra Pulse", "Plataforma de inteligência operacional - Ficha tecnica", [
      { heading: "O que e", body: "O Solvra Pulse integra dados de ERP, CRM, sensores e folhas de calculo numa unica camada analitica. A plataforma normaliza, cruza e apresenta indicadores em tempo real para equipas de operacao, financeira e direcao." },
      { heading: "Requisitos", body: "Windows 10 ou superior, macOS 13 ou superior, Ubuntu 22.04 LTS. Servidor de aplicacao com 8 GB de RAM e 4 vCPU recomendados. Ligacao HTTPS estavel." },
      { heading: "Modulos incluidos", body: "Conectores de dados, paineis colaborativos, motor de automacao, alertas, API REST e gestao de acessos por perfil." },
      { heading: "Suporte", body: "Suporte tecnico em horario laboral (Luanda, GMT+1) e atualizacoes incluidas durante o periodo de licenca." },
    ]),
  );

  const shieldPdf = writeAsset(
    "solvra-shield-ficha-tecnica.pdf",
    buildDatasheetPdf("Solvra Shield", "Ciberseguranca gerida - Ficha tecnica", [
      { heading: "O que e", body: "O Solvra Shield combina monitorizacao continua, detecao de intrusoes e resposta a incidentes. A equipa do centro de operacoes acompanha os alertas e coordena a remediacao com a equipa de TI do cliente." },
      { heading: "Cobertura", body: "Endpoint, servidores, redes, correio eletronico e identidades. Integracao com Microsoft 365, Google Workspace e firewalls de mercado." },
      { heading: "Requisitos", body: "Agente compativel com Windows, macOS e Linux. Ligacao de saida HTTPS na porta 443. Politicas de firewall documentadas no guia de instalacao." },
      { heading: "Compromissos", body: "Triagem de alertas criticos em 15 minutos, relatorio mensal de postura de seguranca e plano de resposta documentado." },
    ]),
  );

  const ledgerPdf = writeAsset(
    "solvra-ledger-ficha-tecnica.pdf",
    buildDatasheetPdf("Solvra Ledger", "Gestao financeira e faturacao - Ficha tecnica", [
      { heading: "O que e", body: "O Solvra Ledger centraliza faturacao, contas correntes, tesouraria e obrigacoes fiscais. Emite documentos certificados, concilia movimentos bancarios e produz mapas de gestao." },
      { heading: "Conformidade", body: "Series documentais com assinatura digital, retencao legal de dez anos e trilhas de auditoria completas. Preparado para os requisitos da Administracao Geral Tributaria de Angola." },
      { heading: "Requisitos", body: "Aplicação web (navegador atual) e aplicação para computador (Windows e macOS). Base de dados PostgreSQL 14 ou superior." },
      { heading: "Modulos incluidos", body: "Faturacao, recibos, notas de credito, tesouraria, conciliacao bancaria, inventario e relatorios." },
    ]),
  );

  const accessPdf = writeAsset(
    "solvra-access-ficha-tecnica.pdf",
    buildDatasheetPdf("Solvra Access", "Acessibilidade digital - Ficha tecnica", [
      { heading: "O que e", body: "O Solvra Access avalia e corrige barreiras de acessibilidade em sites e aplicacoes, com auditoria automatica, revisao manual e ferramentas de leitura assistida." },
      { heading: "Normas", body: "Alinhado com as WCAG 2.2 niveis A e AA, com relatorios prontos para auditoria e planos de correcao priorizados por impacto." },
      { heading: "Requisitos", body: "Aplicacao web. Extensao para Chrome, Edge e Firefox. Nao requer instalacao de servidor no cliente." },
      { heading: "Inclusao", body: "Sintese de voz, contraste ajustavel, navegacao por teclado, legendas automaticas e modo de leitura simplificada." },
    ]),
  );

  const releaseNotes = (name: string, version: string) =>
    writeAsset(
      `${name.toLowerCase().replace(/\s+/g, "-")}-notas-de-versao.txt`,
      `SOLVRA - ${name}\nVersao ${version}\n\nNovidades\n- Melhorias de desempenho na sincronizacao de dados.\n- Correcoes de estabilidade reportadas por clientes.\n- Atualizacao das politicas de seguranca e acessibilidade.\n\nInstalacao\n1. Descarregue o pacote correspondente ao seu sistema.\n2. Execute o instalador e siga as instrucoes no ecra.\n3. Inicie sessao com as credenciais fornecidas pela equipa SOLVRA.\n\nSuporte: suporte@solvra.co.ao | +244 923 000 000\n`,
    );

  return [
    {
      asset: pulseCover,
      slug: "solvra-pulse",
      name: "Solvra Pulse",
      tagline: "Inteligência operacional para decidir em tempo real",
      category: "Inovação",
      summary:
        "Plataforma que liga sistemas dispersos, automatiza processos e transforma indicadores em decisões — sem projetos de integração intermináveis.",
      description:
        "O Solvra Pulse reúne dados de ERP, CRM, sensores e folhas de cálculo numa única camada analítica. As equipas ganham painéis em tempo real, automações sem código e alertas que chegam antes do problema.",
      version: "2.4.1",
      platforms: ["Windows", "macOS", "Linux", "Web"],
      cover: pulseCover,
      icon: pulseIcon,
      accent: "#0C57B8",
      featured: true,
      published: true,
      tags: ["Dados", "Automação", "Analítica"],
      gallery: [
        { src: pulseShot1, caption: "Painel operacional com indicadores em tempo real" },
        { src: pulseShot2, caption: "Construtor de fluxos de automação" },
      ],
      downloads: [
        { id: "dl_pulse_1", label: "Ficha técnica (PDF)", href: pulsePdf, meta: "Documentação", size: "PDF · 2 páginas" },
        { id: "dl_pulse_2", label: "Notas de versão 2.4.1", href: releaseNotes("Solvra Pulse", "2.4.1"), meta: "Versão", size: "TXT" },
      ],
      videoUrl: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
      blocks: [
        {
          id: "blk_pulse_1",
          type: "text",
          title: "Uma camada de dados, todas as equipas",
          body: "Ligamos as fontes que já existem na sua operação e devolvemos indicadores consistentes. Sem duplicar informação, sem folhas de cálculo paralelas e sem esperar pelo fecho do mês.\n\nA configuração inicial é feita com a equipa SOLVRA em duas semanas. A partir daí, cada área cria os seus próprios painéis com controlo de acessos.",
        },
        {
          id: "blk_pulse_2",
          type: "features",
          title: "Capacidades principais",
          items: [
            { title: "Conectores prontos", text: "ERP, CRM, bases de dados, APIs e ficheiros." },
            { title: "Automação sem código", text: "Regras, aprovações e notificações num editor visual." },
            { title: "Alertas inteligentes", text: "Desvios detetados antes de afetarem a operação." },
            { title: "Acessos por perfil", text: "Cada equipa vê apenas o que lhe compete." },
            { title: "API aberta", text: "Integração com portais, aplicações e BI externo." },
            { title: "Auditoria completa", text: "Histórico de alterações e exportação para auditoria." },
          ],
        },
        {
          id: "blk_pulse_3",
          type: "gallery",
          title: "Em operação",
          images: [
            { src: pulseShot1, caption: "Painel operacional" },
            { src: pulseShot2, caption: "Fluxos de automação" },
          ],
        },
        {
          id: "blk_pulse_4",
          type: "text",
          title: "Implementação acompanhada",
          body: "A equipa SOLVRA acompanha a instalação, a migração de dados e a formação das equipas. O serviço inclui revisões trimestrais de desempenho e atualizações incluídas durante a licença.",
        },
      ],
      createdAt: stamp,
      updatedAt: stamp,
    },
    {
      asset: shieldCover,
      slug: "solvra-shield",
      name: "Solvra Shield",
      tagline: "Cibersegurança gerida para infraestruturas críticas",
      category: "Proteção",
      summary:
        "Monitorização contínua, deteção de intrusões e resposta a incidentes conduzida por um centro de operações dedicado.",
      description:
        "O Solvra Shield protege endpoints, servidores, redes e identidades. A nossa equipa acompanha os alertas 24/7 e coordena a remediação com o seu departamento de TI.",
      version: "3.1.0",
      platforms: ["Windows", "macOS", "Linux"],
      cover: shieldCover,
      icon: shieldIcon,
      accent: "#E00A18",
      featured: false,
      published: true,
      tags: ["SOC", "Endpoint", "Resposta a incidentes"],
      gallery: [{ src: shieldShot, caption: "Centro de operações de segurança SOLVRA" }],
      downloads: [
        { id: "dl_shield_1", label: "Ficha técnica (PDF)", href: shieldPdf, meta: "Documentação", size: "PDF · 2 páginas" },
        { id: "dl_shield_2", label: "Notas de versão 3.1.0", href: releaseNotes("Solvra Shield", "3.1.0"), meta: "Versão", size: "TXT" },
      ],
      videoUrl: "",
      blocks: [
        {
          id: "blk_shield_1",
          type: "text",
          title: "Proteção com equipa, não apenas software",
          body: "Ferramentas sozinhas não travam incidentes. O Solvra Shield junta deteção automatizada a analistas que validam cada alerta e conduzem a resposta.\n\nOs relatórios mensais mostram o que foi detetado, o que foi corrigido e o que precisa de decisão da direção.",
        },
        {
          id: "blk_shield_2",
          type: "features",
          title: "O que está incluído",
          items: [
            { title: "Monitorização 24/7", text: "Centro de operações com analistas dedicados." },
            { title: "Deteção de intrusões", text: "Regras comportamentais e inteligência de ameaças." },
            { title: "Gestão de vulnerabilidades", text: "Inventário, priorização e plano de correção." },
            { title: "Proteção de identidades", text: "MFA, revisão de acessos e deteção de abuso." },
            { title: "Resposta a incidentes", text: "Contenção, erradicação e recuperação documentadas." },
            { title: "Relatórios executivos", text: "Postura de segurança em linguagem de gestão." },
          ],
        },
        {
          id: "blk_shield_3",
          type: "image",
          title: "Centro de operações",
          src: shieldShot,
          caption: "Analistas SOLVRA acompanham alertas em permanência.",
        },
      ],
      createdAt: stamp,
      updatedAt: stamp,
    },
    {
      asset: ledgerCover,
      slug: "solvra-ledger",
      name: "Solvra Ledger",
      tagline: "Faturação, tesouraria e conformidade num só lugar",
      category: "Finança",
      summary:
        "Emissão de documentos certificados, conciliação bancária e mapas de gestão com trilhas de auditoria completas.",
      description:
        "O Solvra Ledger substitui a folha de cálculo financeira por um sistema controlado: faturação sequencial, recibos, contas correntes e tesouraria com reconciliação automática.",
      version: "1.8.3",
      platforms: ["Web", "Windows", "macOS"],
      cover: ledgerCover,
      icon: ledgerIcon,
      accent: "#B07A00",
      featured: false,
      published: true,
      tags: ["Faturação", "Tesouraria", "Conformidade"],
      gallery: [{ src: ledgerShot, caption: "Vista de tesouraria e conciliação bancária" }],
      downloads: [
        { id: "dl_ledger_1", label: "Ficha técnica (PDF)", href: ledgerPdf, meta: "Documentação", size: "PDF · 2 páginas" },
        { id: "dl_ledger_2", label: "Notas de versão 1.8.3", href: releaseNotes("Solvra Ledger", "1.8.3"), meta: "Versão", size: "TXT" },
      ],
      videoUrl: "",
      blocks: [
        {
          id: "blk_ledger_1",
          type: "text",
          title: "Fecho mais rápido, menos erros",
          body: "Series documentais assinadas, retenção legal e conciliação assistida reduzem o trabalho manual e o risco fiscal.\n\nA equipa financeira acompanha indicadores de cobrança, tesouraria e inventário no mesmo painel.",
        },
        {
          id: "blk_ledger_2",
          type: "features",
          title: "Módulos incluídos",
          items: [
            { title: "Faturação certificada", text: "Séries, assinatura digital e arquivo legal." },
            { title: "Tesouraria", text: "Fluxo de caixa e previsões por conta." },
            { title: "Conciliação bancária", text: "Importação de extratos e matching automático." },
            { title: "Contas correntes", text: "Saldos de clientes e fornecedores em tempo real." },
            { title: "Inventário", text: "Existências, custos e movimentos por armazém." },
            { title: "Relatórios de gestão", text: "Mapas mensais prontos para direção e auditores." },
          ],
        },
      ],
      createdAt: stamp,
      updatedAt: stamp,
    },
    {
      asset: accessCover,
      slug: "solvra-access",
      name: "Solvra Access",
      tagline: "Tecnologia inclusiva, sem barreiras",
      category: "Acessibilidade",
      summary:
        "Auditoria e correção de acessibilidade digital, com leitura assistida e relatórios alinhados às WCAG 2.2.",
      description:
        "O Solvra Access avalia sites e aplicações, aponta barreiras concretas e acompanha a correção. Inclui ferramentas de leitura assistida para pessoas com baixa visão, dislexia ou limitações motoras.",
      version: "2.0.0",
      platforms: ["Web", "Chrome", "Edge", "Firefox"],
      cover: accessCover,
      icon: accessIcon,
      accent: "#00A651",
      featured: false,
      published: true,
      tags: ["WCAG", "Inclusão", "Leitura assistida"],
      gallery: [{ src: accessShot, caption: "Modo de leitura assistida" }],
      downloads: [
        { id: "dl_access_1", label: "Ficha técnica (PDF)", href: accessPdf, meta: "Documentação", size: "PDF · 2 páginas" },
        { id: "dl_access_2", label: "Notas de versão 2.0.0", href: releaseNotes("Solvra Access", "2.0.0"), meta: "Versão", size: "TXT" },
      ],
      videoUrl: "",
      blocks: [
        {
          id: "blk_access_1",
          type: "text",
          title: "Acessibilidade medida, não assumida",
          body: "A plataforma combina análise automática com revisão manual, porque nenhuma ferramenta deteta tudo. Cada barreira recebe prioridade, responsável e prazo.\n\nNo final, a organização recebe um relatório pronto para auditoria e um plano de correção por fases.",
        },
        {
          id: "blk_access_2",
          type: "features",
          title: "Funcionalidades",
          items: [
            { title: "Auditoria WCAG 2.2", text: "Níveis A e AA, com evidências por critério." },
            { title: "Leitura assistida", text: "Voz, contraste e tipografia ajustáveis." },
            { title: "Navegação por teclado", text: "Verificação de foco e atalhos." },
            { title: "Legendas automáticas", text: "Transcrição e sincronização de vídeo." },
            { title: "Planos de correção", text: "Tarefas priorizadas por impacto." },
            { title: "Relatórios auditáveis", text: "Exportação em PDF e CSV." },
          ],
        },
      ],
      createdAt: stamp,
      updatedAt: stamp,
    },
  ];
}

function seedNews(): NewsRecord[] {
  const newsCover1 = writeAsset(
    "noticia-plataforma.svg",
    buildCoverSvg({ label: "Nova plataforma", kicker: "Produtos", ...PALETTES.inovacao, variant: 2 }),
  );
  const newsCover2 = writeAsset(
    "noticia-soc-luanda.svg",
    buildCoverSvg({ label: "Centro de operações", kicker: "Empresa", ...PALETTES.protecao, variant: 4 }),
  );
  const newsCover3 = writeAsset(
    "noticia-inclusao.svg",
    buildCoverSvg({ label: "Inclusão digital", kicker: "Acessibilidade", ...PALETTES.acessibilidade, variant: 3 }),
  );

  const today = new Date();
  const daysAgo = (days: number) => {
    const date = new Date(today);
    date.setDate(date.getDate() - days);
    return date.toISOString();
  };

  return [
    {
      id: "news_pulse",
      slug: "solvra-apresenta-plataforma-de-inovacao",
      title: "SOLVRA apresenta plataforma de inovação para operações em tempo real",
      excerpt:
        "O Solvra Pulse chega ao mercado angolano para ligar dados dispersos e dar às equipas de gestão indicadores atualizados ao minuto.",
      body:
        "A SOLVRA apresentou o Solvra Pulse, plataforma que integra dados de ERP, CRM, sensores e folhas de cálculo numa única camada analítica.\n\nA solução foi desenvolvida a pensar em organizações com sistemas heterogéneos, onde a informação chega tarde e em formatos diferentes a cada departamento.\n\n“O objetivo é simples: decidir com informação atualizada, sem esperar pelo fecho do mês”, explica a equipa de produto. A implementação inicial decorre em duas semanas e inclui formação das equipas.\n\nO Solvra Pulse está disponível para Windows, macOS, Linux e web, com licenciamento anual e suporte em Luanda.",
      category: "Produtos",
      image: newsCover1,
      author: "Equipa SOLVRA",
      published: true,
      date: daysAgo(4),
      createdAt: daysAgo(4),
      updatedAt: daysAgo(4),
    },
    {
      id: "news_soc",
      slug: "novo-centro-de-operacoes-de-ciberseguranca-em-luanda",
      title: "Novo centro de operações de cibersegurança reforça resposta a incidentes",
      excerpt:
        "A equipa do Solvra Shield passa a acompanhar alertas em permanência, com triagem de incidentes críticos em quinze minutos.",
      body:
        "A SOLVRA reforçou a capacidade do seu centro de operações de segurança, com analistas dedicados à monitorização de clientes empresariais.\n\nO serviço cobre endpoints, servidores, redes, correio eletrónico e identidades, com integração às principais plataformas de produtividade e firewalls de mercado.\n\nOs clientes recebem relatórios mensais de postura de segurança e um plano de resposta documentado, revisto a cada trimestre.",
      category: "Empresa",
      image: newsCover2,
      author: "Equipa SOLVRA",
      published: true,
      date: daysAgo(12),
      createdAt: daysAgo(12),
      updatedAt: daysAgo(12),
    },
    {
      id: "news_access",
      slug: "solvra-access-distinguida-em-inclusao-digital",
      title: "Solvra Access distinguida pelo contributo para a inclusão digital",
      excerpt:
        "A ferramenta de acessibilidade da SOLVRA foi reconhecida pela abordagem prática à correção de barreiras digitais.",
      body:
        "O Solvra Access recebeu uma menção pelo trabalho desenvolvido com organizações públicas e privadas na correção de barreiras de acessibilidade.\n\nA plataforma combina auditoria automática, revisão manual e ferramentas de leitura assistida, com relatórios alinhados às WCAG 2.2.\n\n“Acessibilidade não é um projeto pontual, é uma prática contínua”, sublinha a equipa responsável.",
      category: "Acessibilidade",
      image: newsCover3,
      author: "Equipa SOLVRA",
      published: true,
      date: daysAgo(21),
      createdAt: daysAgo(21),
      updatedAt: daysAgo(21),
    },
  ];
}

function seedGallery(): GalleryItem[] {
  const now = new Date().toISOString();
  const make = (
    title: string,
    caption: string,
    src: string,
    placement: GalleryPlacement,
    order: number,
  ): GalleryItem => ({
    id: `gal_${slugify(title) || "item"}_${placement}_${order}`,
    title,
    caption,
    src,
    placement,
    published: true,
    order,
    createdAt: now,
  });

  const mascots = [
    writeAsset(
      "mascote-inovacao.svg",
      buildMascotPortrait({
        base: "#1E7BFF",
        light: "#7CC0FF",
        deep: "#0B3A8A",
        accent: "#39A0FF",
        accessory: "headset",
        outfit: "hoodie",
        gesture: "forward",
      }),
    ),
    writeAsset(
      "mascote-protecao.svg",
      buildMascotPortrait({
        base: "#E01414",
        light: "#FF7A6B",
        deep: "#7A0A0A",
        accent: "#FF3B30",
        accessory: "beret",
        outfit: "vest",
        gesture: "sides",
      }),
    ),
    writeAsset(
      "mascote-financa.svg",
      buildMascotPortrait({
        base: "#F5C21B",
        light: "#FFE38A",
        deep: "#A67A00",
        accent: "#FFC107",
        accessory: "headset",
        outfit: "hoodie",
        gesture: "thumbs",
      }),
    ),
    writeAsset(
      "mascote-acessibilidade.svg",
      buildMascotPortrait({
        base: "#1FAF5A",
        light: "#86E8AB",
        deep: "#0A5C31",
        accent: "#00C853",
        accessory: "glasses",
        outfit: "suit",
        gesture: "crossed",
      }),
    ),
  ];

  return [
    make("Operações em tempo real", "Solvra Pulse — dados consolidados ao minuto", "/media/capa-solvra-pulse.svg", "carrossel", 1),
    make("Cibersegurança gerida", "Solvra Shield — monitorização e resposta", "/media/capa-solvra-shield.svg", "carrossel", 2),
    make("Finanças e tesouraria", "Solvra Ledger — faturação sob controlo", "/media/capa-solvra-ledger.svg", "carrossel", 3),
    make("Acessibilidade digital", "Solvra Access — barreiras removidas", "/media/capa-solvra-access.svg", "carrossel", 4),

    make("Dashboard Pulse", "Indicadores consolidados", "/media/pulse-dashboard.svg", "rodape", 1),
    make("Centro de operações", "Alertas e triagem", "/media/shield-soc.svg", "rodape", 2),
    make("Tesouraria", "Conciliação bancária", "/media/ledger-tesouraria.svg", "rodape", 3),
    make("Leitura assistida", "Acessibilidade na prática", "/media/access-leitura.svg", "rodape", 4),

    make("Fluxos automatizados", "Automação sem código", "/media/pulse-fluxos.svg", "galeria", 1),
    make("Centro de operações", "Sala de monitorização", "/media/shield-soc.svg", "galeria", 2),
    make("Tesouraria", "Mapas de gestão", "/media/ledger-tesouraria.svg", "galeria", 3),
    make("Leitura assistida", "Interface acessível", "/media/access-leitura.svg", "galeria", 4),

    make("Mascote Inovação", "O guia da equipa de inovação", mascots[0], "mascote", 1),
    make("Mascote Proteção", "Vigia a operação 24/7", mascots[1], "mascote", 2),
    make("Mascote Finança", "Acompanha os números", mascots[2], "mascote", 3),
    make("Mascote Acessibilidade", "Abre portas a todas as pessoas", mascots[3], "mascote", 4),
  ];
}

const SECTOR_PALETTES: Record<string, { from: string; to: string }> = {
  Saúde: PALETTES.acessibilidade,
  Educação: PALETTES.inovacao,
  Finanças: PALETTES.financa,
  Banca: PALETTES.financa,
  Energia: PALETTES.financa,
  Logística: PALETTES.inovacao,
  Retalho: PALETTES.financa,
  Indústria: PALETTES.inovacao,
  Governo: PALETTES.protecao,
  Segurança: PALETTES.protecao,
  Telecomunicações: PALETTES.inovacao,
  Agricultura: PALETTES.acessibilidade,
};

export function projectPalette(sector: string) {
  return SECTOR_PALETTES[sector] ?? PALETTES.inovacao;
}

function shortenLabel(text: string, max: number) {
  const clean = text.trim().replace(/\s+/g, " ");
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

export function generateProjectCover(title: string, sector: string) {
  const palette = projectPalette(sector);
  const label = shortenLabel(title, 52);
  const name = `capa-projeto-${slugify(label).slice(0, 40) || "solvra"}-${assetSuffix(`${label}${sector}`)}.svg`;
  return writeAsset(name, buildCoverSvg({ label, kicker: sector || "Projeto", ...palette, variant: 1 }));
}

function seedProjects(): ProjectRecord[] {
  const stamp = new Date().toISOString();
  const make = (
    slug: string,
    title: string,
    client: string,
    clientType: string,
    sector: string,
    year: string,
    summary: string,
    accent: string,
    tags: string[],
    results: { label: string; value: string }[],
    services: string[],
  ): ProjectRecord => ({
    id: `proj_${slug}`,
    slug,
    title,
    client,
    clientType,
    sector,
    year,
    summary,
    description: summary,
    cover: generateProjectCover(title, sector),
    accent,
    tags,
    results,
    services,
    gallery: [],
    url: "",
    published: true,
    featured: false,
    createdAt: stamp,
    updatedAt: stamp,
  });

  return [
    make(
      "kwanza-logistica",
      "Torre de controlo logística",
      "Kwanza Logística",
      "Empresa",
      "Logística",
      "2025",
      "Visibilidade em tempo real de 240 viaturas, com previsão de atrasos e faturação automática por entrega.",
      PALETTES.inovacao.from,
      ["Logística", "Tempo real", "Faturação"],
      [
        { label: "Viaturas monitorizadas", value: "240" },
        { label: "Atrasos evitados", value: "-31%" },
        { label: "Fecho mensal", value: "3 dias" },
      ],
      ["Descoberta e diagnóstico", "Plataforma de operações", "Integração com faturação"],
    ),
    make(
      "clinica-nzila",
      "Marcações e processo clínico",
      "Clínica Nzila",
      "Empresa",
      "Saúde",
      "2024",
      "Marcações online, triagem e processo clínico digital para quatro unidades, com acessibilidade verificada.",
      PALETTES.acessibilidade.from,
      ["Saúde", "Acessibilidade", "Processo clínico"],
      [
        { label: "Marcações online", value: "78%" },
        { label: "Tempo de espera", value: "-40%" },
        { label: "Unidades ligadas", value: "4" },
      ],
      ["Portal do utente", "Processo clínico", "Auditoria de acessibilidade"],
    ),
    make(
      "atelier-muxima",
      "Loja e marca digital",
      "Atelier Muxima",
      "Pessoa",
      "Retalho",
      "2024",
      "Loja online, catálogo editorial e encomendas integradas para uma marca de autor em Luanda.",
      PALETTES.financa.from,
      ["Retalho", "Comércio eletrónico", "Marca"],
      [
        { label: "Encomendas/mês", value: "+2,1×" },
        { label: "Tempo de carregamento", value: "1,2 s" },
        { label: "Canais ligados", value: "3" },
      ],
      ["Loja online", "Identidade digital", "Pagamentos"],
    ),
  ];
}

function seedDatabase(): Database {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const demo = process.env.SOLVRA_DEMO === "1";
  const apps = demo
    ? seedApps().map(({ asset: _asset, ...app }) => ({ ...app, id: `app_${app.slug}` }))
    : [];

  return {
    admin: {
      email: process.env.ADMIN_EMAIL || "admin@solvra.co.ao",
      passwordHash: "",
      updatedAt: new Date().toISOString(),
    },
    apps,
    projects: demo ? seedProjects() : [],
    news: demo ? seedNews() : [],
    messages: [],
    settings: defaultSettings(),
    gallery: demo ? seedGallery() : [],
    meta: { createdAt: new Date().toISOString() },
  };
}

function migrate(db: Database) {
  let changed = false;
  if (!db.settings) {
    db.settings = defaultSettings();
    changed = true;
  }
  if (!Array.isArray(db.gallery)) {
    db.gallery = [];
    changed = true;
  }
  if (!Array.isArray(db.projects)) {
    db.projects = [];
    changed = true;
  }
  return changed;
}

/**
 * Em ambientes sem disco persistente (Vercel) os ficheiros de demonstração não vêm no deploy;
 * regenera-os no diretório temporário quando um pedido de media não encontra o ficheiro.
 */
export function ensureDemoAssets() {
  if (process.env.SOLVRA_DEMO !== "1" || postgresEnabled()) return;
  try {
    ensureDb();
  } catch {
    // sem escrita disponível: a rota responde 404 como antes
  }
}

function ensureDb(): Database {
  if (!fs.existsSync(DB_PATH)) {
    const db = seedDatabase();
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
    return db;
  }
  const db = JSON.parse(fs.readFileSync(DB_PATH, "utf8")) as Database;
  if (migrate(db)) fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
  return db;
}

async function loadDb(): Promise<Database> {
  if (!postgresEnabled()) return ensureDb();

  const { db, seeded } = await pgRead(seedDatabase, defaultSettings);
  if (seeded && supabaseStorageEnabled()) {
    const published = await publishAssets(db);
    if (published) {
      await pgWrite((draft) => {
        draft.apps = db.apps;
        draft.news = db.news;
        draft.gallery = db.gallery;
        draft.settings = db.settings;
      }, defaultSettings);
    }
  }
  return db;
}

// Uma leitura por pedido: layout, página e rodapé partilham o mesmo instantâneo.
export const readDb = cache(loadDb);

async function refreshPages() {
  try {
    const { revalidatePath } = await import("next/cache");
    revalidatePath("/", "layout");
    // Rotas dinâmicas com ISR precisam de invalidação explícita do segmento.
    revalidatePath("/aplicacoes/[slug]", "page");
    revalidatePath("/noticias/[slug]", "page");
    revalidatePath("/aplicacoes");
    revalidatePath("/noticias");
    revalidatePath("/galeria");
    revalidatePath("/projetos");
    revalidatePath("/projetos/[slug]", "page");
  } catch {
    // fora de um pedido (scripts, build) não há cache para invalidar
  }
}

export async function updateDb<T>(mutator: (db: Database) => T): Promise<T> {
  const result = await writeDb(mutator);
  await refreshPages();
  return result;
}

function writeDb<T>(mutator: (db: Database) => T): Promise<T> {
  if (postgresEnabled()) return pgWrite(mutator, defaultSettings);

  const run = queue.then(() => {
    const db = ensureDb();
    const result = mutator(db);
    const tmp = `${DB_PATH}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
    fs.renameSync(tmp, DB_PATH);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

export async function publicApps(db?: Database) {
  const data = db ?? (await readDb());
  return data.apps
    .filter((app) => app.published)
    .sort((a, b) => Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name, "pt"));
}

export async function publicProjects(db?: Database) {
  const data = db ?? (await readDb());
  return data.projects
    .filter((project) => project.published)
    .sort((a, b) => b.year.localeCompare(a.year) || a.title.localeCompare(b.title, "pt"));
}

export async function findProjectBySlug(slug: string) {
  const db = await readDb();
  return db.projects.find((project) => project.slug === slug && project.published) ?? null;
}

export async function publicNews(db?: Database) {
  const data = db ?? (await readDb());
  return data.news.filter((item) => item.published).sort((a, b) => b.date.localeCompare(a.date));
}

export async function findAppBySlug(slug: string) {
  const db = await readDb();
  return db.apps.find((app) => app.slug === slug && app.published) ?? null;
}

export async function findNewsBySlug(slug: string) {
  const db = await readDb();
  return db.news.find((item) => item.slug === slug && item.published) ?? null;
}

export async function siteSettings(db?: Database) {
  const data = db ?? (await readDb());
  return data.settings ?? defaultSettings();
}

export async function galleryBy(placement: GalleryPlacement, db?: Database) {
  const data = db ?? (await readDb());
  return data.gallery
    .filter((item) => item.published && item.placement === placement)
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, "pt"));
}
