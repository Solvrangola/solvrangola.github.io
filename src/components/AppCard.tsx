import Link from "next/link";
import type { AppRecord } from "@/lib/types";
import { IconDownload } from "./Icons";

export default function AppCard({ app }: { app: AppRecord }) {
  const primaryDownload = app.downloads[0];

  return (
    <article className="app-card">
      <Link href={`/aplicacoes/${app.slug}`} className="app-card-media" tabIndex={-1} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={app.cover} alt="" loading="lazy" />
        <span className="app-badge">{app.category}</span>
      </Link>
      <div className="app-card-body">
        <h3>
          <Link href={`/aplicacoes/${app.slug}`}>{app.name}</Link>
        </h3>
        <p>{app.tagline}</p>
        <div className="app-card-meta">
          <span className="chip">v{app.version}</span>
          {app.platforms.slice(0, 3).map((platform) => (
            <span className="chip" key={platform}>
              {platform}
            </span>
          ))}
        </div>
        <div className="app-card-actions">
          <Link href={`/aplicacoes/${app.slug}`} className="link-arrow">
            Ver aplicação
          </Link>
          {primaryDownload ? (
            <a href={primaryDownload.href} className="btn btn-outline btn-sm" download>
              <IconDownload width={15} height={15} />
              Descarregar
            </a>
          ) : (
            <Link href={`/aplicacoes/${app.slug}#downloads`} className="btn btn-outline btn-sm">
              <IconDownload width={15} height={15} />
              Descarregar
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
