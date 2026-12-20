"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

import {
  DASHBOARD_LAYOUT_COOKIE,
  DASHBOARD_LAYOUT_MAX_AGE,
  parseDashboardLayout,
  type DashboardLayout,
} from "@rainbound/core/widgets/dashboardLayout";
import { getApprovedUserId } from "@/lib/auth/session";
import { HOME_SECTIONS_COOKIE, parseHomeSections } from "@rainbound/core/home/homeSections";

/* Grava a arrumação dos widgets no cookie deste aparelho. */
export async function saveDashboardLayout(layout: DashboardLayout) {
  await getApprovedUserId();

  const parsed = parseDashboardLayout(layout);

  if (!parsed) {
    throw new Error("Arrumação de widgets inválida.");
  }

  (await cookies()).set(DASHBOARD_LAYOUT_COOKIE, JSON.stringify(parsed), {
    path: "/",
    maxAge: DASHBOARD_LAYOUT_MAX_AGE,
    sameSite: "lax",
    httpOnly: true,
  });

  revalidatePath("/");
}

export async function resetDashboardLayout() {
  await getApprovedUserId();

  (await cookies()).delete(DASHBOARD_LAYOUT_COOKIE);

  revalidatePath("/");
}

export async function saveHomeSections(sections: string[]) {
  await getApprovedUserId();

  const parsed = parseHomeSections(sections);

  if (!parsed) {
    throw new Error("Seções inválidas.");
  }

  (await cookies()).set(HOME_SECTIONS_COOKIE, JSON.stringify(parsed), {
    path: "/",
    maxAge: DASHBOARD_LAYOUT_MAX_AGE,
    sameSite: "lax",
    httpOnly: true,
  });

  revalidatePath("/");
}

export async function resetHomeSections() {
  await getApprovedUserId();

  (await cookies()).delete(HOME_SECTIONS_COOKIE);

  revalidatePath("/");
}
