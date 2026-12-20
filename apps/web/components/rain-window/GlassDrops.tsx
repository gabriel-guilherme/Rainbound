"use client";

import { useEffect, useRef, type CSSProperties } from "react";

/*
 * As gotas do vidro: cápsulas translúcidas com a borda esfumaçada e um
 * ponto de luz fosca. Umas surgem e escorrem; outras batem, passam do
 * tamanho, assentam e somem. Pausada a chuva, congelam onde estão. Animadas
 * pelo navegador (Web Animations), fora do React; com "reduzir movimento",
 * não aparecem.
 */

/* Sorteio fixo por posição (as gotas não mudam a cada render). */
function seeded(index: number, salt: number) {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;

  return value - Math.floor(value);
}

const PEAK_OPACITY = 0.9;
const EASE_IN_CUBIC = "cubic-bezier(0.55, 0.055, 0.675, 0.19)";
const EASE_OUT_CUBIC = "cubic-bezier(0.215, 0.61, 0.355, 1)";
const EASE_IN_QUAD = "cubic-bezier(0.55, 0.085, 0.68, 0.53)";

type Spec = {
  left: number;
  top: number;
  size: number;
  aspect: number;
  /* Desfoque da gota (px): as que batem ficam embaçadas; as que escorrem, nítidas. */
  blur: number;
  /* As que escorrem: o corpo vai do transparente (só no topo) ao cheio embaixo, com pouco contorno. */
  sliding: boolean;
  keyframes: Keyframe[];
  timing: KeyframeAnimationOptions;
};

/* Escorrem: na primeira metade surgem paradas; na segunda descem acelerando e somem. */
const SLIDING: Spec[] = Array.from({ length: 25 }, (_, index) => {
  const distance = 30 + seeded(index, 15) * 100;

  return {
    left: seeded(index, 11) * 100,
    top: seeded(index, 12) * 80,
    size: 4 + seeded(index, 13) * 4,
    aspect: 1.4,
    blur: 0,
    sliding: true,
    keyframes: [
      { offset: 0, opacity: 0, transform: "translateY(0) scale(0)", easing: EASE_IN_CUBIC },
      { offset: 0.5, opacity: PEAK_OPACITY, transform: "translateY(0) scale(1)", easing: EASE_IN_QUAD },
      /* Ao escorrer, vai deixando água pelo caminho: encolhe aos poucos e some no fim. */
      { offset: 0.85, opacity: PEAK_OPACITY * 0.8, transform: `translateY(${distance * 0.6}px) scale(0.9)`, easing: "linear" },
      { offset: 1, opacity: 0, transform: `translateY(${distance}px) scale(0.8)` },
    ],
    timing: { duration: 2000 + seeded(index, 16) * 3000, delay: seeded(index, 14) * 5000, iterations: Infinity, fill: "backwards" },
  };
});

/* Batem: os trechos (ms) de uma batida, depois um descanso parado até a próxima. */
const HIT_MS = 70;
const SETTLE_MS = 100;
const HOLD_MS = 60;
const FADE_MS = 280;

const IMPACTS: Spec[] = Array.from({ length: 40 }, (_, index) => {
  const rest = 2000 + seeded(index, 25) * 3000;
  const total = HIT_MS + SETTLE_MS + HOLD_MS + FADE_MS + rest;
  const at = (ms: number) => ms / total;

  return {
    left: seeded(index, 21) * 100,
    top: seeded(index, 22) * 100,
    size: 3 + seeded(index, 23) * 4,
    aspect: 1.15,
    blur: 1,
    sliding: false,
    keyframes: [
      { offset: 0, opacity: 0, transform: "scale(0)", easing: EASE_OUT_CUBIC },
      { offset: at(HIT_MS), opacity: PEAK_OPACITY, transform: "scale(1.35)", easing: EASE_OUT_CUBIC },
      { offset: at(HIT_MS + SETTLE_MS), opacity: PEAK_OPACITY, transform: "scale(1)" },
      { offset: at(HIT_MS + SETTLE_MS + HOLD_MS), opacity: PEAK_OPACITY, transform: "scale(1)", easing: EASE_IN_QUAD },
      { offset: at(HIT_MS + SETTLE_MS + HOLD_MS + FADE_MS), opacity: 0, transform: "scale(0.9)" },
      { offset: 1, opacity: 0, transform: "scale(0)" },
    ],
    timing: { duration: total, delay: seeded(index, 24) * 4000, iterations: Infinity, fill: "backwards" },
  };
});

const ALL = [...SLIDING, ...IMPACTS];

function capsuleStyle(spec: Spec): CSSProperties {
  const width = spec.size;
  const height = Math.round(width * spec.aspect);

  return {
    left: `${spec.left}%`,
    top: `${spec.top}%`,
    width,
    height,
    opacity: 0,
    borderRadius: width / 2,
    ...(spec.sliding
      ? {
          /* A água se junta embaixo: transparente só bem no topo, enchendo até a base. */
          background:
            "linear-gradient(to bottom, rgba(214, 232, 244, 0) 0%, rgba(214, 232, 244, 0) 40%, rgba(214, 232, 244, 0.2) 62%, rgba(214, 232, 244, 0.36) 82%, rgba(214, 232, 244, 0.5) 100%)",
          boxShadow: "0 1px 2px rgba(200, 220, 235, 0.15), inset 0 -1px 2px rgba(255, 255, 255, 0.3)",
        }
      : {
          backgroundColor: "rgba(214, 232, 244, 0.22)",
          boxShadow: "0 1px 4px 1px rgba(200, 220, 235, 0.3), inset 0 -2px 3px rgba(255, 255, 255, 0.4)",
        }),
    filter: spec.blur ? `blur(${spec.blur}px)` : undefined,
  };
}

/* O ponto de luz, com a borda suave por uma camada mais fraca embaixo. */
function Highlight({ spec }: { spec: Spec }) {
  const width = spec.size;
  const height = Math.round(width * spec.aspect);
  const light = Math.max(width * 0.22, 1.4);
  const halo = light * 2;

  return (
    <>
      <span
        className="absolute rounded-full"
        style={{
          left: width * 0.26 - (halo - light) / 2,
          top: height * 0.2 - (halo - light) / 2,
          width: halo,
          height: halo * 1.2,
          backgroundColor: "rgba(255, 255, 255, 0.18)",
        }}
      />
      <span
        className="absolute rounded-full"
        style={{ left: width * 0.26, top: height * 0.2, width: light, height: light * 1.3, backgroundColor: "rgba(255, 255, 255, 0.6)" }}
      />
    </>
  );
}

export default function GlassDrops({ isPaused }: { isPaused: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const animations = useRef<Animation[]>([]);

  useEffect(() => {
    const container = containerRef.current;

    if (!container || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const elements = Array.from(container.children) as HTMLElement[];

    animations.current = elements.map((element, index) => element.animate(ALL[index].keyframes, ALL[index].timing));

    return () => {
      animations.current.forEach((animation) => animation.cancel());
      animations.current = [];
    };
  }, []);

  useEffect(() => {
    animations.current.forEach((animation) => (isPaused ? animation.pause() : animation.play()));
  }, [isPaused]);

  return (
    <div ref={containerRef} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {ALL.map((spec, index) => (
        <span key={index} className="absolute block will-change-transform" style={capsuleStyle(spec)}>
          <Highlight spec={spec} />
        </span>
      ))}
    </div>
  );
}
