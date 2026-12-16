import { getReadingRecords } from "../reading/stats";
import type { WidgetDataProps } from "./types";

/* "Recordes": total lido, dias com leitura, maior dia, média e a maior sequência. */
export async function loadRecordsData({ owner }: WidgetDataProps) {
  return { records: await getReadingRecords(owner.id, owner.timeZone) };
}
