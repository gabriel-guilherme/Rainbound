"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Ellipsis, Layers, Library, Pencil, Trash2 } from "lucide-react";
import { deleteBook } from "@/app/(main)/library/[id]/actions";
import { confirmDialog } from "@/components/common/confirmDialog";
import { useKeepInViewport } from "@/components/common/useKeepInViewport";

type BookActionsMenuProps = {
  bookId: number;
  bookTitle: string;
};

export default function BookActionsMenu({
  bookId,
  bookTitle,
}: BookActionsMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useKeepInViewport(panelRef, isOpen);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsOpen((prev) => !prev);
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const confirmed = await confirmDialog({
      title: "Excluir livro?",
      message: `“${bookTitle}” sai da estante com o arquivo, as notas e o progresso. Não dá para desfazer.`,
      confirmLabel: "Excluir",
    });

    if (confirmed) {
      const formData = new FormData();
      formData.append("id", bookId.toString());
      await deleteBook(formData);
    }
    setIsOpen(false);
  };

  return (
    <div className="relative flex items-center justify-end" ref={menuRef}>
      <button
        type="button"
        onClick={handleToggle}
        aria-label={`Opções do livro ${bookTitle}`}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className="flex h-8 w-8 cursor-pointer items-center justify-center p-1 text-contrast transition hover:bg-danger hover:text-primary"
      >
        <Ellipsis size={24} strokeWidth={2} />
      </button>

      {isOpen && (
        <div
          role="menu"
          ref={panelRef}
          className="absolute right-0 top-full z-50 mt-1 flex w-52 flex-col overflow-hidden bg-contrast shadow-hard max-w-[calc(100vw-1rem)]"
        >
          <Link
            href={`/library/${bookId}`}
            role="menuitem"
            onClick={(e) => e.stopPropagation()}
            className="flex w-full items-center gap-2 px-4 py-2 text-sm text-primary hover:bg-interaction/40"
          >
            <Pencil size={16} />
            Editar
          </Link>
          <Link
            href={`/library/${bookId}?prateleiras=abrir`}
            role="menuitem"
            onClick={(e) => e.stopPropagation()}
            className="flex w-full items-center gap-2 px-4 py-2 text-sm text-primary hover:bg-interaction/40"
          >
            <Library size={16} />
            Colocar em prateleira…
          </Link>
          <Link
            href={`/library/${bookId}?serie=abrir`}
            role="menuitem"
            onClick={(e) => e.stopPropagation()}
            className="flex w-full items-center gap-2 px-4 py-2 text-sm text-primary hover:bg-interaction/40"
          >
            <Layers size={16} />
            Pôr numa série…
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={handleDelete}
            className="flex w-full cursor-pointer items-center gap-2 px-4 py-2 text-sm text-red-800 hover:bg-red-800/10"
          >
            <Trash2 size={16} />
            Excluir
          </button>
        </div>
      )}
    </div>
  );
}
