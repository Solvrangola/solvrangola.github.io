import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowRight } from "@/components/Icons";

export const metadata: Metadata = {
  title: "A Lei da Vida — jogo narrativo da SOLVRA",
  description:
    "A Lei da Vida é uma experiência narrativa da SOLVRA: nasce numa outra vida, escolhe, ama, perde e chega ao fim. Joga no navegador, sem conta e sem instalar nada.",
  alternates: { canonical: "/a-lei-da-vida" },
};

const steps = [
  {
    title: "Nasce numa vida",
    text: "Classe baixa, média, rica ou elite. O jogo sorteia cidade, época, família e temperamento — mais de 155 milhões de origens possíveis.",
  },
  {
    title: "Escolhe e vive",
    text: "Oito cenas procedurais entre os grandes acontecimentos. Cada escolha muda o rumo, o dinheiro, os afetos e o que fica por dizer.",
  },
  {
    title: "Lê as tendências",
    text: "Cinco curvas — saúde, vínculos, propósito, recursos e equilíbrio — mostram a vida ano a ano, com leituras automáticas do que subiu, do que caiu e do que ficou.",
  },
  {
    title: "Transforma em retrato",
    text: "As pessoas da sua vida tornam-se cometas. O resultado é um filme curto — 30 segundos por omissão — com póster e vídeo para descarregar.",
  },
];

export default function LeiDaVidaPage() {
  return (
    <>
      <section className="game-hero">
        <div className="container game-hero-inner">
          <div>
            <span className="game-eyebrow">Experiência SOLVRA · jogo narrativo</span>
            <h1>A Lei da Vida</h1>
            <p className="game-lead">
              Uma vida inteira em cerca de sete minutos. Nasce noutra família, decide com o que
              tens, perde quem amas e vê, no fim, o retrato de quem passou por ti. Cada escolha
              muda o cenário à tua volta — e volta a aparecer, anos depois, como consequência.
            </p>
            <div className="hero-actions">
              <a href="/jogo/index.html" className="btn btn-light">
                Jogar agora <IconArrowRight width={16} height={16} />
              </a>
              <Link href="/contactos" className="btn btn-outline-light">
                Falar com a equipa
              </Link>
            </div>
            <p className="game-note">
              Corre no navegador. Sem conta, sem instalação. As histórias ficam guardadas no seu
              dispositivo.
            </p>
          </div>

          <div className="game-hero-art" aria-hidden>
            <div className="game-orbit game-orbit-1" />
            <div className="game-orbit game-orbit-2" />
            <div className="game-orbit game-orbit-3" />
            <div className="game-core">ALV</div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Como funciona</span>
              <h2>Quatro passos, uma vida</h2>
              <p>
                Construído em tecnologia web aberta, sem servidor de jogo e sem recolher dados
                pessoais. É assim que a SOLVRA mostra o que sabe fazer: software que se sente.
              </p>
            </div>
          </div>

          <div className="game-steps">
            {steps.map((step, index) => (
              <article className="game-step" key={step.title}>
                <span className="game-step-index">{String(index + 1).padStart(2, "0")}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container game-cta">
          <div>
            <h2>Jogue A Lei da Vida</h2>
            <p>
              Leva meio minuto a começar e não pede nada. Se quiser o mesmo tipo de experiência
              aplicada à sua marca, falamos disso depois.
            </p>
          </div>
          <div className="hero-actions">
            <a href="/jogo/index.html" className="btn btn-primary">
              Começar a jogar
            </a>
            <Link href="/projetos" className="btn btn-outline">
              Ver projetos concluídos
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
