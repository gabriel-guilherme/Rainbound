"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";

const HIDE_AFTER_MS = 600;

const RAIL_HEIGHT = 12;
const RAIL_GAP = 20;

type Thumb = { size: number; offset: number };

/*
 * Distância do topo do elemento ao do contêiner, somando a cadeia de
 * `offsetParent`: um cartão ainda animando (transform) pode virar a
 * referência do `offsetTop` e a barra ficaria alta até a próxima medida.
 */
function topWithin(element: HTMLElement, container: HTMLElement) {
  let top = 0;
  let node: HTMLElement | null = element;

  while (node && node !== container) {
    top += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }

  return node === container ? top : null;
}

/*
 * Fileira que rola para o lado com a barra por cima do conteúdo (das
 * capas), no lugar da barra do navegador: fina, reta, só aparece com o
 * mouse em cima ou enquanto rola (arrasto do dedo, roda, teclado), e pode
 * ser arrastada. `className` é a da lista (`ul`). A barra fica logo abaixo
 * dos elementos marcados com `data-scroll-anchor` (o mais baixo deles: no
 * Explorar, o autor, depois da capa e do título); sem eles, no pé da fileira.
 */
export default function OverlayScroller({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const drag = useRef<{ x: number; scrollLeft: number } | null>(null);
  const [thumb, setThumb] = useState<Thumb | null>(null);
  const [railTop, setRailTop] = useState<number | null>(null);
  const [isScrolling, setIsScrolling] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    const list = listRef.current;

    if (!root || !list) return;

    function measure() {
      const { scrollWidth, clientWidth, scrollLeft } = list!;
      const bottoms = [...list!.querySelectorAll<HTMLElement>("[data-scroll-anchor]")].flatMap((anchor) => {
        const top = topWithin(anchor, root!);

        return top === null ? [] : [top + anchor.offsetHeight];
      });

      setRailTop(bottoms.length > 0 ? Math.max(...bottoms) + RAIL_GAP : null);

      if (scrollWidth <= clientWidth + 1) {
        setThumb(null);
        return;
      }

      const size = clientWidth / scrollWidth;

      setThumb({ size, offset: (scrollLeft / (scrollWidth - clientWidth)) * (1 - size) });
    }

    function handleScroll() {
      measure();
      setIsScrolling(true);
      clearTimeout(hideTimer.current);
      hideTimer.current = setTimeout(() => setIsScrolling(false), HIDE_AFTER_MS);
    }

    measure();
    list.addEventListener("scroll", handleScroll, { passive: true });
    /* Fim da entrada dos cartões: mede de novo, já sem transform. */
    list.addEventListener("animationend", measure);
    const observer = new ResizeObserver(measure);
    observer.observe(list);

    for (const anchor of list.querySelectorAll<HTMLElement>("[data-scroll-anchor]")) {
      if (anchor.parentElement) observer.observe(anchor.parentElement);
    }

    let active = true;

    document.fonts?.ready.then(() => {
      if (active) measure();
    });

    return () => {
      active = false;
      list.removeEventListener("scroll", handleScroll);
      list.removeEventListener("animationend", measure);
      observer.disconnect();
      clearTimeout(hideTimer.current);
    };
  }, []);

  function startDrag(event: ReactPointerEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, scrollLeft: listRef.current?.scrollLeft ?? 0 };
    setIsDragging(true);
  }

  function moveDrag(event: ReactPointerEvent<HTMLDivElement>) {
    const list = listRef.current;

    if (!drag.current || !list) return;

    /* Cada pixel da barra anda a proporção da lista inteira. */
    const ratio = list.scrollWidth / list.clientWidth;

    list.scrollLeft = drag.current.scrollLeft + (event.clientX - drag.current.x) * ratio;
  }

  function endDrag() {
    drag.current = null;
    setIsDragging(false);
  }

  /* Clique no trilho: anda uma tela para aquele lado. */
  function jump(event: ReactPointerEvent<HTMLDivElement>) {
    const list = listRef.current;

    if (!list || !thumb) return;

    const rail = event.currentTarget.getBoundingClientRect();
    const clicked = (event.clientX - rail.left) / rail.width;
    const direction = clicked < thumb.offset ? -1 : 1;

    list.scrollBy({ left: direction * list.clientWidth * 0.9, behavior: "smooth" });
  }

  const visible = isScrolling || isDragging;

  return (
    <div ref={rootRef} className="group/scroller relative">
      <ul ref={listRef} className={`scrollbar-none ${className}`}>
        {children}
      </ul>

      {thumb && (
        <div
          aria-hidden="true"
          onPointerDown={jump}
          style={railTop === null ? { bottom: 4, height: RAIL_HEIGHT } : { top: railTop, height: RAIL_HEIGHT }}
          className={`absolute inset-x-1 z-10 cursor-pointer bg-darkest/60 backdrop-blur-sm transition-opacity duration-300 group-hover/scroller:pointer-events-auto group-hover/scroller:opacity-100 ${
            visible ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
          <div
            onPointerDown={startDrag}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            style={{ width: `${thumb.size * 100}%`, left: `${thumb.offset * 100}%` }}
            className={`absolute inset-y-0 cursor-grab touch-none transition-colors hover:bg-danger active:cursor-grabbing ${
              isDragging ? "bg-danger" : "bg-contrast/60"
            }`}
          />
        </div>
      )}
    </div>
  );
}
