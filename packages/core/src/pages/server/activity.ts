import { prisma } from "@rainbound/db";

import { NotFoundError } from "../../common/errors";
import { getAvatar } from "../../profile/avatar";
import { activityOwnerFor } from "../../social/server/activityAccess";
import { listActivityComments } from "../../social/server/activityComments";
import { getActivityBooks, getActivityByKey } from "../../social/server/activityPage";
import { getActivitySocial } from "../../social/server/activitySocial";

/*
 * Página de uma atividade (/atividade/<chave>): o item, quem fez, os livros,
 * curtidas e a conversa inteira. Só para quem pode ver a atividade
 * (activityOwnerFor); senão, NotFoundError.
 */
export async function getActivityView(viewerId: string, key: string, timeZone: string) {
  const ownerId = await activityOwnerFor(viewerId, key);

  if (!ownerId) throw new NotFoundError("Atividade não encontrada.");

  const [event, owner, social, comments] = await Promise.all([
    getActivityByKey(viewerId, key),
    prisma.user.findUnique({
      where: { id: ownerId },
      select: { id: true, name: true, username: true, avatarColor: true, avatarLetter: true },
    }),
    getActivitySocial(viewerId, [key]),
    listActivityComments(viewerId, key),
  ]);

  if (!event || !owner?.username) throw new NotFoundError("Atividade não encontrada.");

  return {
    event,
    isMine: ownerId === viewerId,
    person: { name: owner.name, username: owner.username, avatar: getAvatar(owner) },
    books: await getActivityBooks(viewerId, event, timeZone),
    social: social[key],
    comments: comments ?? [],
  };
}
