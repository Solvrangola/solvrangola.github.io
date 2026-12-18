import { NextResponse } from "next/server";
import { logSecurity } from "@/lib/security-log";
import { createComment } from "@/lib/analytics";
import { rejectForeignOrigin } from "@/lib/api";
import { clientIp, enforce } from "@/lib/ratelimit";

export async function POST(request: Request) {
  const foreign = await rejectForeignOrigin(request);
  if (foreign) return foreign;

  const limited = await enforce(`comments:${clientIp(request)}`, 5, 10 * 60 * 1000);
  if (!limited.allowed) {
    await logSecurity("rate_limited", request);
    return NextResponse.json(
      { error: "Demasiados comentários seguidos. Tente novamente mais tarde." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfter || 60) } },
    );
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }

  const text = (key: string, max: number) =>
    typeof payload[key] === "string" ? (payload[key] as string).trim().slice(0, max) : "";

  if (text("website", 100)) return NextResponse.json({ ok: true });

  const path = text("path", 300);
  const name = text("name", 120);
  const email = text("email", 160);
  const body = text("body", 2000);

  if (!path.startsWith("/") || path.startsWith("/admin")) {
    return NextResponse.json({ error: "Página inválida." }, { status: 400 });
  }
  if (name.length < 2) return NextResponse.json({ error: "Indique o seu nome." }, { status: 400 });
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Indique um email válido." }, { status: 400 });
  }
  if (body.length < 5) {
    return NextResponse.json({ error: "Escreva um comentário com pelo menos 5 caracteres." }, { status: 400 });
  }

  const comment = await createComment({ path, pageTitle: text("pageTitle", 200), name, email, body });
  if (!comment) {
    return NextResponse.json({ error: "Comentários indisponíveis neste momento." }, { status: 503 });
  }

  return NextResponse.json({ ok: true });
}
