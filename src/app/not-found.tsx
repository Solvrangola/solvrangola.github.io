import Link from "next/link";

export default function RootNotFound() {
  return (
    <div style={{ minHeight: "60vh", display: "grid", placeItems: "center", padding: 40 }}>
      <div style={{ maxWidth: 560 }}>
        <p style={{ letterSpacing: ".14em", fontSize: 12, fontWeight: 700, color: "#0c57b8" }}>ERRO 404</p>
        <h1 style={{ fontSize: 32, margin: "10px 0 12px" }}>Página não encontrada</h1>
        <p style={{ color: "#4b5565", marginBottom: 24 }}>O endereço pode estar incorreto ou a página foi movida.</p>
        <Link href="/" style={{ background: "#071a3a", color: "#fff", padding: "12px 20px", textDecoration: "none", fontWeight: 600 }}>
          Página inicial
        </Link>
      </div>
    </div>
  );
}
