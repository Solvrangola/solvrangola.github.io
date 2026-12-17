import Link from "next/link";
import SubmitButton from "@/components/admin/SubmitButton";
import { readDb } from "@/lib/db";
import { formatShortDate } from "@/lib/format";
import { deleteApp, toggleApp } from "../actions";

export const dynamic = "force-dynamic";

export default async function AdminAppsPage() {
  const apps = [...(await readDb()).apps].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return (
    <div>
      <div className="admin-top">
        <div>
          <h1>Aplicações</h1>
          <p>Cada aplicação cria automaticamente uma página pública em /aplicacoes/…</p>
        </div>
        <Link href="/admin/apps/new" className="btn btn-primary btn-sm">
          + Nova aplicação
        </Link>
      </div>

      <div className="admin-card">
        <table className="table">
          <thead>
            <tr>
              <th>Aplicação</th>
              <th>Área</th>
              <th>Versão</th>
              <th>Estado</th>
              <th>Atualizada</th>
              <th style={{ textAlign: "right" }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {apps.map((app) => (
              <tr key={app.id}>
                <td>
                  <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                    {app.cover ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={app.cover} alt="" style={{ width: 56, height: 36, objectFit: "cover", border: "1px solid #e1e6ef" }} />
                    ) : (
                      <div style={{ width: 56, height: 36, background: "#eef1f6", border: "1px solid #e1e6ef" }} />
                    )}
                    <div>
                      <strong>{app.name}</strong>
                      <div style={{ fontSize: 12.5, color: "#6b7280" }}>/{app.slug}</div>
                    </div>
                  </div>
                </td>
                <td>{app.category}</td>
                <td>v{app.version}</td>
                <td>
                  <span className={app.published ? "status-pill on" : "status-pill off"}>
                    {app.published ? "Publicada" : "Rascunho"}
                  </span>
                </td>
                <td>{formatShortDate(app.updatedAt)}</td>
                <td>
                  <div className="row-actions">
                    <form action={toggleApp}>
                      <input type="hidden" name="id" value={app.id} />
                      <SubmitButton className="btn btn-ghost btn-sm">{app.published ? "Despublicar" : "Publicar"}</SubmitButton>
                    </form>
                    <Link href={`/admin/apps/${app.id}`} className="btn btn-outline btn-sm">
                      Editar
                    </Link>
                    <form action={deleteApp}>
                      <input type="hidden" name="id" value={app.id} />
                      <SubmitButton className="btn btn-danger btn-sm" confirmMessage={`Eliminar "${app.name}"? Esta ação não pode ser revertida.`}>
                        Eliminar
                      </SubmitButton>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {!apps.length && (
              <tr>
                <td colSpan={6}>
                  <p className="empty-state" style={{ border: 0 }}>Ainda não existem aplicações. Crie a primeira.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
