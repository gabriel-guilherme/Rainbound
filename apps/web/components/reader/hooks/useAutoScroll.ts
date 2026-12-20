"use client";

import { useCallback, useEffect, useState } from "react";

import { AUTO_SCROLL_PX_PER_SECOND as SPEEDS } from "@rainbound/core/preferences/readerOptions";
import type { AutoScrollSpeed } from "@rainbound/core/preferences/rules";

const USER_SCROLL_PX = 2;

/*
 * Rolagem automática das rolagens (webtoon, CBZ, PDF e EPUB em rolagem):
 * rolar, tocar, o teclado ou o fim pausam. Rolar é percebido pela posição,
 * não pela roda do mouse: no EPUB o texto fica num iframe, que não repassa
 * os eventos.
 */
export function useAutoScroll(scroller: HTMLElement | null, speed: AutoScrollSpeed) {
  const [playing, setPlaying] = useState(false);
  const pxPerSecond = SPEEDS[speed];

  useEffect(() => {
    if (!playing || !scroller) return;

    let frame = 0;
    let last = performance.now();
    /* Posição com fração: o navegador arredonda o scrollTop. */
    let position = scroller.scrollTop;

    const tick = (now: number) => {
      if (Math.abs(scroller.scrollTop - Math.round(position)) > USER_SCROLL_PX) {
        setPlaying(false);
        return;
      }

      position += (pxPerSecond * (now - last)) / 1000;
      last = now;
      scroller.scrollTo({ top: position });

      if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1) {
        setPlaying(false);
        return;
      }

      frame = requestAnimationFrame(tick);
    };

    const pause = () => setPlaying(false);

    frame = requestAnimationFrame(tick);
    window.addEventListener("keydown", pause);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", pause);
    };
  }, [playing, scroller, pxPerSecond]);

  const toggle = useCallback(() => setPlaying((value) => !value), []);
  const pause = useCallback(() => setPlaying(false), []);

  return { playing, toggle, pause };
}
