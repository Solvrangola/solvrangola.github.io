"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function SecurityForm({ email }: { email: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<{ kind: "idle" | "saving" | "saved" | "error"; text?: string }>({ kind: "idle" });

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());

    if (data.newPassword && data.newPassword !== data.confirmPassword) {
      setStatus({ kind: "error", text: "A confirmação da nova palavra-passe não coincide." });
      return;
    }

    setStatus({ kind: "saving" });
    try {
      const response = await fetch("/api/admin/account", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Não foi possível atualizar.");
      setStatus({ kind: "saved", text: "Credenciais atualizadas." });
      form.reset();
      router.refresh();
    } catch (error) {
      setStatus({ kind: "error", text: error instanceof Error ? error.message : "Erro ao atualizar." });
    }
  }

  return (
    <form className="admin-form-grid" onSubmit={handleSubmit} style={{ maxWidth: 560 }}>
      {status.kind === "saved" && <div className="alert">{status.text}</div>}
      {status.kind === "error" && <div className="alert error">{status.text}</div>}
      <label className="admin-label">
        Email de acesso
        <input name="email" type="email" defaultValue={email} required />
      </label>
      <label className="admin-label">
        Palavra-passe atual *
        <input name="currentPassword" type="password" autoComplete="current-password" required />
      </label>
      <label className="admin-label">
        Nova palavra-passe
        <span className="help">Deixe vazio para manter a atual. Mínimo 8 caracteres.</span>
        <input name="newPassword" type="password" autoComplete="new-password" minLength={8} />
      </label>
      <label className="admin-label">
        Confirmar nova palavra-passe
        <input name="confirmPassword" type="password" autoComplete="new-password" />
      </label>
      <div className="admin-actions">
        <button type="submit" className="btn btn-primary" disabled={status.kind === "saving"}>
          {status.kind === "saving" ? "A guardar…" : "Atualizar credenciais"}
        </button>
      </div>
    </form>
  );
}
