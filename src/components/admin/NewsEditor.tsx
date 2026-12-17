"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useUnsavedGuard } from "./useUnsavedGuard";
import type { NewsRecord } from "@/lib/types";

export default function NewsEditor({ initial }: { initial: NewsRecord }) {
  const router = useRouter();
  const [item, setItem] = useState<NewsRecord>(initial);
  const [status, setStatus] = useState<{ kind: "idle" | "saving" | "saved" | "error"; text?: string }>({ kind: "idle" });

  const [dirty, setDirty] = useState(false);
  useUnsavedGuard(dirty);

  function set<K extends keyof NewsRecord>(key: K, value: NewsRecord[K]) {
    setDirty(true);
    setItem((current) => ({ ...current, [key]: value }));
  }

  async function upload(file: File) {
    const body = new FormData();
    body.append("file", file);
    const response = await fetch("/api/admin/upload", { method: "POST", body });
    const payload = await response.json();
    if (response.ok) set("image", payload.url);
    else alert(payload.error || "Falha no carregamento.");
  }

  async function save() {
    setStatus({ kind: "saving" });
    try {
      const response = await fetch(`/api/admin/news/${item.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Não foi possível guardar.");
      setItem(payload.news as NewsRecord);
      setDirty(false);
      setStatus({ kind: "saved", text: "Notícia guardada." });
      router.refresh();
    } catch (error) {
      setStatus({ kind: "error", text: error instanceof Error ? error.message : "Erro ao guardar." });
    }
  }

  async function remove() {
    if (!window.confirm("Eliminar esta notícia?")) return;
    const response = await fetch(`/api/admin/news/${item.id}`, { method: "DELETE" });
    if (response.ok) {
      router.push("/admin/noticias");
      router.refresh();
    }
  }

  return (
    <div>
      <div className="admin-top">
        <div>
          <h1>{item.title || "Notícia"}</h1>
          <p>
            {item.published ? "Publicada" : "Rascunho"} · /noticias/{item.slug}
          </p>
        </div>
        <div className="admin-actions">
          {item.published && (
            <Link href={`/noticias/${item.slug}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
              Ver página ↗
            </Link>
          )}
          <button type="button" className="btn btn-primary btn-sm" onClick={save} disabled={status.kind === "saving"}>
            {status.kind === "saving" ? "A guardar…" : "Guardar"}
          </button>
          <button type="button" className="btn btn-danger btn-sm" onClick={remove}>
            Eliminar
          </button>
        </div>
      </div>

      {status.kind === "saved" && <div className="alert">{status.text}</div>}
      {status.kind === "error" && <div className="alert error">{status.text}</div>}

      <div className="admin-card">
        <div className="admin-form-grid">
          <label className="admin-label">
            Título
            <input value={item.title} onChange={(event) => set("title", event.target.value)} />
          </label>
          <div className="two">
            <label className="admin-label">
              Endereço (slug)
              <input value={item.slug} onChange={(event) => set("slug", event.target.value)} />
            </label>
            <label className="admin-label">
              Categoria
              <select value={item.category} onChange={(event) => set("category", event.target.value)}>
                {["Empresa", "Produtos", "Inovação", "Proteção", "Finança", "Acessibilidade"].map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="two">
            <label className="admin-label">
              Data
              <input
                type="date"
                value={new Date(item.date).toISOString().slice(0, 10)}
                onChange={(event) => set("date", new Date(event.target.value).toISOString())}
              />
            </label>
            <label className="admin-label">
              Autor
              <input value={item.author} onChange={(event) => set("author", event.target.value)} />
            </label>
          </div>
          <label className="admin-label">
            Resumo
            <textarea value={item.excerpt} onChange={(event) => set("excerpt", event.target.value)} style={{ minHeight: 80 }} />
          </label>
          <label className="admin-label">
            Corpo da notícia
            <span className="help">Separe parágrafos com uma linha em branco.</span>
            <textarea value={item.body} onChange={(event) => set("body", event.target.value)} style={{ minHeight: 260 }} />
          </label>
          <label className="admin-label">
            Imagem de capa
            <input value={item.image} onChange={(event) => set("image", event.target.value)} placeholder="/media/…" />
          </label>
          <div className="upload-drop">
            <input
              type="file"
              accept="image/*"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void upload(file);
                event.target.value = "";
              }}
            />
            <div>Carregar imagem</div>
          </div>
          {item.image && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={item.image} alt="" style={{ maxWidth: 320, border: "1px solid #e1e6ef" }} />
          )}
          <label style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 14 }}>
            <input type="checkbox" checked={item.published} onChange={(event) => set("published", event.target.checked)} style={{ width: 16, height: 16 }} />
            Publicar no site
          </label>
        </div>
      </div>

      <div className="admin-actions" style={{ marginTop: 20 }}>
        <button type="button" className="btn btn-primary" onClick={save}>
          Guardar notícia
        </button>
        <Link href="/admin/noticias" className="btn btn-ghost">
          Voltar à lista
        </Link>
      </div>
    </div>
  );
}
