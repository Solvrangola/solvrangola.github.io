import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Tracker from "@/components/Tracker";
import JsonLd from "@/components/JsonLd";
import { publicApps, readDb, siteSettings } from "@/lib/db";
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo";

// Sem isto o rodapé (galeria gerida no painel) ficava fixo desde o build.
export const revalidate = 300;

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const db = await readDb();
  const apps = (await publicApps()).map(({ slug, name, tagline, category }) => ({ slug, name, tagline, category }));
  const settings = await siteSettings(db);

  return (
    <>
      <JsonLd data={organizationJsonLd(settings)} />
      <JsonLd data={websiteJsonLd()} />
      <a className="skip-link" href="#conteudo">
        Saltar para o conteúdo
      </a>
      <Header apps={apps} />
      <main id="conteudo">{children}</main>
      <Footer />
      <Tracker />
    </>
  );
}
