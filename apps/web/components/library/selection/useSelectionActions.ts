"use client";

import { createElement, useState, useTransition } from "react";

import {
  deleteBooks,
  deleteShelves,
  setBooksPrivacy,
  setBooksShelf,
  setBooksStatus,
} from "@/app/(main)/library/bulkActions";
import { confirmDialog } from "@/components/common/confirmDialog";
import { statusLabel, statusOptions } from "@rainbound/core/books/labels";

import type { ActionMenuItem } from "./ActionMenu";

type Result = { count: number } | { error: string };

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

/*
 * As ações da seleção em massa (as mesmas na barra do computador e nos
 * botões do pé da tela no celular): status, prateleira, privacidade e
 * apagar (sempre perguntando antes). Depois de uma ação a seleção limpa,
 * a estante recarrega (as actions revalidam) e fica a mensagem do que foi
 * feito, ou o erro.
 */
export function useSelectionActions({
  books,
  shelves: selectedShelves,
  shelfOptions,
  openShelfId,
  onDone,
}: {
  books: ReadonlySet<number>;
  shelves: ReadonlySet<number>;
  shelfOptions: { id: number; name: string }[];
  openShelfId: number | null;
  onDone: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  const bookIds = [...books];
  const shelfIds = [...selectedShelves];
  const hasBooks = bookIds.length > 0;

  function run(action: () => Promise<Result>, done: (count: number) => string) {
    setMessage(null);
    startTransition(async () => {
      const result = await action();

      if ("error" in result) {
        setMessage(result.error);
        return;
      }

      onDone();
      setMessage(done(result.count));
    });
  }

  const statusItems: ActionMenuItem[] = statusOptions.map((status) => ({
    key: status,
    label: statusLabel[status],
    onSelect: () =>
      run(
        () => setBooksStatus(bookIds, status),
        (count) => `${plural(count, "livro", "livros")} em “${statusLabel[status]}”.`,
      ),
  }));

  const shelfItems: ActionMenuItem[] = [
    ...(openShelfId !== null
      ? [
          {
            key: "remove",
            label: "Tirar desta prateleira",
            onSelect: () =>
              run(
                () => setBooksShelf(bookIds, openShelfId, "remove"),
                (count) => `${plural(count, "livro tirado", "livros tirados")} da prateleira.`,
              ),
          },
        ]
      : []),
    ...shelfOptions
      .filter((shelf) => shelf.id !== openShelfId)
      .map((shelf) => ({
        key: `add-${shelf.id}`,
        label: createElement("span", null, "Colocar em ", createElement("strong", { className: "font-semibold" }, shelf.name)),
        onSelect: () =>
          run(
            () => setBooksShelf(bookIds, shelf.id, "add"),
            (count) => `${plural(count, "livro colocado", "livros colocados")} em ${shelf.name}.`,
          ),
      })),
  ];

  const privacyItems: ActionMenuItem[] = [
    {
      key: "private",
      label: "Tornar privados",
      onSelect: () =>
        run(() => setBooksPrivacy(bookIds, true), (count) => `${plural(count, "livro privado", "livros privados")}.`),
    },
    {
      key: "public",
      label: "Tornar públicos",
      onSelect: () =>
        run(() => setBooksPrivacy(bookIds, false), (count) => `${plural(count, "livro público", "livros públicos")}.`),
    },
  ];

  async function remove() {
    const parts = [
      ...(hasBooks ? [plural(bookIds.length, "livro", "livros")] : []),
      ...(shelfIds.length > 0 ? [plural(shelfIds.length, "prateleira", "prateleiras")] : []),
    ];

    const confirmed = await confirmDialog({
      title: `Apagar ${parts.join(" e ")}?`,
      message: [
        hasBooks ? "Os livros saem da estante com os arquivos, as capas, as notas e o progresso." : null,
        shelfIds.length > 0 ? "As prateleiras somem; os livros delas continuam na estante." : null,
        "Não dá para desfazer.",
      ]
        .filter(Boolean)
        .join(" "),
      confirmLabel: "Apagar",
    });

    if (!confirmed) return;

    run(
      async () => {
        let count = 0;

        if (hasBooks) {
          const result = await deleteBooks(bookIds);

          if ("error" in result) return result;
          count += result.count;
        }

        if (shelfIds.length > 0) {
          const result = await deleteShelves(shelfIds);

          if ("error" in result) return result;
          count += result.count;
        }

        return { count };
      },
      (count) => `${plural(count, "item apagado", "itens apagados")}.`,
    );
  }

  const summary =
    bookIds.length + shelfIds.length === 0
      ? "Nada marcado"
      : [
          ...(hasBooks ? [plural(bookIds.length, "livro", "livros")] : []),
          ...(shelfIds.length > 0 ? [plural(shelfIds.length, "prateleira", "prateleiras")] : []),
        ].join(" · ");

  return {
    statusItems,
    shelfItems,
    privacyItems,
    remove: () => void remove(),
    message,
    isPending,
    hasBooks,
    hasAny: hasBooks || shelfIds.length > 0,
    summary,
  };
}

export type SelectionActions = ReturnType<typeof useSelectionActions>;
