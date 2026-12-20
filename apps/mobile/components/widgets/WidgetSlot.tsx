import { useMemo } from "react";

import type { SpineBook } from "@rainbound/core/books/spine";
import type { WidgetLook, WidgetVariant } from "@rainbound/core/widgets/dashboardLayout";

import type { WidgetPlace } from "@/lib/widgets/layout";

import { WIDGETS } from "./registry";
import { WidgetContext } from "./widgetContext";

/* Um widget no lugar dele, com as ações e a gaveta do livro ligadas a este lugar. */
export default function WidgetSlot({
  place,
  variant,
  look,
  active,
  onActions,
  onOpenBook,
}: {
  place: WidgetPlace;
  variant: WidgetVariant;
  look: WidgetLook;
  active: boolean;
  onActions: (place: WidgetPlace) => void;
  onOpenBook: (book: SpineBook, mine?: boolean) => void;
}) {
  const Widget = WIDGETS[place.widget];
  const context = useMemo(
    () => ({ openActions: () => onActions(place), openBook: onOpenBook, active }),
    [onActions, onOpenBook, place, active],
  );

  return (
    <WidgetContext.Provider value={context}>
      <Widget variant={variant} look={look} />
    </WidgetContext.Provider>
  );
}
