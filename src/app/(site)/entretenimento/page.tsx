import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowRight } from "@/components/Icons";

export const metadata: Metadata = {
  title: "Entretenimento — jogos e experiências SOLVRA",
  description:
    "Os jogos da SOLVRA reunidos num só lugar: A Lei da Vida, o jogo narrativo, e a Roleta SOLVRA, com uma volta gratuita por dia. Sem conta, sem instalação e sem pagamento.",
  alternates: { canonical: "/entretenimento" },
};

const notes = [
  {
    title: "Engenharia a sério",
    text: "Os jogos usam o mesmo cuidado das plataformas que entregamos a clientes: desempenho, acessibilidade e código limpo.",
  },
  {
    title: "Sem recolha de dados",
    text: "As histórias da A Lei da Vida ficam no seu dispositivo. A roleta guarda apenas o resultado necessário para emitir o comprovativo.",
  },
  {
    title: "Feito em Luanda",
    text: "Conceito, design e desenvolvimento pela equipa SOLVRA, para mostrar o que a tecnologia nacional consegue fazer.",
  },
];

export default function EntretenimentoPage() {
  return (
    <>
      <section className="ent-hero">
        <div className="container">
          <span className="ent-eyebrow">SOLVRA · Experiências</span>
          <h1 className="ent-title">Entretenimento</h1>
          <p className="ent-lead">
            Os jogos da SOLVRA num só lugar. Um conta uma vida inteira em sete minutos; o outro
            devolve algo a quem passa por aqui, todos os dias. Nenhum pede conta, instalação ou
            pagamento.
          </p>
          <div className="ent-facts">
            <div>
              <strong>2</strong>
              <span>experiências</span>
            </div>
            <div>
              <strong>0 Kz</strong>
              <span>para jogar</span>
            </div>
            <div>
              <strong>1×/dia</strong>
              <span>volta na roleta</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="ent-grid">
            <article className="ent-card">
              <span className="ent-card-tag">Jogo narrativo</span>
              <h2>A Lei da Vida</h2>
              <p>
                Nasce noutra família, decide com o que tens e vê, no fim, o retrato de quem passou
                por ti. Cada escolha muda o cenário à volta e volta a aparecer, anos depois, como
                consequência.
              </p>
              <ul className="ent-list">
                <li>Mais de 155 milhões de origens possíveis</li>
                <li>Cinco curvas de vida, ano a ano</li>
                <li>Filme final de 30 segundos com póster para descarregar</li>
              </ul>
              <div className="ent-actions">
                <a href="/jogo/index.html" className="btn btn-primary">
                  Jogar agora <IconArrowRight width={16} height={16} />
                </a>
                <Link href="/a-lei-da-vida" className="btn btn-outline">
                  Como funciona
                </Link>
              </div>
            </article>

            <article className="ent-card ent-card-roleta">
              <span className="ent-card-tag ent-card-tag-yellow">Sorteio gratuito</span>
              <h2>Roleta SOLVRA</h2>
              <p>
                Uma volta por dia, sem pagar nada: parceria, acesso ADXmoney, saldo, equipamento ou
                a próxima tentativa. O resultado é sorteado no servidor e sai com comprovativo.
              </p>
              <ul className="ent-list">
                <li>Uma volta gratuita por dia, por dispositivo</li>
                <li>Sorteio no servidor, com pesos fixos</li>
                <li>Código único de participação em cada volta</li>
              </ul>
              <div className="ent-actions">
                <Link href="/sorteio" className="btn btn-primary">
                  Girar a roleta <IconArrowRight width={16} height={16} />
                </Link>
                <Link href="/sorteio/condicoes" className="btn btn-outline">
                  Termos do sorteio
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Porque fazemos isto</span>
              <h2>Tecnologia que se sente</h2>
              <p>
                Um jogo é a forma mais direta de mostrar engenharia: não há manual, não há formação
                e o resultado sente-se em minutos.
              </p>
            </div>
            <Link href="/projetos" className="btn btn-outline">
              Ver projetos <IconArrowRight width={16} height={16} />
            </Link>
          </div>

          <div className="ent-notes">
            {notes.map((note, index) => (
              <article key={note.title}>
                <span className="ent-note-index">{String(index + 1).padStart(2, "0")}</span>
                <h3>{note.title}</h3>
                <p>{note.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container ent-cta">
          <div>
            <h2>Quer o mesmo para a sua marca?</h2>
            <p>
              Desenhamos experiências interativas, campanhas com prémios e aplicações completas com
              a mesma equipa que fez estes jogos.
            </p>
          </div>
          <div className="hero-actions">
            <Link href="/contactos" className="btn btn-primary">
              Falar com a equipa
            </Link>
            <Link href="/aplicacoes" className="btn btn-outline">
              Ver aplicações
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
