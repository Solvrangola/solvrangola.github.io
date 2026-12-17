import type { Metadata } from "next";
import Link from "next/link";
import { IconAccess, IconShield, IconSpark, IconWallet } from "@/components/Icons";
import { publicApps } from "@/lib/db";
import { SOLUCOES } from "@/lib/solucoes";

export const revalidate = 300;

const ICONS = {
  inovacao: IconSpark,
  protecao: IconShield,
  financa: IconWallet,
  acessibilidade: IconAccess,
} as const;

export const metadata: Metadata = {
  alternates: { canonical: "/solucoes" },
  title: "Soluções",
  description:
    "Inovação, proteção, finanças e acessibilidade: as quatro áreas de atuação da SOLVRA para organizações em Angola.",
};

export default async function SolutionsPage() {
  const apps = await publicApps();

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumb" aria-label="Trilha de navegação">
            <Link href="/">Início</Link>
            <span className="sep">/</span>
            <span>Soluções</span>
          </nav>
          <h1>Soluções para operações que não podem parar</h1>
          <p>
            Quatro áreas de atuação, uma equipa de engenharia. Da conceção à operação, com suporte
            local e documentação em português.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="solution-list">
            {SOLUCOES.map((solution) => {
              const Icon = ICONS[solution.id as keyof typeof ICONS];
              const related = apps.filter((app) => app.category === solution.name);
              return (
                <div className="solution-row" id={solution.id} key={solution.id}>
                  <div>
                    <span className="num">{solution.number}</span>
                    <Icon width={46} height={46} strokeWidth={1.2} style={{ color: solution.color, marginBottom: 12 }} />
                    <h3>{solution.name}</h3>
                  </div>
                  <div>
                    <p style={{ fontSize: 17, color: "#1b2437", marginBottom: 10 }}>{solution.lead}</p>
                    <p>{solution.body}</p>
                    <ul className="feature-list" style={{ marginTop: 16 }}>
                      {solution.bullets.map((bullet) => (
                        <li key={bullet}>
                          <span style={{ color: "#00a651", fontWeight: 700 }}>—</span>
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                    {related.length > 0 && (
                      <p style={{ marginTop: 18, display: "flex", gap: 16, flexWrap: "wrap" }}>
                        {related.map((app) => (
                          <Link key={app.id} href={`/aplicacoes/${app.slug}`} className="link-arrow">
                            {app.name}
                          </Link>
                        ))}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="split">
            <div>
              <span className="eyebrow">Como trabalhamos</span>
              <h2 style={{ fontSize: 30, marginBottom: 18 }}>Do diagnóstico à operação</h2>
              <p style={{ color: "#4b5565" }}>
                Cada projeto começa com uma conversa técnica e um diagnóstico curto. Depois,
                definimos fases, responsáveis e critérios de aceitação. Nada avança sem que a
                equipa do cliente saiba o que vai receber.
              </p>
              <p style={{ color: "#4b5565" }}>
                No final, entregamos documentação, formação e um plano de suporte. A tecnologia
                fica a funcionar — e a equipa fica capaz de a operar.
              </p>
            </div>
            <div>
              <div className="stat-row" style={{ gridTemplateColumns: "1fr 1fr" }}>
                <div className="stat">
                  <strong>01</strong>
                  <span>Diagnóstico e desenho da solução</span>
                </div>
                <div className="stat">
                  <strong>02</strong>
                  <span>Implementação por fases</span>
                </div>
                <div className="stat">
                  <strong>03</strong>
                  <span>Formação e documentação</span>
                </div>
                <div className="stat">
                  <strong>04</strong>
                  <span>Operação e melhoria contínua</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Próximo passo</span>
              <h2>Falar com a equipa técnica</h2>
              <p>Conte-nos o cenário. Respondemos com uma proposta de abordagem, sem compromisso.</p>
            </div>
            <Link href="/contactos" className="btn btn-primary">
              Pedir reunião
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
