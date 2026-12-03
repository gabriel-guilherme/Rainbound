import { prisma } from "@/lib/services/prisma";

import { ALSO_READ_SIZE, type ItemMode } from "./rules";
import { VISIBLE, type ExploreItem, type ExploreItemKind } from "./server";
import { ITEM_DETAILS, ITEM_JOINS, itemId, itemKind, modeFilter } from "./sql";

export type AlsoReadItem = Pick<
  ExploreItem,
  "kind" | "id" | "title" | "creator" | "type" | "coverUrl" | "totalVolumes" | "seriesId"
> & { shared: number };

/*
 * "Quem leu também leu" (páginas da obra e da série): o que mais aparece
 * na estante de quem tem esta, por pessoas em comum. Compara igual com
 * igual: obra sugere obras (volumes inclusive), série sugere séries.
 * Em SQL: conta pessoas distintas por item (o groupBy do client conta livros).
 */
export function getAlsoRead(source: { kind: ExploreItemKind; id: number }) {
  const mode: ItemMode = source.kind === "series" ? "series" : "obras";

  return prisma.$queryRaw<AlsoReadItem[]>`
    WITH readers AS (
      SELECT DISTINCT b."userId"
      FROM "Book" b
      JOIN "Work" w ON w.id = b."workId"
      JOIN "User" u ON u.id = b."userId"
      WHERE ${VISIBLE} ${modeFilter(mode)} AND ${itemId(mode, "w")} = ${source.id}
    ),
    shared AS (
      SELECT ${itemKind(mode, "w")} AS kind, ${itemId(mode, "w")} AS id, COUNT(DISTINCT b."userId")::int AS shared
      FROM "Book" b
      JOIN "Work" w ON w.id = b."workId"
      JOIN "User" u ON u.id = b."userId"
      WHERE ${VISIBLE} ${modeFilter(mode)} AND b."userId" IN (SELECT "userId" FROM readers)
      GROUP BY 1, 2
    )
    SELECT s.kind, s.id, ${ITEM_DETAILS}, s.shared
    FROM shared s
    ${ITEM_JOINS}
    WHERE s.id <> ${source.id}
    ORDER BY s.shared DESC, title
    LIMIT ${ALSO_READ_SIZE}
  `;
}
