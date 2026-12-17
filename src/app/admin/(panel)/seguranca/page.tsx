import SecurityForm from "@/components/admin/SecurityForm";
import { authMode, requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function SecurityPage() {
  const admin = await requireAdmin();
  const managedBySupabase = authMode() === "supabase";

  return (
    <div>
      <div className="admin-top">
        <div>
          <h1>Segurança</h1>
          <p>Credenciais de acesso à área reservada.</p>
        </div>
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
