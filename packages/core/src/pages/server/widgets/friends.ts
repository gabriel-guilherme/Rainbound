import { prisma } from "@rainbound/db";
import { AccountStatus, ReadingStatus } from "@rainbound/db/enums";

import { spineBookInclude, toSpineBook, type SpineBook } from "../../../books/spine";
import { getAvatar, type Avatar } from "../../../profile/avatar";
import type { WidgetDataProps } from "../../../widgets/types";

/* Pessoas carregadas (o resto aparece rolando). */
const MAX_PEOPLE = 24;
/* Livros em leitura de cada pessoa que aparecem. */
const BOOKS_PER_PERSON = 4;

export type Reader = {
  id: string;
  name: string;
  username: string;
  avatar: Avatar;
  books: SpineBook[];
};

/*
 * "Quem você segue lendo": o que cada pessoa seguida está lendo agora. Só
 * perfis públicos de contas aprovadas e livros não privados. Só para o dono.
 */
export async function loadFriendsReadingData({ owner, isOwner }: WidgetDataProps) {
  if (!isOwner) return { people: [] as Reader[] };

  const books = await prisma.book.findMany({
    where: {
      status: ReadingStatus.READING,
      isPrivate: false,
      user: {
        status: AccountStatus.APPROVED,
        isProfilePublic: true,
        username: { not: null },
        followers: { some: { followerId: owner.id } },
      },
    },
    orderBy: { updatedAt: "desc" },
    take: 120,
    include: {
      ...spineBookInclude,
      user: { select: { id: true, name: true, username: true, avatarColor: true, avatarLetter: true } },
    },
  });

  const readers = new Map<string, Reader>();

  for (const book of books) {
    if (!book.user?.username) continue;

    const reader = readers.get(book.user.id) ?? {
      id: book.user.id,
      name: book.user.name,
      username: book.user.username,
      avatar: getAvatar(book.user),
      books: [],
    };

    if (reader.books.length < BOOKS_PER_PERSON) reader.books.push(toSpineBook(book));
    readers.set(book.user.id, reader);
  }

  return { people: [...readers.values()].slice(0, MAX_PEOPLE) };
}
