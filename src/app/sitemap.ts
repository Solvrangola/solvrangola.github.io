import type { MetadataRoute } from "next";
import { publicApps, publicNews, publicProjects } from "@/lib/db";
import { siteUrl } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();

  const staticRoutes = [
    "",
    "/aplicacoes",
    "/projetos",
    "/parcerias",
    "/entretenimento",
    "/a-lei-da-vida",
    "/sorteio",
    "/sorteio/condicoes",
    "/solucoes",
    "/suporte",
    "/empresa",
    "/galeria",
    "/noticias",
    "/contactos",
  ];

  const [apps, news, projects] = await Promise.all([publicApps(), publicNews(), publicProjects()]);

  // O lastmod das páginas fixas acompanha a alteração de conteúdo mais recente;
  // usar a data do pedido faz os motores de busca ignorarem o campo.
  const stamps = [...apps, ...news, ...projects]
    .map((item) => new Date(item.updatedAt || "").getTime())
    .filter((value) => Number.isFinite(value));
  const lastContentChange = new Date(stamps.length ? Math.max(...stamps) : Date.now());

  return [
    ...staticRoutes.map((route) => ({
      url: `${base}${route}`,
      lastModified: lastContentChange,
      changeFrequency: route === "" ? ("weekly" as const) : ("monthly" as const),
      priority: route === "" ? 1 : 0.7,
    })),
    ...apps.map((app) => ({
      url: `${base}/aplicacoes/${app.slug}`,
      lastModified: new Date(app.updatedAt),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...projects.map((project) => ({
      url: `${base}/projetos/${project.slug}`,
      lastModified: new Date(project.updatedAt),
      changeFrequency: "yearly" as const,
      priority: 0.7,
    })),
    ...news.map((item) => ({
      url: `${base}/noticias/${item.slug}`,
      lastModified: new Date(item.updatedAt || item.date),
      changeFrequency: "yearly" as const,
      priority: 0.5,
    })),
  ];
}
