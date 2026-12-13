"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { ContentType } from "@/generated/prisma/enums";

const CHUNK = 12;
const NO_NAMES: Record<string, string> = {};

export type CoverSearchStatus = "idle" | "searching" | "done" | "error";

/*
 * Busca a capa de cada volume em `/api/busca/capas`, de CHUNK em CHUNK,
 * guardando o que já achou (`covers`: número → URL) e quantos já foram
 * vistos (`checked`). Com `names` (número → nome próprio do volume), a
 * busca também procura pelo nome. Trocar a série ou os volumes descarta a
 * busca; mudar um nome não (o que foi achado continua valendo), só marca
 * `namesChanged` para sugerir buscar de novo.
 */
export function useVolumeCovers(
  seriesName: string,
  type: ContentType,
  volumes: number[],
  names: Record<string, string> = NO_NAMES,
) {
  const [covers, setCovers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(0);
  const [status, setStatus] = useState<CoverSearchStatus>("idle");
  const runRef = useRef(0);
  const [searchedNames, setSearchedNames] = useState("");
  const namesKey = JSON.stringify(names);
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
    setSearchedNames(namesKey);

    try {
      for (let index = 0; index < volumes.length; index += CHUNK) {
        const chunk = volumes.slice(index, index + CHUNK);
        const params = new URLSearchParams({ serie: name, tipo: type, volumes: chunk.join(",") });
        const chunkNames = Object.fromEntries(
          chunk.flatMap((volume) => (names[String(volume)] ? [[String(volume), names[String(volume)]]] : [])),
        );

        if (Object.keys(chunkNames).length > 0) params.set("nomes", JSON.stringify(chunkNames));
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
  }, [seriesName, type, volumes, names, namesKey]);

  return { covers, checked, status, search, namesChanged: status !== "idle" && searchedNames !== namesKey };
}
