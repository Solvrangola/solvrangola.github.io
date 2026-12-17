#!/usr/bin/env node
// Notifica o IndexNow (Bing, Yandex, Seznam) das páginas publicadas.
import { readFileSync, readdirSync } from "node:fs";

const ORIGIN = (process.env.SITE_ORIGIN || "https://solvra-angola.vercel.app").replace(/\/+$/, "");
const keyFile = readdirSync("public").find((name) => /^[a-f0-9]{32}\.txt$/.test(name));
if (!keyFile) throw new Error("falta a chave IndexNow em public/");

const key = readFileSync(`public/${keyFile}`, "utf8").trim();
const xml = await (await fetch(`${ORIGIN}/sitemap.xml`)).text();
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);

const response = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(ORIGIN).host, key, keyLocation: `${ORIGIN}/${keyFile}`, urlList: urls }),
});

console.log(`IndexNow ${response.status} — ${urls.length} URLs submetidas`);
