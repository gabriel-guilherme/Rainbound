import { AccountStatus } from "@/generated/prisma/enums";

import { getActivity } from "../reading/activity";
import { activityKey, activityOldestAt } from "../reading/activityFormat";
import { getActivitySocial } from "../reading/activitySocial";
import { prisma } from "../services/prisma";
import { getAvatar } from "./avatar";

/*
 * Aba Atividade de /pessoas: a sua atividade e a de quem você segue,
 * do mais novo ao mais antigo. Perfis privados de quem você segue ficam
 * de fora (os outros só veem o cabeçalho deles).
 */

export const FEED_PAGE_SIZE = 20;

/*
 * Uma página da aba Atividade. `before`: data do último item já mostrado
 * (sem ela, as mais recentes); `nextCursor` é null quando acabou.
 */
export async function getFollowingFeed(viewerId: string, today: string, before: Date | null = null) {
  const followed = await prisma.follow.findMany({
    where: {
      followerId: viewerId,
      followed: { status: AccountStatus.APPROVED, isProfilePublic: true, username: { not: null } },
    },
    select: { followedId: true },
  });

  const userIds = [viewerId, ...followed.map((row) => row.followedId)];

  const [events, users] = await Promise.all([
    getActivity(viewerId, userIds, today, FEED_PAGE_SIZE + 1, before),
    prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, username: true, avatarColor: true, avatarLetter: true },
    }),
  ]);

  const people = new Map(
    users.map((user) => [
      user.id,
      { name: user.name, username: user.username ?? "", avatar: getAvatar(user) },
    ]),
  );

  const page = events.slice(0, FEED_PAGE_SIZE);
  /* A próxima página começa antes do mais antigo já mostrado (um grupo de volumes cobre vários instantes). */
  const oldest = page.reduce<Date | null>((min, event) => {
    const at = activityOldestAt(event);

    return !min || at < min ? at : min;
  }, null);

  const social = await getActivitySocial(viewerId, page.map(activityKey));

  return {
    followingCount: followed.length,
    items: page.map((event) => ({ event, person: people.get(event.userId)!, social: social[activityKey(event)] })),
    nextCursor: events.length > FEED_PAGE_SIZE && oldest ? oldest.toISOString() : null,
  };
}

export type FollowingFeedPage = Awaited<ReturnType<typeof getFollowingFeed>>;
