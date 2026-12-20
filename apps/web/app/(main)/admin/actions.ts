"use server";

import type { ReportReviewState } from "@rainbound/core/admin/server/commands";

import { apiAction, apiActionResult } from "@/lib/api/server";

/*
 * Actions do admin: repassam à API (/v1/admin/..., só admin); a regra fica
 * no core (admin/commands.ts).
 */

export type { ReportReviewState };

const user = (userId: string) => `/v1/admin/users/${encodeURIComponent(userId)}`;
const request = (userId: string) => `/v1/admin/requests/${encodeURIComponent(userId)}`;

export async function approveRequest(userId: string) {
  await apiAction(`${request(userId)}/approve`);
}

export async function rejectRequest(userId: string) {
  await apiAction(`${request(userId)}/reject`);
}

export async function updateStorageLimit(userId: string, limitMb: number | null): Promise<{ error?: string }> {
  const result = await apiActionResult<{ error?: string }>(`${user(userId)}/storage-limit`, {
    method: "PUT",
    json: { limitMb },
  });

  return result;
}

/* Testes da sequência (aba Sequência): mexem só nos dias do admin. */

export async function adjustReadingDay(date: string, minutes: number) {
  await apiAction("/v1/admin/streak/day/adjust", { json: { date, minutes } });
}

export async function completeReadingDay(date: string) {
  await apiAction("/v1/admin/streak/day/complete", { json: { date } });
}

export async function clearReadingDay(date: string) {
  await apiAction("/v1/admin/streak/day/clear", { json: { date } });
}

export async function seedTestStreak(formData: FormData) {
  await apiAction("/v1/admin/streak/seed", {
    json: { days: Number(formData.get("days")), includeToday: formData.get("includeToday") === "on" },
  });
}

export async function clearTestStreak() {
  await apiAction("/v1/admin/streak", { method: "DELETE" });
}

export async function relinkWorks() {
  await apiAction("/v1/admin/works/relink");
}

function reviewInput(form: FormData) {
  return {
    status: String(form.get("status") ?? ""),
    adminNote: String(form.get("adminNote") ?? ""),
    target: String(form.get("target") ?? ""),
  };
}

export async function reviewBugReport(
  reportId: number,
  _state: ReportReviewState,
  form: FormData,
): Promise<ReportReviewState> {
  return apiActionResult<ReportReviewState>(`/v1/admin/bug-reports/${reportId}`, {
    method: "PUT",
    json: reviewInput(form),
  });
}

export async function reviewReport(
  reportId: number,
  _state: ReportReviewState,
  form: FormData,
): Promise<ReportReviewState> {
  return apiActionResult<ReportReviewState>(`/v1/admin/reports/${reportId}`, {
    method: "PUT",
    json: reviewInput(form),
  });
}
