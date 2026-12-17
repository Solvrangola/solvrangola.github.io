import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/auth";
import { readDb, updateDb } from "@/lib/db";
import { sanitizeGallery } from "@/lib/gallery";

export async function GET() {
  const admin = await currentAdmin();
  if (!admin) return NextResponse.json({ error: "Sessão expirada." }, { status: 401 });
  return NextResponse.json({ ok: true, gallery: (await readDb()).gallery });
}

export async function POST(request: Request) {
  const admin = await currentAdmin();
  if (!admin) return NextResponse.json({ error: "Sessão expirada." }, { status: 401 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }

  const item = sanitizeGallery(payload);
  if (!item.src) return NextResponse.json({ error: "Carregue uma imagem primeiro." }, { status: 400 });

  try {
    await updateDb((db) => {
      db.gallery.push(item);
    });
  } catch (error) {
    console.error("Falha ao guardar a imagem:", error);
    return NextResponse.json({ error: "Não foi possível guardar." }, { status: 503 });
  }

  return NextResponse.json({ ok: true, item });
}
