import Link from "next/link";
import SubmitButton from "@/components/admin/SubmitButton";
import { readDb } from "@/lib/db";
import { formatShortDate } from "@/lib/format";
import { deleteProject, generateProject, toggleProject } from "../actions";

export const dynamic = "force-dynamic";

const SECTORS = [
  "Saúde",
  "Educação",
  "Finanças",
  "Logística",
  "Retalho",
  "Governo",
  "Indústria",
  "Energia",
  "Telecomunicações",
  "Agricultura",
  "Segurança",
  "Tecnologia",
];

export default async function AdminProjectsPage() {
  const projects = [...(await readDb()).projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return (
    <div>
      <div className="admin-top">
        <div>
          <h1>Projetos concluídos</h1>
          <p>
            Cada projeto cria uma página pública em /projetos/… com capa, resultados, serviços e
            galeria.
          </p>
        </div>
        <Link href="/admin/projetos/novo" className="btn btn-outline btn-sm">
          + Projeto em branco
        </Link>
      </div>

      <div className="admin-card generator-card">
        <div>
          <h2>Gerar projeto profissional</h2>
          <p>
            Escolha o cliente e o setor. A SOLVRA escreve o texto, os indicadores, os serviços e as
            imagens de capa, com base no modelo do setor. Depois é só rever e publicar.
          </p>
        </div>
        <form action={generateProject} className="generator-form">
          <label className="admin-label">
            <span>Cliente / parceiro *</span>
            <input name="client" required placeholder="Ex.: Kwanza Logística" />
          </label>
          <div className="form-row">
            <label className="admin-label">
              <span>Setor</span>
              <select name="sector" defaultValue="Tecnologia">
                {SECTORS.map((sector) => (
                  <option key={sector}>{sector}</option>
                ))}
              </select>
            </label>
            <label className="admin-label">
              <span>Tipo</span>
              <select name="clientType" defaultValue="Empresa">
                <option>Pessoa</option>
                <option>Empresa</option>
                <option>Instituição</option>
              </select>
            </label>
            <label className="admin-label">
              <span>Ano</span>
              <input name="year" defaultValue={new Date().getFullYear()} />
            </label>
          </div>
          <SubmitButton className="btn btn-primary">Gerar projeto</SubmitButton>
        </form>
      </div>

      <div className="admin-card">
        <table className="table">
          <thead>
            <tr>
              <th>Projeto</th>
              <th>Cliente</th>
              <th>Setor</th>
              <th>Ano</th>
              <th>Estado</th>
              <th>Atualizado</th>
              <th style={{ textAlign: "right" }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((project) => (
              <tr key={project.id}>
                <td>
                  <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                    {project.cover ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={project.cover}
                        alt=""
                        style={{ width: 56, height: 36, objectFit: "cover", border: "1px solid #e1e6ef" }}
                      />
                    ) : (
                      <div style={{ width: 56, height: 36, background: "#eef1f6", border: "1px solid #e1e6ef" }} />
                    )}
                    <div>
                      <strong>{project.title}</strong>
                      <div style={{ fontSize: 12.5, color: "#6b7280" }}>/{project.slug}</div>
                    </div>
                  </div>
                </td>
                <td>{project.client}</td>
                <td>{project.sector}</td>
                <td>{project.year}</td>
                <td>
                  <span className={project.published ? "status-pill on" : "status-pill off"}>
                    {project.published ? "Publicado" : "Rascunho"}
                  </span>
                </td>
                <td>{formatShortDate(project.updatedAt)}</td>
                <td>
                  <div className="row-actions">
                    <form action={toggleProject}>
                      <input type="hidden" name="id" value={project.id} />
                      <SubmitButton className="btn btn-ghost btn-sm">
                        {project.published ? "Despublicar" : "Publicar"}
                      </SubmitButton>
                    </form>
                    <Link href={`/admin/projetos/${project.id}`} className="btn btn-outline btn-sm">
                      Editar
                    </Link>
                    <form action={deleteProject}>
                      <input type="hidden" name="id" value={project.id} />
                      <SubmitButton
                        className="btn btn-danger btn-sm"
                        confirmMessage={`Eliminar "${project.title}"? Esta ação não pode ser revertida.`}
                      >
                        Eliminar
                      </SubmitButton>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {!projects.length && (
              <tr>
                <td colSpan={7}>
                  <p className="empty-state" style={{ border: 0 }}>
                    Ainda não existem projetos. Gere o primeiro com o botão acima.
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
