"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { MediaRef, ProjectRecord } from "@/lib/types";

const CLIENT_TYPES = ["Pessoa", "Empresa", "Instituição"];
const SECTORS = [
  "Saúde",
  "Educação",
  "Finanças",
  "Logística",
  "Retalho",
  "Governo",
  "Indústria",
  "Energia",
  "Telecomunicações",
  "Agricultura",
  "Segurança",
  "Tecnologia",
];

export default function ProjectEditor({ project }: { project: ProjectRecord }) {
  const router = useRouter();
  const [draft, setDraft] = useState<ProjectRecord>(project);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof ProjectRecord>(key: K, value: ProjectRecord[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  async function upload(file: File): Promise<string | null> {
    setBusy(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/admin/upload", { method: "POST", body });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Falha no carregamento.");
      return payload.url as string;
    } catch (uploadError) {
      alert(uploadError instanceof Error ? uploadError.message : "Falha no carregamento.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    setStatus("saving");
    setError("");
    try {
      const response = await fetch(`/api/admin/projetos/${draft.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Não foi possível guardar.");
      setDraft(payload.project as ProjectRecord);
      setStatus("saved");
      router.refresh();
    } catch (saveError) {
      setStatus("error");
      setError(saveError instanceof Error ? saveError.message : "Erro ao guardar.");
    }
  }

  function updateGallery(index: number, patch: Partial<MediaRef>) {
    set(
      "gallery",
      draft.gallery.map((image, position) => (position === index ? { ...image, ...patch } : image)),
    );
  }

  return (
    <div className="admin-editor">
      <div className="admin-top">
        <div>
          <h1>{draft.title}</h1>
          <p>
            Página pública: <code>/projetos/{draft.slug}</code>
          </p>
        </div>
        <div className="row-actions">
          <a href={`/projetos/${draft.slug}`} className="btn btn-ghost btn-sm" target="_blank" rel="noreferrer">
            Ver página
          </a>
          <button type="button" className="btn btn-primary btn-sm" onClick={save} disabled={status === "saving" || busy}>
            {status === "saving" ? "A guardar…" : "Guardar"}
          </button>
        </div>
      </div>

      {status === "saved" && <div className="alert" role="status">Projeto guardado.</div>}
      {status === "error" && (
        <div className="alert error" role="alert">
          {error}
        </div>
      )}

      <div className="admin-grid-2">
        <div className="admin-card">
          <h2>Identificação</h2>
          <label className="admin-label">
            <span>Título do projeto</span>
            <input value={draft.title} onChange={(event) => set("title", event.target.value)} />
          </label>
          <label className="admin-label">
            <span>Endereço (slug)</span>
            <input value={draft.slug} onChange={(event) => set("slug", event.target.value)} />
          </label>
          <div className="form-row">
            <label className="admin-label">
              <span>Cliente</span>
              <input value={draft.client} onChange={(event) => set("client", event.target.value)} />
            </label>
            <label className="admin-label">
              <span>Tipo de cliente</span>
              <select value={draft.clientType} onChange={(event) => set("clientType", event.target.value)}>
                {CLIENT_TYPES.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="form-row">
            <label className="admin-label">
              <span>Setor</span>
              <input
                list="project-sectors"
                value={draft.sector}
                onChange={(event) => set("sector", event.target.value)}
              />
              <datalist id="project-sectors">
                {SECTORS.map((sector) => (
                  <option key={sector} value={sector} />
                ))}
              </datalist>
            </label>
            <label className="admin-label">
              <span>Ano</span>
              <input value={draft.year} onChange={(event) => set("year", event.target.value)} />
            </label>
          </div>
          <label className="admin-label">
            <span>Ligação do projeto (opcional)</span>
            <input
              value={draft.url}
              onChange={(event) => set("url", event.target.value)}
              placeholder="https://…"
            />
          </label>
          <div className="admin-checks">
            <label>
              <input
                type="checkbox"
                checked={draft.published}
                onChange={(event) => set("published", event.target.checked)}
              />
              Publicado
            </label>
            <label>
              <input
                type="checkbox"
                checked={draft.featured}
                onChange={(event) => set("featured", event.target.checked)}
              />
              Destaque
            </label>
          </div>
        </div>

        <div className="admin-card">
          <h2>Imagem de capa</h2>
          <label className="admin-label">
            <span>URL da capa</span>
            <input value={draft.cover} onChange={(event) => set("cover", event.target.value)} />
          </label>
          <div className="upload-drop">
            <input
              type="file"
              accept="image/*"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (file) {
                  const url = await upload(file);
                  if (url) set("cover", url);
                }
                event.target.value = "";
              }}
            />
            <div>{busy ? "A carregar…" : "Carregar imagem de capa"}</div>
          </div>
          {draft.cover && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={draft.cover} alt="" style={{ width: "100%", marginTop: 12, border: "1px solid #e1e6ef" }} />
          )}
        </div>

        <div className="admin-card">
          <h2>Documento para download</h2>
          <p>Ficha técnica, dossier ou pacote que o visitante descarrega na página do projeto.</p>
          <label className="admin-label">
            <span>Nome do botão</span>
            <input
              value={draft.documentLabel}
              onChange={(event) => set("documentLabel", event.target.value)}
              placeholder="Descarregar ficha técnica (PDF)"
            />
          </label>
          <label className="admin-label">
            <span>URL do documento</span>
            <input
              value={draft.document}
              onChange={(event) => set("document", event.target.value)}
              placeholder="/media/ficha-tecnica.pdf"
            />
          </label>
          <div className="upload-drop">
            <input
              type="file"
              accept=".pdf,.zip,.doc,.docx,.xls,.xlsx"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (file) {
                  const url = await upload(file);
                  if (url) set("document", url);
                }
                event.target.value = "";
              }}
            />
            <div>{busy ? "A carregar…" : "Carregar documento"}</div>
          </div>
          {draft.document && (
            <p style={{ marginTop: 12 }}>
              <a href={draft.document} target="_blank" rel="noreferrer">
                Abrir documento atual
              </a>
            </p>
          )}
        </div>
      </div>

      <div className="admin-card">
        <h2>Texto</h2>
        <label className="admin-label">
          <span>Resumo (aparece nos cartões e na pesquisa)</span>
          <textarea
            rows={3}
            value={draft.summary}
            onChange={(event) => set("summary", event.target.value)}
          />
        </label>
        <label className="admin-label">
          <span>Descrição (separe parágrafos com uma linha vazia)</span>
          <textarea
            rows={12}
            value={draft.description}
            onChange={(event) => set("description", event.target.value)}
          />
        </label>
      </div>

      <div className="admin-grid-2">
        <div className="admin-card">
          <h2>Resultados</h2>
          {draft.results.map((result, index) => (
            <div className="form-row" key={`${result.label}-${index}`}>
              <label className="admin-label">
                <span>Indicador</span>
                <input
                  value={result.label}
                  onChange={(event) =>
                    set(
                      "results",
                      draft.results.map((entry, position) =>
                        position === index ? { ...entry, label: event.target.value } : entry,
                      ),
                    )
                  }
                />
              </label>
              <label className="admin-label">
                <span>Valor</span>
                <input
                  value={result.value}
                  onChange={(event) =>
                    set(
                      "results",
                      draft.results.map((entry, position) =>
                        position === index ? { ...entry, value: event.target.value } : entry,
                      ),
                    )
                  }
                />
              </label>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => set("results", draft.results.filter((_, position) => position !== index))}
              >
                Remover
              </button>
            </div>
          ))}
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => set("results", [...draft.results, { label: "", value: "" }])}
          >
            + Indicador
          </button>
        </div>

        <div className="admin-card">
          <h2>Serviços e etiquetas</h2>
          <label className="admin-label">
            <span>Serviços prestados (um por linha)</span>
            <textarea
              rows={5}
              value={draft.services.join("\n")}
              onChange={(event) =>
                set(
                  "services",
                  event.target.value
                    .split("\n")
                    .map((line) => line.trim())
                    .filter(Boolean),
                )
              }
            />
          </label>
          <label className="admin-label">
            <span>Etiquetas (separadas por vírgula)</span>
            <input
              value={draft.tags.join(", ")}
              onChange={(event) =>
                set(
                  "tags",
                  event.target.value
                    .split(",")
                    .map((tag) => tag.trim())
                    .filter(Boolean),
                )
              }
            />
          </label>
        </div>
      </div>

      <div className="admin-card">
        <h2>Galeria do projeto</h2>
        {draft.gallery.map((image, index) => (
          <div className="form-row" key={`${image.src}-${index}`}>
            <label className="admin-label">
              <span>Imagem</span>
              <input value={image.src} onChange={(event) => updateGallery(index, { src: event.target.value })} />
            </label>
            <label className="admin-label">
              <span>Legenda</span>
              <input
                value={image.caption ?? ""}
                onChange={(event) => updateGallery(index, { caption: event.target.value })}
              />
            </label>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => set("gallery", draft.gallery.filter((_, position) => position !== index))}
            >
              Remover
            </button>
          </div>
        ))}
        <div className="row-actions">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => set("gallery", [...draft.gallery, { src: "", caption: "" }])}
          >
            + Imagem por URL
          </button>
          <div className="upload-drop" style={{ marginTop: 0 }}>
            <input
              type="file"
              accept="image/*"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (file) {
                  const url = await upload(file);
                  if (url) set("gallery", [...draft.gallery, { src: url, caption: "" }]);
                }
                event.target.value = "";
              }}
            />
            <div>{busy ? "A carregar…" : "Carregar imagem"}</div>
          </div>
        </div>
      </div>

      <div className="admin-actions">
        <button type="button" className="btn btn-primary" onClick={save} disabled={status === "saving" || busy}>
          {status === "saving" ? "A guardar…" : "Guardar projeto"}
        </button>
      </div>
    </div>
  );
}
