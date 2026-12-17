import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import pg from "pg";

const directory = path.join(process.cwd(), "supabase", "migrations");
const url = process.env.DATABASE_URL?.trim();

if (!url) {
  console.error("Defina DATABASE_URL antes de correr as migrações.");
  process.exit(1);
}

const remote = /supabase|neon\.tech|render\.com|amazonaws\.com|sslmode=require/i.test(url);
const client = new pg.Client({
  connectionString: url,
  ssl: process.env.PGSSLMODE === "disable" ? undefined : remote ? { rejectUnauthorized: false } : undefined,
});

await client.connect();

try {
  await client.query(`create table if not exists public.schema_migrations (
    version text primary key,
    applied_at timestamptz not null default now()
  )`);

  const applied = new Set(
    (await client.query("select version from public.schema_migrations")).rows.map((row) => row.version),
  );

  const files = fs
    .readdirSync(directory)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  for (const file of files) {
    if (applied.has(file)) {
      console.log(`= ${file} (já aplicada)`);
      continue;
    }
    const sql = fs.readFileSync(path.join(directory, file), "utf8");
    await client.query("begin");
    try {
      await client.query(sql);
      await client.query("insert into public.schema_migrations (version) values ($1)", [file]);
      await client.query("commit");
      console.log(`+ ${file}`);
    } catch (error) {
      await client.query("rollback");
      throw error;
    }
  }
  console.log("Migrações concluídas.");
} finally {
  await client.end();
}

process.exit(0);
