import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import pg from "pg";

// Carrega o conteúdo de demonstração (scripts/demo-data.json) na base de dados.
// Uso: npm run db:demo — apenas para ambientes de teste/apresentação.

const url = process.env.DATABASE_URL?.trim();
if (!url) {
  console.error("Defina DATABASE_URL. Em modo JSON use SOLVRA_DEMO=1 ao arrancar o site.");
  process.exit(1);
}

const source = path.join(process.cwd(), "scripts", "demo-data.json");
if (!fs.existsSync(source)) {
  console.error(`Não encontrei ${source}.`);
  process.exit(1);
}

const data = JSON.parse(fs.readFileSync(source, "utf8"));
const remote = /supabase|neon\.tech|render\.com|amazonaws\.com|sslmode=require/i.test(url);
const client = new pg.Client({
  connectionString: url,
  ssl: process.env.PGSSLMODE === "disable" ? undefined : remote ? { rejectUnauthorized: false } : undefined,
});

await client.connect();

const insert = async (table, rows, columns) => {
  if (!rows?.length) return 0;
  const params = columns.map((_, index) => `$${index + 1}`).join(", ");
  const sql = `insert into public.${table} (${columns.join(", ")}) values (${params})
    on conflict (id) do update set ${columns
      .filter((column) => column !== "id")
      .map((column) => `${column} = excluded.${column}`)
      .join(", ")}`;
  const json = new Set(["gallery", "downloads", "blocks", "images", "meta"]);
  for (const row of rows) {
    await client.query(
      sql,
      columns.map((column) => {
        const value = row[column];
        return json.has(column) && value !== null && typeof value === "object"
          ? JSON.stringify(value)
          : value;
      }),
    );
  }
  return rows.length;
};

try {
  await client.query("begin");
  await client.query("select set_config('app.actor', $1, true)", ["demo"]);
  const apps = await insert("apps", data.apps, [
    "id", "slug", "name", "tagline", "category", "summary", "description", "version", "platforms",
    "cover", "icon", "accent", "featured", "published", "tags", "gallery", "downloads", "video_url", "blocks",
  ]);
  const news = await insert("news", data.news, [
    "id", "slug", "title", "excerpt", "body", "category", "image", "author", "published", "date",
  ]);
  const gallery = await insert("gallery", data.gallery, [
    "id", "title", "caption", "src", "placement", "published", "position",
  ]);
  await client.query("commit");
  console.log(`Demonstração carregada: ${apps} aplicações, ${news} notícias, ${gallery} imagens.`);
} catch (error) {
  await client.query("rollback");
  console.error("Falha ao carregar a demonstração:", error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
