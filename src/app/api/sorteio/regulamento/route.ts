import { buildDocumentPdf } from "@/lib/pdf";
import { SORTEIO_TERMOS } from "@/lib/sorteio-termos";

export const dynamic = "force-static";

export function GET() {
  const pdf = buildDocumentPdf(SORTEIO_TERMOS);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="solvra-sorteio-termos.pdf"',
      "Cache-Control": "public, max-age=3600",
    },
  });
}
