import Link from "next/link";
import GalleryManager from "@/components/admin/GalleryManager";
import { readDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminGalleryPage() {
  const items = [...(await readDb()).gallery].sort((a, b) => a.placement.localeCompare(b.placement) || a.order - b.order);

  return (
    <div>
      <div className="admin-top">
        <div>
          <h1>Galeria</h1>
          <p>
            Imagens da página <Link href="/galeria" target="_blank" className="link-arrow">Galeria</Link>, do
            carrossel do rodapé (6 segundos por imagem, com pausa) e da faixa fixa do rodapé.
          </p>
        </div>
      </div>
      <GalleryManager initial={items} />
    </div>
  );
}
