"use client";

import { Pause, Play } from "lucide-react";

/*
 * Play da rolagem automática, no pé da leitura. `data-auto-scroll`: tocar
 * nele não conta como toque na leitura (que pausa).
 */
export default function AutoScrollButton({
  playing,
  onToggle,
  hidden,
}: {
  playing: boolean;
  onToggle: () => void;
  hidden: boolean;
}) {
  const label = playing ? "Pausar rolagem automática" : "Rolagem automática";

  return (
    <button
      type="button"
      data-auto-scroll
      onClick={onToggle}
      aria-pressed={playing}
      aria-label={label}
      title={label}
      className={[
        "reader-float-bottom absolute bottom-4 right-5 z-20 flex size-11 cursor-pointer items-center justify-center border shadow-hard-sm backdrop-blur-sm transition duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)]",
        hidden ? "pointer-events-none opacity-0" : "",
        playing
          ? "border-contrast bg-contrast text-primary"
          : "border-contrast/15 bg-darkest/70 text-contrast/80 hover:text-contrast",
      ].join(" ")}
    >
      {playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
    </button>
  );
}
