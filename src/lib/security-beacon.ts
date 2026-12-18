// Registo de eventos a partir do middleware: usa a API REST do Supabase por
// HTTP para não arrastar o driver Postgres para o bundle do middleware.
export async function beacon(
  kind: string,
  detail: string,
  request: { headers: Headers; url: string },
): Promise<void> {
  const base = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) return;

  const chain = request.headers.get("x-forwarded-for") || "";
  const hops = chain.split(",").map((hop) => hop.trim()).filter(Boolean);
  const ip = (request.headers.get("x-real-ip") || hops[hops.length - 1] || "desconhecido").slice(0, 64);

  try {
    await fetch(`${base}/rest/v1/security_events`, {
      method: "POST",
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify([
        {
          kind,
          path: new URL(request.url).pathname.slice(0, 200),
          ip,
          user_agent: (request.headers.get("user-agent") || "").slice(0, 300),
          detail: detail.slice(0, 300),
        },
      ]),
    });
  } catch {
    // nunca bloquear o pedido por causa do registo
  }
}
