import Link from "next/link";

export default function NewsNotFound() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 720 }}>
        <span className="eyebrow">Notícias</span>
        <h1 style={{ fontSize: 34, marginBottom: 16 }}>Notícia não encontrada</h1>
        <p style={{ color: "#4b5565", marginBottom: 24 }}>Esta notícia pode ter sido removida ou o endereço mudou.</p>
        <Link href="/noticias" className="btn btn-primary">
          Ver todas as notícias
        </Link>
      </div>
    </section>
  );
}
