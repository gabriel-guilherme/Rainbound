import type { ComponentType } from "react";

import type { WidgetId } from "@rainbound/core/widgets/dashboardLayout";

import ActivityWidget from "./ActivityWidget";
import BookStatus from "./BookStatus";
import Favorites from "./Favorites";
import FeaturedNotes from "./FeaturedNotes";
import FriendsReading from "./FriendsReading";
import MissingVolumes from "./MissingVolumes";
import Nearly from "./Nearly";
import NewChapters from "./NewChapters";
import OnThisDay from "./OnThisDay";
import Queue from "./Queue";
import Reactions from "./Reactions";
import Reading from "./Reading";
import RecentActivity from "./RecentActivity";
import ReleaseAgenda from "./ReleaseAgenda";
import RecentlyAdded from "./RecentlyAdded";
import RecentNotes from "./RecentNotes";
import RecordsWidget from "./RecordsWidget";
import SeriesWidget from "./SeriesWidget";
import SessionWidget from "./SessionWidget";
import ShelvesWidget from "./ShelvesWidget";
import Stalled from "./Stalled";
import StreakWidget from "./StreakWidget";
import Suggestions from "./Suggestions";
import TopAuthors from "./TopAuthors";
import TypesWidget from "./TypesWidget";
import WeekWidget from "./WeekWidget";
import YearWidget from "./YearWidget";

import type { WidgetProps } from "./types";

type WidgetComponent = ComponentType<WidgetProps>;

/*
 * Componente de cada widget (home e perfil). Cada widget busca os dados
 * do dono (`owner`; Server Component, menos "session", que roda no
 * navegador) e tem as duas versões (`variant`): "wide" (carrossel de cima)
 * e "tall" (de baixo, lado a lado). Os de WIDGETS_WITH_LOOKS também
 * recebem o visual escolhido no editor (`look`: capa ou lombada). Sem
 * `isOwner` (perfil de outra pessoa), ficam só para ver: sem ações nem
 * links para os livros. Props em types.ts; montagem em buildWidgetSections.
 *
 * Widget novo: criar o componente, registrar aqui e em WIDGET_IDS /
 * WIDGET_INFO (core/widgets/dashboardLayout.ts).
 */
export const WIDGETS = {
  status: BookStatus,
  reading: Reading,
  recent: RecentlyAdded,
  queue: Queue,
  session: SessionWidget,
  streak: StreakWidget,
  nearly: Nearly,
  stalled: Stalled,
  activity: ActivityWidget,
  week: WeekWidget,
  feed: RecentActivity,
  chapters: NewChapters,
  series: SeriesWidget,
  shelves: ShelvesWidget,
  favorites: Favorites,
  notes: RecentNotes,
  year: YearWidget,
  records: RecordsWidget,
  authors: TopAuthors,
  types: TypesWidget,
  friends: FriendsReading,
  suggestions: Suggestions,
  missing: MissingVolumes,
  agenda: ReleaseAgenda,
  reactions: Reactions,
  onthisday: OnThisDay,
  highlights: FeaturedNotes,
} satisfies Record<WidgetId, unknown> as Record<WidgetId, WidgetComponent>;
