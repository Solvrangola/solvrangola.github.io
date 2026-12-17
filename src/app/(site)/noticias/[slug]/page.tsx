import type { Metadata } from "next";
import { clampTitle } from "@/lib/seo";
import Link from "next/link";
import CommentsSection from "@/components/CommentsSection";
import { notFound } from "next/navigation";
import JsonLd from "@/components/JsonLd";
import { findNewsBySlug, publicNews } from "@/lib/db";
import { breadcrumbJsonLd, newsArticleJsonLd } from "@/lib/seo";
import { formatDate } from "@/lib/format";

const LINK = /\[([^\]]+)\]\(([^)]+)\)/g;

function inline(text: string) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(LINK)) {
    const at = match.index ?? 0;
    if (at > last) parts.push(text.slice(last, at));
    parts.push(
      <Link key={at} href={match[2]}>
        {match[1]}
      </Link>,
    );
    last = at + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts.length ? parts : text;
}

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const item = await findNewsBySlug(slug);
  if (!item) return { title: "Notícia não encontrada" };
  return {
    title: { absolute: clampTitle(item.title) },
    description: item.excerpt,
    alternates: { canonical: `/noticias/${item.slug}` },
    openGraph: {
      type: "article",
      title: item.title,
      description: item.excerpt,
      url: `/noticias/${item.slug}`,
      publishedTime: item.date,
      modifiedTime: item.updatedAt,
      authors: [item.author],
      section: item.category,
      images: [{ url: item.image, alt: item.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: item.title,
      description: item.excerpt,
      images: [item.image],
    },
  };
}

export async function generateStaticParams() {
  const items = await publicNews();
  return items.map((item) => ({ slug: item.slug }));
}

export default async function NewsDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = await findNewsBySlug(slug);
  if (!item) notFound();

  const related = (await publicNews())
    .filter((news) => news.slug !== item.slug)
    .slice(0, 3);

  return (
    <>
      <JsonLd data={newsArticleJsonLd(item)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Início", path: "/" },
          { name: "Notícias", path: "/noticias" },
          { name: item.title, path: `/noticias/${item.slug}` },
        ])}
      />
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumb" aria-label="Trilha de navegação">
            <Link href="/">Início</Link>
            <span className="sep">/</span>
            <Link href="/noticias">Notícias</Link>
            <span className="sep">/</span>
            <span>{item.category}</span>
          </nav>
          <h1 style={{ maxWidth: "26ch" }}>{item.title}</h1>
          <p>{item.excerpt}</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <article className="article-body">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="article-cover" src={item.image} alt="" />
            <div className="article-meta">
              <span>{formatDate(item.date)}</span>
              <span>{item.category}</span>
              <span>{item.author}</span>
            </div>
            {item.body.split(/\n{2,}/).map((block, index) => {
              const text = block.trim();
              if (text.startsWith("### ")) return <h3 key={index}>{text.slice(4)}</h3>;
              if (text.startsWith("## ")) return <h2 key={index}>{text.slice(3)}</h2>;
              if (text.startsWith("- ")) {
                return (
                  <ul key={index}>
                    {text.split(/\n/).map((li, i) => (
                      <li key={i}>{inline(li.replace(/^-\s*/, ""))}</li>
                    ))}
                  </ul>
                );
              }
              return <p key={index}>{inline(text)}</p>;
            })}
            <p style={{ marginTop: 36 }}>
              <Link href="/noticias" className="link-arrow">
                Voltar às notícias
              </Link>
            </p>
          </article>
        </div>
      </section>

      {related.length > 0 && (
        <section className="section section-alt">
          <div className="container">
            <div className="section-head">
              <h2>Mais notícias</h2>
            </div>
            <div className="news-grid">
              {related.map((news) => (
                <article className="news-card" key={news.id}>
                  <Link href={`/noticias/${news.slug}`} tabIndex={-1} aria-hidden="true">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={news.image} alt="" loading="lazy" />
                  </Link>
                  <div className="news-card-body">
                    <span className="news-date">{formatDate(news.date)}</span>
                    <h3>
                      <Link href={`/noticias/${news.slug}`}>{news.title}</Link>
                    </h3>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <CommentsSection path={`/noticias/${item.slug}`} title={item.title} />
    </>
  );
}
