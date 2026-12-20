"use server";

import type { ModerationAction } from "@rainbound/core/admin/server/moderationCommands";

import { apiAction } from "@/lib/api/server";

/*
 * Ferramentas de remoção da aba de denúncias: repassam à API
 * (/v1/admin/reports/{id}/moderate), que age e anota na denúncia.
 */

async function moderate(reportId: number, action: ModerationAction, target: string | number) {
  if (!Number.isInteger(reportId)) return;

  await apiAction(`/v1/admin/reports/${reportId}/moderate`, { json: { action, target } });
}

export async function removeReportedFile(reportId: number, bookId: number) {
  await moderate(reportId, "file", bookId);
}

export async function removeReportedCover(reportId: number, bookId: number) {
  await moderate(reportId, "cover", bookId);
}

export async function removeReportedComment(reportId: number, commentId: number) {
  await moderate(reportId, "comment", commentId);
}

export async function resetReportedProfile(reportId: number, userId: string) {
  await moderate(reportId, "profile", userId);
}

export async function suspendReportedUser(reportId: number, userId: string) {
  await moderate(reportId, "suspend", userId);
}
