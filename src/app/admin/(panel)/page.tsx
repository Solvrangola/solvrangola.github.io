import Link from "next/link";
import { IconArrowRight, IconBuilding, IconImage, IconInbox, IconNews, IconSpark } from "@/components/Icons";
import { readDb } from "@/lib/db";
import { formatDate, formatShortDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const db = await readDb();
  const published = db.apps.filter((app) => app.published).length;
  const drafts = db.apps.length - published;
  const unread = db.messages.filter((message) => !message.read).length;
  const partners = db.messages.filter((message) => message.subject.startsWith("Parceria")).length;
  const projectCount = db.projects.filter((project) => project.published).length;
  const recentApps = [...db.apps].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5);
  const recentMessages = db.messages.slice(0, 4);

  return (
    <div>
      <div className="admin-top">
        <div>
          <h1>Painel</h1>
          <p>Resumo do site e atalhos de gestão.</p>
        </div>
        <div className="admin-actions">
          <Link href="/admin/apps/new" className="btn btn-primary btn-sm">
            + Nova aplicação
          </Link>
          <Link href="/admin/projetos" className="btn btn-ghost btn-sm">
            + Gerar projeto
          </Link>
          <Link href="/admin/noticias/new" className="btn btn-ghost btn-sm">
            + Nova notícia
          </Link>
        </div>
      </div>

      <div className="admin-stats">
        <div className="admin-stat">
          <span>Aplicações</span>
          <strong>{db.apps.length}</strong>
        </div>
        <div className="admin-stat">
          <span>Publicadas</span>
          <strong>{published}</strong>
        </div>
        <div className="admin-stat">
          <span>Rascunhos</span>
          <strong>{drafts}</strong>
        </div>
        <div className="admin-stat">
          <span>Projetos publicados</span>
          <strong>{projectCount}</strong>
        </div>
        <div className="admin-stat">
          <span>Mensagens novas</span>
          <strong>{unread}</strong>
        </div>
        <div className="admin-stat">
          <span>Pedidos de parceria</span>
          <strong>{partners}</strong>
        </div>
      </div>

      <div className="admin-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
          <div>
            <h2>Aplicações recentes</h2>
            <p className="hint">Últimas alterações ao catálogo.</p>
          </div>
          <Link href="/admin/apps" className="link-arrow">
            Gerir aplicações
          </Link>
        </div>
        <table className="table">
          <thead>
            <tr>
              <th>Aplicação</th>
              <th>Área</th>
              <th>Estado</th>
              <th>Atualizada</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {recentApps.map((app) => (
              <tr key={app.id}>
                <td>
                  <strong>{app.name}</strong>
                  <div style={{ fontSize: 12.5, color: "#6b7280" }}>/aplicacoes/{app.slug}</div>
                </td>
                <td>{app.category}</td>
                <td>
                  <span className={app.published ? "status-pill on" : "status-pill off"}>
                    {app.published ? "Publicada" : "Rascunho"}
                  </span>
                </td>
                <td>{formatShortDate(app.updatedAt)}</td>
                <td style={{ textAlign: "right" }}>
                  <Link href={`/admin/apps/${app.id}`} className="link-arrow">
                    Editar
                  </Link>
                </td>
              </tr>
            ))}
            {!recentApps.length && (
              <tr>
                <td colSpan={5}>Ainda não existem aplicações.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="admin-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
          <div>
            <h2>Mensagens recentes</h2>
            <p className="hint">Pedidos enviados pelo formulário de contacto.</p>
          </div>
          <Link href="/admin/mensagens" className="link-arrow">
            Ver todas
          </Link>
        </div>
        {recentMessages.length ? (
          <div style={{ display: "grid", gap: 12 }}>
            {recentMessages.map((message) => (
              <div key={message.id} style={{ border: "1px solid #e9edf4", padding: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <strong>
                    {message.subject} · {message.name}
                  </strong>
                  <span style={{ fontSize: 12.5, color: "#6b7280" }}>{formatDate(message.createdAt)}</span>
                </div>
                <p style={{ fontSize: 14, color: "#4b5565", marginTop: 6 }}>{message.body.slice(0, 180)}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="hint">Sem mensagens por agora.</p>
        )}
      </div>

      <div className="admin-card">
        <h2>Atalhos</h2>
        <div className="admin-actions" style={{ marginTop: 12 }}>
          <Link href="/admin/apps" className="btn btn-ghost btn-sm">
            <IconSpark width={16} height={16} /> Aplicações
          </Link>
          <Link href="/admin/noticias" className="btn btn-ghost btn-sm">
            <IconNews width={16} height={16} /> Notícias
          </Link>
          <Link href="/admin/galeria" className="btn btn-ghost btn-sm">
            <IconImage width={16} height={16} /> Galeria
          </Link>
          <Link href="/admin/empresa" className="btn btn-ghost btn-sm">
            <IconBuilding width={16} height={16} /> Empresa
          </Link>
          <Link href="/admin/mensagens" className="btn btn-ghost btn-sm">
            <IconInbox width={16} height={16} /> Mensagens
          </Link>
          <Link href="/" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
            Ver site <IconArrowRight width={16} height={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}
