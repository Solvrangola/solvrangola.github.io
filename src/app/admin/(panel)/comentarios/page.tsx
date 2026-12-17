import Link from "next/link";
import SubmitButton from "@/components/admin/SubmitButton";
import { commentCounts, listComments, type CommentStatus } from "@/lib/analytics";
import { formatDate } from "@/lib/format";
import { approveComment, rejectComment, removeComment } from "./actions";

export const dynamic = "force-dynamic";

const TABS: Array<{ key: string; label: string; status?: CommentStatus }> = [
  { key: "pendentes", label: "Pendentes", status: "pendente" },
  { key: "aprovados", label: "Aprovados", status: "aprovado" },
  { key: "rejeitados", label: "Rejeitados", status: "rejeitado" },
  { key: "todos", label: "Todos" },
];

export default async function AdminCommentsPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string }>;
}) {
  const { estado } = await searchParams;
  const tab = TABS.find((item) => item.key === estado) ?? TABS[0];
  const [comments, counts] = await Promise.all([listComments(tab.status), commentCounts()]);

  return (
    <div>
      <div className="admin-top">
        <div>
          <h1>Comentários</h1>
          <p>Opiniões deixadas nas fichas de aplicação e nas notícias. Só os aprovados aparecem no site.</p>
        </div>
        <div className="admin-actions">
          <Link href="/admin/analitica" className="btn btn-ghost btn-sm">
            Ver analítica
          </Link>
        </div>
      </div>

      <div className="admin-tabs">
        {TABS.map((item) => {
          const count =
            item.status === "pendente"
              ? counts.pendente
              : item.status === "aprovado"
                ? counts.aprovado
                : item.status === "rejeitado"
                  ? counts.rejeitado
                  : counts.pendente + counts.aprovado + counts.rejeitado;
          return (
            <Link key={item.key} href={`/admin/comentarios?estado=${item.key}`} className={item.key === tab.key ? "active" : undefined}>
              {item.label} <span>{count}</span>
            </Link>
          );
        })}
      </div>

      {comments.length ? (
        <div style={{ display: "grid", gap: 14 }}>
          {comments.map((comment) => (
            <div className="admin-card" key={comment.id}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
                <div>
                  <h2 style={{ fontSize: 16 }}>
                    {comment.name}
                    <span className={`status-pill ${comment.status === "aprovado" ? "on" : "off"}`} style={{ marginLeft: 10 }}>
                      {comment.status}
                    </span>
                  </h2>
                  <p className="hint" style={{ marginBottom: 0 }}>
                    {comment.pageTitle || comment.path} · {comment.email || "sem email"} · {formatDate(comment.createdAt)}
                  </p>
                </div>
                <div className="admin-actions">
                  {comment.status !== "aprovado" && (
                    <form action={approveComment}>
                      <input type="hidden" name="id" value={comment.id} />
                      <SubmitButton className="btn btn-primary btn-sm">Aprovar</SubmitButton>
                    </form>
                  )}
                  {comment.status !== "rejeitado" && (
                    <form action={rejectComment}>
                      <input type="hidden" name="id" value={comment.id} />
                      <SubmitButton className="btn btn-ghost btn-sm">Rejeitar</SubmitButton>
                    </form>
                  )}
                  <form action={removeComment}>
                    <input type="hidden" name="id" value={comment.id} />
                    <SubmitButton className="btn btn-danger btn-sm" confirmMessage="Eliminar este comentário?">
                      Eliminar
                    </SubmitButton>
                  </form>
                </div>
              </div>
              <p style={{ marginTop: 14, whiteSpace: "pre-wrap", color: "#33404f" }}>{comment.body}</p>
              <p style={{ marginTop: 10 }}>
                <Link href={comment.path} className="link-arrow" target="_blank" rel="noreferrer">
                  Ver página
                </Link>
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="admin-card">
          <p className="hint" style={{ marginBottom: 0 }}>
            Sem comentários nesta vista.
          </p>
        </div>
      )}
    </div>
  );
}
