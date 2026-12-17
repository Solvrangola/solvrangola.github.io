import Link from "next/link";
import SubmitButton from "@/components/admin/SubmitButton";
import { createApp } from "../../actions";

export const dynamic = "force-dynamic";

export default function NewAppPage() {
  return (
    <div>
      <div className="admin-top">
        <div>
          <h1>Nova aplicação</h1>
          <p>Preencha o essencial. O resto do conteúdo é adicionado no editor.</p>
        </div>
        <Link href="/admin/apps" className="btn btn-ghost btn-sm">
          Voltar
        </Link>
      </div>

      <div className="admin-card" style={{ maxWidth: 720 }}>
        <form action={createApp} className="admin-form-grid">
          <label className="admin-label">
            Nome da aplicação *
            <input name="name" required placeholder="Ex.: Solvra Pulse" />
          </label>
          <label className="admin-label">
            Endereço (opcional)
            <input name="slug" placeholder="solvra-pulse" />
            <span className="help">Se ficar vazio, é gerado a partir do nome.</span>
          </label>
          <label className="admin-label">
            Frase de apresentação
            <input name="tagline" placeholder="Uma linha que resume a aplicação" />
          </label>
          <label className="admin-label">
            Área
            <select name="category" defaultValue="Inovação">
              <option>Inovação</option>
              <option>Proteção</option>
              <option>Finança</option>
              <option>Acessibilidade</option>
              <option>Outra</option>
            </select>
          </label>
          <div className="admin-actions">
            <SubmitButton className="btn btn-primary">Criar e abrir editor</SubmitButton>
            <Link href="/admin/apps" className="btn btn-ghost">
              Cancelar
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
