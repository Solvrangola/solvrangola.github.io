import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/auth";
import { readDb, updateDb } from "@/lib/db";
import type { Partner, SiteSettings } from "@/lib/types";

const str = (value: unknown, max = 300) => (typeof value === "string" ? value.trim().slice(0, max) : "");

function safeUrl(value: unknown, max = 900) {
  const raw = str(value, max);
  if (!raw) return "";
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  try {
    const parsed = new URL(raw);
    return ["http:", "https:", "mailto:", "tel:"].includes(parsed.protocol) ? raw : "";
  } catch {
    return "";
  }
}

function partners(value: unknown): Partner[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry, index) => {
      const row = (entry ?? {}) as Record<string, unknown>;
      return {
        id: str(row.id, 80) || `partner_${Date.now()}_${index}`,
        name: str(row.name, 120),
        description: str(row.description, 400),
        url: safeUrl(row.url, 400),
        logo: safeUrl(row.logo, 900),
      };
    })
    .filter((partner) => partner.name);
}

function sanitize(payload: unknown, current: SiteSettings): SiteSettings {
  const body = (payload ?? {}) as Record<string, unknown>;
  const social = (body.social ?? {}) as Record<string, unknown>;
  return {
    legalName: str(body.legalName, 160) || current.legalName,
    nif: str(body.nif, 40),
    email: str(body.email, 160),
    salesEmail: str(body.salesEmail, 160),
    supportEmail: str(body.supportEmail, 160),
    phone: str(body.phone, 60),
    address: str(body.address, 240),
    city: str(body.city, 80),
    country: str(body.country, 80),
    hours: str(body.hours, 120),
    timezone: str(body.timezone, 40),
    social: {
      linkedin: str(social.linkedin, 300),
      x: str(social.x, 300),
      youtube: str(social.youtube, 300),
      facebook: str(social.facebook, 300),
      instagram: str(social.instagram, 300),
    },
    partners: partners(body.partners),
    updatedAt: new Date().toISOString(),
  };
}

export async function GET() {
  const admin = await currentAdmin();
  if (!admin) return NextResponse.json({ error: "Sessão expirada." }, { status: 401 });
  return NextResponse.json({ ok: true, settings: (await readDb()).settings });
}

export async function PUT(request: Request) {
  const admin = await currentAdmin();
  if (!admin) return NextResponse.json({ error: "Sessão expirada." }, { status: 401 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }

  const next = sanitize(payload, (await readDb()).settings);
  try {
    await updateDb((db) => {
      db.settings = next;
    });
  } catch (error) {
    console.error("Falha ao guardar as definições:", error);
    return NextResponse.json({ error: "Não foi possível guardar." }, { status: 503 });
  }

  return NextResponse.json({ ok: true, settings: next });
}
