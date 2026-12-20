import type * as prismaEnums from "@rainbound/db/enums";

import type * as commonEnums from "../enums";

/*
 * Os enums de common/enums.ts (para as regras puras, os contratos e o app)
 * são uma cópia dos do Prisma. Se um mudar sem o outro, a compilação do
 * core falha aqui, apontando o enum.
 */
type Prisma = typeof prismaEnums;
type Common = typeof commonEnums;
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

type Mismatched = {
  [K in keyof Prisma | keyof Common]: K extends keyof Prisma
    ? K extends keyof Common
      ? Same<Prisma[K], Common[K]> extends true
        ? never
        : K
      : K
    : K;
}[keyof Prisma | keyof Common];

export type EnumsMatch = [Mismatched] extends [never] ? true : { mismatched: Mismatched };
export const enumsMatch: EnumsMatch = true;
