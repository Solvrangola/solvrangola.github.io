import Link from "next/link";
import Logo from "./Logo";
import FooterGallery from "./FooterGallery";
import { IconLinkedin, IconLock, IconX, IconYoutube } from "./Icons";
import { galleryBy, readDb, siteSettings } from "@/lib/db";

export default async function Footer() {
  const year = new Date().getFullYear();
  const db = await readDb();
  const settings = await siteSettings(db);
  const slides = await galleryBy("carrossel", db);
  const strip = await galleryBy("rodape", db);

  const socials = [
    { href: settings.social.linkedin, label: "LinkedIn", Icon: IconLinkedin },
    { href: settings.social.x, label: "X", Icon: IconX },
    { href: settings.social.youtube, label: "YouTube", Icon: IconYoutube },
  ].filter((social) => social.href);

  const legal = [settings.legalName, settings.nif ? `NIF ${settings.nif}` : ""].filter(Boolean).join(" · ");

  return (
    <footer className="site-footer">
      <div className="container">
        <FooterGallery slides={slides} strip={strip} />

        <div className="footer-top">
          <Link href="/" className="footer-logo" aria-label="SOLVRA — página inicial">
            <Logo />
          </Link>
          <nav className="footer-nav" aria-label="Navegação do rodapé">
            <Link href="/aplicacoes">Aplicações</Link>
            <Link href="/projetos">Projetos concluídos</Link>
            <Link href="/solucoes">Soluções</Link>
            <Link href="/suporte">Suporte e Serviços</Link>
            <Link href="/empresa">Empresa</Link>
            <Link href="/galeria">Galeria</Link>
            <Link href="/noticias">Notícias</Link>
            <Link href="/entretenimento">Entretenimento</Link>
            <Link href="/a-lei-da-vida">Jogo — A Lei da Vida</Link>
            <Link href="/sorteio">Roleta — sorteio gratuito</Link>
            <Link href="/sorteio/condicoes">Termos do sorteio</Link>
            <Link href="/parcerias">Quero ser parceiro</Link>
            <Link href="/contactos">Contactos</Link>
          </nav>
          {socials.length > 0 && (
            <div className="footer-social">
              {socials.map(({ href, label, Icon }) => (
                <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={`SOLVRA no ${label}`}>
                  <Icon />
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="footer-bottom">
          <span>© {year} {legal || "SOLVRA"}. Todos os direitos reservados.</span>
          <div className="footer-legal">
            <Link href="/empresa">Empresa</Link>
            <Link href="/suporte">Suporte</Link>
            <Link href="/galeria">Galeria</Link>
            <Link href="/contactos">Contactos</Link>
            <Link href="/pesquisa">Pesquisa</Link>
          </div>
          <Link href="/admin/login" className="admin-entry">
            <IconLock />
            Dojean
          </Link>
        </div>
      </div>
    </footer>
  );
}
