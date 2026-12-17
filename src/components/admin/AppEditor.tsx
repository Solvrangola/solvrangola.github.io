"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useUnsavedGuard } from "./useUnsavedGuard";
import type { AppRecord, Block, Download, MediaRef } from "@/lib/types";

type Status = { kind: "idle" | "saving" | "saved" | "error"; text?: string };

const CATEGORIES = ["Inovação", "Proteção", "Finança", "Acessibilidade", "Outra"];

function newId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

function createBlock(type: Block["type"]): Block {
  const id = newId("blk");
  switch (type) {
    case "text":
      return { id, type: "text", title: "", body: "" };
    case "features":
      return { id, type: "features", title: "", items: [{ title: "", text: "" }] };
    case "gallery":
      return { id, type: "gallery", title: "", images: [] };
    case "image":
      return { id, type: "image", title: "", src: "", caption: "" };
    case "video":
      return { id, type: "video", title: "", url: "", caption: "" };
    case "downloads":
      return { id, type: "downloads", title: "", items: [] };
  }
}

const BLOCK_LABELS: Record<Block["type"], string> = {
  text: "Texto",
  features: "Funcionalidades",
  gallery: "Galeria",
  image: "Imagem",
  video: "Vídeo",
  downloads: "Downloads",
};

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="admin-label">
      {label}
      {children}
      {hint && <span className="help">{hint}</span>}
    </label>
  );
}

function ImageField({
  label,
  value,
  onChange,
  hint,
  onUploading,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  onUploading?: (busy: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);

  async function upload(file: File) {
    setBusy(true);
    onUploading?.(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/admin/upload", { method: "POST", body });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Falha no carregamento.");
      onChange(payload.url);
    } catch (error) {
      alert(error instanceof Error ? error.message : "Falha no carregamento.");
    } finally {
      setBusy(false);
      onUploading?.(false);
    }
  }

  return (
    <div className="admin-label">
      <span>{label}</span>
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder="/media/ficheiro.svg ou https://…" />
      <div className="upload-drop">
        <input
          type="file"
          accept="image/*,application/pdf"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file);
            event.target.value = "";
          }}
        />
        <div>{busy ? "A carregar…" : "Carregar ficheiro (imagem ou PDF)"}</div>
      </div>
      {value && (
        <div style={{ marginTop: 8 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="" style={{ maxHeight: 120, border: "1px solid #e1e6ef", background: "#fff" }} />
        </div>
      )}
      {hint && <span className="help">{hint}</span>}
    </div>
  );
}

function DownloadsEditor({
  items,
  onChange,
}: {
  items: Download[];
  onChange: (items: Download[]) => void;
}) {
  function update(index: number, patch: Partial<Download>) {
    onChange(items.map((item, position) => (position === index ? { ...item, ...patch } : item)));
  }

  return (
    <div style={{ display: "grid", gap: 10 }}>
      {items.map((item, index) => (
        <div key={item.id} style={{ border: "1px solid #e1e6ef", background: "#fff", padding: 12, display: "grid", gap: 8 }}>
          <div className="admin-form-grid two">
            <Field label="Nome do ficheiro">
              <input value={item.label} onChange={(event) => update(index, { label: event.target.value })} placeholder="Ficha técnica (PDF)" />
            </Field>
            <Field label="Tipo / etiqueta">
              <input value={item.meta || ""} onChange={(event) => update(index, { meta: event.target.value })} placeholder="Documentação, Versão, Instalador…" />
            </Field>
          </div>
          <Field label="Endereço do ficheiro" hint="Carregue um ficheiro ou cole um endereço externo.">
            <input value={item.href} onChange={(event) => update(index, { href: event.target.value })} placeholder="/media/…" />
          </Field>
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <input
              type="file"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                const body = new FormData();
                body.append("file", file);
                const response = await fetch("/api/admin/upload", { method: "POST", body });
                const payload = await response.json();
                if (response.ok) {
                  update(index, { href: payload.url, size: `${payload.sizeLabel}` });
                } else {
                  alert(payload.error || "Falha no carregamento.");
                }
              }}
            />
            <Field label="Tamanho">
              <input value={item.size || ""} onChange={(event) => update(index, { size: event.target.value })} placeholder="PDF · 2 páginas" />
            </Field>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              style={{ marginLeft: "auto" }}
              onClick={() => onChange(items.filter((_, position) => position !== index))}
            >
              Remover
            </button>
          </div>
        </div>
      ))}
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        onClick={() => onChange([...items, { id: newId("dl"), label: "", href: "", meta: "", size: "" }])}
      >
        + Adicionar ficheiro
      </button>
    </div>
  );
}

function BlockEditor({
  block,
  onChange,
  onRemove,
  onMove,
}: {
  block: Block;
  onChange: (block: Block) => void;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
}) {
  return (
    <div className="block-card">
      <div className="block-card-head">
        <span className="type">{BLOCK_LABELS[block.type]}</span>
        <span className="spacer" />
        <button type="button" className="icon-btn" onClick={() => onMove(-1)} aria-label="Mover para cima">
          ↑
        </button>
        <button type="button" className="icon-btn" onClick={() => onMove(1)} aria-label="Mover para baixo">
          ↓
        </button>
        <button type="button" className="icon-btn" onClick={onRemove} aria-label="Remover bloco" style={{ color: "#a01622" }}>
          ×
        </button>
      </div>
      <div className="block-card-body">
        <Field label="Título do bloco (opcional)">
          <input
            value={"title" in block ? block.title || "" : ""}
            onChange={(event) => onChange({ ...block, title: event.target.value } as Block)}
          />
        </Field>

        {block.type === "text" && (
          <Field label="Conteúdo" hint="Separe parágrafos com uma linha em branco.">
            <textarea
              value={block.body}
              style={{ minHeight: 160 }}
              onChange={(event) => onChange({ ...block, body: event.target.value })}
            />
          </Field>
        )}

        {block.type === "features" && (
          <div style={{ display: "grid", gap: 8 }}>
            {block.items.map((item, index) => (
              <div key={index} style={{ display: "grid", gap: 6, borderBottom: "1px solid #e9edf4", paddingBottom: 8 }}>
                <input
                  className="admin-label"
                  value={item.title}
                  placeholder="Título da funcionalidade"
                  onChange={(event) =>
                    onChange({
                      ...block,
                      items: block.items.map((entry, position) =>
                        position === index ? { ...entry, title: event.target.value } : entry,
                      ),
                    })
                  }
                />
                <input
                  className="admin-label"
                  value={item.text}
                  placeholder="Descrição curta"
                  onChange={(event) =>
                    onChange({
                      ...block,
                      items: block.items.map((entry, position) =>
                        position === index ? { ...entry, text: event.target.value } : entry,
                      ),
                    })
                  }
                />
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ justifySelf: "start" }}
                  onClick={() => onChange({ ...block, items: block.items.filter((_, position) => position !== index) })}
                >
                  Remover linha
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ justifySelf: "start" }}
              onClick={() => onChange({ ...block, items: [...block.items, { title: "", text: "" }] })}
            >
              + Adicionar funcionalidade
            </button>
          </div>
        )}

        {block.type === "gallery" && (
          <div style={{ display: "grid", gap: 12 }}>
            <div className="thumb-grid">
              {block.images.map((image, index) => (
                <div className="thumb" key={index}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image.src} alt={image.caption || ""} />
                  <div className="thumb-actions">
                    <span>{image.caption || "Sem legenda"}</span>
                    <button
                      type="button"
                      onClick={() => onChange({ ...block, images: block.images.filter((_, position) => position !== index) })}
                    >
                      Remover
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <input
              type="file"
              accept="image/*"
              onChange={async (event) => {
                const files = Array.from(event.target.files || []);
                event.target.value = "";
                for (const file of files) {
                  const body = new FormData();
                  body.append("file", file);
                  const response = await fetch("/api/admin/upload", { method: "POST", body });
                  const payload = await response.json();
                  if (response.ok) {
                    onChange({ ...block, images: [...block.images, { src: payload.url, caption: "" }] });
                  }
                }
              }}
            />
            <p className="help">Pode selecionar várias imagens de uma vez. As legendas editam-se na lista do site.</p>
          </div>
        )}

        {block.type === "image" && (
          <>
            <ImageField label="Imagem" value={block.src} onChange={(src) => onChange({ ...block, src })} />
            <Field label="Legenda">
              <input value={block.caption || ""} onChange={(event) => onChange({ ...block, caption: event.target.value })} />
            </Field>
          </>
        )}

        {block.type === "video" && (
          <>
            <Field label="Endereço do vídeo" hint="Aceita YouTube, Vimeo ou link direto para ficheiro MP4.">
              <input value={block.url} onChange={(event) => onChange({ ...block, url: event.target.value })} placeholder="https://www.youtube.com/watch?v=…" />
            </Field>
            <Field label="Legenda">
              <input value={block.caption || ""} onChange={(event) => onChange({ ...block, caption: event.target.value })} />
            </Field>
          </>
        )}

        {block.type === "downloads" && (
          <DownloadsEditor items={block.items} onChange={(items) => onChange({ ...block, items })} />
        )}
      </div>
    </div>
  );
}

export default function AppEditor({ initial }: { initial: AppRecord }) {
  const router = useRouter();
  const [app, setApp] = useState<AppRecord>(initial);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [busy, setBusy] = useState(false);
  const [newBlockType, setNewBlockType] = useState<Block["type"]>("text");
  const [platformText, setPlatformText] = useState(initial.platforms.join(", "));
  const [tagText, setTagText] = useState(initial.tags.join(", "));
  const [dirty, setDirty] = useState(false);

  useUnsavedGuard(dirty);

  function set<K extends keyof AppRecord>(key: K, value: AppRecord[K]) {
    setDirty(true);
    setApp((current) => ({ ...current, [key]: value }));
  }

  function updateBlock(index: number, block: Block) {
    setDirty(true);
    setApp((current) => ({ ...current, blocks: current.blocks.map((entry, position) => (position === index ? block : entry)) }));
  }

  function moveBlock(index: number, direction: -1 | 1) {
    setDirty(true);
    setApp((current) => {
      const blocks = [...current.blocks];
      const target = index + direction;
      if (target < 0 || target >= blocks.length) return current;
      [blocks[index], blocks[target]] = [blocks[target], blocks[index]];
      return { ...current, blocks };
    });
  }

  async function save() {
    setStatus({ kind: "saving" });
    const splitList = (value: string) => value.split(",").map((item) => item.trim()).filter(Boolean);
    try {
      const response = await fetch(`/api/admin/apps/${app.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...app, platforms: splitList(platformText), tags: splitList(tagText) }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Não foi possível guardar.");
      const saved = payload.app as AppRecord;
      setApp(saved);
      setPlatformText(saved.platforms.join(", "));
      setTagText(saved.tags.join(", "));
      setDirty(false);
      setStatus({ kind: "saved", text: "Alterações guardadas." });
      router.refresh();
    } catch (error) {
      setStatus({ kind: "error", text: error instanceof Error ? error.message : "Erro ao guardar." });
    }
  }

  async function remove() {
    if (!window.confirm("Eliminar esta aplicação e todo o seu conteúdo?")) return;
    const response = await fetch(`/api/admin/apps/${app.id}`, { method: "DELETE" });
    if (response.ok) {
      router.push("/admin/apps");
      router.refresh();
    } else {
      setStatus({ kind: "error", text: "Não foi possível eliminar." });
    }
  }

  return (
    <div>
      <div className="admin-top">
        <div>
          <h1>{app.name || "Nova aplicação"}</h1>
          <p>
            {app.published ? "Publicada" : "Rascunho"} · /aplicacoes/{app.slug}
          </p>
        </div>
        <div className="admin-actions">
          {app.published && (
            <Link href={`/aplicacoes/${app.slug}`} target="_blank" className="btn btn-ghost btn-sm">
              Ver página ↗
            </Link>
          )}
          <button type="button" className="btn btn-primary btn-sm" onClick={save} disabled={status.kind === "saving"}>
            {status.kind === "saving" ? "A guardar…" : "Guardar alterações"}
          </button>
          <button type="button" className="btn btn-danger btn-sm" onClick={remove}>
            Eliminar
          </button>
        </div>
      </div>

      {status.kind === "saved" && <div className="alert">{status.text}</div>}
      {status.kind === "error" && <div className="alert error">{status.text}</div>}

      <div className="admin-card">
        <h2>Informação principal</h2>
        <p className="hint">O que aparece nos cartões, na página da aplicação e nos resultados de pesquisa.</p>
        <div className="admin-form-grid">
          <div className="two">
            <Field label="Nome da aplicação">
              <input value={app.name} onChange={(event) => set("name", event.target.value)} />
            </Field>
            <Field label="Endereço (slug)" hint="Usado no link: /aplicacoes/…">
              <input value={app.slug} onChange={(event) => set("slug", event.target.value)} />
            </Field>
          </div>
          <Field label="Frase de apresentação" hint="Uma linha, aparece nos cartões.">
            <input value={app.tagline} onChange={(event) => set("tagline", event.target.value)} />
          </Field>
          <div className="two">
            <Field label="Área">
              <select value={app.category} onChange={(event) => set("category", event.target.value)}>
                {CATEGORIES.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </Field>
            <Field label="Versão">
              <input value={app.version} onChange={(event) => set("version", event.target.value)} />
            </Field>
          </div>
          <Field label="Resumo" hint="Parágrafo curto usado na home e no catálogo.">
            <textarea value={app.summary} onChange={(event) => set("summary", event.target.value)} style={{ minHeight: 80 }} />
          </Field>
          <Field label="Descrição completa" hint="Aparece no início da página da aplicação.">
            <textarea value={app.description} onChange={(event) => set("description", event.target.value)} style={{ minHeight: 120 }} />
          </Field>
          <div className="two">
            <Field label="Plataformas" hint="Separadas por vírgula.">
              <input
                value={platformText}
                onChange={(event) => {
                  setDirty(true);
                  setPlatformText(event.target.value);
                }}
              />
            </Field>
            <Field label="Etiquetas" hint="Separadas por vírgula.">
              <input
                value={tagText}
                onChange={(event) => {
                  setDirty(true);
                  setTagText(event.target.value);
                }}
              />
            </Field>
          </div>
          <div className="two">
            <Field label="Vídeo de apresentação" hint="YouTube, Vimeo ou MP4. Opcional.">
              <input value={app.videoUrl} onChange={(event) => set("videoUrl", event.target.value)} />
            </Field>
            <div style={{ display: "grid", gap: 10, alignContent: "start" }}>
              <label style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 14 }}>
                <input type="checkbox" checked={app.published} onChange={(event) => set("published", event.target.checked)} style={{ width: 16, height: 16 }} />
                Publicada no site
              </label>
              <label style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 14 }}>
                <input type="checkbox" checked={app.featured} onChange={(event) => set("featured", event.target.checked)} style={{ width: 16, height: 16 }} />
                Destaque na página inicial
              </label>
            </div>
          </div>
        </div>
      </div>

      <div className="admin-card">
        <h2>Imagens</h2>
        <p className="hint">Imagem de capa, ícone e galeria. Formatos aceites: JPG, PNG, WebP, SVG.</p>
        <div className="admin-form-grid">
          <ImageField label="Imagem de capa" value={app.cover} onChange={(value) => set("cover", value)} hint="Formato recomendado 16:9 (1200×675)." />
          <ImageField label="Ícone da aplicação" value={app.icon} onChange={(value) => set("icon", value)} hint="Quadrado, idealmente 512×512." />
          <div>
            <span className="admin-label">Galeria</span>
            <div className="thumb-grid" style={{ marginTop: 8 }}>
              {app.gallery.map((image, index) => (
                <div className="thumb" key={index}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image.src} alt={image.caption || ""} />
                  <div className="thumb-actions">
                    <input
                      value={image.caption || ""}
                      placeholder="Legenda"
                      onChange={(event) =>
                        set(
                          "gallery",
                          app.gallery.map((entry, position) =>
                            position === index ? { ...entry, caption: event.target.value } : entry,
                          ),
                        )
                      }
                      style={{ border: "1px solid #d8dee9", padding: "3px 5px", fontSize: 11.5, width: "100%" }}
                    />
                    <button type="button" onClick={() => set("gallery", app.gallery.filter((_, position) => position !== index))}>
                      ×
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="upload-drop" style={{ marginTop: 10 }}>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={async (event) => {
                  const files = Array.from(event.target.files || []);
                  event.target.value = "";
                  const added: MediaRef[] = [];
                  for (const file of files) {
                    const body = new FormData();
                    body.append("file", file);
                    const response = await fetch("/api/admin/upload", { method: "POST", body });
                    const payload = await response.json();
                    if (response.ok) added.push({ src: payload.url, caption: "" });
                  }
                  if (added.length) set("gallery", [...app.gallery, ...added]);
                }}
              />
              <div>Adicionar imagens à galeria</div>
            </div>
          </div>
        </div>
      </div>

      <div className="admin-card">
        <h2>Ficheiros para download</h2>
        <p className="hint">Fichas técnicas, instaladores, notas de versão. Aparecem no painel lateral e na secção de downloads.</p>
        <DownloadsEditor items={app.downloads} onChange={(items) => set("downloads", items)} />
      </div>

      <div className="admin-card">
        <h2>Conteúdo da página</h2>
        <p className="hint">Blocos apresentados na página da aplicação, pela ordem definida.</p>

        {app.blocks.map((block, index) => (
          <BlockEditor
            key={block.id}
            block={block}
            onChange={(next) => updateBlock(index, next)}
            onRemove={() => set("blocks", app.blocks.filter((_, position) => position !== index))}
            onMove={(direction) => moveBlock(index, direction)}
          />
        ))}

        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginTop: 14 }}>
          <select
            value={newBlockType}
            onChange={(event) => setNewBlockType(event.target.value as Block["type"])}
            style={{ border: "1px solid #d8dee9", padding: "9px 12px", borderRadius: 3, fontSize: 14 }}
          >
            {(Object.keys(BLOCK_LABELS) as Block["type"][]).map((type) => (
              <option key={type} value={type}>
                {BLOCK_LABELS[type]}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => set("blocks", [...app.blocks, createBlock(newBlockType)])}
          >
            + Adicionar bloco
          </button>
          <span className="help" style={{ fontSize: 12.5, color: "#6b7280" }}>
            Guarde no fim para publicar as alterações.
          </span>
        </div>
      </div>

      <div className="admin-actions" style={{ marginTop: 20 }}>
        <button type="button" className="btn btn-primary" onClick={save} disabled={status.kind === "saving" || busy}>
          {status.kind === "saving" ? "A guardar…" : "Guardar alterações"}
        </button>
        <Link href="/admin/apps" className="btn btn-ghost">
          Voltar à lista
        </Link>
      </div>
    </div>
  );
}
