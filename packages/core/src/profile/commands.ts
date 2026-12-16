import { Prisma } from "@rainbound/db/client";
import type { DashboardLayout } from "../dashboardLayout";
import { findAvatarColor, parseAvatarLetter } from "./avatar";
import { findFollowTarget, follow, unfollow } from "./follow";
import { notifyFollow } from "../notifications/server";
import { parseProfileLayout } from "./layout";
import {
  MAX_BIO_LENGTH,
  MAX_DISPLAY_NAME_LENGTH,
  normalizeUsername,
  parseBio,
  parseDisplayName,
  parseUsername,
  USERNAME_RULE_MESSAGE,
} from "./rules";
import { prisma } from "@rainbound/db";

import { RuleError } from "../errors";

/*
 * Troca a cor e a letra do avatar. Devolve `{ error }` em vez de lançar:
 * em produção a mensagem de um erro lançado não chega ao navegador.
 */
export async function updateAvatar(userId: string, value: { color: unknown; letter: unknown }) {
  const color = findAvatarColor(value.color);
  const letter = parseAvatarLetter(value.letter);

  if (!color || !letter) {
    return { error: "Escolha uma cor e uma letra ou número." };
  }

  await prisma.user.update({
    where: { id: userId },
    data: { avatarColor: color.id, avatarLetter: letter },
  });

  return {};
}

export async function updateBio(userId: string, value: unknown) {
  const bio = parseBio(value);

  if (bio === undefined) {
    return { error: `A bio pode ter até ${MAX_BIO_LENGTH} caracteres.` };
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: { bio },
    select: { username: true },
  });

  return {};
}

/*
 * Troca o nome de exibição (o que aparece acima do @ no perfil, nas
 * listas e na atividade). Vazio volta a ser o nome de usuário.
 */
export async function updateDisplayName(userId: string, value: unknown) {
  const parsed = parseDisplayName(value);

  if (parsed === undefined) {
    return { error: `O nome pode ter até ${MAX_DISPLAY_NAME_LENGTH} caracteres.` };
  }

  const current = await prisma.user.findUnique({
    where: { id: userId },
    select: { username: true, displayUsername: true },
  });

  if (!current) {
    return { error: "Conta não encontrada." };
  }

  const name = parsed ?? current.displayUsername ?? current.username ?? "";

  await prisma.user.update({
    where: { id: userId },
    data: { name },
  });

  return { name };
}

export async function updateProfileVisibility(userId: string, isPublic: unknown) {
  if (typeof isPublic !== "boolean") {
    return { error: "Escolha se o perfil é público ou privado." };
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: { isProfilePublic: isPublic },
    select: { username: true },
  });

  return {};
}

/*
 * Troca o nome de usuário (e o endereço /u/<username>). Tudo no app
 * aponta para o id da conta, então seguidores, notificações e atividade
 * seguem com a pessoa; só links antigos para /u/<antigo> deixam de abrir.
 * O nome exibido, se ainda era o usuário antigo (vem do cadastro), muda
 * junto. Devolve o usuário novo para o navegador ir ao endereço novo.
 */
export async function updateUsername(userId: string, value: unknown) {
  const displayUsername = parseUsername(value);

  if (!displayUsername) {
    return { error: USERNAME_RULE_MESSAGE };
  }

  const username = normalizeUsername(displayUsername);

  const current = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, username: true, displayUsername: true },
  });

  if (!current) {
    return { error: "Conta não encontrada." };
  }

  const taken = await prisma.user.findUnique({ where: { username }, select: { id: true } });

  if (taken && taken.id !== userId) {
    return { error: "Esse nome de usuário já está em uso." };
  }

  const nameWasUsername =
    normalizeUsername(current.name) === (current.username ?? "") ||
    current.name === current.displayUsername;

  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        username,
        displayUsername,
        ...(nameWasUsername ? { name: displayUsername } : {}),
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "Esse nome de usuário já está em uso." };
    }

    throw error;
  }

  return { username };
}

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

export async function saveProfileLayout(userId: string, layout: DashboardLayout) {
  const parsed = parseProfileLayout(layout);

  if (!parsed) {
    throw new RuleError("Arrumação de widgets inválida.");
  }

  await prisma.user.update({ where: { id: userId }, data: { profileLayout: parsed } });
}

export async function resetProfileLayout(userId: string) {
  await prisma.user.update({ where: { id: userId }, data: { profileLayout: Prisma.DbNull } });
}
