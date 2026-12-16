"use client";

import { ArrowDown, ArrowUp, ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { saveLibraryPreferences } from "@/app/preferences/actions";
import { moveShelfKey } from "@rainbound/core/shelves/rules";

import { useShelfCollapse } from "./shelfCollapse";

type ShelfControlsProps = {
  shelfKey: string;
  name: string;
  order: string[];
  shown: string[];
  collapsed: string[];
};

const buttonClass =
  "flex size-9 shrink-0 cursor-pointer items-center justify-center text-contrast/55 transition-colors hover:bg-contrast/10 hover:text-contrast disabled:cursor-default disabled:opacity-25 disabled:hover:bg-transparent";

/*
 * Setas no cabeçalho de cada prateleira: subir, descer e minimizar (fica
 * só o cabeçalho). Cada clique salva a arrumação na conta
 * (`library.shelfLayout`); minimizar já fecha na hora (ShelfArticle).
 */
export default function ShelfControls({ shelfKey, name, order, shown, collapsed }: ShelfControlsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const shelf = useShelfCollapse();

  const position = shown.indexOf(shelfKey);
  const isCollapsed = shelf ? shelf.collapsed : collapsed.includes(shelfKey);

  function save(layout: { order: string[]; collapsed: string[] }) {
    startTransition(async () => {
      await saveLibraryPreferences({ shelfLayout: layout });
      router.refresh();
    });
  }

  function move(direction: -1 | 1) {
    save({ order: moveShelfKey(order, shown, shelfKey, direction), collapsed });
  }

  function toggleCollapsed() {
    shelf?.setCollapsed(!isCollapsed);
    save({
      order,
      collapsed: isCollapsed
        ? collapsed.filter((key) => key !== shelfKey)
        : [...collapsed, shelfKey],
    });
  }

  return (
    <div className={`flex items-center ${isPending ? "opacity-60" : ""}`}>
      <button
        type="button"
        onClick={() => move(-1)}
        disabled={isPending || position <= 0}
        aria-label={`Subir ${name}`}
        title="Subir"
        className={buttonClass}
      >
        <ArrowUp size={16} aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => move(1)}
        disabled={isPending || position === -1 || position >= shown.length - 1}
        aria-label={`Descer ${name}`}
        title="Descer"
        className={buttonClass}
      >
        <ArrowDown size={16} aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={toggleCollapsed}
        disabled={isPending}
        aria-expanded={!isCollapsed}
        aria-label={isCollapsed ? `Abrir ${name}` : `Minimizar ${name}`}
        title={isCollapsed ? "Abrir" : "Minimizar"}
        className={buttonClass}
      >
        <ChevronDown
          size={18}
          aria-hidden="true"
          className={`transition-transform ${isCollapsed ? "-rotate-90" : ""}`}
        />
      </button>
    </div>
  );
}
