import { prisma } from "@rainbound/db";

import { LEGAL_VERSION } from "../info";

/* Aceite da versão atual dos Termos e da Política (aviso para quem ainda não aceitou). */
export async function acceptTerms(userId: string) {
  await prisma.user.update({
    where: { id: userId },
    data: { termsVersion: LEGAL_VERSION, termsAcceptedAt: new Date() },
  });
}
