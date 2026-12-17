import type { Metadata } from "next";
import Link from "next/link";
import AdminNav from "@/components/admin/AdminNav";
import LogoutButton from "@/components/admin/LogoutButton";
import Logo from "@/components/Logo";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Administração",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();

  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <div className="brand">
          <Link href="/admin" aria-label="SOLVRA — administração">
            <Logo variant="mono" />
          </Link>
          <small>Gestão de conteúdos</small>
        </div>
        <AdminNav />
        <div className="admin-side-foot">
          <Link href="/" target="_blank" rel="noreferrer">
            Ver site ↗
          </Link>
        </div>
      </aside>
      <div className="admin-main">
        <div className="admin-topbar">
          <span className="admin-topbar-user">{admin.email}</span>
          <LogoutButton className="btn btn-outline btn-sm" />
        </div>
        {children}
      </div>
    </div>
  );
}
