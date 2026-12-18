import type { AppRecord, Block, Download, MediaRef, NewsRecord, ProjectRecord } from "./types";

const str = (value: unknown, max = 500) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const bool = (value: unknown) => value === true;
const list = (value: unknown) => (Array.isArray(value) ? value : []);

const SCHEMES = new Set(["http:", "https:", "mailto:", "tel:"]);

function safeUrl(value: unknown, max = 900, fallback = "") {
  const raw = str(value, max);
  if (!raw) return fallback;
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  if (raw.startsWith("#")) return raw;
  try {
    const parsed = new URL(raw);
    return SCHEMES.has(parsed.protocol) ? raw : fallback;
  } catch {
    return fallback;
  }
}

function media(value: unknown): MediaRef {
  const item = (value ?? {}) as Record<string, unknown>;
  return { src: safeUrl(item.src, 800), caption: str(item.caption, 240) };
}

function download(value: unknown, index: number): Download {
  const item = (value ?? {}) as Record<string, unknown>;
  return {
    id: str(item.id, 80) || `dl_${Date.now()}_${index}`,
    label: str(item.label, 160),
    href: safeUrl(item.href, 900),
    meta: str(item.meta, 120),
    size: str(item.size, 80),
  };
}

function block(value: unknown, index: number): Block | null {
  const item = (value ?? {}) as Record<string, unknown>;
  const id = str(item.id, 80) || `blk_${Date.now()}_${index}`;
  const title = str(item.title, 200);
  const type = str(item.type, 20);

  if (type === "text") {
    const body = str(item.body, 20000);
    if (!body) return null;
    return { id, type: "text", title, body };
  }
  if (type === "features") {
    const items = list(item.items)
      .map((entry) => {
        const row = (entry ?? {}) as Record<string, unknown>;
        return { title: str(row.title, 160), text: str(row.text, 600) };
      })
      .filter((entry) => entry.title || entry.text);
    if (!items.length) return null;
    return { id, type: "features", title, items };
  }
  if (type === "gallery") {
    const images = list(item.images).map(media).filter((image) => image.src);
    if (!images.length) return null;
    return { id, type: "gallery", title, images };
  }
  if (type === "image") {
    const src = safeUrl(item.src, 900);
    if (!src) return null;
    return { id, type: "image", title, src, caption: str(item.caption, 300) };
  }
  if (type === "video") {
    const url = safeUrl(item.url, 900);
    if (!url) return null;
    return { id, type: "video", title, url, caption: str(item.caption, 300) };
  }
  if (type === "downloads") {
    const items = list(item.items).map(download).filter((entry) => entry.label && entry.href);
    if (!items.length) return null;
    return { id, type: "downloads", title, items };
  }
  return null;
}

export function sanitizeApp(payload: unknown, current: AppRecord): AppRecord {
  const data = (payload ?? {}) as Record<string, unknown>;
  const slug = str(data.slug, 90)
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return {
    ...current,
    name: str(data.name, 120) || current.name,
    slug: slug || current.slug,
    tagline: str(data.tagline, 220),
    category: str(data.category, 60) || "Inovação",
    summary: str(data.summary, 900),
    description: str(data.description, 6000),
    version: str(data.version, 40) || "1.0.0",
    platforms: list(data.platforms).map((entry) => str(entry, 40)).filter(Boolean).slice(0, 12),
    cover: safeUrl(data.cover, 900, current.cover),
    icon: safeUrl(data.icon, 900, current.icon),
    accent: str(data.accent, 20) || "#0C57B8",
    featured: bool(data.featured),
    published: bool(data.published),
    tags: list(data.tags).map((entry) => str(entry, 40)).filter(Boolean).slice(0, 20),
    gallery: list(data.gallery).map(media).filter((image) => image.src).slice(0, 40),
    downloads: list(data.downloads).map(download).filter((entry) => entry.label && entry.href).slice(0, 40),
    videoUrl: safeUrl(data.videoUrl, 900),
    blocks: list(data.blocks)
      .map(block)
      .filter((entry): entry is Block => entry !== null)
      .slice(0, 60),
    updatedAt: new Date().toISOString(),
  };
}

export function sanitizeNews(payload: unknown, current: NewsRecord): NewsRecord {
  const data = (payload ?? {}) as Record<string, unknown>;
  const slug = str(data.slug, 120)
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  const date = str(data.date, 40);

  return {
    ...current,
    title: str(data.title, 200) || current.title,
    slug: slug || current.slug,
    excerpt: str(data.excerpt, 600),
    body: str(data.body, 30000),
    category: str(data.category, 60) || "Empresa",
    image: safeUrl(data.image, 900, current.image),
    author: str(data.author, 120) || "Equipa SOLVRA",
    published: bool(data.published),
    date: !Number.isNaN(new Date(date).getTime()) && date ? new Date(date).toISOString() : current.date,
    updatedAt: new Date().toISOString(),
  };
}

export function sanitizeProject(payload: unknown, current: ProjectRecord): ProjectRecord {
  const data = (payload ?? {}) as Record<string, unknown>;
  const slug = str(data.slug, 90)
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return {
    ...current,
    title: str(data.title, 160) || current.title,
    slug: slug || current.slug,
    client: str(data.client, 160),
    clientType: str(data.clientType, 40) || "Empresa",
    sector: str(data.sector, 60),
    year: str(data.year, 10),
    summary: str(data.summary, 600),
    description: str(data.description, 12000),
    cover: safeUrl(data.cover, 900, current.cover),
    accent: str(data.accent, 20) || "#0C57B8",
    tags: list(data.tags).map((entry) => str(entry, 40)).filter(Boolean).slice(0, 20),
    results: list(data.results)
      .map((entry) => {
        const row = (entry ?? {}) as Record<string, unknown>;
        return { label: str(row.label, 80), value: str(row.value, 40) };
      })
      .filter((entry) => entry.label && entry.value)
      .slice(0, 8),
    services: list(data.services).map((entry) => str(entry, 120)).filter(Boolean).slice(0, 12),
    gallery: list(data.gallery).map(media).filter((image) => image.src).slice(0, 30),
    url: safeUrl(data.url, 900),
    document: safeUrl(data.document, 900),
    documentLabel: str(data.documentLabel, 60),
    published: bool(data.published),
    featured: bool(data.featured),
    updatedAt: new Date().toISOString(),
  };
}
