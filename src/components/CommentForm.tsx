"use client";

import { useState } from "react";

type Status = "idle" | "sending" | "sent" | "error";

export default function CommentForm({ path, pageTitle }: { path: string; pageTitle: string }) {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    setStatus("sending");
    setError("");

    try {
      const response = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, path, pageTitle }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || "Não foi possível enviar o comentário.");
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
        <strong>Comentário recebido.</strong> Fica visível depois da revisão da equipa SOLVRA.
        <p style={{ marginTop: 12 }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setStatus("idle")}>
            Escrever outro comentário
          </button>
        </p>
      </div>
    );
  }

  return (
    <form className="form-grid comment-form" onSubmit={handleSubmit} noValidate>
      {status === "error" && (
        <div className="alert error" role="alert">
          {error}
        </div>
      )}
      <div className="form-row">
        <div className="field">
          <label htmlFor="comment-name">Nome *</label>
          <input id="comment-name" name="name" required autoComplete="name" maxLength={120} />
        </div>
        <div className="field">
          <label htmlFor="comment-email">Email (não publicado)</label>
          <input id="comment-email" name="email" type="email" autoComplete="email" maxLength={160} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="comment-body">Comentário *</label>
        <textarea id="comment-body" name="body" rows={4} required minLength={5} maxLength={2000} />
      </div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="comment-honeypot" />
      <div>
        <button type="submit" className="btn btn-primary" disabled={status === "sending"}>
          {status === "sending" ? "A enviar…" : "Publicar comentário"}
        </button>
        <p className="comment-note">
          Os comentários são moderados antes de aparecerem no site. Não publicamos o seu email.
        </p>
      </div>
    </form>
  );
}
