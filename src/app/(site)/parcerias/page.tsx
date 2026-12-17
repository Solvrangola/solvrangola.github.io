import type { Metadata } from "next";
import PartnerForm from "@/components/PartnerForm";
import { IconCheck } from "@/components/Icons";

export const metadata: Metadata = {
  title: "Quero ser parceiro",
  description:
    "Programa de parcerias SOLVRA para empresas, revendedores, fornecedores e instituições. Envie a proposta e a equipa entra em contacto.",
  alternates: { canonical: "/parcerias" },
};

const benefits = [
  {
    title: "Acesso à tecnologia",
    text: "Plataformas SOLVRA para integrar na sua oferta, com documentação técnica e suporte de engenharia.",
  },
  {
    title: "Projetos em conjunto",
    text: "Entramos com a equipa de desenvolvimento quando o projeto exige software à medida.",
  },
  {
    title: "Canal e revenda",
    text: "Condições comerciais para revenda, instalação e acompanhamento junto dos seus clientes.",
  },
  {
    title: "Presença na galeria de projetos",
    text: "Projetos concluídos em conjunto passam a integrar a página de projetos da SOLVRA.",
  },
];

export default function ParceriasPage() {
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Parcerias</span>
          <h1>Quero ser parceiro</h1>
          <p>
            Trabalhamos com empresas, revendedores, fornecedores e instituições. Se tem clientes,
            conhecimento de setor ou tecnologia complementar, envie a proposta — respondemos por
            email em um dia útil.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container partner-layout">
          <div>
            <h2>Porque fazer parte</h2>
            <ul className="partner-list">
              {benefits.map((benefit) => (
                <li key={benefit.title}>
                  <IconCheck width={18} height={18} />
                  <div>
                    <strong>{benefit.title}</strong>
                    <p>{benefit.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="partner-form-card">
            <h2>Enviar proposta</h2>
            <p className="form-note" style={{ marginBottom: 18 }}>
              O pedido entra diretamente no painel de gestão da SOLVRA.
            </p>
            <PartnerForm />
          </div>
        </div>
      </section>
    </>
  );
}
