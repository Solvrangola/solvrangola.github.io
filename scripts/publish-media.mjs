#!/usr/bin/env node
// Sincroniza data/uploads com o bucket do Supabase Storage.
// A base de dados guarda caminhos /media/...; quando o ficheiro não existe no servidor
// (Vercel), a rota /media redireciona para o objeto público do Supabase.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const configFile = path.join(root, "data", "config.json");
const fileConfig = fs.existsSync(configFile)
  ? JSON.parse(fs.readFileSync(configFile, "utf8"))
  : {};

const env = (key, fallback = "") => process.env[key]?.trim() || fileConfig[key]?.trim() || fallback;

const url = env("SUPABASE_URL").replace(/\/+$/, "");
const key = env("SUPABASE_SERVICE_ROLE_KEY");
const bucket = env("SUPABASE_STORAGE_BUCKET", "media");

if (!url || !key) {
  console.error("Falta SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

const TYPES = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".pdf": "application/pdf",
  ".zip": "application/zip",
  ".mp4": "video/mp4",
  ".mp3": "audio/mpeg",
  ".txt": "text/plain; charset=utf-8",
};

const dir = path.join(root, "data", "uploads");
const files = fs.readdirSync(dir).filter((name) => fs.statSync(path.join(dir, name)).isFile());

let uploaded = 0;
let failed = 0;

for (const name of files) {
  const body = fs.readFileSync(path.join(dir, name));
  const type = TYPES[path.extname(name).toLowerCase()] ?? "application/octet-stream";
  const response = await fetch(`${url}/storage/v1/object/${bucket}/${encodeURIComponent(name)}`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": type,
      "x-upsert": "true",
      "cache-control": "public, max-age=31536000, immutable",
    },
    body,
  });
  if (response.ok) {
    uploaded += 1;
  } else {
    failed += 1;
    console.error(`falhou ${name}: ${response.status} ${(await response.text()).slice(0, 120)}`);
  }
}

console.log(`${uploaded} ficheiros publicados no bucket "${bucket}"${failed ? `, ${failed} falhas` : ""}.`);
process.exit(failed ? 1 : 0);
