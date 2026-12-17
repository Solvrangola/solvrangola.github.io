import { NextResponse } from "next/server";
import { changeCredentials, createToken, currentAdmin, sessionCookie } from "@/lib/auth";

export async function PUT(request: Request) {
  const admin = await currentAdmin();
  if (!admin) return NextResponse.json({ error: "Sessão expirada." }, { status: 401 });

  let payload: { currentPassword?: string; email?: string; newPassword?: string };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }

  const result = await changeCredentials(admin, {
    currentPassword: payload.currentPassword || "",
    email: payload.email || "",
    newPassword: payload.newPassword || "",
  });

  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });

  const response = NextResponse.json({ ok: true, email: result.email });
  response.cookies.set({
    name: sessionCookie.name,
    value: createToken(result.email, admin.uid),
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: sessionCookie.maxAge,
  });
  return response;
}
