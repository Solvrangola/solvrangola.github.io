import type { Metadata } from "next";
import Link from "next/link";
import NewsCard from "@/components/NewsCard";
import JsonLd from "@/components/JsonLd";
import { publicNews } from "@/lib/db";
import { itemListJsonLd } from "@/lib/seo";

export const revalidate = 300;

export const metadata: Metadata = {
  alternates: { canonical: "/noticias" },
  title: "Notícias",
  description: "Notícias da SOLVRA — lançamentos de produtos, projetos entregues, cibersegurança e transformação digital em Angola.",
};

export default async function NewsIndexPage() {
  const news = await publicNews();

  return (
    <>
      <JsonLd
        data={itemListJsonLd(
          "Notícias SOLVRA",
          "/noticias",
          news.map((item) => ({
            name: item.title,
            path: `/noticias/${item.slug}`,
            description: item.excerpt,
          })),
        )}
      />
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumb" aria-label="Trilha de navegação">
            <Link href="/">Início</Link>
            <span className="sep">/</span>
            <span>Notícias</span>
          </nav>
          <h1>Notícias e novidades</h1>
          <p>Produtos, projetos e marcos da SOLVRA.</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {news.length ? (
            <div className="news-grid">
              {news.map((item) => (
                <NewsCard key={item.id} item={item} />
              ))}
            </div>
          ) : (
            <p className="empty-state">Ainda não existem notícias publicadas.</p>
          )}
        </div>
      </section>
    </>
  );
}
