import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import LoginForm from "@/components/admin/LoginForm";
import Logo from "@/components/Logo";
import { currentAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Área reservada",
  robots: { index: false, follow: false },
};

export default async function LoginPage() {
  const admin = await currentAdmin();
  if (admin) redirect("/admin");

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="login-brand">
          <Logo />
        </div>
        <h1>Área reservada</h1>
        <p className="sub">Acesso à gestão de aplicações e conteúdos SOLVRA.</p>
        <LoginForm />
        <p className="login-foot">
          <Link href="/">← Voltar ao site</Link>
        </p>
      </div>
    </div>
  );
}
