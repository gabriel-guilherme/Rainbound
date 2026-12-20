import type { MiddlewareHandler } from "hono";

import { APP_VERSION_HEADER, isOlderThan, parseAppVersion } from "@rainbound/core/common/appVersion";

import { errorBody } from "./errors";
import type { AppEnv } from "./types";

/*
 * Barra o app abaixo da versão mínima (APP_MIN_VERSION) com 426 e o código
 * APP_OUTDATED; o app mostra a tela de atualizar. Pedido sem o cabeçalho (o
 * site, ferramentas) passa direto. Ver core/common/appVersion.ts.
 */
export function appVersionGuard(minimum: string | null): MiddlewareHandler<AppEnv> {
  if (minimum && !parseAppVersion(minimum)) {
    console.warn(`[versão do app] APP_MIN_VERSION "${minimum}" não é uma versão (ex.: 1.2.0); ninguém será barrado.`);
  }

  return async (c, next) => {
    if (isOlderThan(c.req.header(APP_VERSION_HEADER), minimum)) {
      return c.json(errorBody("APP_OUTDATED", "Esta versão do Rainbound não funciona mais. Atualize o app para continuar."), 426);
    }

    await next();
  };
}
