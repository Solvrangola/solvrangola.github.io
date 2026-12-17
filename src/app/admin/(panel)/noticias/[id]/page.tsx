import { notFound } from "next/navigation";
import NewsEditor from "@/components/admin/NewsEditor";
import { readDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function EditNewsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = (await readDb()).news.find((entry) => entry.id === id);
  if (!item) notFound();

  return <NewsEditor initial={item} />;
}
