"use server";

import type { DashboardLayout } from "@rainbound/core/widgets/dashboardLayout";
import type * as profile from "@rainbound/core/profile/server/commands";
import type * as social from "@rainbound/core/social/server/commands";

import { apiAction, apiActionResult } from "@/lib/api/server";

/*
 * Perfil de quem está logado e seguir: repassam à API (/v1/me/..., /v1/follows);
 * a regra fica no core (profile/server/commands.ts e social/server/commands.ts). Devolvem `{ error }` em vez
 * de lançar: em produção a mensagem de um erro lançado não chega ao navegador.
 */

type Result<F extends (...args: never[]) => unknown> = Awaited<ReturnType<F>>;

/* A API responde na forma do core; `{ error }` de validação também chega igual. */
async function put<T>(path: string, value: unknown) {
  return (await apiActionResult<T>(path, { method: "PUT", json: { value } })) as T;
}

export async function updateAvatar(value: { color: unknown; letter: unknown }) {
  return put<Result<typeof profile.updateAvatar>>("/v1/me/avatar", value);
}

export async function updateBio(value: unknown) {
  return put<Result<typeof profile.updateBio>>("/v1/me/bio", value);
}

export async function updateDisplayName(value: unknown) {
  return put<Result<typeof profile.updateDisplayName>>("/v1/me/display-name", value);
}

export async function updateProfileVisibility(isPublic: unknown) {
  return put<Result<typeof profile.updateProfileVisibility>>("/v1/me/visibility", isPublic);
}

/* Troca o nome de usuário; devolve o novo para o navegador ir ao endereço novo. */
export async function updateUsername(value: unknown) {
  return put<Result<typeof profile.updateUsername>>("/v1/me/username", value);
}

export async function setFollowing(value: { userId: unknown; follow: unknown }) {
  if (typeof value.userId !== "string" || typeof value.follow !== "boolean") {
    return { error: "Pedido inválido." };
  }

  return (await apiActionResult("/v1/follows", { method: "PUT", json: value })) as Result<typeof social.setFollowing>;
}

export async function saveProfileLayout(layout: DashboardLayout) {
  await apiAction("/v1/me/profile-layout", { method: "PUT", json: { value: layout } });
}

export async function resetProfileLayout() {
  await apiAction("/v1/me/profile-layout", { method: "DELETE" });
}
