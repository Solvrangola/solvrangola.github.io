import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import AppCard from "@/components/AppCard";
import { publicApps } from "@/lib/db";
import { buildSearchIndex, fold, KIND_LABELS, KIND_ORDER, parseTerms, runSearch } from "@/lib/search";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: { canonical: "/pesquisa" },
  robots: { index: false, follow: true },
  title: "Pesquisa",
  description:
    "Pesquise em todo o site da SOLVRA: aplicações, soluções, projetos, notícias, galeria, downloads e ajuda.",
};

const ATALHOS = [
  { href: "/aplicacoes", label: "Aplicações" },
  { href: "/solucoes", label: "Soluções" },
  { href: "/suporte#faq", label: "Ajuda e suporte" },
  { href: "/projetos", label: "Projetos" },
  { href: "/noticias", label: "Notícias" },
  { href: "/galeria", label: "Galeria" },
  { href: "/contactos", label: "Contactos" },
  { href: "/sorteio/condicoes", label: "Termos do sorteio" },
];

const SUGESTOES = ["segurança", "faturação", "acessibilidade", "download", "formação", "instalação", "sorteio"];

function Highlight({ text, terms }: { text: string; terms: string[] }) {
  if (!terms.length) return <>{text}</>;

  const folded = fold(text);
  const ranges: Array<[number, number]> = [];
  for (const term of terms) {
    let index = folded.indexOf(term);
    while (index >= 0) {
      ranges.push([index, index + term.length]);
      index = folded.indexOf(term, index + term.length);
    }
  }
  if (!ranges.length) return <>{text}</>;

  ranges.sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
    else merged.push([range[0], range[1]]);
  }

  const nodes: ReactNode[] = [];
  let cursor = 0;
  merged.forEach(([start, end], index) => {
    if (start > cursor) nodes.push(text.slice(cursor, start));
    nodes.push(<mark key={index}>{text.slice(start, end)}</mark>);
    cursor = end;
  });
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return <>{nodes}</>;
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = (q ?? "").trim();
  const terms = parseTerms(query);
  const apps = await publicApps();
  const index = query ? await buildSearchIndex() : [];
  let hits = query ? runSearch(index, query) : [];
  let approximate = false;
  if (query && hits.length === 0 && terms.length > 1) {
    hits = runSearch(index, query, { match: "any" });
    approximate = hits.length > 0;
  }
  const groups = KIND_ORDER.map((kind) => ({ kind, items: hits.filter((hit) => hit.kind === kind) })).filter(
    (group) => group.items.length > 0,
  );

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumb" aria-label="Trilha de navegação">
            <Link href="/">Início</Link>
            <span className="sep">/</span>
            <span>Pesquisa</span>
          </nav>
          <h1>Pesquisar no site</h1>
          <p>Aplicações, soluções, projetos, notícias, galeria, downloads e ajuda — tudo num só lugar.</p>
          <form action="/pesquisa" role="search" className="search-form">
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Aplicações, projetos, ajuda, documentos…"
              aria-label="Termo de pesquisa"
              className="search-input"
            />
            <button type="submit" className="btn btn-light">
              Pesquisar
            </button>
          </form>
          <div className="search-chips">
            {SUGESTOES.map((suggestion) => (
              <Link key={suggestion} href={`/pesquisa?q=${encodeURIComponent(suggestion)}`} className="chip search-chip">
                {suggestion}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {query && (
            <p className="search-summary">
              <strong>{hits.length}</strong> resultado{hits.length === 1 ? "" : "s"} para <strong>“{query}”</strong>
              {approximate && " — nenhum item continha todos os termos, por isso mostramos os que contêm alguns."}
            </p>
          )}

          {groups.map((group) => (
            <div className="search-group" key={group.kind}>
              <h2 className="search-group-title">
                {KIND_LABELS[group.kind]} <span>{group.items.length}</span>
              </h2>
              <ul className="search-list">
                {group.items.map((hit) => (
                  <li className="search-hit" key={hit.id}>
                    <Link href={hit.href} className="search-hit-title">
                      <Highlight text={hit.title} terms={terms} />
                    </Link>
                    {hit.meta && <span className="search-hit-meta">{hit.meta}</span>}
                    {hit.snippet && (
                      <p className="search-hit-snippet">
                        <Highlight text={hit.snippet} terms={terms} />
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {!query && (
            <>
              <div className="section-head">
                <div>
                  <span className="eyebrow">Comece por aqui</span>
                  <h2>Aplicações SOLVRA</h2>
                  <p>
                    O catálogo é o ponto de partida da pesquisa. Escreva um termo acima para procurar em todo o
                    site.
                  </p>
                </div>
                <Link href="/aplicacoes" className="btn btn-primary">
                  Ver catálogo completo
                </Link>
              </div>
              <div className="app-grid">
                {apps.map((app) => (
                  <AppCard key={app.id} app={app} />
                ))}
              </div>
            </>
          )}

          {query && hits.length === 0 && (
            <div className="empty-state" style={{ marginBottom: 44 }}>
              <p>
                Sem resultados para <strong>“{query}”</strong>. Tente um termo mais curto ou explore as aplicações.
              </p>
            </div>
          )}

          {query && apps.length > 0 && (
            <>
              <h2 className="search-group-title">
                Aplicações <span>{apps.length}</span>
              </h2>
              <div className="app-grid">
                {apps.map((app) => (
                  <AppCard key={app.id} app={app} />
                ))}
              </div>
            </>
          )}

          <div className="search-links">
            <span className="eyebrow">Atalhos</span>
            <div className="search-chips">
              {ATALHOS.map((item) => (
                <Link key={item.href} href={item.href} className="chip search-chip">
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
