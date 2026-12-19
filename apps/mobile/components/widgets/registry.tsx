import type { ComponentType } from "react";

import type { WidgetId } from "@rainbound/core/dashboardLayout";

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
import RecentlyAdded from "./RecentlyAdded";
import RecentNotes from "./RecentNotes";
import RecordsWidget from "./RecordsWidget";
import ReleaseAgenda from "./ReleaseAgenda";
import SeriesWidget from "./SeriesWidget";
import SessionWidget from "./SessionWidget";
import ShelvesWidget from "./ShelvesWidget";
import Stalled from "./Stalled";
import StreakWidget from "./StreakWidget";
import Suggestions from "./Suggestions";
import TopAuthors from "./TopAuthors";
import TypesWidget from "./TypesWidget";
import type { WidgetProps } from "./types";
import WeekWidget from "./WeekWidget";
import YearWidget from "./YearWidget";

/*
 * Componente de cada widget no app, com as duas versões (`variant`) e,
 * nos de WIDGETS_WITH_LOOKS, os dois visuais (`look`), como no site
 * (apps/web/components/widgets/registry.tsx). Widget novo: criar aqui
 * também, além do site e de WIDGET_IDS/WIDGET_INFO.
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
} satisfies Record<WidgetId, ComponentType<WidgetProps>>;
