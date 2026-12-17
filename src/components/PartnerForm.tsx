"use client";

import { useState } from "react";

type Status = "idle" | "sending" | "sent" | "error";

const KINDS = ["Parceiro", "Fornecedor", "Revendedor", "Instituição", "Outro"];

export default function PartnerForm({ compact = false }: { compact?: boolean }) {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    setStatus("sending");
    setError("");

    try {
      const response = await fetch("/api/parcerias", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || "Não foi possível enviar o pedido.");
      }
      form.reset();
      setStatus("sent");
    } catch (submitError) {
      setStatus("error");
      setError(submitError instanceof Error ? submitError.message : "Erro ao enviar.");
    }
  }

  if (status === "sent") {
    return (
      <div className="alert" role="status">
        <strong>Pedido recebido.</strong> A equipa SOLVRA analisa a proposta e entra em contacto
        pelo email indicado.
        <p style={{ marginTop: 12 }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setStatus("idle")}>
            Enviar outro pedido
          </button>
        </p>
      </div>
    );
  }

  return (
    <form className="form-grid" onSubmit={handleSubmit} noValidate>
      {status === "error" && (
        <div className="alert error" role="alert">
          {error}
        </div>
      )}

      <div className="form-row">
        <div className="field">
          <label htmlFor="partner-name">Nome *</label>
          <input id="partner-name" name="name" required autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="partner-email">Email *</label>
          <input id="partner-email" name="email" type="email" required autoComplete="email" />
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor="partner-company">Empresa ou projeto</label>
          <input id="partner-company" name="company" autoComplete="organization" />
        </div>
        <div className="field">
          <label htmlFor="partner-phone">Telefone</label>
          <input id="partner-phone" name="phone" type="tel" autoComplete="tel" />
        </div>
      </div>

      {!compact && (
        <div className="field">
          <label htmlFor="partner-kind">Tipo de parceria</label>
          <select id="partner-kind" name="kind" defaultValue="Parceiro">
            {KINDS.map((kind) => (
              <option key={kind}>{kind}</option>
            ))}
          </select>
        </div>
      )}

      <div className="field">
        <label htmlFor="partner-body">Como podemos trabalhar juntos? *</label>
        <textarea
          id="partner-body"
          name="body"
          required
          minLength={10}
          placeholder="Descreva a sua área, o que propõe e o tipo de colaboração que procura."
        />
      </div>

      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        style={{ position: "absolute", left: "-9999px" }}
        aria-hidden="true"
      />

      <div className="admin-actions">
        <button type="submit" className="btn btn-primary" disabled={status === "sending"}>
          {status === "sending" ? "A enviar…" : "Quero ser parceiro"}
        </button>
        <span className="form-note">O pedido chega ao painel da SOLVRA. Respondemos por email.</span>
      </div>
    </form>
  );
}
