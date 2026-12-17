import Link from "next/link";
import type { ProjectRecord } from "@/lib/types";

export default function ProjectCard({ project }: { project: ProjectRecord }) {
  return (
    <article className="app-card">
      <Link href={`/projetos/${project.slug}`} className="app-card-media" tabIndex={-1} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={project.cover} alt="" loading="lazy" />
        <span className="app-badge">{project.clientType}</span>
      </Link>
      <div className="app-card-body">
        <h3>
          <Link href={`/projetos/${project.slug}`}>{project.title}</Link>
        </h3>
        <p>{project.summary}</p>
        <div className="app-card-meta">
          <span className="chip">{project.sector}</span>
          <span className="chip">{project.year}</span>
          <span className="chip">{project.client}</span>
        </div>
        <div className="app-card-actions">
          <Link href={`/projetos/${project.slug}`} className="link-arrow">
            Ver projeto
          </Link>
        </div>
      </div>
    </article>
  );
}
