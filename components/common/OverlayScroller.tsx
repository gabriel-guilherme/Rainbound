"use client";

import { useEffect, useState, type ReactNode } from "react";

import ScrollRail from "./ScrollRail";

const RAIL_HEIGHT = 12;
const RAIL_GAP = 20;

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
 * Fileira que rola para o lado com a barra do app (ScrollRail) por cima do
 * conteúdo (das capas), no lugar da barra do navegador. `className` é a da
 * lista (`ul`). A barra fica logo abaixo dos elementos marcados com
 * `data-scroll-anchor` (o mais baixo deles: no Explorar, o autor, depois
 * da capa e do título); sem eles, no pé da fileira.
 */
export default function OverlayScroller({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const [list, setList] = useState<HTMLUListElement | null>(null);
  const [railTop, setRailTop] = useState<number | null>(null);

  useEffect(() => {
    if (!root || !list) return;

    function measure() {
      const bottoms = [...list!.querySelectorAll<HTMLElement>("[data-scroll-anchor]")].flatMap((anchor) => {
        const top = topWithin(anchor, root!);

        return top === null ? [] : [top + anchor.offsetHeight];
      });

      setRailTop(bottoms.length > 0 ? Math.max(...bottoms) + RAIL_GAP : null);
    }

    measure();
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
      list.removeEventListener("animationend", measure);
      observer.disconnect();
    };
  }, [root, list]);

  return (
    <div ref={setRoot} className="group/overlay-scroll relative">
      <ul ref={setList} className={`scrollbar-none ${className}`}>
        {children}
      </ul>

      <ScrollRail
        target={list}
        axis="x"
        thickness={RAIL_HEIGHT}
        className="inset-x-1"
        style={railTop === null ? { bottom: 4 } : { top: railTop }}
      />
    </div>
  );
}
