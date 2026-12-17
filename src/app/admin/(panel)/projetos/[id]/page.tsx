import Link from "next/link";
import { notFound } from "next/navigation";
import ProjectEditor from "@/components/admin/ProjectEditor";
import { readDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = (await readDb()).projects.find((item) => item.id === id);
  if (!project) notFound();

  return (
    <div>
      <div style={{ marginBottom: 12 }}>
        <Link href="/admin/projetos" className="link-arrow">
          ← Projetos
        </Link>
      </div>
      <ProjectEditor project={project} />
    </div>
  );
}
