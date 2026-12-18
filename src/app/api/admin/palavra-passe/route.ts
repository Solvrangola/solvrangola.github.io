import { NextResponse } from "next/server";
import { rejectForeignOrigin } from "@/lib/api";
import { updateDb } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { clientIp, enforce } from "@/lib/ratelimit";
import { readResetToken } from "@/lib/reset-token";
import { updateAuthUser } from "@/lib/supabase";
import { supabaseAuthConfigured } from "@/lib/supabase-auth";

const WINDOW = 10 * 60 * 1000;

export async function POST(request: Request) {
  const foreign = await rejectForeignOrigin(request);
  if (foreign) return foreign;

  const limit = await enforce(`reset:ip:${clientIp(request)}`, 8, WINDOW);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Demasiadas tentativas. Tente novamente dentro de alguns minutos." },
      { status: 429, headers: { "Retry-After": String(Math.max(limit.retryAfter, 60)) } },
    );
  }

  const payload = (await request.json().catch(() => ({}))) as { token?: string; password?: string };
  const password = typeof payload.password === "string" ? payload.password : "";

  if (password.length < 8) {
    return NextResponse.json({ error: "A palavra-passe deve ter pelo menos 8 caracteres." }, { status: 400 });
  }
  if (password.length > 200) {
    return NextResponse.json({ error: "A palavra-passe é demasiado longa." }, { status: 400 });
  }

  const reset = readResetToken(typeof payload.token === "string" ? payload.token : undefined);
  if (!reset) {
    return NextResponse.json({ error: "Ligação inválida ou expirada. Peça uma nova." }, { status: 400 });
  }

  if (supabaseAuthConfigured()) {
    const result = await updateAuthUser(reset.uid, { password });
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 502 });
  } else {
    await updateDb((draft) => {
      draft.admin.passwordHash = hashPassword(password);
      draft.admin.updatedAt = new Date().toISOString();
    });
  }

  return NextResponse.json({ ok: true });
}
