import { getReadingRecords } from "../../../reading/server/stats";
import type { WidgetDataProps } from "../../../widgets/types";

/* "Recordes": total lido, dias com leitura, maior dia, média e a maior sequência. */
export async function loadRecordsData({ owner }: WidgetDataProps) {
  return { records: await getReadingRecords(owner.id, owner.timeZone) };
}
