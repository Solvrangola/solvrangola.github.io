import Link from "next/link";
import type { NewsRecord } from "@/lib/types";
import { formatDate } from "@/lib/format";

export default function NewsCard({ item }: { item: NewsRecord }) {
  return (
    <article className="news-card">
      <Link href={`/noticias/${item.slug}`} tabIndex={-1} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.image} alt="" loading="lazy" />
      </Link>
      <div className="news-card-body">
        <span className="news-date">
          {formatDate(item.date)} · {item.category}
        </span>
        <h3>
          <Link href={`/noticias/${item.slug}`}>{item.title}</Link>
        </h3>
        <p>{item.excerpt}</p>
      </div>
    </article>
  );
}
