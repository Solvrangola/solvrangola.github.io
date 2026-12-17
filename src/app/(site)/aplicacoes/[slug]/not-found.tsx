import Link from "next/link";

export default function AppNotFound() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 720 }}>
        <span className="eyebrow">Aplicação</span>
        <h1 style={{ fontSize: 34, marginBottom: 16 }}>Aplicação não encontrada</h1>
        <p style={{ color: "#4b5565", marginBottom: 24 }}>
          O endereço pode ter mudado ou a aplicação já não está publicada.
        </p>
        <Link href="/aplicacoes" className="btn btn-primary">
          Ver todas as aplicações
        </Link>
      </div>
    </section>
  );
}
