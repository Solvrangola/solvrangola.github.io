import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/auth";
import { readDb, updateDb } from "@/lib/db";
import { sanitizeApp } from "@/lib/validate";

async function guard() {
  const admin = await currentAdmin();
  if (!admin) return NextResponse.json({ error: "Sessão expirada." }, { status: 401 });
  return null;
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await guard();
  if (denied) return denied;

  const { id } = await params;
  const db = await readDb();
  const current = db.apps.find((app) => app.id === id);
  if (!current) return NextResponse.json({ error: "Aplicação não encontrada." }, { status: 404 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }

  const next = sanitizeApp(payload, current);
  if (db.apps.some((app) => app.slug === next.slug && app.id !== next.id)) {
    return NextResponse.json({ error: "Já existe outra aplicação com este endereço (slug)." }, { status: 409 });
  }

  try {
    await updateDb((draft) => {
      draft.apps = draft.apps.map((app) => (app.id === id ? next : app));
    });
  } catch (error) {
    console.error("Falha ao guardar a aplicação:", error);
    return NextResponse.json({ error: "Não foi possível guardar." }, { status: 503 });
  }

  return NextResponse.json({ ok: true, app: next });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await guard();
  if (denied) return denied;

  const { id } = await params;
  await updateDb((db) => {
    db.apps = db.apps.filter((app) => app.id !== id);
  });
  return NextResponse.json({ ok: true });
}
