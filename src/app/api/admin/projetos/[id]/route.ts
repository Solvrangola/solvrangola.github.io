import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/auth";
import { readDb, updateDb } from "@/lib/db";
import { sanitizeProject } from "@/lib/validate";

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
  const current = db.projects.find((project) => project.id === id);
  if (!current) return NextResponse.json({ error: "Projeto não encontrado." }, { status: 404 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }

  const next = sanitizeProject(payload, current);
  if (db.projects.some((project) => project.slug === next.slug && project.id !== next.id)) {
    return NextResponse.json({ error: "Já existe outro projeto com este endereço (slug)." }, { status: 409 });
  }

  try {
    await updateDb((draft) => {
      draft.projects = draft.projects.map((project) => (project.id === id ? next : project));
    });
  } catch (error) {
    console.error("Falha ao guardar o projeto:", error);
    return NextResponse.json({ error: "Não foi possível guardar." }, { status: 503 });
  }

  return NextResponse.json({ ok: true, project: next });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await guard();
  if (denied) return denied;

  const { id } = await params;
  await updateDb((db) => {
    db.projects = db.projects.filter((project) => project.id !== id);
  });

  return NextResponse.json({ ok: true });
}
