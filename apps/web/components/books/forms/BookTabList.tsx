"use client";

import { useRef } from "react";

import TabMark from "@/components/common/TabMark";
import { BOOK_TABS as TABS, type BookTabId as TabId } from "@rainbound/core/books/labels";

/* Abas da página do livro (o sublinhado desliza até a escolhida); os painéis usam os ids `panel-<aba>`. */
export default function BookTabList({
  tab,
  onChange,
}: {
  tab: TabId;
  onChange: (tab: TabId) => void;
}) {
  const tabRefs = useRef<Record<TabId, HTMLButtonElement | null>>({
    reading: null,
    details: null,
    notes: null,
  });

  /* Setas e Home/End movem entre as abas (padrão de tablist). */
  function handleKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    const index = TABS.findIndex((item) => item.id === tab);
    const last = TABS.length - 1;
    const next =
      event.key === "ArrowRight"
        ? (index + 1) % TABS.length
        : event.key === "ArrowLeft"
          ? (index - 1 + TABS.length) % TABS.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;

    if (next === null) {
      return;
    }

    event.preventDefault();
    onChange(TABS[next].id);
    tabRefs.current[TABS[next].id]?.focus();
  }

  return (
    <div
      role="tablist"
      data-tour="book-tabs"
      aria-label="Seções do livro"
      className="flex border-b border-contrast/15 sm:gap-1"
    >
      {TABS.map((item) => {
        const selected = tab === item.id;

        return (
          <button
            key={item.id}
            ref={(element) => {
              tabRefs.current[item.id] = element;
            }}
            type="button"
            role="tab"
            id={`tab-${item.id}`}
            aria-selected={selected}
            aria-controls={`panel-${item.id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.id)}
            onKeyDown={handleKeyDown}
            className={`title-shelf relative -mb-px flex-1 border-b-[3px] border-transparent px-0 py-3 text-xl transition-colors sm:flex-none sm:px-6 sm:text-2xl ${
              selected ? "text-contrast" : "text-contrast/55 hover:text-contrast"
            }`}
          >
            {selected && <TabMark group="book-tabs" className="inset-x-0 -bottom-[3px] h-[3px] bg-danger" />}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
