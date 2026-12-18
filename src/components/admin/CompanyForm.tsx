"use client";

import { useState } from "react";
import type { Partner, SiteSettings } from "@/lib/types";

type Props = { initial: SiteSettings };

const blankPartner = (): Partner => ({
  id: `partner_${Date.now()}`,
  name: "",
  description: "",
  url: "",
  logo: "",
});

export default function CompanyForm({ initial }: Props) {
  const [form, setForm] = useState<SiteSettings>(initial);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);

  const set = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const setSocial = (key: keyof SiteSettings["social"], value: string) =>
    setForm((current) => ({ ...current, social: { ...current.social, [key]: value } }));

  const setPartner = (id: string, patch: Partial<Partner>) =>
    setForm((current) => ({
      ...current,
      partners: current.partners.map((partner) => (partner.id === id ? { ...partner, ...patch } : partner)),
    }));

  async function uploadLogo(partner: Partner, file: File) {
    setUploading(partner.id);
    setStatus(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/admin/upload", { method: "POST", body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Falha no carregamento.");
      setPartner(partner.id, { logo: data.url });
    } catch (error) {
      setStatus({ kind: "error", text: error instanceof Error ? error.message : "Falha no carregamento." });
    } finally {
      setUploading(null);
    }
  }

  async function save() {
    setSaving(true);
    setStatus(null);
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível guardar.");
      setForm(data.settings);
      setStatus({ kind: "ok", text: "Dados da empresa guardados." });
    } catch (error) {
      setStatus({ kind: "error", text: error instanceof Error ? error.message : "Erro ao guardar." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div className="admin-card">
        <h2>Identificação legal</h2>
        <p className="hint">Aparece no rodapé, na página Empresa e nos contactos.</p>
        <div className="admin-form-grid">
          <label className="admin-label two">
            Designação social
            <input value={form.legalName} onChange={(event) => set("legalName", event.target.value)} />
          </label>
          <div className="two">
            <label className="admin-label">
              NIF
              <input value={form.nif} onChange={(event) => set("nif", event.target.value)} />
            </label>
            <label className="admin-label">
              Telefone
              <input value={form.phone} onChange={(event) => set("phone", event.target.value)} placeholder="+244 ..." />
            </label>
          </div>
          <p className="hint two">
            Estes endereços são publicados no site, nos formulários e nos dados estruturados. Use
            caixas de correio que recebam mensagens.
          </p>
          <div className="two">
            <label className="admin-label">
              Email geral
              <input value={form.email} onChange={(event) => set("email", event.target.value)} />
            </label>
            <label className="admin-label">
              Email comercial
              <input value={form.salesEmail} onChange={(event) => set("salesEmail", event.target.value)} />
            </label>
          </div>
          <div className="two">
            <label className="admin-label">
              Email de suporte
              <input value={form.supportEmail} onChange={(event) => set("supportEmail", event.target.value)} />
            </label>
            <label className="admin-label">
              Horário
              <input value={form.hours} onChange={(event) => set("hours", event.target.value)} placeholder="Seg–Sex, 08h–18h" />
            </label>
          </div>
          <label className="admin-label two">
            Endereço
            <input value={form.address} onChange={(event) => set("address", event.target.value)} placeholder="Rua, número, edifício" />
          </label>
          <div className="two">
            <label className="admin-label">
              Cidade
              <input value={form.city} onChange={(event) => set("city", event.target.value)} />
            </label>
            <label className="admin-label">
              País
              <input value={form.country} onChange={(event) => set("country", event.target.value)} />
            </label>
          </div>
          <label className="admin-label two">
            Fuso horário
            <input value={form.timezone} onChange={(event) => set("timezone", event.target.value)} placeholder="GMT+1" />
          </label>
        </div>
      </div>

      <div className="admin-card">
        <h2>Redes sociais</h2>
        <p className="hint">Ligações vazias não aparecem no rodapé.</p>
        <div className="admin-form-grid">
          <div className="two">
            <label className="admin-label">
              LinkedIn
              <input value={form.social.linkedin} onChange={(event) => setSocial("linkedin", event.target.value)} />
            </label>
            <label className="admin-label">
              X
              <input value={form.social.x} onChange={(event) => setSocial("x", event.target.value)} />
            </label>
          </div>
          <div className="two">
            <label className="admin-label">
              YouTube
              <input value={form.social.youtube} onChange={(event) => setSocial("youtube", event.target.value)} />
            </label>
            <label className="admin-label">
              Facebook
              <input value={form.social.facebook} onChange={(event) => setSocial("facebook", event.target.value)} />
            </label>
          </div>
          <label className="admin-label two">
            Instagram
            <input value={form.social.instagram} onChange={(event) => setSocial("instagram", event.target.value)} />
          </label>
        </div>
      </div>

      <div className="admin-card">
        <h2>Parceiros</h2>
        <p className="hint">
          Só aparecem na página Empresa os parceiros aqui registados. Sem registos, a página mostra um convite
          para se tornar parceiro.
        </p>

        {form.partners.length ? (
          <div style={{ display: "grid", gap: 12 }}>
            {form.partners.map((partner) => (
              <div className="block-card" key={partner.id}>
                <div className="block-card-head">
                  <span className="type">Parceiro</span>
                  <span className="spacer" />
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        partners: current.partners.filter((entry) => entry.id !== partner.id),
                      }))
                    }
                  >
                    Remover
                  </button>
                </div>
                <div className="block-card-body">
                  <div className="admin-form-grid">
                    <div className="two">
                      <label className="admin-label">
                        Nome
                        <input value={partner.name} onChange={(event) => setPartner(partner.id, { name: event.target.value })} />
                      </label>
                      <label className="admin-label">
                        Website
                        <input value={partner.url} onChange={(event) => setPartner(partner.id, { url: event.target.value })} />
                      </label>
                    </div>
                    <label className="admin-label two">
                      Descrição
                      <textarea
                        rows={2}
                        value={partner.description}
                        onChange={(event) => setPartner(partner.id, { description: event.target.value })}
                      />
                    </label>
                    <div className="two">
                      <label className="admin-label">
                        Logótipo
                        <input value={partner.logo} onChange={(event) => setPartner(partner.id, { logo: event.target.value })} />
                      </label>
                      <div className="upload-drop">
                        {uploading === partner.id ? (
                          "A carregar…"
                        ) : (
                          <>
                            Carregar logótipo
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(event) => {
                                const file = event.target.files?.[0];
                                if (file) void uploadLogo(partner, file);
                              }}
                            />
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="hint">Ainda não há parceiros registados.</p>
        )}

        <div className="admin-actions" style={{ marginTop: 14 }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setForm((current) => ({ ...current, partners: [...current.partners, blankPartner()] }))}
          >
            Adicionar parceiro
          </button>
        </div>
      </div>

      <div className="admin-actions">
        <button type="button" className="btn btn-primary" onClick={save} disabled={saving}>
          {saving ? "A guardar…" : "Guardar dados"}
        </button>
        {status && (
          <span style={{ fontSize: 13.5, color: status.kind === "ok" ? "#0a7a41" : "#a01622" }}>{status.text}</span>
        )}
      </div>
    </div>
  );
}
