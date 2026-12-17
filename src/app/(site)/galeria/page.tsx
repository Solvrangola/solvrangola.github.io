import type { Metadata } from "next";
import Link from "next/link";
import { galleryBy, readDb } from "@/lib/db";

export const revalidate = 300;

export const metadata: Metadata = {
  alternates: { canonical: "/galeria" },
  title: "Galeria",
  description:
    "Galeria da SOLVRA: produtos, operações em campo, equipa e registos publicados pela empresa, em Angola e nos projetos internacionais.",
};

export default async function GalleryPage() {
  const db = await readDb();
  const images = await galleryBy("galeria", db);

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumb" aria-label="Trilha de navegação">
            <Link href="/">Início</Link>
            <span className="sep">/</span>
            <span>Galeria</span>
          </nav>
          <h1>Galeria</h1>
          <p>Produtos, operações e registos da SOLVRA. Conteúdo publicado pela equipa no painel de gestão.</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Imagens</span>
              <h2>O trabalho, por dentro</h2>
            </div>
          </div>

          {images.length ? (
            <div className="gallery-grid">
              {images.map((image) => (
                <figure className="gallery-card" key={image.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`${image.src}?v=${new Date(image.createdAt).getTime()}`} alt={image.title} loading="lazy" />
                  <figcaption>
                    <strong>{image.title}</strong>
                    {image.caption && <span>{image.caption}</span>}
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>
                <strong>A galeria está a ser preparada.</strong> Estamos a reunir registos de
                produto, operações e equipa. As imagens aparecem aqui à medida que a equipa as
                publica no painel de gestão.
              </p>
              <p>
                <Link href="/contactos" className="link-arrow">
                  Pedir material à equipa
                </Link>
              </p>
            </div>
          )}
        </div>
      </section>

      {images.length > 0 && (
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="gallery-cta">
            <div>
              <h2>Quer usar estas imagens?</h2>
              <p>Materiais de comunicação, apresentações e conteúdos de produto disponíveis para parceiros.</p>
            </div>
            <div className="admin-actions">
              <Link href="/contactos" className="btn btn-primary">
                Falar com a equipa
              </Link>
              <Link href="/aplicacoes" className="btn btn-outline-light">
                Ver aplicações
              </Link>
            </div>
          </div>
        </div>
      </section>
      )}
    </>
  );
}
