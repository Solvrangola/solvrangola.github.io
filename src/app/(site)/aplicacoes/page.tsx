import type { Metadata } from "next";
import Link from "next/link";
import AppCard from "@/components/AppCard";
import JsonLd from "@/components/JsonLd";
import { publicApps } from "@/lib/db";
import { itemListJsonLd } from "@/lib/seo";
import { PILLARS } from "@/components/Icons";

export const revalidate = 300;

export const metadata: Metadata = {
  alternates: { canonical: "/aplicacoes" },
  title: "Aplicações",
  description:
    "Catálogo de aplicações SOLVRA para inovação, proteção, finanças e acessibilidade. Descarregue fichas técnicas, notas de versão e documentação.",
};

export default async function AppsPage({
  searchParams,
}: {
  searchParams: Promise<{ categoria?: string }>;
}) {
  const { categoria } = await searchParams;
  const apps = await publicApps();
  const categories = ["Inovação", "Proteção", "Finança", "Acessibilidade"];
  const current = categoria && categories.includes(categoria) ? categoria : null;
  const list = current ? apps.filter((app) => app.category === current) : apps;

  return (
    <>
      <JsonLd
        data={itemListJsonLd(
          "Aplicações SOLVRA",
          "/aplicacoes",
          list.map((app) => ({
            name: app.name,
            path: `/aplicacoes/${app.slug}`,
            description: app.summary,
          })),
        )}
      />
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumb" aria-label="Trilha de navegação">
            <Link href="/">Início</Link>
            <span className="sep">/</span>
            <span>Aplicações</span>
          </nav>
          <h1>Aplicações SOLVRA</h1>
          <p>
            Software desenvolvido para operações reais. Cada aplicação tem página própria, com
            imagens, documentação e ficheiros disponíveis para descarregar.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="filter-bar" role="navigation" aria-label="Filtrar por área">
            <Link href="/aplicacoes" aria-current={!current ? "true" : undefined}>
              Todas
            </Link>
            {categories.map((category) => (
              <Link
                key={category}
                href={`/aplicacoes?categoria=${encodeURIComponent(category)}`}
                aria-current={current === category ? "true" : undefined}
              >
                {category}
              </Link>
            ))}
          </div>

          {list.length ? (
            <div className="app-grid">
              {list.map((app) => (
                <AppCard key={app.id} app={app} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>
                O catálogo de aplicações está em preparação. Entretanto, podemos desenvolver a
                solução de que a sua operação precisa.
              </p>
              <p>
                <Link href="/contactos" className="link-arrow">
                  Falar com a equipa
                </Link>
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Precisa de algo específico?</span>
              <h2>Desenvolvemos à medida</h2>
              <p>
                Para além do catálogo, a SOLVRA desenvolve aplicações por encomenda e integra
                sistemas existentes. Fale connosco sobre o seu cenário.
              </p>
            </div>
            <Link href="/contactos" className="btn btn-primary">
              Pedir proposta
            </Link>
          </div>
          <div className="pillar-grid">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div className="pillar" key={pillar.name}>
                  <Icon className="pillar-icon" width={54} height={54} strokeWidth={1.2} style={{ color: pillar.color }} />
                  <h3>{pillar.name}</h3>
                  <p>{pillar.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
