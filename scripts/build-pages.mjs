#!/usr/bin/env node
// Espelha as páginas públicas do site para HTML estático (GitHub Pages).
// O conteúdo continua canónico no domínio principal; cada página aponta para lá.

import { copyFile, mkdir, readdir, writeFile, rm } from "node:fs/promises";
import { dirname, join } from "node:path";

const ORIGIN = (process.env.SITE_ORIGIN || "https://solvra-angola.vercel.app").replace(/\/+$/, "");
const OUT = "pages-dist";
const SELF_CANONICAL = process.env.PAGES_SELF_CANONICAL === "1";
const PAGES_BASE = (process.env.PAGES_BASE_URL || "").replace(/\/+$/, "");
const SKIP = new Set(["/sorteio", "/pesquisa"]);

function absolute(html) {
  return html
    .replace(/(href|src)="\/(?!\/)/g, `$1="${ORIGIN}/`)
    .replace(/url\(\/(?!\/)/g, `url(${ORIGIN}/`);
}

function stripScripts(html) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<link[^>]+as="script"[^>]*>/gi, "")
    .replace(/<link[^>]+rel="preload"[^>]+\.js[^>]*>/gi, "");
}

function canonicalFor(path) {
  if (SELF_CANONICAL && PAGES_BASE) return `${PAGES_BASE}${path === "/" ? "/" : path}`;
  return `${ORIGIN}${path === "/" ? "" : path}`;
}

function withCanonical(html, url) {
  const tag = `<link rel="canonical" href="${url}"/>`;
  return html.includes('rel="canonical"')
    ? html.replace(/<link rel="canonical"[^>]*>/, tag)
    : html.replace("</head>", `${tag}</head>`);
}

async function routes() {
  const response = await fetch(`${ORIGIN}/sitemap.xml`);
  if (!response.ok) throw new Error(`sitemap ${response.status}`);
  const xml = await response.text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((match) => new URL(match[1]).pathname)
    .filter((path) => !SKIP.has(path));
}

async function main() {
  await rm(OUT, { recursive: true, force: true });
  const list = await routes();
  let ok = 0;

  for (const path of list) {
    const url = `${ORIGIN}${path}`;
    const response = await fetch(url);
    if (!response.ok) {
      console.warn(`falhou ${path} (${response.status})`);
      continue;
    }

    const html = withCanonical(absolute(stripScripts(await response.text())), canonicalFor(path));
    const file = path === "/" ? join(OUT, "index.html") : join(OUT, path.replace(/\/$/, ""), "index.html");
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, html);
    ok += 1;
  }

  const home = await fetch(`${ORIGIN}/`);
  const notFound = withCanonical(absolute(stripScripts(await home.text())), canonicalFor("/"));
  await writeFile(join(OUT, "404.html"), notFound);

  await writeFile(
    join(OUT, "robots.txt"),
    `User-Agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`,
  );

  for (const name of await readdir("public")) {
    if (/^(google|yandex|BingSiteAuth)[\w-]*\.(html|txt)$/.test(name)) {
      await copyFile(join("public", name), join(OUT, name));
    }
  }

  await writeFile(join(OUT, ".nojekyll"), "");
  console.log(`${ok} páginas espelhadas de ${ORIGIN} (canonical: ${SELF_CANONICAL && PAGES_BASE ? PAGES_BASE : ORIGIN})`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
