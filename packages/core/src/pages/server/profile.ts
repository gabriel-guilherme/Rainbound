import { NotFoundError } from "../../common/errors";
import { isFollowing, listFollows } from "../../social/server/follow";
import { getProfileByUsername, getProfileStats } from "../../profile/server/profile";

/*
 * Perfil de uma pessoa (/u/<username>) para quem vê: o perfil, se quem vê
 * é o dono, se pode ver o conteúdo (dono ou perfil público), o fuso dos
 * widgets (o do aparelho no próprio perfil; o do dono para quem visita),
 * os números e se quem vê segue. Conta inexistente ou não aprovada: NotFoundError.
 */
export async function getProfilePage(viewerId: string, username: string, viewerTimeZone: string) {
  const profile = await getProfileByUsername(username);

  if (!profile) throw new NotFoundError("Perfil não encontrado.");

  const isOwner = profile.id === viewerId;
  const canSeeContent = isOwner || profile.isPublic;
  const timeZone = isOwner ? viewerTimeZone : profile.timeZone;

  const [stats, viewerFollows] = await Promise.all([
    canSeeContent ? getProfileStats(profile.id, timeZone, isOwner) : null,
    isOwner ? false : isFollowing(viewerId, profile.id),
  ]);

  return { profile, isOwner, canSeeContent, timeZone, stats, viewerFollows };
}

/* Seguidores ou seguindo de um perfil. */
export async function getProfileFollows(viewerId: string, username: string, direction: Parameters<typeof listFollows>[1]) {
  const profile = await getProfileByUsername(username);

  if (!profile) throw new NotFoundError("Perfil não encontrado.");

  return { profile, people: await listFollows(profile.id, direction, viewerId) };
}
