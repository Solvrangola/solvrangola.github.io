import Link from "next/link";
import SubmitButton from "@/components/admin/SubmitButton";
import { createProject } from "../../actions";

export const dynamic = "force-dynamic";

export default function NewProjectPage() {
  return (
    <div>
      <div className="admin-top">
        <div>
          <h1>Novo projeto</h1>
          <p>Começa em rascunho. A capa é gerada automaticamente e pode ser substituída depois.</p>
        </div>
        <Link href="/admin/projetos" className="btn btn-ghost btn-sm">
          Voltar
        </Link>
      </div>

      <form action={createProject} className="admin-card">
        <label className="admin-label">
          <span>Título do projeto *</span>
          <input name="title" required placeholder="Ex.: Plataforma de gestão académica" />
        </label>
        <div className="form-row">
          <label className="admin-label">
            <span>Cliente</span>
            <input name="client" placeholder="Ex.: Colégio Horizonte" />
          </label>
          <label className="admin-label">
            <span>Tipo de cliente</span>
            <select name="clientType" defaultValue="Empresa">
              <option>Pessoa</option>
              <option>Empresa</option>
              <option>Instituição</option>
            </select>
          </label>
        </div>
        <div className="form-row">
          <label className="admin-label">
            <span>Setor</span>
            <input name="sector" placeholder="Ex.: Educação" />
          </label>
          <label className="admin-label">
            <span>Ano</span>
            <input name="year" defaultValue={new Date().getFullYear()} />
          </label>
        </div>
        <div className="admin-actions">
          <SubmitButton className="btn btn-primary">Criar projeto</SubmitButton>
          <span className="form-note">Depois de criar, completa o texto, os resultados e a galeria.</span>
        </div>
      </form>
    </div>
  );
}
