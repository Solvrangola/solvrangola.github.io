import type { Metadata } from "next";
import Link from "next/link";
import { IconCheck, IconMail, IconPhone, IconPin } from "@/components/Icons";
import { readDb, siteSettings } from "@/lib/db";

export const revalidate = 300;

export const metadata: Metadata = {
  alternates: { canonical: "/empresa" },
  title: "Empresa",
  description:
    "SOLVRA — Comércio e Prestação de Serviços, Lda. Empresa angolana de desenvolvimento tecnológico, com sede em Luanda.",
};

const VALUES = [
  { title: "Clareza", text: "Escopo, prazos e responsabilidades escritos antes de começar." },
  { title: "Continuidade", text: "Sistemas documentados, para não depender de uma pessoa." },
  { title: "Segurança", text: "Dados protegidos por defeito, com acessos mínimos necessários." },
  { title: "Inclusão", text: "Interfaces utilizáveis por todas as pessoas, sem exceções." },
];

export default async function CompanyPage() {
  const settings = await siteSettings(await readDb());
  const place = [settings.city, settings.country].filter(Boolean).join(", ");
  const contacts = [
    { Icon: IconMail, value: settings.email, href: `mailto:${settings.email}` },
    { Icon: IconPhone, value: settings.phone, href: `tel:${settings.phone.replace(/\s+/g, "")}` },
    { Icon: IconPin, value: settings.address || place },
  ].filter((contact) => contact.value);

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumb" aria-label="Trilha de navegação">
            <Link href="/">Início</Link>
            <span className="sep">/</span>
            <span>Empresa</span>
          </nav>
          <h1>Uma empresa angolana de desenvolvimento tecnológico</h1>
          <p>
            Construímos produtos próprios, integramos sistemas e prestamos serviços geridos em inovação,
            proteção, finanças e acessibilidade.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="about-split">
            <div>
              <span className="eyebrow">Quem somos</span>
              <h2>Tecnologia com responsabilidade e proximidade</h2>
              <p>
                A {settings.legalName} nasceu para resolver problemas concretos de operação. Trabalhamos com
                equipas de tecnologia, operação e direção, em projetos que exigem continuidade e controlo.
              </p>
              <p>
                A nossa equipa reúne engenharia de software, segurança, dados e acessibilidade. Preferimos
                entregas faseadas, com critérios claros e documentação em português.
              </p>
              {place && <p>Sede em {place}. Operação e suporte no fuso horário de Angola ({settings.timezone}).</p>}
              <div className="tag-list">
                {settings.nif && <span className="chip">NIF {settings.nif}</span>}
                <span className="chip">Comércio e Prestação de Serviços</span>
                {place && <span className="chip">{place}</span>}
              </div>
            </div>
            <div className="about-media">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/operacao-solvra.png" alt="Operação SOLVRA" />
            </div>
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Princípios</span>
              <h2>Como tomamos decisões</h2>
            </div>
          </div>
          <div className="pillar-grid">
            {VALUES.map((value) => (
              <div className="pillar" key={value.title}>
                <IconCheck width={40} height={40} strokeWidth={1.4} style={{ color: "#00a651", marginBottom: 14 }} />
                <h3>{value.title}</h3>
                <p>{value.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="parceiros">
        <div className="container">
          <div className="split">
            <div>
              <span className="eyebrow">Parceiros e distribuidores</span>
              <h2 style={{ fontSize: 30, marginBottom: 18 }}>Crescer com quem está no terreno</h2>
              <p style={{ color: "#4b5565" }}>
                Trabalhamos com integradores, consultoras e distribuidores que partilham o mesmo critério de
                qualidade. O programa de parceiros inclui formação técnica, materiais comerciais e suporte de
                engenharia.
              </p>

              {settings.partners.length ? (
                <div className="partner-grid">
                  {settings.partners.map((partner) => (
                    <article className="partner-card" key={partner.id}>
                      {partner.logo ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={partner.logo} alt={partner.name} loading="lazy" />
                      ) : (
                        <span className="partner-initial">{partner.name.slice(0, 1).toUpperCase()}</span>
                      )}
                      <div>
                        <strong>{partner.name}</strong>
                        {partner.description && <p>{partner.description}</p>}
                        {partner.url && (
                          <a href={partner.url} target="_blank" rel="noreferrer" className="link-arrow">
                            Website
                          </a>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <p style={{ color: "#4b5565" }}>
                  A lista de parceiros é publicada pela SOLVRA. Para se tornar parceiro, envie-nos uma
                  apresentação da empresa e da área de atuação.
                </p>
              )}

              <Link href="/contactos" className="btn btn-primary" style={{ marginTop: 12 }}>
                Candidatar-me a parceiro
              </Link>
            </div>
            <div>
              <div className="side-card" style={{ position: "static" }}>
                <h2>Dados da empresa</h2>
                <p className="side-sub">Informação legal e contactos</p>
                <div className="side-meta" style={{ marginTop: 0, paddingTop: 0, borderTop: 0 }}>
                  <div>
                    <span>Designação</span>
                    <strong>{settings.legalName}</strong>
                  </div>
                  {settings.nif && (
                    <div>
                      <span>NIF</span>
                      <strong>{settings.nif}</strong>
                    </div>
                  )}
                  {place && (
                    <div>
                      <span>Sede</span>
                      <strong>{place}</strong>
                    </div>
                  )}
                  {settings.email && (
                    <div>
                      <span>Email</span>
                      <strong>{settings.email}</strong>
                    </div>
                  )}
                  {settings.hours && (
                    <div>
                      <span>Horário</span>
                      <strong>{settings.hours}</strong>
                    </div>
                  )}
                </div>
                {contacts.length > 0 && (
                  <div style={{ display: "grid", gap: 10, marginTop: 20, fontSize: 14.5 }}>
                    {contacts.map(({ Icon, value, href }) => (
                      <span key={value} style={{ display: "flex", gap: 10, alignItems: "center" }}>
                        <Icon width={16} height={16} />
                        {href ? <a href={href}>{value}</a> : value}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
