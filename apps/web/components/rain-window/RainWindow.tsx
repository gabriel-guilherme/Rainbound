"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { Volume2, VolumeX, Play, Pause } from "lucide-react";

import Rain from "./Rain";
import Sky from "./Sky";
import WindowFrame from "./WindowFrame";

type RainWindowProps = {
  isPaused: boolean;
  setIsPaused: Dispatch<SetStateAction<boolean>>;
  /* Ocupa a largura de quem a contém, sem margem própria (coluna da home logada). */
  fill?: boolean;
};

export default function RainWindow({ isPaused, setIsPaused, fill = false }: RainWindowProps) {
  const [isMuted, setIsMuted] = useState(true);

  return (
    <div
      className={`relative mx-auto flex items-center justify-center ${fill ? "w-full" : "max-w-7xl px-4 py-10"}`}
    >
      {/*
        * Fundo na cor da moldura, e céu e chuva começando por dentro dela
        * (inset-3, sob a moldura de 20px): com o tamanho fracionado do
        * celular, a borda arredondada não deixa o céu aparecer por fora.
        * Os controles ficam em z-10, abaixo do navbar (z-50). Sem "isolate"
        * aqui: no Safari do iPhone (e no PWA) ele congelava o desfoque do
        * vidro sobre a chuva, que só voltava a andar ao rolar a página.
        */}
      <div
        className={`group relative aspect-square overflow-hidden bg-primary ${fill ? "w-full" : "w-[min(75vh,90vw)] max-w-xl"}`}
      >
        {/* Céu */}
        <Sky />

        {/* Chuva */}
        <Rain isPaused={isPaused} isMuted={isMuted} />

        {/* Moldura */}
        <WindowFrame isPaused={isPaused} />

        {/* Controles */}
        <div className="absolute right-6 top-6 z-10 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsMuted((prev) => !prev)}
            className="flex h-9 w-9 cursor-pointer items-center justify-center bg-primary text-contrast shadow-hard-sm transition-colors hover:bg-darkest"
            title={isMuted ? "Ligar som da chuva" : "Silenciar chuva"}
            aria-label={isMuted ? "Ligar som da chuva" : "Silenciar chuva"}
            aria-pressed={!isMuted}
          >
            {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>

          <button
            type="button"
            onClick={() => setIsPaused((prev) => !prev)}
            className="flex h-9 w-9 cursor-pointer items-center justify-center bg-primary text-contrast shadow-hard-sm transition-colors hover:bg-darkest"
            title={isPaused ? "Retomar chuva" : "Pausar chuva"}
            aria-label={isPaused ? "Retomar chuva" : "Pausar chuva"}
            aria-pressed={isPaused}
          >
            {isPaused ? <Play size={18} /> : <Pause size={18} />}
          </button>
        </div>
      </div>
    </div>
  );
}
