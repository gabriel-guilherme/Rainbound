import { getYearInReading } from "../reading/stats";
import type { WidgetDataProps } from "./types";

/* "Ano de leitura": os livros terminados no ano e os números. */
export async function loadYearData({ owner, isOwner }: WidgetDataProps) {
  return { year: await getYearInReading(owner.id, owner.timeZone, isOwner) };
}
