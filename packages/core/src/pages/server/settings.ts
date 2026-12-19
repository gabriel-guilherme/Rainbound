import { prisma } from "@rainbound/db";

import { NotFoundError } from "../../common/errors";

/* Configurações: os dados da conta e, na aba "Seus dados", quantos livros e arquivos. */
export async function getSettings(userId: string, withBookCounts: boolean) {
  const [user, bookCounts] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        emailVerified: true,
        username: true,
        displayUsername: true,
        avatarColor: true,
        avatarLetter: true,
        isProfilePublic: true,
        preferences: true,
      },
    }),
    withBookCounts
      ? prisma.book.aggregate({ where: { userId }, _count: { _all: true, filePath: true } })
      : null,
  ]);

  if (!user) throw new NotFoundError("Conta não encontrada.");

  return { user, bookCounts };
}
