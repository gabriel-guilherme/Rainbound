"use client";

import { statusLabel, statusOptions } from "@rainbound/core/books/labels";
import { statusColor } from "@/components/books/statusColor";
import type { ReadingStatus } from "@rainbound/db/enums";

import StatusMark from "./StatusMark";

/*
 * Os botões de status da estante (Todos, Quero ler, Lendo...): "bar" na
 * barra de filtros do computador, com a marca da visualização (a fita das
 * lombadas ou o ponto das capas); "tiles" na gaveta do celular, blocos
 * grandes com a faixa na cor do status (quem usa põe numa grade).
 */
export default function StatusChips({
  status,
  onChange,
  marker = "ribbon",
  size,
}: {
  status?: ReadingStatus;
  onChange: (next: ReadingStatus | null) => void;
  marker?: "dot" | "ribbon";
  size: "bar" | "tiles";
}) {
  if (size === "tiles") {
    const tileClass = (active: boolean) =>
      `relative flex h-12 cursor-pointer items-center overflow-hidden pr-3 pl-5 text-left text-[15px] font-semibold transition-colors ${
        active ? "bg-contrast text-primary" : "bg-contrast/6 text-contrast hover:bg-contrast/10"
      }`;

    return (
      <>
        <button type="button" aria-pressed={!status} onClick={() => onChange(null)} className={tileClass(!status)}>
          <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5 bg-contrast/35" />
          Todos
        </button>
        {statusOptions.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={status === option}
            onClick={() => onChange(option)}
            className={tileClass(status === option)}
          >
            <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1.5 ${statusColor[option]}`} />
            {statusLabel[option]}
          </button>
        ))}
      </>
    );
  }

  const chipClass = (active: boolean) =>
    `flex h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap px-3 text-sm transition-colors ${
      active ? "bg-contrast/15 text-contrast" : "text-contrast/65 hover:bg-contrast/5 hover:text-contrast"
    }`;

  return (
    <>
      <button type="button" aria-pressed={!status} onClick={() => onChange(null)} className={chipClass(!status)}>
        Todos
      </button>
      {statusOptions.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={status === option}
          onClick={() => onChange(option)}
          className={chipClass(status === option)}
        >
          <StatusMark status={option} marker={marker} />
          {statusLabel[option]}
        </button>
      ))}
    </>
  );
}
