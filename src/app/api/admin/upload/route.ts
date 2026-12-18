import crypto from "node:crypto";
import fsp from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/auth";
import { rejectForeignOrigin } from "@/lib/api";
import { contentTypeFor, slugify, uploadDir } from "@/lib/db";
import { clientIp, enforce } from "@/lib/ratelimit";
import { logSecurity } from "@/lib/security-log";
import { supabaseStorageEnabled, uploadToStorage } from "@/lib/supabase";

const ALLOWED = new Set([
  ".svg", ".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif",
  ".pdf", ".zip", ".txt", ".csv",
  ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx",
  ".mp4", ".webm", ".mp3",
]);

const MAX_BYTES = 40 * 1024 * 1024;

function startsWith(buffer: Buffer, bytes: number[]) {
  return bytes.every((byte, index) => buffer[index] === byte);
}

function ascii(buffer: Buffer, from: number, to: number) {
  return buffer.subarray(from, to).toString("latin1");
}

function signatureOk(ext: string, buffer: Buffer) {
  switch (ext) {
    case ".png":
      return startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case ".jpg":
    case ".jpeg":
      return startsWith(buffer, [0xff, 0xd8, 0xff]);
    case ".gif":
      return ascii(buffer, 0, 4) === "GIF8";
    case ".webp":
      return ascii(buffer, 0, 4) === "RIFF" && ascii(buffer, 8, 12) === "WEBP";
    case ".avif":
      return ascii(buffer, 4, 8) === "ftyp" && ascii(buffer, 8, 12).includes("avi");
    case ".pdf":
      return ascii(buffer, 0, 5) === "%PDF-";
    case ".zip":
    case ".docx":
    case ".xlsx":
    case ".pptx":
      return startsWith(buffer, [0x50, 0x4b, 0x03, 0x04]);
    case ".doc":
    case ".xls":
    case ".ppt":
      return startsWith(buffer, [0xd0, 0xcf, 0x11, 0xe0]);
    case ".mp4":
      return ascii(buffer, 4, 8) === "ftyp";
    case ".webm":
      return startsWith(buffer, [0x1a, 0x45, 0xdf, 0xa3]);
    case ".mp3":
      return ascii(buffer, 0, 3) === "ID3" || (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0);
    case ".svg": {
      const head = buffer.subarray(0, 4096).toString("utf8").trimStart().toLowerCase();
      return head.startsWith("<svg") || head.startsWith("<?xml") || head.startsWith("<!doctype svg");
    }
    case ".txt":
    case ".csv":
      return !buffer.subarray(0, 512).includes(0);
    default:
      return false;
  }
}

function svgIsClean(buffer: Buffer) {
  const source = buffer.toString("utf8").toLowerCase();
  return !/<script|javascript:|\son[a-z]+\s*=|foreignobject|<iframe|<embed/.test(source);
}

function sizeLabel(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export async function POST(request: Request) {
  const foreign = await rejectForeignOrigin(request);
  if (foreign) return foreign;

  const admin = await currentAdmin();
  if (!admin) return NextResponse.json({ error: "Sessão expirada." }, { status: 401 });

  const quota = await enforce(`upload:ip:${clientIp(request)}`, 40, 60 * 60 * 1000);
  if (!quota.allowed) {
    await logSecurity("upload_blocked", request, admin.email);
    return NextResponse.json(
      { error: "Demasiados carregamentos nesta hora. Tente mais tarde." },
      { status: 429, headers: { "Retry-After": String(quota.retryAfter) } },
    );
  }

  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_BYTES + 1024 * 1024) {
    return NextResponse.json({ error: "Ficheiro demasiado grande (máximo 40 MB)." }, { status: 413 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Nenhum ficheiro recebido." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Ficheiro demasiado grande (máximo 40 MB)." }, { status: 413 });
  }

  const ext = path.extname(file.name).toLowerCase();
  if (!ALLOWED.has(ext)) {
    return NextResponse.json({ error: `Formato não suportado (${ext || "desconhecido"}).` }, { status: 415 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!signatureOk(ext, buffer)) {
    return NextResponse.json(
      { error: "O conteúdo do ficheiro não corresponde à extensão indicada." },
      { status: 415 },
    );
  }
  if (ext === ".svg" && !svgIsClean(buffer)) {
    return NextResponse.json(
      { error: "O SVG contém script ou conteúdo ativo e não pode ser carregado." },
      { status: 415 },
    );
  }

  const base = slugify(path.basename(file.name, ext)) || "ficheiro";
  const name = `${base}-${crypto.randomBytes(4).toString("hex")}${ext}`;

  await fsp.writeFile(path.join(uploadDir(), name), buffer);

  const remote = supabaseStorageEnabled()
    ? await uploadToStorage(name, buffer, contentTypeFor(name))
    : null;

  return NextResponse.json({
    ok: true,
    url: remote ?? `/media/${name}`,
    name,
    size: buffer.byteLength,
    sizeLabel: sizeLabel(buffer.byteLength),
  });
}
