"use client";

import { Clock, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { getSkyColor, type RGB } from "@rainbound/core/home/sky";

import Skyline from "./Skyline";

/*
 * O céu na cor da hora, com a cidade ao fundo. O "Testar horário" também
 * acende as janelas dos prédios.
 */

function rgb(color: RGB) {
  return `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
}

function formatHour(hour: number) {
  const hours = Math.floor(hour);
  const minutes = Math.round((hour - hours) * 60);

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

/* Tamanho do elemento, acompanhando as mudanças (a cidade é desenhada em px). */
function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const element = ref.current;

    if (!element) return;

    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: Math.round(entry.contentRect.width), height: Math.round(entry.contentRect.height) });
    });

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return [ref, size] as const;
}

export default function Sky() {
  const [hour, setHour] = useState(12);
  const [isTesting, setIsTesting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [skyRef, size] = useSize<HTMLDivElement>();

  const color = getSkyColor(hour);

  useEffect(() => {
    if (isTesting) return;

    const updateSky = () => {
      const now = new Date();

      setHour(now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600);
    };

    updateSky();

    const interval = setInterval(updateSky, 60_000);

    return () => clearInterval(interval);
  }, [isTesting]);

  return (
    <>
      {/* Céu e cidade */}
      <div
        ref={skyRef}
        className="absolute inset-3 overflow-hidden transition-[background] duration-[1000ms]"
        style={{ background: `linear-gradient(to bottom, ${rgb(color)}, rgba(15, 23, 42, 0.95))` }}
      >
        <Skyline width={size.width} height={size.height} hour={hour} />
      </div>

      {/* Controle de teste */}
      {isTesting ? (
        <div
          className={`absolute bottom-6 left-1/2 z-10 flex h-9 w-[min(17rem,calc(100%-3rem))] -translate-x-1/2 items-center gap-2.5 bg-primary pl-3 text-contrast shadow-hard-sm transition-opacity duration-200 ${
            isDragging ? "opacity-25" : "opacity-100"
          }`}
        >
          <span className="font-display text-base font-extrabold tabular-nums">{formatHour(hour)}</span>

          <input
            type="range"
            min={0}
            max={23.99}
            step={0.05}
            value={hour}
            onChange={(event) => setHour(Number(event.target.value))}
            onPointerDown={() => setIsDragging(true)}
            onPointerUp={() => setIsDragging(false)}
            onPointerCancel={() => setIsDragging(false)}
            onBlur={() => setIsDragging(false)}
            aria-label="Horário do céu"
            className="range min-w-0 flex-1"
          />

          <button
            type="button"
            onClick={() => {
              setIsTesting(false);
              setIsDragging(false);
            }}
            title="Usar horário real"
            aria-label="Usar horário real"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center text-contrast/70 transition-colors hover:bg-darkest hover:text-contrast"
          >
            <X size={16} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsTesting(true)}
          className="btn-shelf absolute bottom-6 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap bg-primary px-3 py-1.5 text-sm text-contrast shadow-hard-sm hover:bg-darkest"
        >
          <Clock size={15} aria-hidden="true" />
          Testar horário
        </button>
      )}
    </>
  );
}
