"use server";

import { revalidatePath } from "next/cache";
import { deleteComment, setCommentStatus } from "@/lib/analytics";
import { requireAdmin } from "@/lib/auth";

function refresh() {
  revalidatePath("/admin/comentarios");
  revalidatePath("/", "layout");
}

export async function approveComment(formData: FormData) {
  await requireAdmin();
  await setCommentStatus(String(formData.get("id") || ""), "aprovado");
  refresh();
}

export async function rejectComment(formData: FormData) {
  await requireAdmin();
  await setCommentStatus(String(formData.get("id") || ""), "rejeitado");
  refresh();
}

export async function removeComment(formData: FormData) {
  await requireAdmin();
  await deleteComment(String(formData.get("id") || ""));
  refresh();
}
