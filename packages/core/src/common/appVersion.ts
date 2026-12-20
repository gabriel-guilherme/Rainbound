/*
 * Versão mínima do app: o app manda a versão dele em cada pedido
 * (APP_VERSION_HEADER, a "version" do app.json) e a API recusa com 426
 * (código APP_OUTDATED) as abaixo de APP_MIN_VERSION. Serve para quando uma
 * mudança na API não tem como ser tolerada pela versão antiga (ver
 * common/parseResponse.ts para as que têm). O site não manda o cabeçalho e
 * nunca é barrado.
 */

export const APP_VERSION_HEADER = "X-App-Version";

/* "1.4.2" -> [1, 4, 2]; o que não for uma versão assim vira null. */
export function parseAppVersion(value: string | null | undefined): [number, number, number] | null {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(value?.trim() ?? "");

  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
}

/* A versão está abaixo da mínima? Versão que não dá para ler não é barrada. */
export function isOlderThan(version: string | null | undefined, minimum: string | null | undefined) {
  const current = parseAppVersion(version);
  const required = parseAppVersion(minimum);

  if (!current || !required) return false;

  for (let index = 0; index < 3; index += 1) {
    if (current[index] !== required[index]) return current[index] < required[index];
  }

  return false;
}
