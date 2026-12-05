"use server";

import { revalidatePath } from "next/cache";

import { getAdminUserId } from "@/lib/auth/session";
import {
  logModeration,
  moderateBookCover,
  moderateBookFile,
  moderateComment,
  moderateProfile,
  suspendUser,
} from "@/lib/reports/moderation";

/*
 * Remoções a partir de uma denúncia (aba Denúncias). Cada uma fica
 * anotada na própria denúncia.
 */
async function moderate(reportId: number, run: () => Promise<string | null>) {
  await getAdminUserId();

  if (!Number.isInteger(reportId)) return;

  const line = await run();

  if (line) await logModeration(reportId, line);

  revalidatePath("/", "layout");
}

export async function removeReportedFile(reportId: number, bookId: number) {
  await moderate(reportId, () => moderateBookFile(bookId));
}

export async function removeReportedCover(reportId: number, bookId: number) {
  await moderate(reportId, () => moderateBookCover(bookId));
}

export async function removeReportedComment(reportId: number, commentId: number) {
  await moderate(reportId, () => moderateComment(commentId));
}

export async function resetReportedProfile(reportId: number, userId: string) {
  await moderate(reportId, () => moderateProfile(userId));
}

export async function suspendReportedUser(reportId: number, userId: string) {
  await moderate(reportId, () => suspendUser(userId));
}
