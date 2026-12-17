import type { Block, MediaRef } from "@/lib/types";
import { videoEmbedUrl } from "@/lib/format";
import { IconDownload, IconFile } from "./Icons";

function Gallery({ images }: { images: MediaRef[] }) {
  if (!images.length) return null;
  return (
    <div className="gallery">
      {images.map((image, index) => (
        <figure key={`${image.src}-${index}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image.src} alt={image.caption || "Imagem da aplicação"} loading="lazy" />
          {image.caption && <figcaption>{image.caption}</figcaption>}
        </figure>
      ))}
    </div>
  );
}

export function VideoEmbed({ url, title, poster }: { url: string; title: string; poster?: string }) {
  const embed = videoEmbedUrl(url);
  if (!embed) {
    return (
      <p>
        <a href={url} target="_blank" rel="noreferrer" className="link-arrow">
          Abrir documentário
        </a>
      </p>
    );
  }
  return (
    <div className="video-frame">
      {poster && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="video-poster" src={poster} alt="" />
          <span className="video-poster-badge" aria-hidden>
            ▶
          </span>
        </>
      )}
      <iframe
        src={embed}
        title={title}
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    </div>
  );
}

export function DownloadList({ items }: { items: { id: string; label: string; href: string; meta?: string; size?: string }[] }) {
  if (!items.length) return null;
  return (
    <div className="download-list">
      {items.map((item) => (
        <a key={item.id} className="download-item" href={item.href} download>
          <IconFile />
          <span>
            <strong>{item.label}</strong>
            <span>{[item.meta, item.size].filter(Boolean).join(" · ")}</span>
          </span>
          <IconDownload width={18} height={18} style={{ marginLeft: "auto", color: "#0c57b8" }} />
        </a>
      ))}
    </div>
  );
}

export default function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((block) => {
        if (block.type === "text") {
          return (
            <section key={block.id} id={block.id}>
              {block.title && <h2>{block.title}</h2>}
              <div className="prose">
                {block.body.split(/\n{2,}/).map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </section>
          );
        }
        if (block.type === "features") {
          return (
            <section key={block.id} id={block.id}>
              {block.title && <h2>{block.title}</h2>}
              <div className="feature-cards">
                {block.items.map((item, index) => (
                  <div className="feature-card" key={index}>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </div>
                ))}
              </div>
            </section>
          );
        }
        if (block.type === "gallery") {
          return (
            <section key={block.id} id={block.id}>
              {block.title && <h2>{block.title}</h2>}
              <Gallery images={block.images} />
            </section>
          );
        }
        if (block.type === "image") {
          return (
            <section key={block.id} id={block.id}>
              {block.title && <h2>{block.title}</h2>}
              <figure style={{ margin: 0 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={block.src} alt={block.caption || block.title || "Imagem"} style={{ border: "1px solid #e3e7ee", width: "100%" }} loading="lazy" />
                {block.caption && (
                  <figcaption style={{ fontSize: 13, color: "#6b7280", marginTop: 8 }}>{block.caption}</figcaption>
                )}
              </figure>
            </section>
          );
        }
        if (block.type === "video") {
          return (
            <section key={block.id} id={block.id}>
              {block.title && <h2>{block.title}</h2>}
              <VideoEmbed url={block.url} title={block.title || "Documentário"} poster={block.poster} />
              {block.caption && <p style={{ fontSize: 13, color: "#6b7280", marginTop: 10 }}>{block.caption}</p>}
            </section>
          );
        }
        if (block.type === "downloads") {
          return (
            <section key={block.id} id={block.id}>
              {block.title && <h2>{block.title}</h2>}
              <DownloadList items={block.items} />
            </section>
          );
        }
        return null;
      })}
    </>
  );
}
