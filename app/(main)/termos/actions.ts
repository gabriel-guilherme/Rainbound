"use server";

import { revalidatePath } from "next/cache";

import { getApprovedUserId } from "@/lib/auth/session";
import { LEGAL_VERSION } from "@/lib/legal/info";
import { prisma } from "@/lib/services/prisma";

/* Aceite dos Termos e da Política pelo aviso do topo (contas de antes ou versão nova). */
export async function acceptTerms() {
  const userId = await getApprovedUserId();

  await prisma.user.update({
    where: { id: userId },
    data: { termsVersion: LEGAL_VERSION, termsAcceptedAt: new Date() },
  });

  revalidatePath("/", "layout");
}
