"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { generateProjectCover, newId, readDb, slugify, updateDb } from "@/lib/db";
import { buildProjectDraft } from "@/lib/project-template";
import type { AppRecord, ProjectRecord } from "@/lib/types";

function refresh() {
  revalidatePath("/", "layout");
}

export async function toggleApp(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  await updateDb((db) => {
    const app = db.apps.find((item) => item.id === id);
    if (app) {
      app.published = !app.published;
      app.updatedAt = new Date().toISOString();
    }
  });
  refresh();
}

export async function deleteApp(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  await updateDb((db) => {
    db.apps = db.apps.filter((item) => item.id !== id);
  });
  refresh();
}

export async function toggleNews(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  await updateDb((db) => {
    const item = db.news.find((entry) => entry.id === id);
    if (item) {
      item.published = !item.published;
      item.updatedAt = new Date().toISOString();
    }
  });
  refresh();
}

export async function deleteNews(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  await updateDb((db) => {
    db.news = db.news.filter((item) => item.id !== id);
  });
  refresh();
}

export async function markMessageRead(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  await updateDb((db) => {
    const message = db.messages.find((item) => item.id === id);
    if (message) message.read = !message.read;
  });
  refresh();
}

export async function deleteMessage(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  await updateDb((db) => {
    db.messages = db.messages.filter((item) => item.id !== id);
  });
  refresh();
}

export async function createApp(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") || "").trim();
  if (!name) redirect("/admin/apps/new?erro=nome");

  const db = await readDb();
  const base = slugify(String(formData.get("slug") || "") || name) || `app-${Date.now()}`;
  let slug = base;
  let index = 2;
  while (db.apps.some((item) => item.slug === slug)) {
    slug = `${base}-${index}`;
    index += 1;
  }

  const now = new Date().toISOString();
  const app: AppRecord = {
    id: newId("app"),
    slug,
    name,
    tagline: String(formData.get("tagline") || "").trim(),
    category: String(formData.get("category") || "Inovação"),
    summary: "",
    description: "",
    version: "1.0.0",
    platforms: ["Web"],
    cover: "",
    icon: "",
    accent: "#0C57B8",
    featured: false,
    published: false,
    tags: [],
    gallery: [],
    downloads: [],
    videoUrl: "",
    blocks: [],
    createdAt: now,
    updatedAt: now,
  };

  await updateDb((draft) => {
    draft.apps.unshift(app);
  });
  refresh();
  redirect(`/admin/apps/${app.id}`);
}

export async function createNews(formData: FormData) {
  await requireAdmin();
  const title = String(formData.get("title") || "").trim();
  if (!title) redirect("/admin/noticias/new?erro=titulo");

  const db = await readDb();
  const base = slugify(title) || `noticia-${Date.now()}`;
  let slug = base;
  let index = 2;
  while (db.news.some((item) => item.slug === slug)) {
    slug = `${base}-${index}`;
    index += 1;
  }

  const now = new Date().toISOString();
  const id = newId("news");
  await updateDb((draft) => {
    draft.news.unshift({
      id,
      slug,
      title,
      excerpt: "",
      body: "",
      category: String(formData.get("category") || "Empresa"),
      image: "",
      author: "Equipa SOLVRA",
      published: false,
      date: now,
      createdAt: now,
      updatedAt: now,
    });
  });
  refresh();
  redirect(`/admin/noticias/${id}`);
}

export async function toggleProject(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  await updateDb((db) => {
    const project = db.projects.find((item) => item.id === id);
    if (project) {
      project.published = !project.published;
      project.updatedAt = new Date().toISOString();
    }
  });
  refresh();
}

export async function deleteProject(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  await updateDb((db) => {
    db.projects = db.projects.filter((item) => item.id !== id);
  });
  refresh();
}

async function uniqueProjectSlug(base: string) {
  const db = await readDb();
  let slug = slugify(base) || `projeto-${Date.now().toString(36)}`;
  let index = 2;
  while (db.projects.some((item) => item.slug === slug)) {
    slug = `${slugify(base)}-${index}`;
    index += 1;
  }
  return slug;
}

export async function createProject(formData: FormData) {
  await requireAdmin();
  const title = String(formData.get("title") || "").trim();
  if (!title) redirect("/admin/projetos/novo?erro=titulo");

  const client = String(formData.get("client") || "").trim();
  const sector = String(formData.get("sector") || "").trim();
  const slug = await uniqueProjectSlug(`${title}-${client}`);
  const now = new Date().toISOString();

  const project: ProjectRecord = {
    id: newId("proj"),
    slug,
    title,
    client,
    clientType: String(formData.get("clientType") || "Empresa"),
    sector,
    year: String(formData.get("year") || new Date().getFullYear()),
    summary: "",
    description: "",
    cover: generateProjectCover(client || title, sector),
    accent: "#0C57B8",
    tags: [],
    results: [],
    services: [],
    gallery: [],
    url: "",
    published: false,
    featured: false,
    createdAt: now,
    updatedAt: now,
  };

  await updateDb((db) => {
    db.projects.unshift(project);
  });
  refresh();
  redirect(`/admin/projetos/${project.id}`);
}

export async function generateProject(formData: FormData) {
  await requireAdmin();
  const client = String(formData.get("client") || "").trim();
  if (!client) redirect("/admin/projetos?erro=cliente");

  const draft = buildProjectDraft({
    client,
    sector: String(formData.get("sector") || "").trim(),
    clientType: String(formData.get("clientType") || "Empresa"),
    year: String(formData.get("year") || ""),
  });

  draft.slug = await uniqueProjectSlug(draft.slug);

  await updateDb((db) => {
    db.projects.unshift(draft);
  });
  refresh();
  redirect(`/admin/projetos/${draft.id}`);
}
