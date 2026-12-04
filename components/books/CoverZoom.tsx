"use client";

import Image from "next/image";
import { ZoomIn } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

type CoverZoomProps = {
  src: string;
  title: string;
};

const HOVER_DELAY_MS = 450;

/*
 * Capa que aumenta para ver melhor: com um clique (fica aberta até outro
 * clique ou Esc) ou deixando o mouse em cima um instante (fecha ao tirar).
 * A ampliada é `fixed`, então escapa do rolar da janela que a contém. A
 * sombra vai na imagem (drop-shadow), não na caixa: capas fora da
 * proporção 7:10 não ganham uma moldura escura em volta.
 */
export default function CoverZoom({ src, title }: CoverZoomProps) {
  const [mode, setMode] = useState<"closed" | "hover" | "pinned">("closed");
  const timerRef = useRef<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  function clearTimer() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }

  useEffect(() => clearTimer, []);

  useEffect(() => {
    if (mode === "pinned") closeRef.current?.focus();
  }, [mode]);

  /* Esc fecha só a capa, não a janela inteira (o <dialog> cancelaria). */
  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setMode("closed");
    }
  }

  return (
    <>
      <button
        type="button"
        aria-label={`Ampliar a capa de ${title}`}
        onClick={() => {
          clearTimer();
          setMode("pinned");
        }}
        onPointerEnter={(event) => {
          if (event.pointerType !== "mouse") return;
          clearTimer();
          timerRef.current = window.setTimeout(() => {
            setMode((current) => (current === "closed" ? "hover" : current));
          }, HOVER_DELAY_MS);
        }}
        onPointerLeave={() => {
          clearTimer();
          setMode((current) => (current === "hover" ? "closed" : current));
        }}
        className="group relative block aspect-[7/10] w-full cursor-zoom-in shadow-[5px_5px_0_var(--color-shadow)]"
      >
        <Image src={src} alt={`Capa de ${title}`} fill sizes="128px" className="object-cover" />
        <span
          aria-hidden="true"
          className="absolute bottom-1.5 right-1.5 flex size-7 items-center justify-center bg-darkest/70 text-contrast opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          <ZoomIn size={16} />
        </span>
      </button>

      {mode !== "closed" && (
        <div
          onKeyDown={handleKeyDown}
          className={`fixed inset-0 z-50 flex items-center justify-center bg-darkest/75 p-6 ${
            mode === "hover" ? "pointer-events-none" : "cursor-zoom-out"
          }`}
        >
          {/* Fechar ocupa a tela toda: clicar em qualquer lugar fecha. */}
          {mode === "pinned" && (
            <button
              ref={closeRef}
              type="button"
              aria-label="Fechar a capa ampliada"
              onClick={() => setMode("closed")}
              className="absolute inset-0 cursor-zoom-out"
            />
          )}

          <span className="pointer-events-none relative aspect-[7/10] h-[min(85dvh,calc((100vw-3rem)*10/7))]">
            <Image
              src={src}
              alt={`Capa de ${title}, ampliada`}
              fill
              sizes="(max-width: 640px) 90vw, 600px"
              className="object-contain drop-shadow-[10px_10px_0_var(--color-shadow)]"
            />
          </span>
        </div>
      )}
    </>
  );
}
