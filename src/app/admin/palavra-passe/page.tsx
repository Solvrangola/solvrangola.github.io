import type { Metadata } from "next";
import Link from "next/link";
import PasswordResetForm from "@/components/admin/PasswordResetForm";
import Logo from "@/components/Logo";
import { readResetToken } from "@/lib/reset-token";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Nova palavra-passe",
  robots: { index: false, follow: false },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ k?: string }> }) {
  const { k } = await searchParams;
  const valid = Boolean(k && readResetToken(k));

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="login-brand">
          <Logo />
        </div>
        <h1>Nova palavra-passe</h1>
        {valid && k ? (
          <>
            <p className="sub">Defina a palavra-passe de acesso ao painel SOLVRA.</p>
            <PasswordResetForm token={k} />
          </>
        ) : (
          <>
            <p className="sub">Esta ligação já não é válida.</p>
            <div className="alert error" role="alert">
              O link expirou ou está incompleto. Peça um novo à equipa técnica.
            </div>
          </>
        )}
        <p className="login-foot">
          <Link href="/admin/login">← Ir para o login</Link>
        </p>
      </div>
    </div>
  );
}
