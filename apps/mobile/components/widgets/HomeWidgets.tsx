import { useCallback, useState } from "react";
import { LayoutGrid } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import type { SpineBook } from "@rainbound/core/books/spine";
import { AREA_VARIANT, getWidgetLook, type DashboardArea, type DashboardTab, type WidgetId } from "@rainbound/core/widgets/dashboardLayout";
import { WIDGET_NEWS } from "@rainbound/core/widgets/widgetNews";

import { layoutActions, useDashboardLayout, type WidgetPlace } from "@/lib/widgets/layout";
import palette from "@/theme/palette";

import BookSheet from "@/components/books/BookSheet";
import BottomCarousel from "./BottomCarousel";
import TopCarousel from "./TopCarousel";
import WidgetsEditor from "./editor/WidgetsEditor";
import WidgetActionsSheet from "./WidgetActionsSheet";
import WidgetNewsNotice from "./WidgetNewsNotice";
import WidgetSlot from "./WidgetSlot";

const samePlace = (a: WidgetPlace | null, b: WidgetPlace) => a !== null && a.area === b.area && a.tabId === b.tabId && a.widget === b.widget;

/*
 * Os widgets do Início: os dois carrosséis da arrumação do aparelho, a gaveta
 * de ações, a do livro tocado, o editor e o aviso de widgets novos.
 */
export default function HomeWidgets({ seenWidgetNews }: { seenWidgetNews: string | null | undefined }) {
  const layout = useDashboardLayout();
  const [editing, setEditing] = useState(false);
  const [actionsFor, setActionsFor] = useState<WidgetPlace | null>(null);
  const [opened, setOpened] = useState<{ book: SpineBook; mine: boolean } | null>(null);

  const closeActions = useCallback(() => setActionsFor(null), []);
  const closeBook = useCallback(() => setOpened(null), []);
  const openBook = useCallback((book: SpineBook, mine = true) => setOpened({ book, mine }), []);

  function renderSlot(area: DashboardArea, tab: DashboardTab, widget: WidgetId) {
    const place = { area, tabId: tab.id, widget };
    const variant = AREA_VARIANT[area];

    return (
      <WidgetSlot
        place={place}
        variant={variant}
        look={getWidgetLook(tab, widget, variant)}
        active={samePlace(actionsFor, place)}
        onActions={setActionsFor}
        onOpenBook={openBook}
      />
    );
  }

  const top = layout.top.filter((tab) => tab.widgets.length > 0);
  const bottom = layout.bottom.filter((tab) => tab.widgets.length > 0);

  return (
    <View className="gap-6">
      <View className="flex-row items-center justify-between gap-3 px-4">
        <Text accessibilityRole="header" className="font-sans text-[11px] uppercase tracking-[2px] text-contrast/70">
          Seus widgets
        </Text>
        <Pressable accessibilityRole="button" onPress={() => setEditing(true)} className="h-11 flex-row items-center gap-2 border border-contrast/30 px-3">
          <LayoutGrid size={14} color={palette.contrast} />
          <Text className="font-display text-base uppercase text-contrast">Editar widgets</Text>
        </Pressable>
      </View>

      {seenWidgetNews !== undefined && seenWidgetNews !== WIDGET_NEWS.id && <WidgetNewsNotice />}

      {top.length === 0 && bottom.length === 0 ? (
        <View className="items-start gap-2 px-4">
          <Text className="font-sans text-sm text-contrast/70">Nenhum widget no Início. Use “Editar widgets” para colocar alguns.</Text>
          <Pressable accessibilityRole="button" onPress={layoutActions.reset} hitSlop={8}>
            <Text className="font-sans-semibold text-sm text-danger">Voltar à arrumação padrão</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <TopCarousel tabs={top} renderWidget={(tab, widget) => renderSlot("top", tab, widget)} />
          <BottomCarousel tabs={bottom} renderWidget={(tab, widget) => renderSlot("bottom", tab, widget)} />
        </>
      )}

      <WidgetActionsSheet place={actionsFor} layout={layout} onClose={closeActions} onEditAll={() => setEditing(true)} />
      <WidgetsEditor visible={editing} layout={layout} onClose={() => setEditing(false)} />
      <BookSheet book={opened?.book ?? null} mine={opened?.mine ?? true} onClose={closeBook} />
    </View>
  );
}
