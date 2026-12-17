"use client";

import { useState } from "react";

type Status = "idle" | "sending" | "sent" | "error";

export default function ContactForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    setStatus("sending");
    setError("");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || "Não foi possível enviar a mensagem.");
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
        <strong>Mensagem enviada.</strong> Obrigado pelo contacto. A equipa SOLVRA responde num
        dia útil.
        <p style={{ marginTop: 12 }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setStatus("idle")}>
            Enviar outra mensagem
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
          <label htmlFor="name">Nome *</label>
          <input id="name" name="name" required autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="email">Email *</label>
          <input id="email" name="email" type="email" required autoComplete="email" />
        </div>
      </div>
      <div className="form-row">
        <div className="field">
          <label htmlFor="company">Organização</label>
          <input id="company" name="company" autoComplete="organization" />
        </div>
        <div className="field">
          <label htmlFor="subject">Assunto *</label>
          <select id="subject" name="subject" required defaultValue="Pedido de informação">
            <option>Pedido de informação</option>
            <option>Pedir demonstração</option>
            <option>Suporte técnico</option>
            <option>Parceria</option>
            <option>Formação</option>
            <option>Outro assunto</option>
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="body">Mensagem *</label>
        <textarea id="body" name="body" required minLength={10} placeholder="Descreva o contexto, a aplicação ou o serviço em que está interessado." />
      </div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" style={{ position: "absolute", left: "-9999px" }} aria-hidden="true" />
      <div className="admin-actions">
        <button type="submit" className="btn btn-primary" disabled={status === "sending"}>
          {status === "sending" ? "A enviar…" : "Enviar mensagem"}
        </button>
        <span className="form-note">Os dados são usados apenas para responder ao pedido.</span>
      </div>
    </form>
  );
}
