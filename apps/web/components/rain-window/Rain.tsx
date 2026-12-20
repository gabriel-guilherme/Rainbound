"use client";

import { useEffect, useRef } from "react";

/*
 * A chuva atrás do vidro: riscos finos caindo inclinados, esparsos (a
 * densidade acompanha o tamanho da janela). Anda pelo tempo (não por
 * quadro), então tem a mesma velocidade em qualquer monitor. Pausada,
 * congela onde está; com "reduzir movimento", fica parada.
 */

type RainProps = {
  isPaused: boolean;
  isMuted: boolean;
};

type Drop = {
  x: number;
  y: number;
  /* px por ms na vertical. */
  speed: number;
  length: number;
  opacity: number;
  /* px por ms na horizontal (para a esquerda). */
  drift: number;
};

/* As 50 gotas do mobile valiam para a janela do celular (~390 × 300 px); aqui, a mesma densidade. */
const DROPS_PER_PIXEL = 50 / (390 * 300);
const MIN_DROPS = 40;
const MAX_DROPS = 160;
/* Folga à direita para a chuva inclinada cobrir a janela toda. */
const SPAWN_PADDING = 160;

function createDrop(width: number, height: number, anywhere: boolean): Drop {
  const length = 15 + Math.random() * 25;

  return {
    x: Math.random() * (width + SPAWN_PADDING),
    y: anywhere ? Math.random() * (height + length) - length : -length,
    speed: 0.48 + Math.random() * 0.48,
    length,
    opacity: 0.12 + Math.random() * 0.3,
    drift: 0.3 + Math.random() * 0.12,
  };
}

export default function Rain({ isPaused, isMuted }: RainProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const pausedRef = useRef(isPaused);

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    const audio = audioRef.current;

    if (!audio) return;

    audio.muted = isMuted;

    if (isMuted) audio.pause();
    else audio.play().catch(() => {});
  }, [isMuted]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");

    if (!canvas || !context) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let width = 0;
    let height = 0;
    let last = performance.now();
    let drops: Drop[] = [];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      width = rect.width;
      height = rect.height;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.round(Math.min(Math.max(width * height * DROPS_PER_PIXEL, MIN_DROPS), MAX_DROPS));

      drops = Array.from({ length: count }, () => createDrop(width, height, true));
    };

    const render = (now: number) => {
      /* Aba escondida ou travada: não dá um salto enorme ao voltar. */
      const elapsed = Math.min(now - last, 64);
      const moving = !pausedRef.current && !reduceMotion.matches;

      last = now;
      context.clearRect(0, 0, width, height);
      context.lineWidth = 1.2;
      context.lineCap = "round";

      for (const drop of drops) {
        if (moving) {
          drop.y += drop.speed * elapsed;
          drop.x -= drop.drift * elapsed;

          if (drop.y > height + drop.length || drop.x < -SPAWN_PADDING) Object.assign(drop, createDrop(width, height, false));
        }

        /* O risco segue a direção da queda. */
        const step = drop.length / Math.hypot(drop.speed, drop.drift);

        context.beginPath();
        context.strokeStyle = `rgba(147, 197, 253, ${drop.opacity})`;
        context.moveTo(drop.x, drop.y);
        context.lineTo(drop.x - drop.drift * step, drop.y + drop.speed * step);
        context.stroke();
      }

      frame = requestAnimationFrame(render);
    };

    const observer = new ResizeObserver(resize);

    observer.observe(canvas);
    resize();
    frame = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute left-3 top-3 h-[calc(100%-1.5rem)] w-[calc(100%-1.5rem)]"
        aria-hidden="true"
      />

      <audio ref={audioRef} src="/sounds/rain.mp3" preload="auto" loop />
    </>
  );
}
