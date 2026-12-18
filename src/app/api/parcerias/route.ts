import { NextResponse } from "next/server";
import { logSecurity } from "@/lib/security-log";
import { trackEvent } from "@/lib/analytics";
import { rejectForeignOrigin } from "@/lib/api";
import { newId, updateDb } from "@/lib/db";
import { clientIp, enforce } from "@/lib/ratelimit";

const KINDS = ["Parceiro", "Fornecedor", "Revendedor", "Instituição", "Outro"];

export async function POST(request: Request) {
  const foreign = await rejectForeignOrigin(request);
  if (foreign) return foreign;

  const limited = await enforce(`parceria:${clientIp(request)}`, 5, 10 * 60 * 1000);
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

  // Campo-armadilha para robôs: se vier preenchido, responde como se tivesse corrido bem.
  if (text("website", 100)) return NextResponse.json({ ok: true });

  const name = text("name", 120);
  const email = text("email", 160);
  const company = text("company", 160);
  const phone = text("phone", 40);
  const kind = KINDS.includes(text("kind", 40)) ? text("kind", 40) : "Parceiro";
  const body = text("body", 4000);

  if (name.length < 2) {
    return NextResponse.json({ error: "Indique o seu nome." }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Indique um email válido." }, { status: 400 });
  }
  if (body.length < 10) {
    return NextResponse.json(
      { error: "Descreva a parceria em pelo menos 10 caracteres." },
      { status: 400 },
    );
  }

  const details = [
    `Tipo de parceria: ${kind}`,
    phone ? `Telefone: ${phone}` : "",
    company ? `Organização: ${company}` : "",
    "",
    body,
  ]
    .filter((line) => line !== undefined)
    .join("\n")
    .trim();

  try {
    await updateDb((db) => {
      db.messages.unshift({
        id: newId("msg"),
        name,
        email,
        company,
        subject: `Parceria — ${kind}`,
        body: details,
        createdAt: new Date().toISOString(),
        read: false,
      });
    });
  } catch (error) {
    console.error("Falha ao guardar o pedido de parceria:", error);
    return NextResponse.json(
      { error: "Não foi possível enviar o pedido. Tente novamente." },
      { status: 503 },
    );
  }

  await trackEvent({
    type: "form",
    path: "/parcerias",
    label: "Pedido de parceria",
    session: sessionFrom(request),
  });

  return NextResponse.json({ ok: true });
}

function sessionFrom(request: Request) {
  const cookie = request.headers.get("cookie") ?? "";
  return /solvra_sid=([^;]+)/.exec(cookie)?.[1] ?? "";
}
