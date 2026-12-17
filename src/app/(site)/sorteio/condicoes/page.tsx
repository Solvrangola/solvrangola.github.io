import type { Metadata } from "next";
import Link from "next/link";
import { SORTEIO_TERMOS } from "@/lib/sorteio-termos";
import { IconArrowRight, IconDownload } from "@/components/Icons";

export const metadata: Metadata = {
  title: "Termos e condições do sorteio",
  description:
    "Regras do sorteio SOLVRA: participação gratuita, uma volta por dia, prémios, prazos de entrega e tratamento de dados. Descarregue o regulamento em PDF.",
  alternates: { canonical: "/sorteio/condicoes" },
};

export default function CondicoesPage() {
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Sorteio SOLVRA</span>
          <h1>Termos e condições</h1>
          <p>
            As regras que sustentam a roleta: quem participa, como se participa, o que acontece ao
            código emitido e em quanto tempo o prémio é entregue.
          </p>
          <div className="hero-actions" style={{ marginTop: 24 }}>
            <a href="/api/sorteio/regulamento" className="btn btn-gold" download>
              Descarregar regulamento (PDF) <IconDownload width={16} height={16} />
            </a>
            <Link href="/sorteio" className="btn btn-outline-light">
              Voltar à roleta <IconArrowRight width={16} height={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="termos">
          <p className="termos-meta">
            Versão em vigor · atualizada em dezembro de 2026 · SOLVRA — Comércio e Prestação de
            Serviços, Lda · NIF 5002645998
          </p>
          {SORTEIO_TERMOS.sections.map((section) => (
            <article key={section.heading} className="termos-section">
              <h2>{section.heading}</h2>
              <p>{section.body}</p>
            </article>
          ))}

          <div className="termos-foot">
            <a href="/api/sorteio/regulamento" className="btn btn-outline" download>
              Descarregar PDF <IconDownload width={16} height={16} />
            </a>
            <Link href="/contactos" className="btn btn-primary">
              Falar com a equipa <IconArrowRight width={16} height={16} />
            </Link>
          </div>
          </div>
        </div>
      </section>
    </>
  );
}
