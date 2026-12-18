import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { IconArrowRight, IconCheck, IconDownload } from "@/components/Icons";
import JsonLd from "@/components/JsonLd";
import { findProjectBySlug, publicProjects } from "@/lib/db";
import { breadcrumbJsonLd, projectJsonLd } from "@/lib/seo";

export const revalidate = 300;

export async function generateStaticParams() {
  const projects = await publicProjects();
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const project = await findProjectBySlug(slug);
  if (!project) return { title: "Projeto não encontrado" };
  return {
    title: project.title,
    description: project.summary,
    alternates: { canonical: `/projetos/${project.slug}` },
    openGraph: {
      title: `${project.title} — SOLVRA`,
      description: project.summary,
      images: project.cover ? [{ url: project.cover }] : undefined,
    },
  };
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = await findProjectBySlug(slug);
  if (!project) notFound();

  const paragraphs = project.description
    .split(/\n{2,}/)
    .map((text) => text.trim())
    .filter(Boolean);

  return (
    <>
      <JsonLd data={projectJsonLd(project)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Início", path: "/" },
          { name: "Projetos", path: "/projetos" },
          { name: project.title, path: `/projetos/${project.slug}` },
        ])}
      />
      <section className="project-hero">
        <div className="container project-hero-inner">
          <div>
            <nav className="breadcrumb" aria-label="Caminho">
              <Link href="/projetos">Projetos</Link>
              <span aria-hidden>/</span>
              <span>{project.title}</span>
            </nav>
            <span className="eyebrow">{project.sector} · {project.year}</span>
            <h1>{project.title}</h1>
            <p className="hero-lead">{project.summary}</p>
            <div className="app-card-meta">
              <span className="chip">{project.clientType}</span>
              <span className="chip">{project.client}</span>
              {project.tags.slice(0, 4).map((tag) => (
                <span className="chip" key={tag}>
                  {tag}
                </span>
              ))}
            </div>
            <div className="hero-actions">
              <Link href="/contactos" className="btn btn-primary">
                Quero um projeto assim
              </Link>
              {project.document && (
                <a href={project.document} className="btn btn-outline" download>
                  <IconDownload width={15} height={15} /> {project.documentLabel || "Descarregar documento"}
                </a>
              )}
              {project.url && (
                <a href={project.url} className="btn btn-outline" target="_blank" rel="noreferrer noopener">
                  Visitar o projeto <IconArrowRight width={15} height={15} />
                </a>
              )}
            </div>
          </div>

          <div className="project-hero-media">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={project.cover} alt={`${project.title} — ${project.client}`} />
          </div>
        </div>
      </section>

      {project.results.length > 0 && (
        <section className="project-metrics">
          <div className="container project-metrics-inner">
            {project.results.map((result) => (
              <div className="project-metric" key={`${result.label}-${result.value}`}>
                <strong>{result.value}</strong>
                <span>{result.label}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <div className="container project-body">
          <div className="project-text">
            <span className="eyebrow">O projeto</span>
            <h2>Como resolvemos</h2>
            {paragraphs.map((paragraph) => (
              <p key={paragraph.slice(0, 40)}>{paragraph}</p>
            ))}

            {project.gallery.length > 0 && (
              <div className="project-gallery">
                {project.gallery.map((image) => (
                  <figure key={image.src}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={image.src} alt={image.caption || project.title} loading="lazy" />
                    {image.caption && <figcaption>{image.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            )}
          </div>

          <aside className="project-aside">
            <div className="project-panel">
              <h3>Serviços prestados</h3>
              <ul className="feature-list">
                {project.services.map((service) => (
                  <li key={service}>
                    <IconCheck width={16} height={16} />
                    <span>{service}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="project-panel">
              <h3>Ficha</h3>
              <dl className="project-facts">
                <div>
                  <dt>Cliente</dt>
                  <dd>{project.client}</dd>
                </div>
                <div>
                  <dt>Tipo</dt>
                  <dd>{project.clientType}</dd>
                </div>
                <div>
                  <dt>Setor</dt>
                  <dd>{project.sector}</dd>
                </div>
                <div>
                  <dt>Ano</dt>
                  <dd>{project.year}</dd>
                </div>
              </dl>
            </div>

            <div className="project-panel project-panel-cta">
              <h3>Tem um desafio parecido?</h3>
              <p>Falamos de requisitos, prazo e investimento sem compromisso.</p>
              <Link href="/contactos" className="btn btn-primary btn-block">
                Falar com a equipa
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
