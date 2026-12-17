import type { Metadata } from "next";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const googleVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim();
const bingVerification = process.env.BING_SITE_VERIFICATION?.trim();

export const metadata: Metadata = {
  title: {
    default: "SOLVRA | Tecnologia que resolve, à escala",
    template: "%s | SOLVRA",
  },
  description:
    "SOLVRA — Comércio e Prestação de Serviços, Lda. Desenvolvimento tecnológico, cibersegurança, soluções financeiras e acessibilidade digital para organizações em Angola.",
  metadataBase: new URL(siteUrl()),
  applicationName: "SOLVRA",
  authors: [{ name: "SOLVRA — Comércio e Prestação de Serviços, Lda", url: siteUrl() }],
  creator: "SOLVRA",
  publisher: "SOLVRA — Comércio e Prestação de Serviços, Lda",
  category: "technology",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    title: "SOLVRA | Tecnologia que resolve, à escala",
    description:
      "Desenvolvimento tecnológico, proteção, finanças e acessibilidade digital. Aplicações para descarregar e soluções geridas para organizações.",
    type: "website",
    locale: "pt_AO",
    siteName: "SOLVRA",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "SOLVRA | Tecnologia que resolve, à escala",
    description:
      "Desenvolvimento tecnológico, proteção, finanças e acessibilidade digital. Aplicações para descarregar e soluções geridas para organizações.",
    images: ["/opengraph-image"],
  },
  formatDetection: { telephone: false, address: false, email: false },
  ...(googleVerification || bingVerification
    ? {
        verification: {
          ...(googleVerification ? { google: googleVerification } : {}),
          ...(bingVerification ? { other: { "msvalidate.01": bingVerification } } : {}),
        },
      }
    : {}),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-PT">
      <body>{children}</body>
    </html>
  );
}
