import type { ReadingStatus } from "@rainbound/core/common/enums";

import palette from "@/theme/palette";

/* A cor de cada status (fita da lombada, selo da capa, filtros): as mesmas do site. */
export const statusColors: Record<ReadingStatus, string> = {
  WANT_TO_READ: palette["status-want"],
  READING: palette["status-reading"],
  READ: palette["status-read"],
  ABANDONED: palette["status-abandoned"],
};
