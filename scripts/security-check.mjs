// Verificação rápida de segurança contra um ambiente publicado.
// Uso: node scripts/security-check.mjs [https://exemplo.pt]
const BASE = (process.argv[2] || "https://solvra-angola.vercel.app").replace(/\/$/, "");

const results = [];
const add = (name, ok, detail = "") => results.push({ name, ok, detail });

async function head(path, init) {
  try {
    const res = await fetch(`${BASE}${path}`, { redirect: "manual", ...init });
    return res;
  } catch (error) {
    return { status: 0, headers: new Headers(), error };
  }
}

async function main() {
  const home = await head("/");
  const h = home.headers;
  add("HTTPS responde", home.status === 200, `HTTP ${home.status}`);
  add("HSTS ativo", Boolean(h.get("strict-transport-security")), h.get("strict-transport-security") || "ausente");
  add("CSP presente", Boolean(h.get("content-security-policy")));
  add("nosniff", h.get("x-content-type-options") === "nosniff");
  add("Sem X-Frame-Options", h.get("x-frame-options") === "DENY");
  add("Sem X-Powered-By", !h.get("x-powered-by"));
  add("Referrer-Policy", Boolean(h.get("referrer-policy")), h.get("referrer-policy") || "ausente");

  const insecure = await head("/", {}).catch(() => null);
  add("Sem chaves no HTML", !/eyJhbGciOiJIUzI1NiIs|service_role/.test(await (await fetch(`${BASE}/`)).text()));

  const admin = await head("/admin");
  add("Admin redireciona sem sessão", admin.status === 307 || admin.status === 308, `HTTP ${admin.status}`);
  const api = await head("/api/admin/settings");
  add("API admin exige sessão", api.status === 401, `HTTP ${api.status}`);

  const csrf = await head("/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "https://evil.example" },
    body: "{}",
  });
  add("CSRF bloqueado", csrf.status === 403, `HTTP ${csrf.status}`);

  const badJson = await head("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: "x" });
  add("Validação no servidor", badJson.status === 400, `HTTP ${badJson.status}`);

  for (const path of ["/.env", "/data/config.json", "/.git/config", "/package.json"]) {
    const res = await head(path);
    add(`Ficheiro não exposto ${path}`, res.status === 404, `HTTP ${res.status}`);
  }

  const width = Math.max(...results.map((r) => r.name.length));
  for (const r of results) {
    console.log(`${r.ok ? "OK  " : "FALHA"}  ${r.name.padEnd(width)}  ${r.detail}`);
  }
  const failures = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failures.length}/${results.length} verificações passaram.`);
  process.exit(failures.length ? 1 : 0);
}

main();
