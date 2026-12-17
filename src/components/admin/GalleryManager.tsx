"use client";

import { useState } from "react";
import { PLACEMENTS, PLACEMENT_LABELS } from "@/lib/gallery-options";
import type { GalleryItem, GalleryPlacement } from "@/lib/types";

type Draft = {
  file: File | null;
  title: string;
  caption: string;
  placement: GalleryPlacement;
};

const emptyDraft: Draft = { file: null, title: "", caption: "", placement: "galeria" };

export default function GalleryManager({ initial }: { initial: GalleryItem[] }) {
  const [items, setItems] = useState<GalleryItem[]>(initial);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  async function add() {
    if (!draft.file) {
      setStatus({ kind: "error", text: "Escolha uma imagem." });
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      const body = new FormData();
      body.append("file", draft.file);
      const upload = await fetch("/api/admin/upload", { method: "POST", body });
      const uploaded = await upload.json();
      if (!upload.ok) throw new Error(uploaded.error ?? "Falha no carregamento.");

      const response = await fetch("/api/admin/gallery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...draft, src: uploaded.url, order: items.length + 1 }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível adicionar.");
      setItems((current) => [...current, data.item]);
      setDraft(emptyDraft);
      setStatus({ kind: "ok", text: "Imagem adicionada." });
    } catch (error) {
      setStatus({ kind: "error", text: error instanceof Error ? error.message : "Erro ao adicionar." });
    } finally {
      setBusy(false);
    }
  }

  async function save(item: GalleryItem) {
    setBusy(true);
    setStatus(null);
    try {
      const response = await fetch(`/api/admin/gallery/${item.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível guardar.");
      setItems((current) => current.map((entry) => (entry.id === item.id ? data.item : entry)));
      setStatus({ kind: "ok", text: "Alterações guardadas." });
    } catch (error) {
      setStatus({ kind: "error", text: error instanceof Error ? error.message : "Erro ao guardar." });
    } finally {
      setBusy(false);
    }
  }

  async function remove(item: GalleryItem) {
    if (!window.confirm(`Eliminar "${item.title}"?`)) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/gallery/${item.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Não foi possível eliminar.");
      setItems((current) => current.filter((entry) => entry.id !== item.id));
      setStatus({ kind: "ok", text: "Imagem eliminada." });
    } catch (error) {
      setStatus({ kind: "error", text: error instanceof Error ? error.message : "Erro ao eliminar." });
    } finally {
      setBusy(false);
    }
  }

  const patch = (id: string, change: Partial<GalleryItem>) =>
    setItems((current) => current.map((entry) => (entry.id === id ? { ...entry, ...change } : entry)));

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div className="admin-card">
        <h2>Adicionar imagem</h2>
        <p className="hint">
          Galeria: página /galeria. Carrossel: imagens do rodapé que mudam a cada 3 segundos. Faixa: grelha
          fixa por baixo do carrossel. 
        </p>
        <div className="admin-form-grid">
          <div className="two">
            <label className="admin-label">
              Título
              <input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
            </label>
            <label className="admin-label">
              Onde aparece
              <select
                value={draft.placement}
                onChange={(event) => setDraft({ ...draft, placement: event.target.value as GalleryPlacement })}
              >
                {PLACEMENTS.map((placement) => (
                  <option key={placement} value={placement}>
                    {PLACEMENT_LABELS[placement]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="admin-label two">
            Legenda
            <input value={draft.caption} onChange={(event) => setDraft({ ...draft, caption: event.target.value })} />
          </label>
          <div className="upload-drop">
            {draft.file ? draft.file.name : "Escolher imagem (JPG, PNG, WEBP ou SVG)"}
            <input
              type="file"
              accept="image/*"
              onChange={(event) => setDraft({ ...draft, file: event.target.files?.[0] ?? null })}
            />
          </div>
        </div>
        <div className="admin-actions" style={{ marginTop: 14 }}>
          <button type="button" className="btn btn-primary" onClick={add} disabled={busy}>
            {busy ? "A carregar…" : "Adicionar à galeria"}
          </button>
          {status && (
            <span style={{ fontSize: 13.5, color: status.kind === "ok" ? "#0a7a41" : "#a01622" }}>{status.text}</span>
          )}
        </div>
      </div>

      {PLACEMENTS.map((placement) => {
        const group = items
          .filter((item) => item.placement === placement)
          .sort((a, b) => a.order - b.order);
        return (
          <div className="admin-card" key={placement}>
            <h2>
              {PLACEMENT_LABELS[placement]} <span className="status-pill">{group.length}</span>
            </h2>
            {group.length ? (
              <div className="thumb-grid">
                {group.map((item) => (
                  <div className="thumb" key={item.id}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`${item.src}?v=${new Date(item.createdAt).getTime()}`} alt={item.title} />
                    <div style={{ padding: "8px 8px 0" }}>
                      <input
                        className="input-inline"
                        value={item.title}
                        onChange={(event) => patch(item.id, { title: event.target.value })}
                        aria-label="Título"
                      />
                      <input
                        className="input-inline"
                        value={item.caption}
                        onChange={(event) => patch(item.id, { caption: event.target.value })}
                        placeholder="Legenda"
                        aria-label="Legenda"
                      />
                      <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                        <input
                          className="input-inline"
                          type="number"
                          value={item.order}
                          onChange={(event) => patch(item.id, { order: Number(event.target.value) })}
                          aria-label="Ordem"
                          style={{ width: 62 }}
                        />
                        <label style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11.5 }}>
                          <input
                            type="checkbox"
                            checked={item.published}
                            onChange={(event) => patch(item.id, { published: event.target.checked })}
                          />
                          visível
                        </label>
                      </div>
                    </div>
                    <div className="thumb-actions">
                      <button type="button" onClick={() => save(item)} disabled={busy}>
                        Guardar
                      </button>
                      <button type="button" onClick={() => remove(item)} disabled={busy}>
                        Eliminar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="hint">Sem imagens nesta área.</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
