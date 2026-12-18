import { NextResponse } from "next/server";
import { logSecurity } from "./security-log";

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("host");
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function rejectForeignOrigin(request: Request) {
  if (sameOrigin(request)) return null;
  await logSecurity("csrf_blocked", request, request.headers.get("origin") || "origem ausente");
  return NextResponse.json({ error: "Pedido recusado." }, { status: 403 });
}

export async function handle<T>(action: () => Promise<T>) {
  try {
    return await action();
  } catch (error) {
    console.error("Erro na API:", error);
    return NextResponse.json({ error: "Serviço temporariamente indisponível." }, { status: 503 });
  }
}
