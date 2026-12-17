import type { Metadata } from "next";
import Link from "next/link";
import CommentsSection from "@/components/CommentsSection";
import { notFound } from "next/navigation";
import Blocks, { DownloadList, VideoEmbed } from "@/components/Blocks";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd, softwareAppJsonLd } from "@/lib/seo";
import { IconDownload, IconMail } from "@/components/Icons";
import { findAppBySlug, publicApps } from "@/lib/db";
import { formatDate } from "@/lib/format";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const app = await findAppBySlug(slug);
  if (!app) return { title: "Aplicação não encontrada" };
  return {
    title: `${app.name} — ${app.category}`,
    description: app.summary,
    alternates: { canonical: `/aplicacoes/${app.slug}` },
    keywords: [app.name, app.category, ...app.tags],
    openGraph: {
      type: "website",
      title: `${app.name} — ${app.tagline}`,
      description: app.summary,
      url: `/aplicacoes/${app.slug}`,
      images: [{ url: app.cover, alt: `${app.name} — ${app.tagline}` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${app.name} — SOLVRA`,
      description: app.summary,
      images: [app.cover],
    },
  };
}

export async function generateStaticParams() {
  const apps = await publicApps();
  return apps.map((app) => ({ slug: app.slug }));
}

export default async function AppDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const app = await findAppBySlug(slug);
  if (!app) notFound();

  const hasGalleryBlock = app.blocks.some((block) => block.type === "gallery");
  const hasVideoBlock = app.blocks.some((block) => block.type === "video");
  const primaryDownload = app.downloads[0];

  return (
    <>
      <JsonLd data={softwareAppJsonLd(app)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Início", path: "/" },
          { name: "Aplicações", path: "/aplicacoes" },
          { name: app.name, path: `/aplicacoes/${app.slug}` },
        ])}
      />
      <section className="app-hero">
        <div className="container">
          <div>
            <nav className="breadcrumb" aria-label="Trilha de navegação">
              <Link href="/">Início</Link>
              <span className="sep">/</span>
              <Link href="/aplicacoes">Aplicações</Link>
              <span className="sep">/</span>
              <span>{app.name}</span>
            </nav>
            <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="app-hero-icon" src={app.icon} alt="" width={66} height={66} />
              <span className="chip" style={{ background: "rgba(255,255,255,.12)", borderColor: "rgba(255,255,255,.25)", color: "#fff" }}>
                {app.category}
              </span>
            </div>
            <h1>{app.name}</h1>
            <p className="tagline">{app.tagline}</p>
            <div className="app-hero-actions">
              {primaryDownload && (
                <a href={primaryDownload.href} className="btn btn-light" download>
                  <IconDownload width={16} height={16} />
                  Descarregar
                </a>
              )}
              <Link href="/contactos" className="btn btn-outline-light">
                Pedir demonstração
              </Link>
            </div>
            <div className="app-hero-meta">
              <div>
                <strong>v{app.version}</strong>
                Versão atual
              </div>
              <div>
                <strong>{app.platforms.join(" · ") || "Web"}</strong>
                Plataformas
              </div>
              <div>
                <strong>{formatDate(app.updatedAt)}</strong>
                Última atualização
              </div>
            </div>
          </div>
          <div className="app-hero-shot">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={app.cover} alt={`${app.name} em utilização`} />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="app-layout">
            <div className="app-main">
              <section>
                <h2>Sobre a aplicação</h2>
                <div className="prose">
                  {app.description.split(/\n{2,}/).map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
                {app.tags.length > 0 && (
                  <div className="tag-list">
                    {app.tags.map((tag) => (
                      <span className="chip" key={tag}>
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </section>

              <Blocks blocks={app.blocks} />

              {app.gallery.length > 0 && !hasGalleryBlock && (
                <section>
                  <h2>Imagens</h2>
                  <div className="gallery">
                    {app.gallery.map((image, index) => (
                      <figure key={`${image.src}-${index}`}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={image.src} alt={image.caption || app.name} loading="lazy" />
                        {image.caption && <figcaption>{image.caption}</figcaption>}
                      </figure>
                    ))}
                  </div>
                </section>
              )}

              {app.videoUrl && !hasVideoBlock && (
                <section>
                  <h2>Documentário</h2>
                  <VideoEmbed url={app.videoUrl} title={`Documentário ${app.name}`} poster={app.cover} />
                </section>
              )}

              <section id="downloads">
                <h2>Downloads</h2>
                {app.downloads.length ? (
                  <>
                    <p style={{ color: "#4b5565", marginBottom: 18 }}>
                      Ficheiros oficiais publicados pela SOLVRA. Para pacotes de instalação
                      adicionais, contacte o suporte.
                    </p>
                    <DownloadList items={app.downloads} />
                  </>
                ) : (
                  <p style={{ color: "#4b5565" }}>
                    Ainda não existem ficheiros publicados para esta aplicação.{" "}
                    <Link href="/contactos">Contacte-nos</Link> para receber o pacote de instalação.
                  </p>
                )}
              </section>
            </div>

            <aside>
              <div className="side-card">
                <h2>Downloads</h2>
                <p className="side-sub">Versão {app.version} · {app.platforms.join(", ") || "Web"}</p>
                {app.downloads.length ? <DownloadList items={app.downloads} /> : <p className="form-note">Sem ficheiros publicados.</p>}
                <div className="side-meta">
                  <div>
                    <span>Categoria</span>
                    <strong>{app.category}</strong>
                  </div>
                  <div>
                    <span>Versão</span>
                    <strong>{app.version}</strong>
                  </div>
                  <div>
                    <span>Atualizado</span>
                    <strong>{formatDate(app.updatedAt)}</strong>
                  </div>
                </div>
                <Link href="/contactos" className="btn btn-outline btn-block" style={{ marginTop: 20 }}>
                  <IconMail width={16} height={16} />
                  Falar com o suporte
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <CommentsSection path={`/aplicacoes/${app.slug}`} title={app.name} />
    </>
  );
}
