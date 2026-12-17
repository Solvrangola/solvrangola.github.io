import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/auth";
import { readDb, updateDb } from "@/lib/db";
import { sanitizeGallery } from "@/lib/gallery";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await currentAdmin();
  if (!admin) return NextResponse.json({ error: "Sessão expirada." }, { status: 401 });

  const { id } = await params;
  const current = (await readDb()).gallery.find((item) => item.id === id);
  if (!current) return NextResponse.json({ error: "Imagem não encontrada." }, { status: 404 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }

  const next = sanitizeGallery(payload, current);
  await updateDb((db) => {
    db.gallery = db.gallery.map((item) => (item.id === id ? next : item));
  });

  return NextResponse.json({ ok: true, item: next });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await currentAdmin();
  if (!admin) return NextResponse.json({ error: "Sessão expirada." }, { status: 401 });

  const { id } = await params;
  await updateDb((db) => {
    db.gallery = db.gallery.filter((item) => item.id !== id);
  });

  return NextResponse.json({ ok: true });
}
