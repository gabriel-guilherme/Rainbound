"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

import NextVolumeCard from "@/components/series/NextVolumeCard";
import { formatVolumeNumber } from "@rainbound/core/series/rules";
import type { NextVolume } from "@rainbound/core/series/server/series";

type NextVolumePromptProps = {
  next: NextVolume;
  atEnd: boolean;
};

export default function NextVolumePrompt({ next, atEnd }: NextVolumePromptProps) {
  const [isDismissed, setIsDismissed] = useState(false);

  return (
    <AnimatePresence>
      {atEnd && !isDismissed && (
        <motion.div
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1, transition: { duration: 0.32, ease: [0.2, 0.8, 0.2, 1] } }}
          exit={{ y: 16, opacity: 0, transition: { duration: 0.2, ease: [0.2, 0.8, 0.2, 1] } }}
          className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] left-1/2 z-40 w-[min(34rem,calc(100vw-1rem))] -translate-x-1/2"
        >
          <NextVolumeCard
            next={next}
            eyebrow={`Volume ${formatVolumeNumber(next.volumeNumber)} lido`}
            className="shadow-hard-lg"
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
        </motion.div>
      )}
    </AnimatePresence>
  );
}
