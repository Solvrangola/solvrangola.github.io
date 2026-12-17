import type { Metadata } from "next";
import Link from "next/link";
import Roleta from "@/components/Roleta";
import { PRIZES } from "@/lib/prizes";
import { IconArrowRight, IconDownload } from "@/components/Icons";

export const metadata: Metadata = {
  title: "Roleta SOLVRA — sorteio gratuito",
  description:
    "Gire a roleta SOLVRA sem pagar nada: parceria, acesso ADXmoney, saldo, iPhone 11, viagens e mais. Uma volta gratuita por dia.",
  alternates: { canonical: "/sorteio" },
};

const PRIZE_TAGS: Record<string, string> = {
  k5000: "saldo",
  k1000: "saldo",
  k100: "saldo",
  k100000: "saldo",
  iphone: "equipamento",
  app: "serviço",
  encontro: "experiência",
  viagem: "viagem",
  siic: "internet",
};

const steps = [
  {
    title: "Gira, sem pagar",
    text: "A volta é gratuita e não pede registo. O botão fica disponível uma vez por dia, por dispositivo.",
  },
  {
    title: "O servidor sorteia",
    text: "O resultado não é decidido no navegador: o servidor sorteia com pesos fixos e devolve o prémio com um código único.",
  },
  {
    title: "Guarda o código",
    text: "Cada resultado gera um comprovativo. Prémios em saldo são creditados depois da validação, dentro de 30 dias.",
  },
];

export default function SorteioPage() {
  return (
    <>
      <section className="page-hero roleta-hero">
        <div className="container">
          <span className="eyebrow">Sorteio SOLVRA</span>
          <h1>Uma volta. Sem pagar nada.</h1>
          <p>
            A roleta da SOLVRA devolve algo a quem passa por aqui: parceria, acesso, saldo,
            equipamento ou simplesmente a próxima tentativa. Uma volta por dia, resultado sorteado
            no servidor e comprovativo com código.
          </p>
        </div>
      </section>

      <section className="section roleta-section">
        <div className="container">
          <Roleta />
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Como funciona</span>
              <h2>Três passos, nenhum pagamento</h2>
            </div>
            <Link href="/contactos" className="btn btn-outline">
              Falar com a equipa <IconArrowRight width={16} height={16} />
            </Link>
          </div>

          <div className="roleta-steps">
            {steps.map((step, index) => (
              <article key={step.title} className="roleta-step">
                <span className="roleta-step-number">{String(index + 1).padStart(2, "0")}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>
            ))}
          </div>

        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Prémios</span>
              <h2>O que está em jogo</h2>
              <p>Da parceria ao equipamento, passando pelo saldo e por uma semana de internet.</p>
            </div>
          </div>

          <div className="roleta-prizes">
            {PRIZES.filter((prize) => prize.kind === "campanha").map((prize) => (
              <article key={prize.id} className="roleta-prize">
                <span className="roleta-prize-tag">{PRIZE_TAGS[prize.id] || "prémio"}</span>
                <h3>{prize.label}</h3>
                <p>{prize.note}</p>
              </article>
            ))}
          </div>

          <p className="roleta-fineprint">
            Prémios sujeitos a confirmação e disponibilidade. O comprovativo emitido no fim de cada
            volta é o documento de participação.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container roleta-faq">
          <div className="section-head">
            <div>
              <span className="eyebrow">Perguntas frequentes</span>
              <h2>O que costumam perguntar</h2>
            </div>
          </div>
          <details>
            <summary>Preciso de pagar alguma coisa?</summary>
            <p>Não. A roleta é gratuita e não pede cartão, depósito nem registo. Também não há compras de voltas extras.</p>
          </details>
          <details>
            <summary>Porque só posso girar uma vez por dia?</summary>
            <p>Para a roleta continuar justa e disponível para todos. O limite é guardado no dispositivo e confirmado pelo servidor.</p>
          </details>
          <details>
            <summary>Como recebo o prémio?</summary>
            <p>Guarde o código apresentado no fim. Envie-o pelo formulário de contactos ou pelo canal indicado no comprovativo. Prémios em saldo são creditados após validação, no prazo de 30 dias.</p>
          </details>
          <details>
            <summary>O que significa “Parceria Free”?</summary>
            <p>É a adesão gratuita ao programa de parceiros SOLVRA, com condições de revenda e acompanhamento inicial da equipa.</p>
          </details>

          <div className="roleta-terms">
            <div>
              <h3>Termos e condições</h3>
              <p>
                Regras completas da participação, prazos de entrega e tratamento de dados. Também
                disponíveis em PDF, para guardar ou partilhar.
              </p>
            </div>
            <div className="roleta-terms-actions">
              <Link href="/sorteio/condicoes" className="btn btn-outline">
                Ler os termos <IconArrowRight width={16} height={16} />
              </Link>
              <a href="/api/sorteio/regulamento" className="btn btn-primary" download>
                Descarregar PDF <IconDownload width={16} height={16} />
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
