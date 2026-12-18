import { getPool, postgresEnabled } from "./pg";

export type SecurityKind =
  | "login_failed"
  | "login_blocked"
  | "csrf_blocked"
  | "rate_limited"
  | "upload_blocked";

export type SecurityEvent = {
  id: string;
  kind: SecurityKind;
  path: string;
  ip: string;
  userAgent: string;
  detail: string;
  createdAt: string;
};

function requestIp(request: Request) {
  const real = request.headers.get("x-real-ip")?.trim();
  if (real) return real;
  const chain = request.headers.get("x-forwarded-for");
  if (!chain) return "desconhecido";
  const hops = chain.split(",").map((hop) => hop.trim()).filter(Boolean);
  return hops[hops.length - 1] || "desconhecido";
}

/** Registo best-effort: nunca deve atrasar nem falhar o pedido original. */
export async function logSecurity(kind: SecurityKind, request: Request, detail = "") {
  if (!postgresEnabled()) return;
  try {
    const path = new URL(request.url).pathname.slice(0, 200);
    await getPool().query(
      "insert into public.security_events (kind, path, ip, user_agent, detail) values ($1, $2, $3, $4, $5)",
      [
        kind,
        path,
        requestIp(request).slice(0, 64),
        (request.headers.get("user-agent") || "").slice(0, 300),
        detail.slice(0, 300),
      ],
    );
  } catch (error) {
    console.error("Não foi possível registar o evento de segurança:", error);
  }
}

export async function recentSecurityEvents(limit = 15): Promise<SecurityEvent[]> {
  if (!postgresEnabled()) return [];
  try {
    const { rows } = await getPool().query(
      `select id::text, kind, path, ip, user_agent, detail, created_at
         from public.security_events
        order by created_at desc
        limit $1`,
      [limit],
    );
    return rows.map((row) => ({
      id: row.id,
      kind: row.kind as SecurityKind,
      path: row.path,
      ip: row.ip,
      userAgent: row.user_agent,
      detail: row.detail,
      createdAt: new Date(row.created_at).toISOString(),
    }));
  } catch (error) {
    console.error("Não foi possível ler os eventos de segurança:", error);
    return [];
  }
}

export async function securitySummary(): Promise<{ kind: string; total: number }[]> {
  if (!postgresEnabled()) return [];
  try {
    const { rows } = await getPool().query(
      `select kind, count(*)::int as total
         from public.security_events
        where created_at > now() - interval '24 hours'
        group by kind
        order by total desc`,
    );
    return rows.map((row) => ({ kind: row.kind, total: Number(row.total) }));
  } catch {
    return [];
  }
}
