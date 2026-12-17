import CompanyForm from "@/components/admin/CompanyForm";
import { readDb, siteSettings } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminCompanyPage() {
  const settings = await siteSettings(await readDb());

  return (
    <div>
      <div className="admin-top">
        <div>
          <h1>Dados da empresa</h1>
          <p>Informação legal, contactos, redes sociais e parceiros. Estes dados alimentam o site público.</p>
        </div>
      </div>
      <CompanyForm initial={settings} />
    </div>
  );
}
