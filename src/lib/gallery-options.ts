import type { GalleryPlacement } from "./types";

export const PLACEMENTS: GalleryPlacement[] = ["galeria", "carrossel", "rodape"];

export const PLACEMENT_LABELS: Record<GalleryPlacement, string> = {
  galeria: "Galeria",
  carrossel: "Carrossel do rodapé",
  rodape: "Faixa do rodapé",
  mascote: "Mascotes",
};

export function placementOf(value: unknown): GalleryPlacement {
  const raw = typeof value === "string" ? value.trim().slice(0, 20) : "";
  return PLACEMENTS.includes(raw as GalleryPlacement) ? (raw as GalleryPlacement) : "galeria";
}
