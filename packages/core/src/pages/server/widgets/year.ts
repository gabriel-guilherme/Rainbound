import { getYearInReading } from "../../../reading/server/stats";
import type { WidgetDataProps } from "../../../widgets/types";

/* "Ano de leitura": os livros terminados no ano e os números. */
export async function loadYearData({ owner, isOwner }: WidgetDataProps) {
  return { year: await getYearInReading(owner.id, owner.timeZone, isOwner) };
}
