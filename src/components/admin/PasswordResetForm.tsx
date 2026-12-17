"use client";

import Link from "next/link";
import { useState } from "react";

export default function PasswordResetForm({ token }: { token: string }) {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    const password = String(data.password || "");
    const confirm = String(data.confirm || "");

    if (password !== confirm) {
      setError("As palavras-passe não coincidem.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/palavra-passe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Não foi possível alterar a palavra-passe.");
      setDone(true);
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : "Erro ao alterar a palavra-passe.");
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="form-grid">
        <div className="alert success" role="status">
          Palavra-passe alterada. Já pode entrar com a nova.
        </div>
        <Link className="btn btn-primary btn-block" href="/admin/login">
          Ir para o login
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="form-grid" noValidate>
      {error && (
        <div className="alert error" role="alert">
          {error}
        </div>
      )}
      <div className="field">
        <label htmlFor="password">Nova palavra-passe</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          autoFocus
        />
      </div>
      <div className="field">
        <label htmlFor="confirm">Repetir palavra-passe</label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} required />
      </div>
      <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
        {loading ? "A guardar…" : "Guardar palavra-passe"}
      </button>
      <p className="form-note" style={{ textAlign: "center" }}>
        Mínimo de 8 caracteres.
      </p>
    </form>
  );
}
