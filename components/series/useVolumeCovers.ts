"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { ContentType } from "@/generated/prisma/enums";

const CHUNK = 12;

export type CoverSearchStatus = "idle" | "searching" | "done" | "error";

/*
 * Busca a capa de cada volume em `/api/busca/capas`, de CHUNK em CHUNK,
 * guardando o que já achou (`covers`: número → URL) e quantos já foram
 * vistos (`checked`). Trocar a série ou os volumes descarta a busca.
 */
export function useVolumeCovers(seriesName: string, type: ContentType, volumes: number[]) {
  const [covers, setCovers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(0);
  const [status, setStatus] = useState<CoverSearchStatus>("idle");
  const runRef = useRef(0);
  const key = `${seriesName}|${type}|${volumes.join(",")}`;

  useEffect(() => {
    runRef.current += 1;
    setCovers({});
    setChecked(0);
    setStatus("idle");
  }, [key]);

  const search = useCallback(async () => {
    const run = ++runRef.current;
    const name = seriesName.trim();

    setCovers({});
    setChecked(0);
    setStatus("searching");

    try {
      for (let index = 0; index < volumes.length; index += CHUNK) {
        const chunk = volumes.slice(index, index + CHUNK);
        const params = new URLSearchParams({ serie: name, tipo: type, volumes: chunk.join(",") });
        const response = await fetch(`/api/busca/capas?${params}`);

        if (!response.ok) throw new Error(`Busca de capas respondeu ${response.status}`);

        const data = (await response.json()) as { covers?: Record<string, string> };

        if (run !== runRef.current) return;

        setCovers((current) => ({ ...current, ...data.covers }));
        setChecked(Math.min(index + CHUNK, volumes.length));
      }

      setStatus("done");
    } catch (error) {
      console.error(error);
      if (run === runRef.current) setStatus("error");
    }
  }, [seriesName, type, volumes]);

  return { covers, checked, status, search };
}
