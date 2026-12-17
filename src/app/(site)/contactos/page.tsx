import type { Metadata } from "next";
import Link from "next/link";
import ContactForm from "@/components/ContactForm";
import { IconMail, IconPhone, IconPin } from "@/components/Icons";
import { readDb, siteSettings } from "@/lib/db";

export const revalidate = 300;

export const metadata: Metadata = {
  alternates: { canonical: "/contactos" },
  title: "Contactos",
  description:
    "Fale com a SOLVRA — Comércio e Prestação de Serviços, Lda. Pedidos de demonstração, suporte técnico, parcerias e formação.",
};

export default async function ContactPage() {
  const settings = await siteSettings(await readDb());
  const place = [settings.address, settings.city, settings.country].filter(Boolean).join(", ");
  const rows = [
    { label: "Comercial", value: settings.salesEmail || settings.email, Icon: IconMail, href: (value: string) => `mailto:${value}` },
    { label: "Suporte técnico", value: settings.supportEmail || settings.email, Icon: IconMail, href: (value: string) => `mailto:${value}` },
    { label: "Telefone", value: settings.phone, Icon: IconPhone, href: (value: string) => `tel:${value.replace(/\s+/g, "")}` },
    { label: "Sede", value: place, Icon: IconPin, href: () => "" },
  ].filter((row) => row.value);

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumb" aria-label="Trilha de navegação">
            <Link href="/">Início</Link>
            <span className="sep">/</span>
            <span>Contactos</span>
          </nav>
          <h1>Falar com a SOLVRA</h1>
          <p>Pedidos de demonstração, propostas, suporte ou parcerias. Respondemos num dia útil.</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="split">
            <div>
              <span className="eyebrow">Formulário</span>
              <h2 style={{ fontSize: 28, marginBottom: 20 }}>Enviar mensagem</h2>
              <ContactForm />
            </div>
            <div>
              <div className="side-card" style={{ position: "static" }}>
                <h2>Contactos diretos</h2>
                <p className="side-sub">Equipa comercial e suporte técnico</p>
                <div style={{ display: "grid", gap: 16, fontSize: 15 }}>
                  {rows.map(({ label, value, Icon, href }) => {
                    const link = href(value);
                    return (
                      <div key={label}>
                        <strong style={{ display: "block", marginBottom: 2 }}>{label}</strong>
                        <span style={{ display: "flex", gap: 10, alignItems: "center", color: "#4b5565" }}>
                          <Icon width={16} height={16} />
                          {link ? <a href={link}>{value}</a> : value}
                        </span>
                      </div>
                    );
                  })}
                  {!rows.length && <p className="hint" style={{ margin: 0 }}>Os contactos diretos serão publicados aqui.</p>}
                </div>
                <div className="side-meta">
                  {settings.hours && (
                    <div>
                      <span>Horário</span>
                      <strong>{settings.hours}</strong>
                    </div>
                  )}
                  {settings.timezone && (
                    <div>
                      <span>Fuso horário</span>
                      <strong>{settings.timezone}</strong>
                    </div>
                  )}
                  {settings.nif && (
                    <div>
                      <span>NIF</span>
                      <strong>{settings.nif}</strong>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
