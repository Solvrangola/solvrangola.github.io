import { NextResponse } from "next/server";
import { handle, rejectForeignOrigin } from "@/lib/api";
import { logSecurity } from "@/lib/security-log";
import { clientIp, enforce } from "@/lib/ratelimit";
import { spin } from "@/lib/sorteio";

export async function POST(request: Request) {
  const foreign = await rejectForeignOrigin(request);
  if (foreign) return foreign;

  const limit = await enforce(`sorteio:${clientIp(request)}`, 10, 10 * 60 * 1000);
  if (!limit.allowed) {
    await logSecurity("rate_limited", request);
    return NextResponse.json(
      { error: "Muitos pedidos seguidos. Tente novamente dentro de alguns minutos." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  return handle(async () => {
    const result = spin();
    return NextResponse.json(
      {
        prize: { id: result.prize.id, label: result.prize.label, note: result.prize.note },
        code: result.code,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  });
}
