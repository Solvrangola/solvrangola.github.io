import { notFound } from "next/navigation";
import AppEditor from "@/components/admin/AppEditor";
import { readDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function EditAppPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const app = (await readDb()).apps.find((item) => item.id === id);
  if (!app) notFound();

  return <AppEditor initial={app} />;
}
