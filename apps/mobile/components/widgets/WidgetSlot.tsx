import { useMemo } from "react";

import type { SpineBook } from "@rainbound/core/books/spine";
import type { WidgetLook, WidgetVariant } from "@rainbound/core/dashboardLayout";

import type { WidgetPlace } from "@/lib/widgets/layout";

import { WIDGETS } from "./registry";
import { WidgetContext } from "./widgetContext";

/*
 * Um widget no lugar dele: o componente certo, na versão do carrossel e no
 * visual da aba, com as ações e o resumo do livro ligados a este lugar.
 */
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
