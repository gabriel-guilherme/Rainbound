"use client";

import { GripVertical, Plus, X } from "lucide-react";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import { labelClass } from "@/components/common/fieldStyles";
import { TITLE_PATTERN_MAX, WORK_NAME_TOKEN } from "@rainbound/core/series/titles";

type TokenKind = "name" | "number" | "work";
type Piece = { id: number; kind: TokenKind | "text"; text: string };

const TOKEN_TEXT = { name: "{série}", number: "{n}", work: WORK_NAME_TOKEN } as const;
const TOKEN_LABEL = { name: "Nome da série", number: "Número", work: "Nome da obra" } as const;
const TOKEN_KINDS: TokenKind[] = ["name", "number", "work"];

function tokenKind(token: string): TokenKind {
  if (token === "{n}") return "number";
  return token === WORK_NAME_TOKEN ? "work" : "name";
}

/* "{série}, vol. {n}" → [Nome] [, vol.] [Número]. */
function toPieces(pattern: string): Piece[] {
  const pieces: Piece[] = [];
  const pushText = (text: string) => {
    if (text.trim()) pieces.push({ id: pieces.length, kind: "text", text: text.trim() });
  };
  let rest = pattern;

  for (;;) {
    const match = /\{s[ée]rie\}|\{n\}|\{obra\}/.exec(rest);

    if (!match) {
      pushText(rest);
      return pieces;
    }

    pushText(rest.slice(0, match.index));
    pieces.push({ id: pieces.length, kind: tokenKind(match[0]), text: "" });
    rest = rest.slice(match.index + match[0].length);
  }
}

/*
 * Junta as peças com um espaço entre elas, menos antes de pontuação
 * (", vol." gruda no nome) e depois de "#" ou "(" ("#1").
 */
function toPattern(pieces: Piece[]) {
  return pieces
    .map((piece) => (piece.kind === "text" ? piece.text.trim() : TOKEN_TEXT[piece.kind]))
    .filter(Boolean)
    .reduce((pattern, part, index, parts) => {
      if (index === 0) return part;
      const glue = /^[,.:;!?)\]]/.test(part) || /[#(\[]$/.test(parts[index - 1]) ? "" : " ";
      return pattern + glue + part;
    }, "");
}

type TitlePatternEditorProps = {
  value: string;
  onChange: (pattern: string) => void;
  /* Título do primeiro volume com o padrão atual, para a prévia. */
  preview: string;
};

/*
 * Título de cada volume montado com peças que se arrastam: o nome da
 * série, o número, o nome da obra (escrito volume a volume) e quantos
 * textos a pessoa quiser. Arrastar usa eventos de ponteiro (mouse e
 * toque); no teclado, as setas na alça movem a peça.
 */
export default function TitlePatternEditor({ value, onChange, preview }: TitlePatternEditorProps) {
  const [pieces, setPieces] = useState(() => toPieces(value));
  const [dragging, setDragging] = useState<number | null>(null);
  const [focusId, setFocusId] = useState<number | null>(null);
  const nextId = useRef(pieces.length);

  function update(next: Piece[]) {
    const pattern = toPattern(next);

    if (pattern.length > TITLE_PATTERN_MAX) return;
    setPieces(next);
    onChange(pattern);
  }

  function moveTo(id: number, target: number) {
    const from = pieces.findIndex((piece) => piece.id === id);

    if (from < 0 || target < 0 || target >= pieces.length || from === target) return;

    const next = [...pieces];
    const [piece] = next.splice(from, 1);
    next.splice(target, 0, piece);
    update(next);
  }

  function add(kind: Piece["kind"]) {
    const id = nextId.current++;

    update([...pieces, { id, kind, text: "" }]);
    if (kind === "text") setFocusId(id);
  }

  /* Enquanto arrasta, a peça vai para o lugar da que está sob o dedo/mouse. */
  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    if (dragging === null) return;

    const over = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>("[data-piece-index]");

    if (over) moveTo(dragging, Number(over.dataset.pieceIndex));
  }

  function dragHandlers(id: number) {
    return {
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        if ((event.target as HTMLElement).closest("input, [data-remove]")) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        setDragging(id);
      },
      onPointerMove: handlePointerMove,
      onPointerUp: () => setDragging(null),
      onPointerCancel: () => setDragging(null),
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        if (event.target !== event.currentTarget) return;
        const index = pieces.findIndex((piece) => piece.id === id);

        if (event.key === "ArrowLeft") moveTo(id, index - 1);
        else if (event.key === "ArrowRight") moveTo(id, index + 1);
        else return;

        event.preventDefault();
      },
    };
  }

  const missing = TOKEN_KINDS.filter((kind) => !pieces.some((piece) => piece.kind === kind));
  const sameTitles = missing.includes("number") && missing.includes("work");

  return (
    <div className="flex flex-col gap-2">
      <span id="title-pattern-label" className={labelClass}>Título de cada volume</span>
      <p className="-mt-1 text-xs font-normal text-contrast/60">
        Arraste as peças pela alça <GripVertical size={12} aria-hidden="true" className="inline align-[-2px]" /> para
        mudar a ordem. Nos textos, clique e escreva.
      </p>

      <ul
        aria-labelledby="title-pattern-label"
        className="flex min-h-16 flex-wrap items-center gap-2 border border-contrast/15 bg-darkest p-2.5"
      >
        {pieces.map((piece, index) => {
          const isToken = piece.kind !== "text";

          return (
            <li
              key={piece.id}
              data-piece-index={index}
              {...dragHandlers(piece.id)}
              tabIndex={0}
              aria-label={`${isToken ? TOKEN_LABEL[piece.kind as TokenKind] : `Texto “${piece.text}”`}, posição ${index + 1}. Setas movem.`}
              className={[
                "flex h-10 touch-none select-none items-center gap-1 pl-1 pr-0.5 text-sm outline-none transition-[opacity,box-shadow] focus-visible:ring-2 focus-visible:ring-contrast focus-visible:ring-offset-2 focus-visible:ring-offset-darkest",
                dragging === piece.id ? "cursor-grabbing opacity-50 outline-2 outline-dashed outline-contrast/60" : "cursor-grab",
                piece.kind === "name"
                  ? "bg-interaction font-semibold text-primary"
                  : piece.kind === "number"
                    ? "bg-contrast font-semibold text-primary"
                    : piece.kind === "work"
                      ? "border border-interaction bg-primary font-semibold text-contrast"
                      : "border border-contrast/30 bg-secondary/60 text-contrast",
              ].join(" ")}
            >
              <GripVertical size={16} aria-hidden="true" className="shrink-0 opacity-60" />

              {isToken ? (
                <span className="px-0.5">{TOKEN_LABEL[piece.kind as TokenKind]}</span>
              ) : (
                <input
                  aria-label="Texto da peça"
                  value={piece.text}
                  placeholder="escreva"
                  autoFocus={focusId === piece.id}
                  onChange={(event) =>
                    update(pieces.map((item) => (item.id === piece.id ? { ...item, text: event.target.value } : item)))
                  }
                  style={{ width: `${Math.max(piece.text.length, 6) + 1}ch` }}
                  className="h-8 cursor-text bg-transparent px-1 text-contrast outline-none placeholder:text-contrast/35 focus:bg-darkest/60"
                />
              )}

              <button
                type="button"
                data-remove
                onClick={() => update(pieces.filter((item) => item.id !== piece.id))}
                aria-label="Tirar esta peça"
                className="flex size-7 cursor-pointer items-center justify-center opacity-55 transition-opacity hover:opacity-100"
              >
                <X size={14} />
              </button>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button
          type="button"
          onClick={() => add("text")}
          className="flex cursor-pointer items-center gap-1 border border-dashed border-contrast/35 px-2.5 py-1.5 text-contrast/85 transition-colors hover:border-contrast hover:text-contrast"
        >
          <Plus size={13} aria-hidden="true" /> Texto
        </button>
        {missing.map((kind) => (
          <button
            key={kind}
            type="button"
            onClick={() => add(kind)}
            className="flex cursor-pointer items-center gap-1 border border-contrast/25 px-2.5 py-1.5 text-contrast/85 transition-colors hover:border-contrast hover:text-contrast"
          >
            <Plus size={13} aria-hidden="true" /> {TOKEN_LABEL[kind]}
          </button>
        ))}
      </div>

      <p className="text-xs font-normal text-contrast/60">
        Fica assim: <strong className="font-semibold text-contrast">{preview}</strong>
        {sameTitles && (
          <span className="text-danger"> · sem o número nem o nome da obra, todos os volumes ficam com o mesmo título</span>
        )}
        . Dá para editar cada volume depois.
      </p>

      <input type="hidden" name="titlePattern" value={value} />
    </div>
  );
}
