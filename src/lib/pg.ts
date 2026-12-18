import { Pool, type PoolClient } from "pg";
import type {
  AppRecord,
  Block,
  Database,
  Download,
  GalleryItem,
  GalleryPlacement,
  MediaRef,
  MessageRecord,
  NewsRecord,
  ProjectRecord,
  SiteSettings,
} from "./types";
import { loadDeployConfig } from "./config";

loadDeployConfig();

const LOCK_KEY = 918_273_645;

let pool: Pool | undefined;

export function postgresEnabled() {
  return Boolean(process.env.DATABASE_URL?.trim());
}

function sslFor(url: string) {
  const mode = (process.env.PGSSLMODE || "").toLowerCase();
  if (mode === "disable") return undefined;
  const remote = /supabase|neon\.tech|render\.com|amazonaws\.com|sslmode=require/i.test(url);
  if (mode === "require" || remote) return { rejectUnauthorized: false };
  return undefined;
}

export function getPool() {
  if (!pool) {
    const url = process.env.DATABASE_URL?.trim();
    if (!url) throw new Error("DATABASE_URL não está definido.");
    pool = new Pool({
      connectionString: url,
      ssl: sslFor(url),
      max: Number(process.env.PGPOOL_MAX || 2),
      idleTimeoutMillis: 5_000,
      allowExitOnIdle: true,
      connectionTimeoutMillis: 10_000,
    });
  }
  return pool;
}

const text = (value: unknown) => (value == null ? "" : String(value));
const iso = (value: unknown) =>
  value instanceof Date ? value.toISOString() : text(value) || new Date(0).toISOString();
const list = <T>(value: unknown) => (Array.isArray(value) ? (value as T[]) : []);

type Row = Record<string, unknown>;

function toApp(row: Row): AppRecord {
  return {
    id: text(row.id),
    slug: text(row.slug),
    name: text(row.name),
    tagline: text(row.tagline),
    category: text(row.category),
    summary: text(row.summary),
    description: text(row.description),
    version: text(row.version),
    platforms: list<string>(row.platforms),
    cover: text(row.cover),
    icon: text(row.icon),
    accent: text(row.accent),
    featured: Boolean(row.featured),
    published: Boolean(row.published),
    tags: list<string>(row.tags),
    gallery: list<MediaRef>(row.gallery),
    downloads: list<Download>(row.downloads),
    videoUrl: text(row.video_url),
    blocks: list<Block>(row.blocks),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

function fromApp(app: AppRecord) {
  return [
    app.id,
    app.slug,
    app.name,
    app.tagline,
    app.category,
    app.summary,
    app.description,
    app.version,
    app.platforms ?? [],
    app.cover,
    app.icon,
    app.accent,
    app.featured,
    app.published,
    app.tags ?? [],
    JSON.stringify(app.gallery ?? []),
    JSON.stringify(app.downloads ?? []),
    app.videoUrl,
    JSON.stringify(app.blocks ?? []),
    app.createdAt,
    app.updatedAt,
  ];
}

const APP_COLUMNS = [
  "id",
  "slug",
  "name",
  "tagline",
  "category",
  "summary",
  "description",
  "version",
  "platforms",
  "cover",
  "icon",
  "accent",
  "featured",
  "published",
  "tags",
  "gallery",
  "downloads",
  "video_url",
  "blocks",
  "created_at",
  "updated_at",
] as const;

function toNews(row: Row): NewsRecord {
  return {
    id: text(row.id),
    slug: text(row.slug),
    title: text(row.title),
    excerpt: text(row.excerpt),
    body: text(row.body),
    category: text(row.category),
    image: text(row.image),
    author: text(row.author),
    published: Boolean(row.published),
    date: iso(row.date),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

function fromNews(item: NewsRecord) {
  return [
    item.id,
    item.slug,
    item.title,
    item.excerpt,
    item.body,
    item.category,
    item.image,
    item.author,
    item.published,
    item.date,
    item.createdAt,
    item.updatedAt,
  ];
}

const NEWS_COLUMNS = [
  "id",
  "slug",
  "title",
  "excerpt",
  "body",
  "category",
  "image",
  "author",
  "published",
  "date",
  "created_at",
  "updated_at",
] as const;

function toProject(row: Row): ProjectRecord {
  return {
    id: text(row.id),
    slug: text(row.slug),
    title: text(row.title),
    client: text(row.client),
    clientType: text(row.client_type),
    sector: text(row.sector),
    year: text(row.year),
    summary: text(row.summary),
    description: text(row.description),
    cover: text(row.cover),
    accent: text(row.accent),
    tags: list<string>(row.tags),
    results: list<{ label: string; value: string }>(row.results),
    services: list<string>(row.services),
    gallery: list<MediaRef>(row.gallery),
    url: text(row.url),
    document: text(row.document),
    documentLabel: text(row.document_label),
    published: Boolean(row.published),
    featured: Boolean(row.featured),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

function fromProject(item: ProjectRecord) {
  return [
    item.id,
    item.slug,
    item.title,
    item.client,
    item.clientType,
    item.sector,
    item.year,
    item.summary,
    item.description,
    item.cover,
    item.accent,
    item.tags ?? [],
    JSON.stringify(item.results ?? []),
    item.services ?? [],
    JSON.stringify(item.gallery ?? []),
    item.url,
    item.document ?? "",
    item.documentLabel ?? "",
    item.published,
    item.featured,
    item.createdAt,
    item.updatedAt,
  ];
}

const PROJECT_COLUMNS = [
  "id",
  "slug",
  "title",
  "client",
  "client_type",
  "sector",
  "year",
  "summary",
  "description",
  "cover",
  "accent",
  "tags",
  "results",
  "services",
  "gallery",
  "url",
  "document",
  "document_label",
  "published",
  "featured",
  "created_at",
  "updated_at",
] as const;

function toMessage(row: Row): MessageRecord {
  return {
    id: text(row.id),
    name: text(row.name),
    email: text(row.email),
    company: text(row.company),
    subject: text(row.subject),
    body: text(row.body),
    createdAt: iso(row.created_at),
    read: Boolean(row.read),
  };
}

function fromMessage(item: MessageRecord) {
  return [item.id, item.name, item.email, item.company, item.subject, item.body, item.read, item.createdAt];
}

const MESSAGE_COLUMNS = [
  "id",
  "name",
  "email",
  "company",
  "subject",
  "body",
  "read",
  "created_at",
] as const;

function toGallery(row: Row): GalleryItem {
  return {
    id: text(row.id),
    title: text(row.title),
    caption: text(row.caption),
    src: text(row.src),
    placement: text(row.placement) as GalleryPlacement,
    published: Boolean(row.published),
    order: Number(row.position ?? 0),
    createdAt: iso(row.created_at),
  };
}

function fromGallery(item: GalleryItem) {
  return [item.id, item.title, item.caption, item.src, item.placement, item.published, item.order, item.createdAt];
}

const GALLERY_COLUMNS = [
  "id",
  "title",
  "caption",
  "src",
  "placement",
  "published",
  "position",
  "created_at",
] as const;

function toSettings(row: Row | undefined, fallback: SiteSettings): SiteSettings {
  if (!row) return fallback;
  return {
    legalName: text(row.legal_name),
    nif: text(row.nif),
    email: text(row.email),
    salesEmail: text(row.sales_email),
    supportEmail: text(row.support_email),
    phone: text(row.phone),
    address: text(row.address),
    city: text(row.city),
    country: text(row.country),
    hours: text(row.hours),
    timezone: text(row.timezone),
    social: { ...fallback.social, ...((row.social ?? {}) as SiteSettings["social"]) },
    partners: list(row.partners),
    updatedAt: iso(row.updated_at),
  };
}

function fromSettings(settings: SiteSettings) {
  return [
    true,
    settings.legalName,
    settings.nif,
    settings.email,
    settings.salesEmail,
    settings.supportEmail,
    settings.phone,
    settings.address,
    settings.city,
    settings.country,
    settings.hours,
    settings.timezone,
    JSON.stringify(settings.social ?? {}),
    JSON.stringify(settings.partners ?? []),
    settings.updatedAt,
  ];
}

const SETTINGS_COLUMNS = [
  "id",
  "legal_name",
  "nif",
  "email",
  "sales_email",
  "support_email",
  "phone",
  "address",
  "city",
  "country",
  "hours",
  "timezone",
  "social",
  "partners",
  "updated_at",
] as const;

function upsertSql(table: string, columns: readonly string[]) {
  const params = columns.map((_, index) => `$${index + 1}`).join(", ");
  const updates = columns
    .filter((column) => column !== "id")
    .map((column) => `${column} = excluded.${column}`)
    .join(", ");
  return `insert into public.${table} (${columns.join(", ")}) values (${params})
    on conflict (id) do update set ${updates}`;
}

const UPSERTS = {
  apps: upsertSql("apps", APP_COLUMNS),
  projects: upsertSql("projects", PROJECT_COLUMNS),
  news: upsertSql("news", NEWS_COLUMNS),
  messages: upsertSql("messages", MESSAGE_COLUMNS),
  gallery: upsertSql("gallery", GALLERY_COLUMNS),
  settings: upsertSql("site_settings", SETTINGS_COLUMNS),
};

type Snapshot = {
  apps: Map<string, string>;
  projects: Map<string, string>;
  news: Map<string, string>;
  messages: Map<string, string>;
  gallery: Map<string, string>;
  settings: string;
};

function snapshot(db: Database): Snapshot {
  const index = <T extends { id: string }>(items: T[]) =>
    new Map(items.map((item) => [item.id, JSON.stringify(item)]));
  return {
    apps: index(db.apps),
    projects: index(db.projects),
    news: index(db.news),
    messages: index(db.messages),
    gallery: index(db.gallery),
    settings: JSON.stringify(db.settings),
  };
}

async function syncRows<T extends { id: string }>(
  client: PoolClient,
  table: "apps" | "projects" | "news" | "messages" | "gallery",
  before: Map<string, string>,
  after: T[],
  toRow: (item: T) => unknown[],
) {
  const seen = new Set<string>();
  for (const item of after) {
    seen.add(item.id);
    const serialized = JSON.stringify(item);
    if (before.get(item.id) === serialized) continue;
    await client.query(UPSERTS[table], toRow(item));
  }
  const removed = [...before.keys()].filter((id) => !seen.has(id));
  if (removed.length) {
    await client.query(`delete from public.${table} where id = any($1::text[])`, [removed]);
  }
}

async function persist(client: PoolClient, before: Snapshot, db: Database) {
  await syncRows(client, "apps", before.apps, db.apps, fromApp);
  await syncRows(client, "projects", before.projects, db.projects, fromProject);
  await syncRows(client, "news", before.news, db.news, fromNews);
  await syncRows(client, "messages", before.messages, db.messages, fromMessage);
  await syncRows(client, "gallery", before.gallery, db.gallery, fromGallery);

  const settings = JSON.stringify(db.settings);
  if (settings !== before.settings) {
    await client.query(UPSERTS.settings, fromSettings(db.settings));
  }
  await client.query(
    "insert into public.site_meta (id, created_at) values (true, $1) on conflict (id) do nothing",
    [db.meta.createdAt],
  );
  if (db.admin.passwordHash || db.admin.email) {
    await client.query(
      `insert into public.admin_users (email, password_hash, updated_at) values ($1, $2, $3)
       on conflict (email) do update set password_hash = excluded.password_hash, updated_at = excluded.updated_at`,
      [db.admin.email, db.admin.passwordHash, db.admin.updatedAt],
    );
  }
}

const EMPTY_SNAPSHOT: Snapshot = {
  apps: new Map(),
  projects: new Map(),
  news: new Map(),
  messages: new Map(),
  gallery: new Map(),
  settings: "",
};

async function load(client: PoolClient, fallbackSettings: () => SiteSettings): Promise<Database | null> {
  const { rows } = await client.query<{
    apps: Row[];
    projects: Row[];
    news: Row[];
    messages: Row[];
    gallery: Row[];
    settings: Row | null;
    meta: Row | null;
    admin: Row | null;
  }>(
    `select
       coalesce((select json_agg(a order by a.created_at desc) from public.apps a), '[]'::json) as apps,
       coalesce((select json_agg(p order by p.year desc, p.title) from public.projects p), '[]'::json) as projects,
       coalesce((select json_agg(n order by n.date desc) from public.news n), '[]'::json) as news,
       coalesce((select json_agg(m order by m.created_at desc) from public.messages m), '[]'::json) as messages,
       coalesce((select json_agg(g order by g.created_at asc) from public.gallery g), '[]'::json) as gallery,
       (select row_to_json(s) from public.site_settings s where s.id = true) as settings,
       (select row_to_json(x) from public.site_meta x where x.id = true) as meta,
       (select row_to_json(u) from (
          select * from public.admin_users order by updated_at desc limit 1
        ) u) as admin`,
  );

  const snap = rows[0];
  const apps = snap?.apps ?? [];
  const projects = snap?.projects ?? [];
  const news = snap?.news ?? [];
  const messages = snap?.messages ?? [];
  const gallery = snap?.gallery ?? [];
  const settings = snap?.settings ?? null;
  const meta = snap?.meta ?? null;
  const admin = snap?.admin ?? null;

  const empty =
    apps.length === 0 &&
    projects.length === 0 &&
    news.length === 0 &&
    gallery.length === 0 &&
    !settings &&
    !admin;

  if (empty) return null;

  return {
    admin: {
      email: text(admin?.email),
      passwordHash: text(admin?.password_hash),
      updatedAt: iso(admin?.updated_at),
    },
    apps: apps.map(toApp),
    projects: projects.map(toProject),
    news: news.map(toNews),
    messages: messages.map(toMessage),
    settings: toSettings(settings ?? undefined, fallbackSettings()),
    gallery: gallery.map(toGallery),
    meta: { createdAt: iso(meta?.created_at) },
  };
}

export async function pgRead(seed: () => Database, fallbackSettings: () => SiteSettings) {
  const client = await getPool().connect();
  try {
    const existing = await load(client, fallbackSettings);
    if (existing) return { db: existing, seeded: false };
  } finally {
    client.release();
  }

  const seedClient = await getPool().connect();
  try {
    await seedClient.query("begin");
    await seedClient.query("select pg_advisory_xact_lock($1)", [LOCK_KEY]);
    const existing = await load(seedClient, fallbackSettings);
    if (existing) {
      await seedClient.query("commit");
      return { db: existing, seeded: false };
    }
    const fresh = seed();
    await persist(seedClient, EMPTY_SNAPSHOT, fresh);
    await seedClient.query("commit");
    return { db: fresh, seeded: true };
  } catch (error) {
    await seedClient.query("rollback");
    throw error;
  } finally {
    seedClient.release();
  }
}

export async function pgWrite<T>(mutator: (db: Database) => T, fallbackSettings: () => SiteSettings) {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    await client.query("select pg_advisory_xact_lock($1)", [LOCK_KEY]);
    const current = await load(client, fallbackSettings);
    if (!current) throw new Error("Base de dados vazia. Execute npm run db:seed.");
    const before = snapshot(current);
    const draft = structuredClone(current);
    const result = mutator(draft);
    await persist(client, before, draft);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function pgPing() {
  const client = await getPool().connect();
  try {
    await client.query("select 1");
    return true;
  } finally {
    client.release();
  }
}

export async function pgAdminsTableExists() {
  const client = await getPool().connect();
  try {
    const { rows } = await client.query<{ exists: boolean }>(
      "select to_regclass('public.admins') is not null as exists",
    );
    return Boolean(rows[0]?.exists);
  } finally {
    client.release();
  }
}

export async function pgSetAdminEmail(uid: string, email: string) {
  const client = await getPool().connect();
  try {
    await client.query("update public.admins set email = $2 where uid = $1", [uid, email]);
  } finally {
    client.release();
  }
}

export async function pgIsAuthorizedAdmin(uid: string) {
  const client = await getPool().connect();
  try {
    const { rowCount } = await client.query("select 1 from public.admins where uid = $1", [uid]);
    return (rowCount ?? 0) > 0;
  } finally {
    client.release();
  }
}
