import bcrypt from "bcryptjs";
import { getPool, postgresEnabled } from "./pg";

const DUMMY_HASH = "$2a$10$CwTycUXWue0Thq9StjUM0uJ8d7oQ5v9nS0kM0m0m1p0C0oF0kO0Gi";

export function supabaseAuthConfigured() {
  return Boolean(process.env.SUPABASE_URL?.trim());
}

function anonKey() {
  return process.env.SUPABASE_ANON_KEY?.trim() || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
}

export type VerifiedUser = { uid: string; email: string };

type Result = { ok: true; user: VerifiedUser } | { ok: false; error: string };

async function signInWithGoTrue(email: string, password: string, url: string, key: string): Promise<Result> {
  const response = await fetch(`${url.replace(/\/+$/, "")}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
    cache: "no-store",
  });

  const payload = (await response.json().catch(() => ({}))) as {
    user?: { id?: string; email?: string };
    error_description?: string;
    msg?: string;
  };

  if (!response.ok || !payload.user?.id) {
    const message = payload.error_description || payload.msg || "";
    if (/email not confirmed/i.test(message)) {
      return { ok: false, error: "O email da conta ainda não foi confirmado no Supabase." };
    }
    return { ok: false, error: "Email ou palavra-passe incorretos." };
  }

  return { ok: true, user: { uid: payload.user.id, email: (payload.user.email || email).toLowerCase() } };
}

async function verifyAgainstAuthTable(email: string, password: string): Promise<Result> {
  if (!postgresEnabled()) return { ok: false, error: "Autenticação do Supabase não está configurada." };

  const client = await getPool().connect();
  try {
    const { rows } = await client.query<{ id: string; email: string; encrypted_password: string | null }>(
      "select id, email, encrypted_password from auth.users where lower(email) = lower($1) limit 1",
      [email],
    );
    const user = rows[0];
    // Comparação com um hash fixo evita distinguir "email inexistente" por tempo de resposta.
    const hash = user?.encrypted_password || DUMMY_HASH;
    const matches = await bcrypt.compare(password, hash);

    if (!user || !matches) return { ok: false, error: "Email ou palavra-passe incorretos." };
    return { ok: true, user: { uid: user.id, email: user.email.toLowerCase() } };
  } catch (error) {
    console.error("Falha ao validar credenciais do Supabase:", error);
    return { ok: false, error: "Não foi possível validar as credenciais." };
  } finally {
    client.release();
  }
}

export async function verifySupabasePassword(email: string, password: string): Promise<Result> {
  const url = process.env.SUPABASE_URL?.trim();
  const key = anonKey();

  if (url && key) return signInWithGoTrue(email, password, url, key);
  return verifyAgainstAuthTable(email, password);
}
