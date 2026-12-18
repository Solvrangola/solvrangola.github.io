import SecurityForm from "@/components/admin/SecurityForm";
import { authMode, requireAdmin } from "@/lib/auth";
import { recentSecurityEvents, securitySummary, type SecurityKind } from "@/lib/security-log";

export const dynamic = "force-dynamic";

const KIND_LABEL: Record<SecurityKind, string> = {
  login_failed: "Tentativa de acesso falhada",
  login_blocked: "Acesso bloqueado por limite",
  csrf_blocked: "Pedido de outra origem (CSRF)",
  rate_limited: "Limite de pedidos atingido",
  upload_blocked: "Carregamento bloqueado",
};

const time = new Intl.DateTimeFormat("pt-PT", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

export default async function SecurityPage() {
  const admin = await requireAdmin();
  const managedBySupabase = authMode() === "supabase";
  const [events, summary] = await Promise.all([recentSecurityEvents(15), securitySummary()]);
  const last24 = summary.reduce((total, row) => total + row.total, 0);

  return (
    <div>
      <div className="admin-top">
        <div>
          <h1>Segurança</h1>
          <p>Credenciais de acesso e atividade suspeita.</p>
        </div>
      </div>

      <div className="admin-card">
        <h2>Atividade suspeita</h2>
        <p className="hint" style={{ marginTop: -4 }}>
          {last24
            ? `${last24} evento(s) nas últimas 24 horas.`
            : "Nenhum evento registado nas últimas 24 horas."}
        </p>
        {summary.length > 0 && (
          <p className="hint">
            {summary
              .map((row) => `${KIND_LABEL[row.kind as SecurityKind] ?? row.kind}: ${row.total}`)
              .join(" · ")}
          </p>
        )}
        {events.length ? (
          <div className="table-scroll">
            <table className="admin-table">
              <tbody>
                {events.map((event) => (
                  <tr key={event.id}>
                    <td style={{ whiteSpace: "nowrap" }}>{time.format(new Date(event.createdAt))}</td>
                    <td>{KIND_LABEL[event.kind] ?? event.kind}</td>
                    <td>{event.path || "—"}</td>
                    <td className="num">{event.ip || "—"}</td>
                    <td>{event.detail || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="hint" style={{ marginBottom: 0 }}>
            Ainda não há registos. Tentativas de acesso falhadas, bloqueios por limite de pedidos e
            pedidos de outra origem passam a aparecer aqui.
          </p>
        )}
      </div>

      <div className="admin-card">
        <h2>Alterar credenciais</h2>
        {managedBySupabase ? (
          <>
            <p className="hint">
              A conta <strong>{admin.email}</strong> é gerida pelo Supabase Auth (UID{" "}
              <code>{admin.uid}</code>). O email e a palavra-passe alteram-se em{" "}
              <strong>Supabase → Authentication → Users</strong>.
            </p>
            <p className="hint">
              O acesso ao painel é autorizado pelo UID: basta manter esta conta ativa e com o UID
              listado em <code>public.admins</code> ou em <code>ADMIN_UID</code>.
            </p>
          </>
        ) : (
          <>
            <p className="hint">
              Depois de alterar o email ou a palavra-passe, a sessão atual é renovada automaticamente.
            </p>
            <SecurityForm email={admin.email} />
          </>
        )}
      </div>

      <div className="admin-card">
        <h2>Recomendações</h2>
        <ul style={{ color: "#4b5565", fontSize: 14.5, display: "grid", gap: 8, paddingLeft: 18, listStyle: "disc" }}>
          <li>Use uma palavra-passe única, com pelo menos 12 caracteres.</li>
          <li>Não partilhe o acesso. Cada pessoa deve ter o seu próprio utilizador.</li>
          <li>A palavra-passe é a da conta Supabase Auth — altere-a em Supabase → Authentication.</li>
          <li>A sessão expira automaticamente após 7 dias.</li>
        </ul>
      </div>
    </div>
  );
}
