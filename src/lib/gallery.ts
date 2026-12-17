import { newId } from "./db";
import { placementOf } from "./gallery-options";
import type { GalleryItem } from "./types";

const str = (value: unknown, max = 300) => (typeof value === "string" ? value.trim().slice(0, max) : "");

function safeUrl(value: unknown, max = 900) {
  const raw = str(value, max);
  if (!raw) return "";
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  try {
    const parsed = new URL(raw);
    return ["http:", "https:"].includes(parsed.protocol) ? raw : "";
  } catch {
    return "";
  }
}

export function sanitizeGallery(payload: unknown, current?: GalleryItem): GalleryItem {
  const body = (payload ?? {}) as Record<string, unknown>;
  return {
    id: current?.id ?? newId("gal"),
    title: str(body.title, 120) || "Sem título",
    caption: str(body.caption, 300),
    src: safeUrl(body.src, 900) || current?.src || "",
    placement: placementOf(body.placement ?? current?.placement),
    published: body.published === undefined ? current?.published ?? true : body.published === true,
    order: Number.isFinite(Number(body.order)) ? Number(body.order) : current?.order ?? 99,
    createdAt: current?.createdAt ?? new Date().toISOString(),
  };
}
