import Link from "next/link";

export default function NotFound() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 760 }}>
        <span className="eyebrow">Erro 404</span>
        <h1 style={{ fontSize: 38, marginBottom: 16 }}>Página não encontrada</h1>
        <p style={{ color: "#4b5565", marginBottom: 28, fontSize: 17 }}>
          O endereço pode estar incorreto ou a página foi movida. Use a navegação ou comece pela
          página inicial.
        </p>
        <div className="hero-actions">
          <Link href="/" className="btn btn-primary">
            Página inicial
          </Link>
          <Link href="/aplicacoes" className="btn btn-outline">
            Ver aplicações
          </Link>
        </div>
      </div>
    </section>
  );
}
