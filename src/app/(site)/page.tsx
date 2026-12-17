import type { Metadata } from "next";
import Link from "next/link";
import AppCard from "@/components/AppCard";
import PartnerForm from "@/components/PartnerForm";
import ProjectCard from "@/components/ProjectCard";
import NewsCard from "@/components/NewsCard";
import { IconArrowRight, IconCheck, IconDownload, PILLARS } from "@/components/Icons";
import { publicApps, publicNews, publicProjects, readDb, siteSettings } from "@/lib/db";

export const revalidate = 300;

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const settings = await siteSettings(await readDb());
  const apps = await publicApps();
  const news = await publicNews();
  const projects = await publicProjects();
  const featured = apps.find((app) => app.featured) ?? apps[0];
  const featureBullets = featured?.blocks
    .flatMap((block) => (block.type === "features" ? block.items : []))
    .slice(0, 4);

  return (
    <>
      <section className="hero">
        <div className="container">
          <div className="hero-inner">
            <div>
              <span className="hero-eyebrow">SOLVRA · Tecnologia aplicada</span>
              <h1>Tecnologia de excelência, à escala da sua operação</h1>
              <p className="hero-lead">
                Desenvolvemos, integramos e protegemos plataformas digitais para organizações com
                necessidades críticas — em Angola e para o mundo.
              </p>
              <div className="hero-actions">
                <Link href="/solucoes" className="btn btn-light">
                  Conhecer as soluções
                </Link>
                <Link href="/aplicacoes" className="btn btn-outline-light">
                  Explorar aplicações
                </Link>
                <Link href="/parcerias" className="btn btn-outline-light">
                  Quero ser parceiro
                </Link>
              </div>
            </div>
            <div className="hero-media">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={featured?.cover ?? "/brand/capa-solvra.png"}
                alt={featured ? `Aplicação ${featured.name}` : "Plataforma SOLVRA"}
              />
            </div>
          </div>

          <div className="hero-stats">
            <div className="hero-stat">
              <strong>04</strong>
              <span>Pilares tecnológicos</span>
            </div>
            <div className="hero-stat">
              <strong>24/7</strong>
              <span>Monitorização e suporte</span>
            </div>
            <div className="hero-stat">
              <strong>100%</strong>
              <span>Equipa e operação local</span>
            </div>
            <div className="hero-stat">
              <strong>AO</strong>
              <span>Sede em Luanda</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Soluções</span>
              <h2>Tecnologias centrais para acelerar a inovação</h2>
              <p>
                Quatro áreas, uma equipa. Cada projeto combina engenharia própria, parcerias
                tecnológicas e acompanhamento próximo.
              </p>
            </div>
            <Link href="/solucoes" className="link-arrow">
              Ver todas as soluções
            </Link>
          </div>

          <div className="pillar-grid">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div className="pillar" key={pillar.name}>
                  <Icon className="pillar-icon" width={62} height={62} strokeWidth={1.2} style={{ color: pillar.color }} />
                  <h3>
                    <Link href={pillar.href} style={{ color: "inherit" }}>
                      {pillar.name}
                    </Link>
                  </h3>
                  <p>{pillar.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Aplicações</span>
              <h2>Software pronto a instalar</h2>
              <p>
                Aplicações desenvolvidas pela SOLVRA para operações reais. Cada aplicação tem página
                própria, com documentação, imagens e ficheiros para descarregar.
              </p>
            </div>
            <Link href="/aplicacoes" className="link-arrow">
              Ver todas as aplicações
            </Link>
          </div>

          {apps.length ? (
            <div className="app-grid">
              {apps.slice(0, 3).map((app) => (
                <AppCard key={app.id} app={app} />
              ))}
            </div>
          ) : (
            <p className="empty-state">Ainda não existem aplicações publicadas.</p>
          )}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Projetos concluídos</span>
              <h2>Entregas reais, de pessoas e empresas parceiras</h2>
              <p>
                Plataformas, portais e lojas que já estão a funcionar. Cada projeto tem página
                própria com o problema, a solução e os resultados.
              </p>
            </div>
            <Link href="/projetos" className="link-arrow">
              Ver todos os projetos
            </Link>
          </div>

          {projects.length ? (
            <div className="app-grid">
              {projects.slice(0, 3).map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          ) : (
            <p className="empty-state">Ainda não existem projetos publicados.</p>
          )}
        </div>
      </section>

      {featured && (
        <section className="section">
          <div className="container">
            <div className="section-head">
              <div>
                <span className="eyebrow">Em destaque</span>
                <h2>{featured.name}</h2>
              </div>
            </div>
            <div className="feature">
              <div className="feature-media">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={featured.cover} alt={`${featured.name} — ${featured.tagline}`} />
              </div>
              <div className="feature-body">
                <span className="chip" style={{ alignSelf: "flex-start" }}>
                  {featured.category} · v{featured.version}
                </span>
                <h3>{featured.tagline}</h3>
                <p className="lead">{featured.summary}</p>
                {featureBullets?.length ? (
                  <ul className="feature-list">
                    {featureBullets.map((item) => (
                      <li key={item.title}>
                        <IconCheck />
                        <span>
                          <strong>{item.title}</strong> — {item.text}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <div className="hero-actions">
                  <Link href={`/aplicacoes/${featured.slug}`} className="btn btn-primary">
                    Ver aplicação completa
                  </Link>
                  {featured.downloads[0] && (
                    <a href={featured.downloads[0].href} className="btn btn-outline" download>
                      <IconDownload width={16} height={16} />
                      Descarregar
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="section section-alt" id="parceiros">
        <div className="container partner-layout">
          <div>
            <span className="eyebrow">Parcerias</span>
            <h2>Quero ser parceiro</h2>
            <p>
              Trabalhamos com empresas, revendedores, fornecedores e instituições que querem
              construir com a SOLVRA. Envie a proposta: entra no nosso painel e recebe resposta por
              email.
            </p>
            <ul className="partner-list">
              <li>
                <IconCheck width={18} height={18} />
                <div>
                  <strong>Tecnologia pronta a integrar</strong>
                  <p>Aplicações SOLVRA com documentação, fichas técnicas e suporte de engenharia.</p>
                </div>
              </li>
              <li>
                <IconCheck width={18} height={18} />
                <div>
                  <strong>Projetos em conjunto</strong>
                  <p>Entramos com equipa de desenvolvimento quando o projeto pede software à medida.</p>
                </div>
              </li>
            </ul>
            <Link href="/parcerias" className="link-arrow">
              Conhecer o programa de parcerias
            </Link>
          </div>

          <div className="partner-form-card">
            <h3>Enviar proposta de parceria</h3>
            <PartnerForm compact />
          </div>
        </div>
      </section>

      {news.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="section-head">
              <div>
                <span className="eyebrow">Notícias</span>
                <h2>O que se passa na SOLVRA</h2>
              </div>
              <Link href="/noticias" className="link-arrow">
                Ver todas as notícias
              </Link>
            </div>
            <div className="news-grid">
              {news.slice(0, 3).map((item) => (
                <NewsCard key={item.id} item={item} />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="links-band">
        <div className="container">
          <h2>Ligações populares</h2>
          <div className="link-grid">
            <Link className="link-tile" href="/aplicacoes">
              Catálogo de aplicações <IconArrowRight />
            </Link>
            <Link className="link-tile" href="/suporte#documentacao">
              Documentação técnica <IconArrowRight />
            </Link>
            <Link className="link-tile" href="/suporte">
              Portal de suporte <IconArrowRight />
            </Link>
            <Link className="link-tile" href="/suporte#versoes">
              Notas de versão <IconArrowRight />
            </Link>
            <Link className="link-tile" href="/empresa#parceiros">
              Parceiros e distribuidores <IconArrowRight />
            </Link>
            <Link className="link-tile" href="/suporte#formacao">
              Formação <IconArrowRight />
            </Link>
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="card-grid">
            <div className="panel">
              <div className="panel-head">
                <h3>Aplicações</h3>
              </div>
              <div className="panel-body">
                {apps.slice(0, 3).map((app) => (
                  <Link className="panel-list-item" href={`/aplicacoes/${app.slug}`} key={app.id}>
                    {app.name}
                    <small>{app.summary}</small>
                  </Link>
                ))}
              </div>
              <div className="panel-foot">
                <Link href="/aplicacoes" className="link-arrow">
                  Ver todas as aplicações
                </Link>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <h3>Projetos concluídos</h3>
              </div>
              <div className="panel-body">
                {projects.slice(0, 3).map((project) => (
                  <Link className="panel-list-item" href={`/projetos/${project.slug}`} key={project.id}>
                    {project.title}
                    <small>{project.client}</small>
                  </Link>
                ))}
              </div>
              <div className="panel-foot">
                <Link href="/projetos" className="link-arrow">
                  Ver todos os projetos
                </Link>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <h3>Recursos</h3>
              </div>
              <div className="panel-body">
                <Link className="panel-list-item" href="/suporte#documentacao">
                  Documentação e guias
                  <small>Instalação, configuração e integração</small>
                </Link>
                <Link className="panel-list-item" href="/aplicacoes">
                  Fichas técnicas
                  <small>Especificações de cada aplicação</small>
                </Link>
                <Link className="panel-list-item" href="/suporte#formacao">
                  Formação de equipas
                  <small>Sessões presenciais e remotas</small>
                </Link>
              </div>
              <div className="panel-foot">
                <Link href="/suporte" className="link-arrow">
                  Ir para o suporte
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="about-split">
            <div>
              <span className="eyebrow">Sobre nós</span>
              <h2>Uma empresa de desenvolvimento tecnológico, feita para operações exigentes</h2>
              <p>
                A SOLVRA — Comércio e Prestação de Serviços, Lda é uma empresa angolana de
                desenvolvimento tecnológico. Construímos produtos próprios, integramos sistemas e
                prestamos serviços geridos nas áreas de inovação, proteção, finanças e
                acessibilidade.
              </p>
              <p>
                Trabalhamos com equipas de operação, tecnologia e direção. O objetivo é sempre o
                mesmo: reduzir complexidade, aumentar controlo e deixar a tecnologia a funcionar
                quando mais é necessária.
              </p>
              <div className="tag-list">
                {settings.nif && <span className="chip">NIF {settings.nif}</span>}
                {(settings.city || settings.country) && (
                  <span className="chip">{[settings.city, settings.country].filter(Boolean).join(", ")}</span>
                )}
                <span className="chip">Engenharia própria</span>
              </div>
              <p style={{ marginTop: 22 }}>
                <Link href="/empresa" className="link-arrow">
                  Conhecer a empresa
                </Link>
              </p>
            </div>
            <div className="about-media">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/operacao-solvra.png" alt="Tecnologia SOLVRA em operação" />
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div
            style={{
              background: "linear-gradient(115deg, #071a3a 0%, #0a2a55 55%, #0d3f4b 100%)",
              padding: "46px 48px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 30,
              flexWrap: "wrap",
              color: "#fff",
            }}
          >
            <div>
              <h2 style={{ color: "#fff", fontSize: 28, marginBottom: 10 }}>
                Vamos construir a próxima solução?
              </h2>
              <p style={{ color: "#c8d6ea", margin: 0, maxWidth: "62ch" }}>
                Fale com a nossa equipa sobre desenvolvimento, integração, segurança ou
                acessibilidade. Respondemos num dia útil.
              </p>
            </div>
            <div className="hero-actions">
              <Link href="/contactos" className="btn btn-light">
                Falar com a equipa
              </Link>
              <Link href="/aplicacoes" className="btn btn-outline-light">
                Ver aplicações
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
