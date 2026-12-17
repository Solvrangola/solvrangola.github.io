import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { ensureDemoAssets, uploadDir } from "@/lib/db";
import { storagePublicUrl, supabaseStorageEnabled } from "@/lib/supabase";

const TYPES: Record<string, string> = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".pdf": "application/pdf",
  ".zip": "application/zip",
  ".txt": "text/plain; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
};

const INLINE = new Set([
  "application/pdf",
  "video/mp4",
  "video/webm",
  "audio/mpeg",
  "text/plain; charset=utf-8",
  "text/csv; charset=utf-8",
]);

async function statOrNull(target: string): Promise<fs.Stats | null> {
  try {
    return await fsp.stat(target);
  } catch {
    return null;
  }
}

function safeName(value: string) {
  return value.replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 120) || "ficheiro";
}

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await params;
  const root = uploadDir();
  const requested = segments.join("/");
  let target = path.resolve(root, requested);

  if (!target.startsWith(root + path.sep)) {
    return new Response("Not found", { status: 404 });
  }

  let stat = await statOrNull(target);

  // Em ambientes sem disco persistente (Vercel) os ficheiros do projeto servem de base.
  if (!stat?.isFile()) {
    const bundledRoot = path.join(process.cwd(), "data", "uploads");
    const bundled = path.resolve(bundledRoot, requested);
    if (bundled.startsWith(bundledRoot + path.sep)) {
      const bundledStat = await statOrNull(bundled);
      if (bundledStat?.isFile()) {
        target = bundled;
        stat = bundledStat;
      }
    }
  }

  if (!stat?.isFile()) {
    ensureDemoAssets();
    stat = await statOrNull(target);
  }

  if (!stat?.isFile()) {
    if (supabaseStorageEnabled()) {
      return Response.redirect(storagePublicUrl(segments.join("/")), 302);
    }
    return new Response("Not found", { status: 404 });
  }

  const type = TYPES[path.extname(target).toLowerCase()] ?? "application/octet-stream";
  const isSvg = type === "image/svg+xml";
  const etag = `W/"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`;

  const headers: Record<string, string> = {
    "Content-Type": type,
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=0, must-revalidate",
    ETag: etag,
    "Content-Disposition": `${INLINE.has(type) || (type.startsWith("image/") && !isSvg) ? "inline" : "attachment"}; filename="${safeName(path.basename(target))}"`,
  };

  // Um SVG executado diretamente na origem do site poderia correr script; o sandbox bloqueia-o.
  if (isSvg) headers["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'; sandbox";

  if (request.headers.get("if-none-match") === etag) {
    return new Response(null, { status: 304, headers });
  }

  const range = request.headers.get("range");
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (match) {
      const start = match[1] ? Number(match[1]) : 0;
      const end = match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
      if (Number.isFinite(start) && start <= end && start < stat.size) {
        const stream = Readable.toWeb(fs.createReadStream(target, { start, end })) as unknown as ReadableStream;
        return new Response(stream, {
          status: 206,
          headers: {
            ...headers,
            "Content-Range": `bytes ${start}-${end}/${stat.size}`,
            "Content-Length": String(end - start + 1),
          },
        });
      }
      return new Response("Range inválido", { status: 416, headers: { "Content-Range": `bytes */${stat.size}` } });
    }
  }

  const stream = Readable.toWeb(fs.createReadStream(target)) as unknown as ReadableStream;
  return new Response(stream, { headers: { ...headers, "Content-Length": String(stat.size) } });
}
