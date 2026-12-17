"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import Logo from "./Logo";
import { IconClose, IconMenu, IconSearch, PILLARS } from "./Icons";

export type NavApp = { slug: string; name: string; tagline: string; category: string };

export default function Header({ apps }: { apps: NavApp[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <div className="brand-strip" />
      <header className="site-header">
        <div className="header-inner">
          <Link href="/" className="header-logo" aria-label="SOLVRA — página inicial">
            <Logo />
          </Link>

          <nav className="main-nav" aria-label="Navegação principal">
            <div className="nav-item">
              <Link href="/aplicacoes" className="nav-link" aria-current={isActive("/aplicacoes") ? "page" : undefined}>
                Aplicações <span className="chev" aria-hidden />
              </Link>
              <div className="nav-menu">
                {apps.slice(0, 5).map((app) => (
                  <Link key={app.slug} href={`/aplicacoes/${app.slug}`}>
                    {app.name}
                    <span>{app.tagline}</span>
                  </Link>
                ))}
                <Link href="/aplicacoes" className="menu-all">
                  Ver todas as aplicações
                </Link>
              </div>
            </div>

            <div className="nav-item">
              <Link href="/projetos" className="nav-link" aria-current={isActive("/projetos") ? "page" : undefined}>
                Projetos
              </Link>
            </div>

            <div className="nav-item">
              <Link href="/solucoes" className="nav-link" aria-current={isActive("/solucoes") ? "page" : undefined}>
                Soluções <span className="chev" aria-hidden />
              </Link>
              <div className="nav-menu">
                {PILLARS.map((pillar) => (
                  <Link key={pillar.name} href={pillar.href}>
                    {pillar.name}
                    <span>{pillar.text}</span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="nav-item">
              <Link href="/suporte" className="nav-link" aria-current={isActive("/suporte") ? "page" : undefined}>
                Suporte e Serviços
              </Link>
            </div>

            <div className="nav-item">
              <Link href="/empresa" className="nav-link" aria-current={isActive("/empresa") ? "page" : undefined}>
                Empresa
              </Link>
            </div>

            <div className="nav-item">
              <Link href="/galeria" className="nav-link" aria-current={isActive("/galeria") ? "page" : undefined}>
                Galeria
              </Link>
            </div>

            <div className="nav-item">
              <Link
                href="/entretenimento"
                className="nav-link nav-link-fun"
                aria-current={isActive("/entretenimento") ? "page" : undefined}
              >
                Entretenimento
              </Link>
            </div>

            <div className="nav-item">
              <Link href="/contactos" className="nav-link" aria-current={isActive("/contactos") ? "page" : undefined}>
                Contactos
              </Link>
            </div>
          </nav>

          <div className="header-actions">
            <form className="header-search" action="/pesquisa" role="search">
              <input type="search" name="q" placeholder="Pesquisar" aria-label="Pesquisar no site" />
              <button type="submit" aria-label="Pesquisar">
                <IconSearch />
              </button>
            </form>
            <Link href="/pesquisa" className="header-search-icon" aria-label="Pesquisar no site">
              <IconSearch />
            </Link>
            <Link href="/contactos" className="btn btn-primary btn-sm">
              Pedir demonstração
            </Link>
            <button
              type="button"
              className="mobile-toggle"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Fechar menu" : "Abrir menu"}
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <IconClose width={22} height={22} /> : <IconMenu width={22} height={22} />}
            </button>
          </div>
        </div>

        {open && (
          <div className="mobile-panel" id="mobile-menu">
            <form action="/pesquisa" role="search" className="header-search" style={{ display: "flex", width: "100%", marginBottom: 8 }}>
              <input type="search" name="q" placeholder="Pesquisar no site" aria-label="Pesquisar no site" />
              <button type="submit" aria-label="Pesquisar">
                <IconSearch />
              </button>
            </form>
            <details>
              <summary>Aplicações</summary>
              <div>
                {apps.map((app) => (
                  <Link key={app.slug} href={`/aplicacoes/${app.slug}`} onClick={() => setOpen(false)}>
                    {app.name}
                  </Link>
                ))}
                <Link href="/aplicacoes" onClick={() => setOpen(false)}>
                  Ver todas
                </Link>
              </div>
            </details>
            <details>
              <summary>Soluções</summary>
              <div>
                {PILLARS.map((pillar) => (
                  <Link key={pillar.name} href={pillar.href} onClick={() => setOpen(false)}>
                    {pillar.name}
                  </Link>
                ))}
              </div>
            </details>
            <Link href="/suporte" onClick={() => setOpen(false)}>Suporte e Serviços</Link>
            <Link href="/empresa" onClick={() => setOpen(false)}>Empresa</Link>
            <Link href="/projetos" onClick={() => setOpen(false)}>Projetos</Link>
            <Link href="/entretenimento" onClick={() => setOpen(false)}>Entretenimento</Link>
            <Link href="/sorteio" onClick={() => setOpen(false)}>Roleta — sorteio gratuito</Link>
            <Link href="/noticias" onClick={() => setOpen(false)}>Notícias</Link>
            <Link href="/contactos" onClick={() => setOpen(false)}>Contactos</Link>
            <Link href="/contactos" className="btn btn-primary btn-block mobile-cta" onClick={() => setOpen(false)}>
              Pedir demonstração
            </Link>
          </div>
        )}
      </header>
    </>
  );
}
