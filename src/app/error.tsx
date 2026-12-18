"use client";

import Link from "next/link";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main style={{ minHeight: "70vh", display: "grid", placeItems: "center", padding: 40 }}>
      <div style={{ maxWidth: 620 }}>
        <p style={{ letterSpacing: ".14em", fontSize: 12, fontWeight: 700, color: "#0c57b8" }}>
          ERRO INESPERADO
        </p>
        <h1 style={{ fontSize: 32, margin: "10px 0 12px" }}>Não foi possível carregar esta página</h1>
        <p style={{ color: "#4b5565", marginBottom: 24 }}>
          Ocorreu uma falha temporária. Tente novamente; se persistir, contacte-nos pela página de
          contactos.
        </p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={reset}
            style={{ background: "#071a3a", color: "#fff", padding: "12px 20px", border: 0, fontWeight: 600, cursor: "pointer" }}
          >
            Tentar novamente
          </button>
          <Link
            href="/"
            style={{ border: "1px solid #071a3a", color: "#071a3a", padding: "12px 20px", textDecoration: "none", fontWeight: 600 }}
          >
            Página inicial
          </Link>
        </div>
      </div>
    </main>
  );
}
