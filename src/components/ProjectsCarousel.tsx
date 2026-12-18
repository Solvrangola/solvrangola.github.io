"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { IconArrowRight, IconDownload } from "@/components/Icons";
import type { ProjectRecord } from "@/lib/types";

export default function ProjectsCarousel({ projects }: { projects: ProjectRecord[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [edges, setEdges] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const node = track.current;
    if (!node) return;
    const step = node.clientWidth * 0.6;
    setActive(Math.round(node.scrollLeft / Math.max(step, 1)));
    setEdges({
      start: node.scrollLeft <= 4,
      end: node.scrollLeft + node.clientWidth >= node.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  function move(direction: -1 | 1) {
    const node = track.current;
    if (!node) return;
    const card = node.querySelector<HTMLElement>("[data-slide]");
    const gap = 20;
    const distance = (card?.offsetWidth ?? node.clientWidth * 0.8) + gap;
    node.scrollBy({ left: direction * distance, behavior: "smooth" });
  }

  if (!projects.length) return null;

  return (
    <div className="partners-carousel">
      <div className="partners-track" ref={track} onScroll={measure} tabIndex={0} aria-label="Projetos de parceiros">
        {projects.map((project) => (
          <article className="partners-slide" data-slide key={project.id}>
            <Link href={`/projetos/${project.slug}`} className="partners-media" tabIndex={-1} aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={project.cover} alt="" loading="lazy" />
              <span className="app-badge">{project.clientType}</span>
            </Link>
            <div className="partners-body">
              <span className="partners-client">{project.client}</span>
              <h3>
                <Link href={`/projetos/${project.slug}`}>{project.title}</Link>
              </h3>
              <p>{project.summary}</p>
              <div className="app-card-meta">
                {project.sector && <span className="chip">{project.sector}</span>}
                {project.year && <span className="chip">{project.year}</span>}
                {project.document && (
                  <span className="chip chip-download">
                    <IconDownload width={13} height={13} /> Download
                  </span>
                )}
              </div>
              <Link href={`/projetos/${project.slug}`} className="link-arrow">
                Ver projeto <IconArrowRight width={14} height={14} />
              </Link>
            </div>
          </article>
        ))}
      </div>

      {projects.length > 1 && (
        <div className="partners-controls">
          <div className="partners-dots" aria-hidden="true">
            {projects.map((project, position) => (
              <span key={project.id} className={position === active ? "is-active" : ""} />
            ))}
          </div>
          <div className="partners-buttons">
            <button type="button" onClick={() => move(-1)} disabled={edges.start} aria-label="Projeto anterior">
              <IconArrowRight width={16} height={16} style={{ transform: "rotate(180deg)" }} />
            </button>
            <button type="button" onClick={() => move(1)} disabled={edges.end} aria-label="Projeto seguinte">
              <IconArrowRight width={16} height={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
