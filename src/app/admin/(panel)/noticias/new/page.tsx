import Link from "next/link";
import SubmitButton from "@/components/admin/SubmitButton";
import { createNews } from "../../actions";

export const dynamic = "force-dynamic";

export default function NewNewsPage() {
  return (
    <div>
      <div className="admin-top">
        <div>
          <h1>Nova notícia</h1>
          <p>Comece pelo título. O resto é escrito no editor.</p>
        </div>
        <Link href="/admin/noticias" className="btn btn-ghost btn-sm">
          Voltar
        </Link>
      </div>

      <div className="admin-card" style={{ maxWidth: 720 }}>
        <form action={createNews} className="admin-form-grid">
          <label className="admin-label">
            Título *
            <input name="title" required placeholder="Ex.: SOLVRA apresenta nova plataforma" />
          </label>
          <label className="admin-label">
            Categoria
            <select name="category" defaultValue="Empresa">
              <option>Empresa</option>
              <option>Produtos</option>
              <option>Inovação</option>
              <option>Proteção</option>
              <option>Finança</option>
              <option>Acessibilidade</option>
            </select>
          </label>
          <div className="admin-actions">
            <SubmitButton className="btn btn-primary">Criar e abrir editor</SubmitButton>
            <Link href="/admin/noticias" className="btn btn-ghost">
              Cancelar
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
