import type { Metadata } from "next";
import Link from "next/link";
import ProjectCard from "@/components/ProjectCard";
import JsonLd from "@/components/JsonLd";
import { IconArrowRight } from "@/components/Icons";
import { publicProjects } from "@/lib/db";
import { itemListJsonLd } from "@/lib/seo";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Projetos concluídos",
  description:
    "Projetos de software e serviços concluídos pela SOLVRA para pessoas, empresas e instituições parceiras.",
  alternates: { canonical: "/projetos" },
};

type Search = { tipo?: string; setor?: string };

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { tipo, setor } = await searchParams;
  const projects = await publicProjects();

  const types = [...new Set(projects.map((project) => project.clientType))].sort((a, b) => a.localeCompare(b, "pt"));
  const sectors = [...new Set(projects.map((project) => project.sector))].sort((a, b) => a.localeCompare(b, "pt"));

  const filtered = projects.filter(
    (project) => (!tipo || project.clientType === tipo) && (!setor || project.sector === setor),
  );

  const buildHref = (next: Search) => {
    const params = new URLSearchParams();
    if (next.tipo) params.set("tipo", next.tipo);
    if (next.setor) params.set("setor", next.setor);
    const query = params.toString();
    return query ? `/projetos?${query}` : "/projetos";
  };

  return (
    <>
      <JsonLd
        data={itemListJsonLd(
          "Projetos concluídos pela SOLVRA",
          "/projetos",
          filtered.map((project) => ({
            name: project.title,
            path: `/projetos/${project.slug}`,
            description: project.summary,
          })),
        )}
      />
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Projetos</span>
          <h1>Casos de estudo dos nossos projetos</h1>
          <p>
            Plataformas, lojas, portais e sistemas que desenvolvemos. Cada caso é publicado com
            autorização do cliente e tem página própria, com o problema, a solução e os resultados.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {(types.length > 1 || sectors.length > 1) && (
            <div className="filter-row" role="navigation" aria-label="Filtrar projetos">
              <div className="filter-group">
                <span className="filter-label">Cliente</span>
                <Link href={buildHref({ setor })} className={!tipo ? "chip chip-active" : "chip"}>
                  Todos
                </Link>
                {types.map((type) => (
                  <Link
                    key={type}
                    href={buildHref({ tipo: type, setor })}
                    className={tipo === type ? "chip chip-active" : "chip"}
                  >
                    {type}
                  </Link>
                ))}
              </div>

              <div className="filter-group">
                <span className="filter-label">Setor</span>
                <Link href={buildHref({ tipo })} className={!setor ? "chip chip-active" : "chip"}>
                  Todos
                </Link>
                {sectors.map((sector) => (
                  <Link
                    key={sector}
                    href={buildHref({ tipo, setor: sector })}
                    className={setor === sector ? "chip chip-active" : "chip"}
                  >
                    {sector}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {filtered.length ? (
            <div className="app-grid">
              {filtered.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>
                Os casos de estudo são publicados à medida que os clientes autorizam a divulgação.
                Enquanto isso, podemos mostrar-lhe referências em conversa.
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
        <div className="container game-cta">
          <div>
            <h2>O próximo projeto pode ser o seu</h2>
            <p>
              Trabalhamos com pessoas, empresas e instituições. Conte-nos o problema e voltamos com
              uma proposta técnica em poucos dias.
            </p>
          </div>
          <div className="hero-actions">
            <Link href="/contactos" className="btn btn-primary">
              Falar com a SOLVRA
            </Link>
            <Link href="/parcerias" className="btn btn-outline">
              Quero ser parceiro <IconArrowRight width={15} height={15} />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
