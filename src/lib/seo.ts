import { siteUrl } from "./site";
import type { AppRecord, NewsRecord, ProjectRecord, SiteSettings } from "./types";

export function absoluteUrl(path: string): string {
  if (!path) return siteUrl();
  if (/^https?:\/\//.test(path)) return path;
  return `${siteUrl()}${path.startsWith("/") ? "" : "/"}${path}`;
}

export function organizationId(): string {
  return `${siteUrl()}/#organizacao`;
}

export function organizationJsonLd(settings: SiteSettings) {
  const socials = Object.values(settings.social ?? {}).filter(Boolean);

  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": organizationId(),
    name: settings.legalName || "SOLVRA",
    alternateName: "SOLVRA",
    url: siteUrl(),
    logo: absoluteUrl("/brand/logo-solvra.png"),
    image: absoluteUrl("/brand/capa-solvra.png"),
    description:
      "Empresa angolana de desenvolvimento tecnológico: software à medida, cibersegurança, soluções financeiras e acessibilidade digital.",
    email: settings.email,
    telephone: settings.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: settings.address,
      addressLocality: settings.city,
      addressCountry: "AO",
    },
    areaServed: { "@type": "Country", name: "Angola" },
    ...(socials.length ? { sameAs: socials } : {}),
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl()}/#website`,
    url: siteUrl(),
    name: "SOLVRA",
    inLanguage: "pt-PT",
    publisher: { "@id": organizationId() },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteUrl()}/pesquisa?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function softwareAppJsonLd(app: AppRecord) {
  const platforms = app.platforms.filter(Boolean);

  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: app.name,
    description: app.summary,
    applicationCategory: "BusinessApplication",
    ...(platforms.length ? { operatingSystem: platforms.join(", ") } : {}),
    softwareVersion: app.version,
    url: absoluteUrl(`/aplicacoes/${app.slug}`),
    image: absoluteUrl(app.cover),
    screenshot: absoluteUrl(app.cover),
    inLanguage: "pt-PT",
    dateModified: app.updatedAt,
    publisher: { "@id": organizationId() },
    ...(app.downloads.length
      ? {
          potentialAction: {
            "@type": "DownloadAction",
            target: absoluteUrl(app.downloads[0].href),
          },
        }
      : {}),
  };
}

export function newsArticleJsonLd(item: NewsRecord) {
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: item.title,
    description: item.excerpt,
    image: [absoluteUrl(item.image)],
    datePublished: item.date,
    dateModified: item.updatedAt,
    articleSection: item.category,
    inLanguage: "pt-PT",
    author: { "@type": "Person", name: item.author || "SOLVRA" },
    publisher: { "@id": organizationId() },
    mainEntityOfPage: { "@type": "WebPage", "@id": absoluteUrl(`/noticias/${item.slug}`) },
  };
}

export function projectJsonLd(project: ProjectRecord) {
  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: project.title,
    description: project.summary,
    image: absoluteUrl(project.cover),
    dateCreated: project.year,
    inLanguage: "pt-PT",
    about: project.sector,
    creator: { "@id": organizationId() },
    url: absoluteUrl(`/projetos/${project.slug}`),
  };
}

export function itemListJsonLd(
  name: string,
  path: string,
  items: { name: string; path: string; description?: string }[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    url: absoluteUrl(path),
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: absoluteUrl(item.path),
      ...(item.description ? { description: item.description } : {}),
    })),
  };
}

export function faqJsonLd(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

export function clampTitle(text: string, max = 60) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`;
}
