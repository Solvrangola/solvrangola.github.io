import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/auth";
import { generateNewsCover, readDb, updateDb } from "@/lib/db";
import { sanitizeNews } from "@/lib/validate";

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
  const current = db.news.find((item) => item.id === id);
  if (!current) return NextResponse.json({ error: "Notícia não encontrada." }, { status: 404 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }

  const next = sanitizeNews(payload, current);
  if (!next.image) next.image = generateNewsCover(next.title, next.category);
  if (db.news.some((item) => item.slug === next.slug && item.id !== next.id)) {
    return NextResponse.json({ error: "Já existe outra notícia com este endereço (slug)." }, { status: 409 });
  }

  try {
    await updateDb((draft) => {
      draft.news = draft.news.map((item) => (item.id === id ? next : item));
    });
  } catch (error) {
    console.error("Falha ao guardar a notícia:", error);
    return NextResponse.json({ error: "Não foi possível guardar." }, { status: 503 });
  }

  return NextResponse.json({ ok: true, news: next });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await guard();
  if (denied) return denied;

  const { id } = await params;
  await updateDb((db) => {
    db.news = db.news.filter((item) => item.id !== id);
  });
  return NextResponse.json({ ok: true });
}
