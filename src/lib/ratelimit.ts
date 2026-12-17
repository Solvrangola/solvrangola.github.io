import { getPool, postgresEnabled } from "./pg";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const MAX_KEYS = 2000;

function sweep(now: number) {
  if (buckets.size < MAX_KEYS) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export function hit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  sweep(now);

  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, retryAfter: 0 };
  }
  if (current.count >= limit) {
    return { allowed: false, remaining: 0, retryAfter: Math.ceil((current.resetAt - now) / 1000) };
  }
  current.count += 1;
  return { allowed: true, remaining: limit - current.count, retryAfter: 0 };
}

export function clear(key: string) {
  buckets.delete(key);
}

export type Limit = { allowed: boolean; remaining: number; retryAfter: number };

export async function enforce(key: string, limit: number, windowMs: number): Promise<Limit> {
  if (!postgresEnabled()) return hit(key, limit, windowMs);

  try {
    const { rows } = await getPool().query<{ allowed: boolean; remaining: number; reset_at: Date }>(
      "select * from public.rate_limit_hit($1, $2, $3)",
      [key, limit, Math.max(1, Math.ceil(windowMs / 1000))],
    );
    const row = rows[0];
    if (!row) return hit(key, limit, windowMs);
    const resetAt = new Date(row.reset_at).getTime();
    return {
      allowed: row.allowed,
      remaining: Number(row.remaining),
      retryAfter: row.allowed ? 0 : Math.max(1, Math.ceil((resetAt - Date.now()) / 1000)),
    };
  } catch (error) {
    console.error("Limite persistente indisponível; a usar memória:", error);
    return hit(key, limit, windowMs);
  }
}

export async function reset(key: string) {
  buckets.delete(key);
  if (!postgresEnabled()) return;
  try {
    await getPool().query("select public.rate_limit_reset($1)", [key]);
  } catch (error) {
    console.error("Não foi possível limpar o limite:", error);
  }
}

export function clientIp(request: Request) {
  const real = request.headers.get("x-real-ip")?.trim();
  if (real) return real;

  const chain = request.headers.get("x-forwarded-for");
  if (chain) {
    const hops = chain.split(",").map((hop) => hop.trim()).filter(Boolean);
    const nearest = hops[hops.length - 1];
    if (nearest) return nearest;
  }
  return "local";
}
