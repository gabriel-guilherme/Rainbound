"use client";

import { useEffect, useState } from "react";
import { Clock, X } from "lucide-react";

import { getSkyColor, type RGB } from "@rainbound/core/home/sky";

function rgb(color: RGB) {
  return `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
}

function formatHour(hour: number) {
  const hours = Math.floor(hour);
  const minutes = Math.round((hour - hours) * 60);

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
    2,
    "0",
  )}`;
}

export default function Sky() {
  const [hour, setHour] = useState(12);
  const [isTesting, setIsTesting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const color = getSkyColor(hour);

  useEffect(() => {
    if (isTesting) return;

    const updateSky = () => {
      const now = new Date();

      const currentHour =
        now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;

      setHour(currentHour);
    };

    updateSky();

    const interval = setInterval(updateSky, 60_000);

    return () => clearInterval(interval);
  }, [isTesting]);

  return (
    <>
      {/* Céu */}
      <div
        className="absolute inset-3 transition-[background] duration-[1000ms]"
        style={{
          background: `
            linear-gradient(
              to bottom,
              ${rgb(color)},
              rgba(15, 23, 42, 0.95)
            )
          `,
        }}
      />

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
            onChange={(e) => setHour(Number(e.target.value))}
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
