import { prisma } from "@rainbound/db";
import { AccountStatus } from "@rainbound/db/enums";

import type { WidgetId, WidgetLook, WidgetVariant } from "../../../widgets/dashboardLayout";
import { NotFoundError } from "../../../common/errors";
import { DEFAULT_TIME_ZONE } from "../../../streak/rules";
import { loadActivityData } from "./activity";
import { loadReleaseAgendaData } from "./agenda";
import { loadTopAuthorsData } from "./authors";
import { loadNewChaptersData } from "./chapters";
import { loadFavoritesData } from "./favorites";
import { loadRecentActivityData } from "./feed";
import { loadFriendsReadingData } from "./friends";
import { loadFeaturedNotesData } from "./highlights";
import { loadMissingVolumesData } from "./missing";
import { loadNearlyData } from "./nearly";
import { loadRecentNotesData } from "./notes";
import { loadOnThisDayData } from "./onthisday";
import { loadQueueData } from "./queue";
import { loadReactionsData } from "./reactions";
import { loadReadingData } from "./reading";
import { loadRecentlyAddedData } from "./recent";
import { loadRecordsData } from "./records";
import { loadSeriesData } from "./series";
import { loadShelvesData } from "./shelves";
import { loadStalledData } from "./stalled";
import { loadBookStatusData } from "./status";
import { loadStreakData } from "./streak";
import { loadSuggestionsData } from "./suggestions";
import { loadTypesData } from "./contentTypes";
import { loadWeekData } from "./week";
import { loadYearData } from "./year";
import type { WidgetDataProps } from "../../../widgets/types";

/*
 * Dados dos widgets (Início e perfil), um carregador por widget. A Sessão
 * não tem: é só do navegador.
 */
export const WIDGET_LOADERS = {
  activity: loadActivityData,
  agenda: loadReleaseAgendaData,
  authors: loadTopAuthorsData,
  chapters: loadNewChaptersData,
  favorites: loadFavoritesData,
  feed: loadRecentActivityData,
  friends: loadFriendsReadingData,
  highlights: loadFeaturedNotesData,
  missing: loadMissingVolumesData,
  nearly: loadNearlyData,
  notes: loadRecentNotesData,
  onthisday: loadOnThisDayData,
  queue: loadQueueData,
  reactions: loadReactionsData,
  reading: loadReadingData,
  recent: loadRecentlyAddedData,
  records: loadRecordsData,
  series: loadSeriesData,
  shelves: loadShelvesData,
  stalled: loadStalledData,
  status: loadBookStatusData,
  streak: loadStreakData,
  suggestions: loadSuggestionsData,
  types: loadTypesData,
  week: loadWeekData,
  year: loadYearData,
} satisfies Partial<Record<WidgetId, (props: WidgetDataProps) => Promise<unknown>>>;

export type LoadableWidgetId = keyof typeof WIDGET_LOADERS;

export function isLoadableWidget(id: string): id is LoadableWidgetId {
  return Object.hasOwn(WIDGET_LOADERS, id);
}

/*
 * Os dados de um widget de `ownerId` para quem vê: o dono vê tudo (no fuso
 * do aparelho dele); os outros só veem perfis públicos de contas aprovadas,
 * sem os livros privados (no fuso guardado do dono). Perfil fechado ou
 * conta inexistente: NotFoundError.
 */
export async function loadWidgetFor(input: {
  id: LoadableWidgetId;
  ownerId: string;
  viewerId: string;
  viewerTimeZone: string;
  variant: WidgetVariant;
  look: WidgetLook;
}) {
  const isOwner = input.ownerId === input.viewerId;
  const owner = await prisma.user.findUnique({
    where: { id: input.ownerId },
    select: { id: true, status: true, isProfilePublic: true, timeZone: true },
  });

  if (!owner || owner.status !== AccountStatus.APPROVED || (!isOwner && !owner.isProfilePublic)) {
    throw new NotFoundError("Perfil não encontrado.");
  }

  const timeZone = isOwner ? input.viewerTimeZone : (owner.timeZone ?? DEFAULT_TIME_ZONE);

  return WIDGET_LOADERS[input.id]({
    variant: input.variant,
    look: input.look,
    owner: { id: owner.id, timeZone },
    isOwner,
    viewerId: input.viewerId,
  });
}
