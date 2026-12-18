import { NextResponse } from "next/server";
import { logSecurity } from "@/lib/security-log";
import { trackEvent } from "@/lib/analytics";
import { rejectForeignOrigin } from "@/lib/api";
import { newId, updateDb } from "@/lib/db";
import { clientIp, enforce } from "@/lib/ratelimit";

export async function POST(request: Request) {
  const foreign = await rejectForeignOrigin(request);
  if (foreign) return foreign;

  const limited = await enforce(`contact:${clientIp(request)}`, 5, 10 * 60 * 1000);
  if (!limited.allowed) {
    await logSecurity("rate_limited", request);
    return NextResponse.json(
      { error: "Demasiados pedidos. Tente novamente mais tarde." },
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

  if (text("website", 100)) {
    return NextResponse.json({ ok: true });
  }

  const name = text("name", 120);
  const email = text("email", 160);
  const company = text("company", 160);
  const subject = text("subject", 120) || "Pedido de informação";
  const body = text("body", 4000);

  if (name.length < 2) {
    return NextResponse.json({ error: "Indique o seu nome." }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Indique um email válido." }, { status: 400 });
  }
  if (body.length < 10) {
    return NextResponse.json(
      { error: "Escreva uma mensagem com pelo menos 10 caracteres." },
      { status: 400 },
    );
  }

  try {
    await updateDb((db) => {
      db.messages.unshift({
        id: newId("msg"),
        name,
        email,
        company,
        subject,
        body,
        createdAt: new Date().toISOString(),
        read: false,
      });
    });
  } catch (error) {
    console.error("Falha ao guardar a mensagem de contacto:", error);
    return NextResponse.json(
      { error: "Não foi possível enviar a mensagem. Tente novamente." },
      { status: 503 },
    );
  }

  await trackEvent({
    type: "form",
    path: "/contactos",
    label: subject,
    session: sessionFrom(request),
  });

  return NextResponse.json({ ok: true });
}

function sessionFrom(request: Request) {
  const cookie = request.headers.get("cookie") ?? "";
  return /solvra_sid=([^;]+)/.exec(cookie)?.[1] ?? "";
}
