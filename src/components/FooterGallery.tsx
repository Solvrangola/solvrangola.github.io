"use client";

import { useEffect, useState } from "react";
import type { GalleryItem } from "@/lib/types";

const INTERVAL = 6000;

export default function FooterGallery({ slides, strip }: { slides: GalleryItem[]; strip: GalleryItem[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduced(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  const playing = !paused && !reduced;

  useEffect(() => {
    if (!playing || slides.length < 2) return;
    const timer = setInterval(() => setIndex((current) => (current + 1) % slides.length), INTERVAL);
    return () => clearInterval(timer);
  }, [playing, slides.length]);

  if (!slides.length && !strip.length) return null;

  return (
    <div className="footer-gallery">
      {slides.length > 0 && (
        <div className="footer-carousel" role="group" aria-roledescription="carrossel" aria-label="Imagens SOLVRA">
          {slides.map((slide, position) => (
            <figure
              key={slide.id}
              className={position === index ? "footer-slide is-active" : "footer-slide"}
              aria-hidden={position === index ? undefined : true}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`${slide.src}?v=${new Date(slide.createdAt).getTime()}`} alt={slide.title} loading="lazy" />
              {(slide.title || slide.caption) && (
                <figcaption>
                  <strong>{slide.title}</strong>
                  {slide.caption && <span>{slide.caption}</span>}
                </figcaption>
              )}
            </figure>
          ))}

          {slides.length > 1 && (
            <div className="footer-carousel-controls">
              <button
                type="button"
                className="footer-carousel-toggle"
                aria-pressed={!playing}
                onClick={() => setPaused((value) => !value)}
              >
                {playing ? "Pausar" : "Reproduzir"}
              </button>
              <div className="footer-dots" aria-label="Selecionar imagem">
                {slides.map((slide, position) => (
                  <button
                    key={slide.id}
                    type="button"
                    aria-label={slide.title || `Imagem ${position + 1}`}
                    aria-current={position === index ? "true" : undefined}
                    className={position === index ? "is-active" : undefined}
                    onClick={() => {
                      setIndex(position);
                      setPaused(true);
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {strip.length > 0 && (
        <div className="footer-strip">
          {strip.map((item) => (
            <figure key={item.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`${item.src}?v=${new Date(item.createdAt).getTime()}`} alt={item.title} loading="lazy" />
              <figcaption>{item.title}</figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
