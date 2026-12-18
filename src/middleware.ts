import { NextResponse, type NextRequest, type NextFetchEvent } from "next/server";
import { beacon } from "@/lib/security-beacon";

const SAFE = new Set(["GET", "HEAD", "OPTIONS"]);

export function middleware(request: NextRequest, event: NextFetchEvent) {
  if (SAFE.has(request.method)) return NextResponse.next();

  const origin = request.headers.get("origin");
  if (!origin) return NextResponse.next();

  const host = request.headers.get("host");
  try {
    if (host && new URL(origin).host === host) return NextResponse.next();
  } catch {
    // origem inválida: cai no bloqueio abaixo
  }
  event.waitUntil(beacon("csrf_blocked", origin, request));
  return NextResponse.json({ error: "Pedido recusado." }, { status: 403 });
}

export const config = {
  // A Vercel não aceita Edge em deployments anónimos (--temporary).
  runtime: "nodejs",
  matcher: ["/api/:path*"],
};
