import Link from "next/link";
import SubmitButton from "@/components/admin/SubmitButton";
import { readDb } from "@/lib/db";
import { formatShortDate } from "@/lib/format";
import { deleteNews, toggleNews } from "../actions";

export const dynamic = "force-dynamic";

export default async function AdminNewsPage() {
  const news = [...(await readDb()).news].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div>
      <div className="admin-top">
        <div>
          <h1>Notícias</h1>
          <p>Publicações que aparecem na home e em /noticias.</p>
        </div>
        <Link href="/admin/noticias/new" className="btn btn-primary btn-sm">
          + Nova notícia
        </Link>
      </div>

      <div className="admin-card">
        <table className="table">
          <thead>
            <tr>
              <th>Título</th>
              <th>Categoria</th>
              <th>Data</th>
              <th>Estado</th>
              <th style={{ textAlign: "right" }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {news.map((item) => (
              <tr key={item.id}>
                <td>
                  <strong>{item.title}</strong>
                  <div style={{ fontSize: 12.5, color: "#6b7280" }}>/noticias/{item.slug}</div>
                </td>
                <td>{item.category}</td>
                <td>{formatShortDate(item.date)}</td>
                <td>
                  <span className={item.published ? "status-pill on" : "status-pill off"}>
                    {item.published ? "Publicada" : "Rascunho"}
                  </span>
                </td>
                <td>
                  <div className="row-actions">
                    <form action={toggleNews}>
                      <input type="hidden" name="id" value={item.id} />
                      <SubmitButton className="btn btn-ghost btn-sm">{item.published ? "Despublicar" : "Publicar"}</SubmitButton>
                    </form>
                    <Link href={`/admin/noticias/${item.id}`} className="btn btn-outline btn-sm">
                      Editar
                    </Link>
                    <form action={deleteNews}>
                      <input type="hidden" name="id" value={item.id} />
                      <SubmitButton className="btn btn-danger btn-sm" confirmMessage="Eliminar esta notícia?">
                        Eliminar
                      </SubmitButton>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {!news.length && (
              <tr>
                <td colSpan={5}>
                  <p className="empty-state" style={{ border: 0 }}>Ainda não existem notícias.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
