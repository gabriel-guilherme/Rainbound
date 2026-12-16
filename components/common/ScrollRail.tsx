"use client";

import { useReducedMotion } from "motion/react";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";

const HIDE_AFTER_MS = 600;

type Thumb = { size: number; offset: number };

type ScrollRailProps = {
  /* Elemento que rola (com `scrollbar-none` para esconder a barra do navegador). */
  target: HTMLElement | null;
  axis: "x" | "y";
  thickness?: number;
  /* Posição do trilho (absolute) dentro do pai com `group/overlay-scroll`. */
  className?: string;
  style?: CSSProperties;
};

/*
 * Barra de rolagem do app, por cima do conteúdo, no lugar da do navegador:
 * fina, reta, só aparece com o mouse em cima do pai (`group/overlay-scroll`)
 * ou enquanto rola (dedo, roda, teclado), fica na cor de destaque ao passar
 * o mouse e pode ser arrastada; clicar no trilho anda uma tela. Usada nas
 * fileiras do Explorar (OverlayScroller, na horizontal) e nas leituras em
 * rolagem do leitor (EPUB em Rolagem e webtoon, na vertical).
 */
export default function ScrollRail({
  target,
  axis,
  thickness = 12,
  className = "",
  style,
}: ScrollRailProps) {
  const hideTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const drag = useRef<{ pointer: number; scroll: number } | null>(null);
  const [thumb, setThumb] = useState<Thumb | null>(null);
  const [isScrolling, setIsScrolling] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const vertical = axis === "y";
  const reduceMotion = useReducedMotion();
  const behavior = reduceMotion ? "auto" : "smooth";

  useEffect(() => {
    if (!target) return;

    const element = target;

    function measure() {
      const total = vertical ? element.scrollHeight : element.scrollWidth;
      const visible = vertical ? element.clientHeight : element.clientWidth;
      const position = vertical ? element.scrollTop : element.scrollLeft;

      if (total <= visible + 1) {
        setThumb(null);
        return;
      }

      const size = visible / total;
      const offset = (position / (total - visible)) * (1 - size);

      setThumb((previous) =>
        previous && Math.abs(previous.size - size) < 0.0005 && Math.abs(previous.offset - offset) < 0.0005
          ? previous
          : { size, offset },
      );
    }

    function handleScroll() {
      measure();
      setIsScrolling(true);
      clearTimeout(hideTimer.current);
      hideTimer.current = setTimeout(() => setIsScrolling(false), HIDE_AFTER_MS);
    }

    measure();
    element.addEventListener("scroll", handleScroll, { passive: true });

    /*
     * O conteúdo muda de tamanho (imagens, capítulos carregando) e a tela
     * gira. Filhos novos (o epub-ts põe e tira capítulos na rolagem)
     * entram na observação quando chegam.
     */
    const observer = new ResizeObserver(measure);

    observer.observe(element);
    for (const child of element.children) observer.observe(child);

    const children = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node instanceof Element) observer.observe(node);
        }
      }

      measure();
    });

    children.observe(element, { childList: true });

    return () => {
      element.removeEventListener("scroll", handleScroll);
      observer.disconnect();
      children.disconnect();
      clearTimeout(hideTimer.current);
    };
  }, [target, vertical]);

  function startDrag(event: ReactPointerEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      pointer: vertical ? event.clientY : event.clientX,
      scroll: (vertical ? target?.scrollTop : target?.scrollLeft) ?? 0,
    };
    setIsDragging(true);
  }

  function moveDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (!drag.current || !target) return;

    /* Cada pixel da barra anda a proporção do conteúdo inteiro. */
    const moved = (vertical ? event.clientY : event.clientX) - drag.current.pointer;

    target.scrollTo(
      vertical
        ? { top: drag.current.scroll + moved * (target.scrollHeight / target.clientHeight) }
        : { left: drag.current.scroll + moved * (target.scrollWidth / target.clientWidth) },
    );
  }

  function endDrag() {
    drag.current = null;
    setIsDragging(false);
  }

  /* Clique no trilho: anda uma tela para aquele lado. */
  function jump(event: ReactPointerEvent<HTMLDivElement>) {
    if (!target || !thumb) return;

    const rail = event.currentTarget.getBoundingClientRect();
    const clicked = vertical
      ? (event.clientY - rail.top) / rail.height
      : (event.clientX - rail.left) / rail.width;
    const direction = clicked < thumb.offset ? -1 : 1;

    target.scrollBy(
      vertical
        ? { top: direction * target.clientHeight * 0.9, behavior }
        : { left: direction * target.clientWidth * 0.9, behavior },
    );
  }

  if (!thumb) return null;

  const visible = isScrolling || isDragging;

  return (
    <div
      aria-hidden="true"
      onPointerDown={jump}
      style={{ ...style, [vertical ? "width" : "height"]: thickness }}
      className={`absolute z-10 cursor-pointer bg-darkest/60 backdrop-blur-sm transition-opacity duration-300 group-hover/overlay-scroll:pointer-events-auto group-hover/overlay-scroll:opacity-100 ${
        visible ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
      } ${className}`}
    >
      <div
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={
          vertical
            ? { height: `${thumb.size * 100}%`, top: `${thumb.offset * 100}%` }
            : { width: `${thumb.size * 100}%`, left: `${thumb.offset * 100}%` }
        }
        className={`absolute cursor-grab touch-none transition-colors hover:bg-danger active:cursor-grabbing ${
          vertical ? "inset-x-0" : "inset-y-0"
        } ${isDragging ? "bg-danger" : "bg-contrast/60"}`}
      />
    </div>
  );
}
