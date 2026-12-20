import { notifyFollow } from "../../notifications/server/notifications";
import { findFollowTarget, follow, unfollow } from "./follow";

/*
 * Seguir ou deixar de seguir alguém (livre, sem pedido). Atualiza o
 * perfil da pessoa e o de quem segue (os contadores dos dois mudam).
 */
export async function setFollowing(userId: string, value: { userId: unknown; follow: unknown }) {
  const viewerId = userId;

  if (typeof value.userId !== "string" || typeof value.follow !== "boolean") {
    return { error: "Pedido inválido." };
  }

  const target = await findFollowTarget(viewerId, value.userId);

  if (!target) {
    return { error: "Não é possível seguir esta conta." };
  }

  if (value.follow) {
    await follow(viewerId, target.id);
    await notifyFollow(viewerId, target.id);
  } else {
    await unfollow(viewerId, target.id);
  }

  return {};
}
