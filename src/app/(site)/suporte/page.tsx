import type { Metadata } from "next";
import Link from "next/link";
import { IconDownload, IconFile, IconMail, IconPlay } from "@/components/Icons";
import { publicApps } from "@/lib/db";
import JsonLd from "@/components/JsonLd";
import { SUPORTE_FAQ } from "@/lib/suporte-faq";
import { faqJsonLd } from "@/lib/seo";

export const revalidate = 300;

export const metadata: Metadata = {
  alternates: { canonical: "/suporte" },
  title: "Suporte e Serviços",
  description:
    "Documentação, downloads, notas de versão e formação para as aplicações SOLVRA. Suporte técnico em Luanda, Angola.",
};

export default async function SupportPage() {
  const apps = await publicApps();
  const docs = apps.flatMap((app) =>
    app.downloads.filter((item) => (item.meta || "").toLowerCase().includes("document")).map((item) => ({ app, item })),
  );
  const releases = apps.flatMap((app) =>
    app.downloads.filter((item) => (item.meta || "").toLowerCase().includes("vers")).map((item) => ({ app, item })),
  );

  return (
    <>
      <JsonLd data={faqJsonLd(SUPORTE_FAQ)} />
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumb" aria-label="Trilha de navegação">
            <Link href="/">Início</Link>
            <span className="sep">/</span>
            <span>Suporte e Serviços</span>
          </nav>
          <h1>Suporte, documentação e formação</h1>
          <p>
            Tudo o que a sua equipa precisa para instalar, operar e evoluir com as aplicações
            SOLVRA.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="card-grid">
            <div className="panel">
              <div className="panel-head">
                <IconFile width={30} height={30} style={{ color: "#0c57b8", marginBottom: 12 }} />
                <h3>Documentação</h3>
              </div>
              <div className="panel-body">
                <p style={{ color: "#4b5565", fontSize: 15 }}>
                  Fichas técnicas, guias de instalação e notas de versão de cada aplicação.
                </p>
              </div>
              <div className="panel-foot">
                <a href="#documentacao" className="link-arrow">
                  Ver documentação
                </a>
              </div>
            </div>
            <div className="panel">
              <div className="panel-head">
                <IconDownload width={30} height={30} style={{ color: "#0c57b8", marginBottom: 12 }} />
                <h3>Downloads</h3>
              </div>
              <div className="panel-body">
                <p style={{ color: "#4b5565", fontSize: 15 }}>
                  Pacotes, fichas técnicas e notas de versão disponíveis no catálogo.
                </p>
              </div>
              <div className="panel-foot">
                <Link href="/aplicacoes" className="link-arrow">
                  Ir para o catálogo
                </Link>
              </div>
            </div>
            <div className="panel">
              <div className="panel-head">
                <IconPlay width={30} height={30} style={{ color: "#0c57b8", marginBottom: 12 }} />
                <h3>Formação</h3>
              </div>
              <div className="panel-body">
                <p style={{ color: "#4b5565", fontSize: 15 }}>
                  Sessões presenciais e remotas para equipas técnicas e de operação.
                </p>
              </div>
              <div className="panel-foot">
                <a href="#formacao" className="link-arrow">
                  Ver formação
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-alt" id="documentacao">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Documentação</span>
              <h2>Fichas técnicas e guias</h2>
              <p>Documentos oficiais publicados pela equipa de engenharia.</p>
            </div>
          </div>
          {docs.length ? (
            <div className="download-list" style={{ maxWidth: 820 }}>
              {docs.map(({ app, item }) => (
                <a className="download-item" href={item.href} key={`${app.id}-${item.id}`} download>
                  <IconFile />
                  <span>
                    <strong>
                      {app.name} — {item.label}
                    </strong>
                    <span>{[item.meta, item.size].filter(Boolean).join(" · ")}</span>
                  </span>
                  <IconDownload width={18} height={18} style={{ marginLeft: "auto", color: "#0c57b8" }} />
                </a>
              ))}
            </div>
          ) : (
            <p className="empty-state">Sem documentos publicados de momento.</p>
          )}
        </div>
      </section>

      <section className="section" id="versoes">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Versões</span>
              <h2>Notas de versão</h2>
              <p>Acompanhe as alterações de cada aplicação.</p>
            </div>
          </div>
          <div className="table-wrap" style={{ overflowX: "auto" }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Aplicação</th>
                  <th>Versão</th>
                  <th>Documento</th>
                </tr>
              </thead>
              <tbody>
                {apps.map((app) => {
                  const release = releases.find((entry) => entry.app.id === app.id);
                  return (
                    <tr key={app.id}>
                      <td>
                        <Link href={`/aplicacoes/${app.slug}`}>{app.name}</Link>
                      </td>
                      <td>v{app.version}</td>
                      <td>
                        {release ? (
                          <a href={release.item.href} download>
                            {release.item.label}
                          </a>
                        ) : (
                          <span style={{ color: "#6b7280" }}>—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section section-alt" id="formacao">
        <div className="container">
          <div className="split">
            <div>
              <span className="eyebrow">Formação</span>
              <h2 style={{ fontSize: 30, marginBottom: 18 }}>Capacitar quem opera</h2>
              <p style={{ color: "#4b5565" }}>
                A formação é parte da entrega. Cada projeto inclui sessões para as equipas que vão
                usar e administrar o sistema, com materiais em português.
              </p>
              <ul className="feature-list">
                <li>
                  <span style={{ color: "#00a651", fontWeight: 700 }}>—</span>
                  <span>Sessões presenciais em Luanda ou remotas</span>
                </li>
                <li>
                  <span style={{ color: "#00a651", fontWeight: 700 }}>—</span>
                  <span>Manuais e vídeos por módulo</span>
                </li>
                <li>
                  <span style={{ color: "#00a651", fontWeight: 700 }}>—</span>
                  <span>Formação de administradores e suporte interno</span>
                </li>
              </ul>
            </div>
            <div className="side-card" style={{ position: "static" }}>
              <h2>Pedir formação</h2>
              <p className="side-sub">Indique a aplicação e o número de participantes.</p>
              <p style={{ fontSize: 14.5, color: "#4b5565" }}>
                Respondemos com um plano de sessões, duração e custo.
              </p>
              <Link href="/contactos" className="btn btn-primary btn-block" style={{ marginTop: 12 }}>
                <IconMail width={16} height={16} />
                Contactar a equipa
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="faq">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Perguntas frequentes</span>
              <h2>Dúvidas comuns</h2>
            </div>
          </div>
          <div className="faq">
            {SUPORTE_FAQ.map((item) => (
              <details key={item.q}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
