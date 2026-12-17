import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { cache } from "react";
import { buildCoverSvg } from "./art";
import { pgRead, pgWrite, postgresEnabled } from "./pg";
import { supabaseStorageEnabled, uploadToStorage } from "./supabase";
import type {
  AppRecord,
  Database,
  GalleryItem,
  GalleryPlacement,
  NewsRecord,
  ProjectRecord,
  SiteSettings,
} from "./types";
import { loadDeployConfig } from "./config";

loadDeployConfig();

function resolveDataDir() {
  const custom = process.env.SOLVRA_DATA_DIR?.trim();
  if (custom) return path.resolve(custom);
  if (process.env.VERCEL) return path.join(os.tmpdir(), "solvra-data");
  return path.join(process.cwd(), "data");
}

const DATA_DIR = resolveDataDir();
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const DB_PATH = path.join(DATA_DIR, "db.json");

let queue: Promise<unknown> = Promise.resolve();

export function dataDir() {
  return DATA_DIR;
}

export function uploadDir() {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  return UPLOAD_DIR;
}

export function defaultSettings(): SiteSettings {
  return {
    legalName: "SOLVRA - COMERCIO E PRESTACAO DE SERVICOS, (SU), LDA",
    nif: "5002645998",
    email: "",
    salesEmail: "",
    supportEmail: "",
    phone: "",
    address: "",
    city: "Luanda",
    country: "Angola",
    hours: "",
    timezone: "GMT+1",
    social: { linkedin: "", x: "", youtube: "", facebook: "", instagram: "" },
    partners: [],
    updatedAt: new Date().toISOString(),
  };
}

export function newId(prefix = "id") {
  return `${prefix}_${crypto.randomBytes(8).toString("hex")}`;
}

export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

function writeAsset(name: string, contents: string | Buffer) {
  uploadDir();
  fs.writeFileSync(path.join(UPLOAD_DIR, name), contents);
  return `/media/${name}`;
}

const MIME: Record<string, string> = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".pdf": "application/pdf",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
};

export function contentTypeFor(name: string) {
  return MIME[path.extname(name).toLowerCase()] ?? "application/octet-stream";
}

function assetPaths(db: Database) {
  const paths = new Set<string>();
  const add = (value?: string) => {
    if (value && value.startsWith("/media/")) paths.add(value);
  };

  for (const app of db.apps) {
    add(app.cover);
    add(app.icon);
    app.gallery.forEach((media) => add(media.src));
    app.downloads.forEach((download) => add(download.href));
    for (const block of app.blocks) {
      if (block.type === "image") add(block.src);
      if (block.type === "gallery") block.images.forEach((media) => add(media.src));
      if (block.type === "downloads") block.items.forEach((download) => add(download.href));
    }
  }
  db.news.forEach((item) => add(item.image));
  db.gallery.forEach((item) => add(item.src));
  db.settings.partners.forEach((partner) => add(partner.logo));
  return [...paths];
}

async function publishAssets(db: Database) {
  if (!supabaseStorageEnabled()) return false;

  const moved = new Map<string, string>();
  for (const source of assetPaths(db)) {
    const name = source.slice("/media/".length);
    const file = path.join(UPLOAD_DIR, name);
    if (!fs.existsSync(file)) continue;
    const url = await uploadToStorage(name, fs.readFileSync(file), contentTypeFor(name));
    if (url) moved.set(source, url);
  }
  if (moved.size === 0) return false;

  const swap = (value: string) => moved.get(value) ?? value;
  const swapMedia = <T extends { src: string }>(media: T): T => ({ ...media, src: swap(media.src) });

  db.apps = db.apps.map((app) => ({
    ...app,
    cover: swap(app.cover),
    icon: swap(app.icon),
    gallery: app.gallery.map(swapMedia),
    downloads: app.downloads.map((download) => ({ ...download, href: swap(download.href) })),
    blocks: app.blocks.map((block) => {
      if (block.type === "image") return { ...block, src: swap(block.src) };
      if (block.type === "gallery") return { ...block, images: block.images.map(swapMedia) };
      if (block.type === "downloads") {
        return { ...block, items: block.items.map((item) => ({ ...item, href: swap(item.href) })) };
      }
      return block;
    }),
  }));
  db.news = db.news.map((item) => ({ ...item, image: swap(item.image) }));
  db.gallery = db.gallery.map((item) => ({ ...item, src: swap(item.src) }));
  db.settings = {
    ...db.settings,
    partners: db.settings.partners.map((partner) => ({ ...partner, logo: swap(partner.logo) })),
  };
  return true;
}

const PALETTES = {
  inovacao: { from: "#0C57B8", to: "#00A651" },
  protecao: { from: "#0B1F4B", to: "#E00A18" },
  financa: { from: "#0C57B8", to: "#FFC107" },
  acessibilidade: { from: "#00A651", to: "#0C57B8" },
};

const CATEGORY_PALETTES: Record<string, { from: string; to: string }> = {
  Empresa: PALETTES.inovacao,
  Produtos: PALETTES.financa,
  Inovação: PALETTES.inovacao,
  Proteção: PALETTES.protecao,
  Finança: PALETTES.financa,
  Acessibilidade: PALETTES.acessibilidade,
};

// Nome determinístico: o mesmo título gera sempre o mesmo ficheiro, para que
// qualquer instância (Vercel) sirva a capa pedida por outra.
function assetSuffix(seed: string) {
  return crypto.createHash("sha1").update(seed).digest("hex").slice(0, 6);
}

export function generateNewsCover(title: string, category: string) {
  const palette = CATEGORY_PALETTES[category] ?? PALETTES.inovacao;
  const label = title.length > 34 ? `${title.slice(0, 33).trimEnd()}…` : title;
  const name = `capa-noticia-${slugify(label).slice(0, 40) || "solvra"}-${assetSuffix(`${label}${category}`)}.svg`;
  return writeAsset(name, buildCoverSvg({ label, ...palette, variant: 2 }));
}


const SECTOR_PALETTES: Record<string, { from: string; to: string }> = {
  Saúde: PALETTES.acessibilidade,
  Educação: PALETTES.inovacao,
  Finanças: PALETTES.financa,
  Banca: PALETTES.financa,
  Energia: PALETTES.financa,
  Logística: PALETTES.inovacao,
  Retalho: PALETTES.financa,
  Indústria: PALETTES.inovacao,
  Governo: PALETTES.protecao,
  Segurança: PALETTES.protecao,
  Telecomunicações: PALETTES.inovacao,
  Agricultura: PALETTES.acessibilidade,
};

export function projectPalette(sector: string) {
  return SECTOR_PALETTES[sector] ?? PALETTES.inovacao;
}

function shortenLabel(text: string, max: number) {
  const clean = text.trim().replace(/\s+/g, " ");
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

export function generateProjectCover(title: string, sector: string) {
  const palette = projectPalette(sector);
  const label = shortenLabel(title, 52);
  const name = `capa-projeto-${slugify(label).slice(0, 40) || "solvra"}-${assetSuffix(`${label}${sector}`)}.svg`;
  return writeAsset(name, buildCoverSvg({ label, kicker: sector || "Projeto", ...palette, variant: 1 }));
}


function seedDatabase(): Database {
  fs.mkdirSync(DATA_DIR, { recursive: true });

  return {
    admin: {
      email: process.env.ADMIN_EMAIL || "admin@solvra.co.ao",
      passwordHash: "",
      updatedAt: new Date().toISOString(),
    },
    apps: [],
    projects: [],
    news: [],
    messages: [],
    settings: defaultSettings(),
    gallery: [],
    meta: { createdAt: new Date().toISOString() },
  };
}

function migrate(db: Database) {
  let changed = false;
  if (!db.settings) {
    db.settings = defaultSettings();
    changed = true;
  }
  if (!Array.isArray(db.gallery)) {
    db.gallery = [];
    changed = true;
  }
  if (!Array.isArray(db.projects)) {
    db.projects = [];
    changed = true;
  }
  return changed;
}


function ensureDb(): Database {
  if (!fs.existsSync(DB_PATH)) {
    const db = seedDatabase();
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
    return db;
  }
  const db = JSON.parse(fs.readFileSync(DB_PATH, "utf8")) as Database;
  if (migrate(db)) fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
  return db;
}

async function loadDb(): Promise<Database> {
  if (!postgresEnabled()) return ensureDb();

  const { db, seeded } = await pgRead(seedDatabase, defaultSettings);
  if (seeded && supabaseStorageEnabled()) {
    const published = await publishAssets(db);
    if (published) {
      await pgWrite((draft) => {
        draft.apps = db.apps;
        draft.news = db.news;
        draft.gallery = db.gallery;
        draft.settings = db.settings;
      }, defaultSettings);
    }
  }
  return db;
}

// Uma leitura por pedido: layout, página e rodapé partilham o mesmo instantâneo.
export const readDb = cache(loadDb);

async function refreshPages() {
  try {
    const { revalidatePath } = await import("next/cache");
    revalidatePath("/", "layout");
    // Rotas dinâmicas com ISR precisam de invalidação explícita do segmento.
    revalidatePath("/aplicacoes/[slug]", "page");
    revalidatePath("/noticias/[slug]", "page");
    revalidatePath("/aplicacoes");
    revalidatePath("/noticias");
    revalidatePath("/galeria");
    revalidatePath("/projetos");
    revalidatePath("/projetos/[slug]", "page");
  } catch {
    // fora de um pedido (scripts, build) não há cache para invalidar
  }
}

export async function updateDb<T>(mutator: (db: Database) => T): Promise<T> {
  const result = await writeDb(mutator);
  await refreshPages();
  return result;
}

function writeDb<T>(mutator: (db: Database) => T): Promise<T> {
  if (postgresEnabled()) return pgWrite(mutator, defaultSettings);

  const run = queue.then(() => {
    const db = ensureDb();
    const result = mutator(db);
    const tmp = `${DB_PATH}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
    fs.renameSync(tmp, DB_PATH);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

export async function publicApps(db?: Database) {
  const data = db ?? (await readDb());
  return data.apps
    .filter((app) => app.published)
    .sort((a, b) => Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name, "pt"));
}

export async function publicProjects(db?: Database) {
  const data = db ?? (await readDb());
  return data.projects
    .filter((project) => project.published)
    .sort((a, b) => b.year.localeCompare(a.year) || a.title.localeCompare(b.title, "pt"));
}

export async function findProjectBySlug(slug: string) {
  const db = await readDb();
  return db.projects.find((project) => project.slug === slug && project.published) ?? null;
}

export async function publicNews(db?: Database) {
  const data = db ?? (await readDb());
  return data.news.filter((item) => item.published).sort((a, b) => b.date.localeCompare(a.date));
}

export async function findAppBySlug(slug: string) {
  const db = await readDb();
  return db.apps.find((app) => app.slug === slug && app.published) ?? null;
}

export async function findNewsBySlug(slug: string) {
  const db = await readDb();
  return db.news.find((item) => item.slug === slug && item.published) ?? null;
}

export async function siteSettings(db?: Database) {
  const data = db ?? (await readDb());
  return data.settings ?? defaultSettings();
}

export async function galleryBy(placement: GalleryPlacement, db?: Database) {
  const data = db ?? (await readDb());
  return data.gallery
    .filter((item) => item.published && item.placement === placement)
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, "pt"));
}
