import { useEffect, useMemo } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useFrameCallback, useReducedMotion, useSharedValue, type SharedValue } from "react-native-reanimated";
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from "react-native-svg";

import { getSkyColor } from "@rainbound/core/sky";

import RainDrop, { type DropSpec } from "./RainDrop";
import Skyline from "./Skyline";
import { useSkyHour } from "./useSkyHour";
import WindowDrop, { type WindowDropSpec } from "./WindowDrop";
import WindowImpact, { type WindowImpactSpec } from "./WindowImpact";

const DROP_COUNT = 50;
/* Gotas que surgem e escorrem no vidro (as 25 do site). */
const WINDOW_DROP_COUNT = 25;
/* Pingos que batem no vidro (o site tem 40; menos aqui, pelo peso das cápsulas no celular). */
const IMPACT_COUNT = 24;
/* Quanto o lado de fora anda ao rolar, em relação ao vidro (mais devagar = mais longe). */
const OUTSIDE_PARALLAX = 0.45;

/* Sorteio fixo por posição (a chuva não muda a cada render). */
function seeded(index: number, salt: number) {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;

  return value - Math.floor(value);
}

/* As gotas do vidro com os sorteios do site (WindowDrops.tsx), fixos por posição; um pouco maiores, por causa da tela menor. */
const WINDOW_DROPS: WindowDropSpec[] = Array.from({ length: WINDOW_DROP_COUNT }, (_, index) => ({
  left: seeded(index, 11) * 100,
  top: seeded(index, 12) * 80,
  size: 4 + seeded(index, 13) * 4,
  delay: seeded(index, 14) * 5000,
  distance: 30 + seeded(index, 15) * 100,
  duration: 2000 + seeded(index, 16) * 3000,
}));

/* Os pingos com os sorteios do site (RainImpacts.tsx), fixos por posição; um pouco maiores, por causa da tela menor. */
const IMPACTS: WindowImpactSpec[] = Array.from({ length: IMPACT_COUNT }, (_, index) => ({
  left: seeded(index, 21) * 100,
  top: seeded(index, 22) * 100,
  size: 3 + seeded(index, 23) * 4,
  delay: seeded(index, 24) * 4000,
  repeatDelay: 2000 + seeded(index, 25) * 3000,
}));

/*
 * A janela de chuva do Início: o céu na cor da hora (core/sky.ts, a mesma
 * do site, atualizada a cada minuto), os prédios lá fora e a chuva caindo
 * inclinada. A janela
 * grande (`fogged`) tem o vidro embaçado, gotas que surgem e escorrem
 * e pingos que batem no vidro e somem (os mesmos do site), sem moldura nem divisões; a faixa
 * encolhida do topo vai sem. Com `scrollY`, o lado de fora anda mais
 * devagar que o vidro ao rolar (paralaxe), para dar profundidade. `paused` para a chuva e congela as gotas e os
 * pingos do vidro onde estão; com
 * "reduzir movimento" no sistema, tudo fica parado.
 */
export default function RainWindow({
  width,
  height,
  paused,
  fogged = true,
  scrollY,
}: {
  width: number;
  height: number;
  paused: boolean;
  /* Vidro embaçado (a janela grande); a faixa encolhida vai sem. */
  fogged?: boolean;
  /* Rolagem da tela: o lado de fora (céu, prédios, chuva) anda mais devagar que o vidro. */
  scrollY?: SharedValue<number>;
}) {
  const reduceMotion = useReducedMotion();
  const clock = useSharedValue(0);
  const hour = useSkyHour();
  const [r, g, b] = getSkyColor(hour);

  const drops = useMemo<DropSpec[]>(
    () =>
      Array.from({ length: DROP_COUNT }, (_, index) => ({
        x: seeded(index, 1) * (width + 160),
        phase: seeded(index, 2) * (height + 200),
        speed: 0.48 + seeded(index, 3) * 0.48,
        length: 15 + seeded(index, 4) * 25,
        opacity: 0.12 + seeded(index, 5) * 0.3,
        drift: 0.3 + seeded(index, 6) * 0.12,
      })),
    [width, height],
  );

  /* Puxando o Início para baixo (rolagem negativa), a chuva aperta: até 2,5 vezes mais rápida. */
  const rainLoop = useFrameCallback((info) => {
    const pull = scrollY ? Math.min(Math.max(-scrollY.value, 0) / 120, 1) : 0;

    clock.value += (info.timeSincePreviousFrame ?? 16) * (1 + pull * 1.5);
  }, false);

  const raining = !paused && !reduceMotion;

  /* Rolando para baixo, o lado de fora desce um pouco: parece longe, atrás do vidro. */
  const outside = useAnimatedStyle(() => ({
    transform: [{ translateY: scrollY && !reduceMotion ? Math.max(scrollY.value, 0) * OUTSIDE_PARALLAX : 0 }],
  }));

  useEffect(() => {
    rainLoop.setActive(raining);
  }, [rainLoop, raining]);

  return (
    <View pointerEvents="none" style={{ width, height, overflow: "hidden" }}>
      <Animated.View style={[{ position: "absolute", left: 0, top: 0, width, height }, outside]}>
      <Svg width={width} height={height} style={{ position: "absolute" }}>
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={`rgb(${r}, ${g}, ${b})`} />
            <Stop offset="1" stopColor="rgb(15, 23, 42)" stopOpacity={0.95} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width={width} height={height} fill="url(#sky)" />
      </Svg>

      {fogged && <Skyline width={width} height={height} hour={hour} />}

      {drops.map((drop, index) => (
        <RainDrop key={index} drop={drop} clock={clock} height={height} />
      ))}
      </Animated.View>

      {fogged && (
        <>
          <Svg width={width} height={height} style={{ position: "absolute" }}>
            <Defs>
              <RadialGradient id="fog" cx="30%" cy="40%" rx="90%" ry="80%">
                <Stop offset="0" stopColor="rgb(220, 230, 235)" stopOpacity={0.42} />
                <Stop offset="0.6" stopColor="rgb(220, 230, 235)" stopOpacity={0.22} />
                <Stop offset="1" stopColor="rgb(220, 230, 235)" stopOpacity={0.3} />
              </RadialGradient>
              {/* Sombra atrás do texto, para ler bem com o céu claro. */}
              <RadialGradient id="behindText" cx="45%" cy="50%" rx="60%" ry="50%">
                <Stop offset="0" stopColor="rgb(30, 40, 60)" stopOpacity={0.55} />
                <Stop offset="1" stopColor="rgb(30, 40, 60)" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Rect x="0" y="0" width={width} height={height} fill="url(#fog)" />
            <Rect x="0" y={height * 0.18} width={width} height={height * 0.56} fill="url(#behindText)" />
          </Svg>

          {!reduceMotion && WINDOW_DROPS.map((drop, index) => <WindowDrop key={index} drop={drop} running={raining} />)}

          {!reduceMotion && IMPACTS.map((impact, index) => <WindowImpact key={index} impact={impact} running={raining} />)}

        </>
      )}
    </View>
  );
}
