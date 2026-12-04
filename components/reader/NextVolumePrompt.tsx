"use client";

import { useState } from "react";

import NextVolumeCard from "@/components/series/NextVolumeCard";
import { formatVolumeNumber } from "@/lib/series/rules";
import type { NextVolume } from "@/lib/series/server";

type NextVolumePromptProps = {
  next: NextVolume;
  atEnd: boolean;
};

export default function NextVolumePrompt({ next, atEnd }: NextVolumePromptProps) {
  const [isDismissed, setIsDismissed] = useState(false);

  if (!atEnd || isDismissed) return null;

  return (
    <NextVolumeCard
      next={next}
      eyebrow={`Volume ${formatVolumeNumber(next.volumeNumber)} lido`}
      className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] left-1/2 z-40 w-[min(34rem,calc(100vw-1rem))] -translate-x-1/2 shadow-[8px_8px_0_var(--color-shadow)]"
      extraActions={
        <button
          type="button"
          onClick={() => setIsDismissed(true)}
          className="btn-shelf cursor-pointer text-contrast/80 ring-1 ring-inset ring-contrast/25 hover:bg-contrast/10"
        >
          Agora não
        </button>
      }
    />
  );
}
