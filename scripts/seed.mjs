import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import pg from "pg";

const url = process.env.DATABASE_URL?.trim();
if (!url) {
  console.error("Defina DATABASE_URL antes de correr o seed.");
  process.exit(1);
}

const source = process.argv[2] || path.join(process.cwd(), "data", "db.json");
if (!fs.existsSync(source)) {
  console.error(
    `Não encontrei ${source}.\nArranque o site uma vez em modo JSON (npm start) para gerar o conteúdo, ou indique o caminho: npm run db:seed -- /caminho/db.json`,
  );
  process.exit(1);
}

const db = JSON.parse(fs.readFileSync(source, "utf8"));
const remote = /supabase|neon\.tech|render\.com|amazonaws\.com|sslmode=require/i.test(url);
const client = new pg.Client({
  connectionString: url,
  ssl: process.env.PGSSLMODE === "disable" ? undefined : remote ? { rejectUnauthorized: false } : undefined,
});

await client.connect();

const upsert = (table, columns) => {
  const params = columns.map((_, index) => `$${index + 1}`).join(", ");
  const updates = columns
    .filter((column) => column !== "id")
    .map((column) => `${column} = excluded.${column}`)
    .join(", ");
  return `insert into public.${table} (${columns.join(", ")}) values (${params})
    on conflict (id) do update set ${updates}`;
};

try {
  await client.query("begin");

  const appSql = upsert("apps", [
    "id", "slug", "name", "tagline", "category", "summary", "description", "version", "platforms",
    "cover", "icon", "accent", "featured", "published", "tags", "gallery", "downloads", "video_url",
    "blocks", "created_at", "updated_at",
  ]);
  for (const app of db.apps ?? []) {
    await client.query(appSql, [
      app.id, app.slug, app.name, app.tagline, app.category, app.summary, app.description, app.version,
      app.platforms ?? [], app.cover, app.icon, app.accent, app.featured, app.published, app.tags ?? [],
      JSON.stringify(app.gallery ?? []), JSON.stringify(app.downloads ?? []), app.videoUrl ?? "",
      JSON.stringify(app.blocks ?? []), app.createdAt, app.updatedAt,
    ]);
  }

  const newsSql = upsert("news", [
    "id", "slug", "title", "excerpt", "body", "category", "image", "author", "published", "date",
    "created_at", "updated_at",
  ]);
  for (const item of db.news ?? []) {
    await client.query(newsSql, [
      item.id, item.slug, item.title, item.excerpt, item.body, item.category, item.image, item.author,
      item.published, item.date, item.createdAt, item.updatedAt,
    ]);
  }

  const gallerySql = upsert("gallery", [
    "id", "title", "caption", "src", "placement", "published", "position", "created_at",
  ]);
  for (const item of db.gallery ?? []) {
    await client.query(gallerySql, [
      item.id, item.title, item.caption, item.src, item.placement, item.published, item.order,
      item.createdAt,
    ]);
  }

  const messageSql = upsert("messages", [
    "id", "name", "email", "company", "subject", "body", "read", "created_at",
  ]);
  for (const item of db.messages ?? []) {
    await client.query(messageSql, [
      item.id, item.name, item.email, item.company, item.subject, item.body, item.read, item.createdAt,
    ]);
  }

  const settings = db.settings ?? {};
  await client.query(
    upsert("site_settings", [
      "id", "legal_name", "nif", "email", "sales_email", "support_email", "phone", "address", "city",
      "country", "hours", "timezone", "social", "partners", "updated_at",
    ]),
    [
      true, settings.legalName ?? "", settings.nif ?? "", settings.email ?? "", settings.salesEmail ?? "",
      settings.supportEmail ?? "", settings.phone ?? "", settings.address ?? "", settings.city ?? "",
      settings.country ?? "", settings.hours ?? "", settings.timezone ?? "",
      JSON.stringify(settings.social ?? {}), JSON.stringify(settings.partners ?? []),
      settings.updatedAt ?? new Date().toISOString(),
    ],
  );

  if (db.admin?.email) {
    await client.query(
      `insert into public.admin_users (email, password_hash, updated_at) values ($1, $2, $3)
       on conflict (email) do update set password_hash = excluded.password_hash, updated_at = excluded.updated_at`,
      [db.admin.email, db.admin.passwordHash ?? "", db.admin.updatedAt ?? new Date().toISOString()],
    );
  }

  await client.query(
    "insert into public.site_meta (id, created_at) values (true, $1) on conflict (id) do nothing",
    [db.meta?.createdAt ?? new Date().toISOString()],
  );

  const uid = process.env.ADMIN_UID?.trim();
  if (uid) {
    await client.query(
      `insert into public.admins (uid, email, role) values ($1, $2, 'owner')
       on conflict (uid) do update set email = excluded.email`,
      [uid, (process.env.ADMIN_EMAIL || db.admin?.email || "").toLowerCase()],
    );
  }

  await client.query("commit");
  console.log(`Seed concluído: ${db.apps?.length ?? 0} aplicações, ${db.news?.length ?? 0} notícias, ${db.gallery?.length ?? 0} imagens.`);
} catch (error) {
  await client.query("rollback");
  throw error;
} finally {
  await client.end();
}

process.exit(0);
