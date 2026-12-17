import { publicApps, publicNews, publicProjects, readDb, siteSettings } from "./db";
import { SOLUCOES } from "./solucoes";
import { SORTEIO_TERMOS } from "./sorteio-termos";
import { SUPORTE_FAQ } from "./suporte-faq";
import type { Block } from "./types";

export type SearchKind = "app" | "solucao" | "projeto" | "noticia" | "ajuda" | "galeria" | "download" | "pagina";

export type SearchDoc = {
  id: string;
  kind: SearchKind;
  title: string;
  description: string;
  href: string;
  body: string;
  meta?: string;
};

export type SearchHit = SearchDoc & { score: number; snippet: string };

export const KIND_LABELS: Record<SearchKind, string> = {
  app: "Aplicações",
  solucao: "Soluções",
  projeto: "Projetos",
  noticia: "Notícias",
  ajuda: "Ajuda e suporte",
  galeria: "Galeria",
  download: "Downloads",
  pagina: "Páginas",
};

export const KIND_ORDER: SearchKind[] = [
  "app",
  "solucao",
  "projeto",
  "noticia",
  "ajuda",
  "galeria",
  "download",
  "pagina",
];

const ACCENTS: Record<string, string> = {
  á: "a", à: "a", â: "a", ã: "a", ä: "a", å: "a",
  é: "e", è: "e", ê: "e", ë: "e",
  í: "i", ì: "i", î: "i", ï: "i",
  ó: "o", ò: "o", ô: "o", õ: "o", ö: "o",
  ú: "u", ù: "u", û: "u", ü: "u",
  ç: "c", ñ: "n", ý: "y", ÿ: "y",
};

/** Minúsculas e sem acentos, mantendo o comprimento para o realce alinhar com o texto original. */
export function fold(value: string) {
  const lower = value.toLowerCase();
  let out = "";
  for (let i = 0; i < lower.length; i += 1) out += ACCENTS[lower[i]] ?? lower[i];
  return out;
}

export function parseTerms(query: string) {
  return fold(query)
    .split(/[^a-z0-9]+/)
    .filter((term) => term.length >= 2);
}

function blockText(blocks: Block[]) {
  const parts: string[] = [];
  for (const block of blocks) {
    if (block.title) parts.push(block.title);
    if (block.type === "text") parts.push(block.body);
    else if (block.type === "features") block.items.forEach((item) => parts.push(item.title, item.text));
    else if (block.type === "gallery") block.images.forEach((image) => image.caption && parts.push(image.caption));
    else if (block.type === "image") block.caption && parts.push(block.caption);
    else if (block.type === "video") block.caption && parts.push(block.caption);
    else if (block.type === "downloads")
      block.items.forEach((item) => parts.push(item.label, item.meta ?? ""));
  }
  return parts.join(" ");
}

export async function buildSearchIndex(): Promise<SearchDoc[]> {
  const db = await readDb();
  const [apps, projects, news, settings] = await Promise.all([
    publicApps(db),
    publicProjects(db),
    publicNews(db),
    siteSettings(db),
  ]);

  const docs: SearchDoc[] = [];
  const add = (doc: SearchDoc) => docs.push(doc);

  const pages: Omit<SearchDoc, "body">[] = [
    {
      id: "pagina-inicio",
      kind: "pagina",
      title: "Início",
      href: "/",
      description: "Página inicial: aplicações, soluções e projetos em destaque.",
      meta: "SOLVRA",
    },
    {
      id: "pagina-empresa",
      kind: "pagina",
      title: "Empresa",
      href: "/empresa",
      description: "Quem somos, missão, valores e forma de trabalhar da SOLVRA.",
      meta: "Institucional",
    },
    {
      id: "pagina-solucoes",
      kind: "pagina",
      title: "Soluções",
      href: "/solucoes",
      description: "Inovação, proteção, finanças e acessibilidade — as quatro áreas de atuação.",
      meta: "Serviços",
    },
    {
      id: "pagina-projetos",
      kind: "pagina",
      title: "Projetos",
      href: "/projetos",
      description: "Casos reais entregues a organizações em Angola.",
      meta: "Portefólio",
    },
    {
      id: "pagina-noticias",
      kind: "pagina",
      title: "Notícias",
      href: "/noticias",
      description: "Comunicados, lançamentos e novidades da SOLVRA.",
      meta: "Editorial",
    },
    {
      id: "pagina-galeria",
      kind: "pagina",
      title: "Galeria",
      href: "/galeria",
      description: "Imagens de produto, escritório, eventos e bastidores.",
      meta: "Media",
    },
    {
      id: "pagina-aplicacoes",
      kind: "pagina",
      title: "Aplicações",
      href: "/aplicacoes",
      description: "Catálogo completo de aplicações SOLVRA, com fichas e downloads.",
      meta: "Produto",
    },
    {
      id: "pagina-suporte",
      kind: "pagina",
      title: "Suporte e Serviços",
      href: "/suporte",
      description: "Documentação, notas de versão, formação e contactos de assistência.",
      meta: "Ajuda",
    },
    {
      id: "pagina-parcerias",
      kind: "pagina",
      title: "Parcerias",
      href: "/parcerias",
      description: "Programa de parceiros: revenda, implementação e integração.",
      meta: "Negócio",
    },
    {
      id: "pagina-sorteio",
      kind: "pagina",
      title: "Sorteio SOLVRA",
      href: "/sorteio",
      description: "Roleta gratuita, uma volta por dia, com prémios e códigos de participação.",
      meta: "Campanha",
    },
    {
      id: "pagina-termos",
      kind: "pagina",
      title: "Termos e condições do sorteio",
      href: "/sorteio/condicoes",
      description: "Regulamento completo do sorteio, com descarregamento em PDF.",
      meta: "Legal",
    },
    {
      id: "pagina-entretenimento",
      kind: "pagina",
      title: "Entretenimento",
      href: "/entretenimento",
      description: "Os jogos da SOLVRA: A Lei da Vida e a Roleta SOLVRA.",
      meta: "Jogos",
    },
    {
      id: "pagina-jogo",
      kind: "pagina",
      title: "A Lei da Vida",
      href: "/a-lei-da-vida",
      description: "Jogo narrativo da SOLVRA: nasce noutra vida e descobre quem fica.",
      meta: "Jogo",
    },
  ];

  const pageBodies: Record<string, string> = {
    "pagina-inicio": "home início solvra tecnologia aplicada demonstração parceiro",
    "pagina-empresa": "sobre nós história missão visão valores equipa empresa luanda angola quem somos",
    "pagina-solucoes": "soluções serviços inovação proteção finanças acessibilidade engenharia diagnóstico",
    "pagina-projetos": "projetos portefólio casos clientes setores resultados",
    "pagina-noticias": "notícias blog comunicados imprensa artigos",
    "pagina-galeria": "galeria fotos imagens escritório eventos bastidores",
    "pagina-aplicacoes": "aplicações apps aplicativos software catálogo download instalar plataformas",
    "pagina-suporte": "suporte ajuda documentação notas de versão formação assistência técnica manual guia",
    "pagina-parcerias": "parcerias parceiros revenda programa integração adesão",
    "pagina-sorteio": "sorteio roleta prémio prémios grátis participação código giro",
    "pagina-termos": SORTEIO_TERMOS.sections.map((section) => `${section.heading} ${section.body}`).join(" "),
    "pagina-entretenimento": "entretenimento jogos jogar diversão roleta sorteio experiências",
    "pagina-jogo": "jogo jogar narrativo história entretenimento a lei da vida",
  };

  for (const page of pages) add({ ...page, body: pageBodies[page.id] ?? "" });

  add({
    id: "pagina-contactos",
    kind: "pagina",
    title: "Contactos",
    href: "/contactos",
    description: "Telefone, email, endereço e horário de atendimento.",
    meta: "Contactos",
    body: [
      "contactos falar com a equipa telefone telemóvel email endereço horário atendimento",
      settings.email,
      settings.salesEmail,
      settings.supportEmail,
      settings.phone,
      settings.address,
      settings.city,
      settings.country,
      settings.hours,
      settings.legalName,
      settings.nif,
    ].join(" "),
  });

  for (const solution of SOLUCOES) {
    add({
      id: `solucao-${solution.id}`,
      kind: "solucao",
      title: solution.name,
      href: `/solucoes#${solution.id}`,
      description: solution.lead,
      meta: "Solução",
      body: [solution.body, ...solution.bullets].join(" "),
    });
  }

  for (const item of SUPORTE_FAQ) {
    add({
      id: `ajuda-${fold(item.q).replace(/[^a-z0-9]+/g, "-").slice(0, 48)}`,
      kind: "ajuda",
      title: item.q,
      href: "/suporte#faq",
      description: item.a,
      meta: "Perguntas frequentes",
      body: "ajuda suporte pergunta frequente faq " + item.q,
    });
  }

  const helpSections = [
    { title: "Documentação das aplicações", href: "/suporte#documentacao", text: "fichas técnicas guias de instalação manuais notas" },
    { title: "Notas de versão", href: "/suporte#versoes", text: "atualizações versões correções segurança changelog" },
    { title: "Formação de equipas", href: "/suporte#formacao", text: "formação capacitação sessões treino utilizadores" },
  ];
  for (const section of helpSections) {
    add({
      id: `ajuda-${fold(section.title).replace(/[^a-z0-9]+/g, "-")}`,
      kind: "ajuda",
      title: section.title,
      href: section.href,
      description: "Recursos de suporte SOLVRA.",
      meta: "Suporte",
      body: section.text,
    });
  }

  for (const partner of settings.partners) {
    add({
      id: `parceiro-${partner.id}`,
      kind: "pagina",
      title: partner.name,
      href: "/parcerias",
      description: partner.description,
      meta: "Parceiro",
      body: "parceiro parceria " + partner.name,
    });
  }

  for (const app of apps) {
    add({
      id: `app-${app.id}`,
      kind: "app",
      title: app.name,
      href: `/aplicacoes/${app.slug}`,
      description: app.tagline || app.summary,
      meta: app.category,
      body: [
        app.summary,
        app.description,
        app.category,
        app.version,
        app.platforms.join(" "),
        app.tags.join(" "),
        app.downloads.map((item) => `${item.label} ${item.meta ?? ""}`).join(" "),
        blockText(app.blocks),
      ].join(" "),
    });

    for (const download of app.downloads) {
      add({
        id: `download-${app.id}-${download.id}`,
        kind: "download",
        title: download.label,
        href: download.href,
        description: [download.meta, download.size].filter(Boolean).join(" · ") || `Ficheiro de ${app.name}`,
        meta: app.name,
        body: `download ficheiro descarregar ${app.name} ${download.label} ${download.meta ?? ""}`,
      });
    }
  }

  for (const project of projects) {
    add({
      id: `projeto-${project.id}`,
      kind: "projeto",
      title: project.title,
      href: `/projetos/${project.slug}`,
      description: project.summary,
      meta: [project.sector, project.year].filter(Boolean).join(" · "),
      body: [
        project.description,
        project.client,
        project.clientType,
        project.sector,
        project.year,
        project.tags.join(" "),
        project.services.join(" "),
        project.results.map((result) => `${result.label} ${result.value}`).join(" "),
      ].join(" "),
    });
  }

  for (const item of news) {
    add({
      id: `noticia-${item.id}`,
      kind: "noticia",
      title: item.title,
      href: `/noticias/${item.slug}`,
      description: item.excerpt,
      meta: item.category,
      body: [item.body, item.author].filter(Boolean).join(" "),
    });
  }

  for (const item of db.gallery.filter((entry) => entry.published)) {
    add({
      id: `galeria-${item.id}`,
      kind: "galeria",
      title: item.title,
      href: "/galeria",
      description: item.caption,
      meta: "Imagem",
      body: `galeria imagem foto ${item.placement}`,
    });
  }

  return docs;
}

function snippetFor(doc: SearchDoc, terms: string[], size = 170) {
  const source = (doc.description || doc.body || "").replace(/\s+/g, " ").trim();
  if (!source) return "";
  const folded = fold(source);
  let position = -1;
  for (const term of terms) {
    const index = folded.indexOf(term);
    if (index >= 0 && (position < 0 || index < position)) position = index;
  }
  if (position < 0) return source.length > size ? `${source.slice(0, size).trimEnd()}…` : source;
  const start = Math.max(0, position - 55);
  const end = Math.min(source.length, start + size);
  return `${start > 0 ? "…" : ""}${source.slice(start, end).trim()}${end < source.length ? "…" : ""}`;
}

export function runSearch(
  docs: SearchDoc[],
  query: string,
  { limit = 60, match = "all" }: { limit?: number; match?: "all" | "any" } = {},
): SearchHit[] {
  const terms = parseTerms(query);
  if (terms.length === 0) return [];

  const hits: SearchHit[] = [];
  for (const doc of docs) {
    const title = fold(doc.title);
    const meta = fold(doc.meta ?? "");
    const description = fold(doc.description);
    const body = fold(doc.body);
    const href = fold(doc.href);

    let score = 0;
    let matched = 0;
    for (const term of terms) {
      let best = 0;
      if (title.includes(term)) best = title === term ? 170 : title.startsWith(term) ? 140 : 110;
      else if (meta.includes(term)) best = 48;
      else if (description.includes(term)) best = 34;
      else if (body.includes(term)) best = 16;
      else if (href.includes(term)) best = 8;
      if (best === 0) {
        if (match === "all") {
          matched = 0;
          break;
        }
        continue;
      }
      matched += 1;
      score += best;
    }
    if (matched === 0) continue;

    hits.push({ ...doc, score, snippet: snippetFor(doc, terms) });
  }

  hits.sort(
    (a, b) =>
      b.score - a.score ||
      KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) ||
      a.title.localeCompare(b.title, "pt"),
  );
  return hits.slice(0, limit);
}
