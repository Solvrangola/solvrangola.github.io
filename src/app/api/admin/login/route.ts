import { NextResponse } from "next/server";
import { authenticate, createToken, sessionCookie } from "@/lib/auth";
import { rejectForeignOrigin } from "@/lib/api";
import { clientIp, enforce, reset } from "@/lib/ratelimit";
import { logSecurity } from "@/lib/security-log";

const WINDOW = 10 * 60 * 1000;
const PER_IP = 8;
const PER_ACCOUNT = 10;
const GLOBAL = 120;

export async function POST(request: Request) {
  const foreign = await rejectForeignOrigin(request);
  if (foreign) return foreign;

  const ip = clientIp(request);

  let payload: { email?: string; password?: string };
  try {
    payload = (await request.json()) as { email?: string; password?: string };
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }

  const email = (payload.email || "").trim();
  const password = payload.password || "";

  if (!email || !password) {
    return NextResponse.json({ error: "Preencha o email e a palavra-passe." }, { status: 400 });
  }

  // O limite por conta protege mesmo quando o IP é falsificado (X-Forwarded-For).
  const perIp = await enforce(`login:ip:${ip}`, PER_IP, WINDOW);
  const perAccount = await enforce(`login:account:${email.toLowerCase()}`, PER_ACCOUNT, WINDOW);
  const global = await enforce("login:*", GLOBAL, WINDOW);

  if (!perIp.allowed || !perAccount.allowed || !global.allowed) {
    await logSecurity("login_blocked", request, email.toLowerCase());
    const retry = Math.max(perIp.retryAfter, perAccount.retryAfter, global.retryAfter, 60);
    return NextResponse.json(
      { error: "Demasiadas tentativas. Tente novamente dentro de alguns minutos." },
      { status: 429, headers: { "Retry-After": String(retry) } },
    );
  }

  const result = await authenticate(email, password);
  if (!result.ok) {
    await logSecurity("login_failed", request, email.toLowerCase());
    return NextResponse.json({ error: result.error }, { status: 401 });
  }

  await reset(`login:ip:${ip}`);
  await reset(`login:account:${email.toLowerCase()}`);

  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: sessionCookie.name,
    value: createToken(result.admin.email, result.admin.uid),
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: sessionCookie.maxAge,
  });
  return response;
}
