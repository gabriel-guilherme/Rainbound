import Animated, { useAnimatedStyle } from "react-native-reanimated";

import GlassDrop from "./GlassDrop";
import { useLoopProgress } from "./useLoopProgress";

export type WindowDropSpec = {
  /* Posição em % da janela. */
  left: number;
  top: number;
  /* Largura da cápsula (px). */
  size: number;
  /* Espera antes do primeiro ciclo (ms). */
  delay: number;
  /* Quanto escorre (px). */
  distance: number;
  /* Duração de um ciclo (ms). */
  duration: number;
};

/* A opacidade mais alta da gota (a cápsula já é translúcida; no site, 0.4 sobre o branco). */
const PEAK_OPACITY = 0.9;

/* O "easeIn" do motion em cada trecho do ciclo. */
function easeIn(t: number) {
  "worklet";

  return t * t * t;
}

/*
 * Uma gota no vidro, com o ciclo do site (components/rain-window/
 * WindowDrops.tsx): na primeira metade surge parada, crescendo e
 * aparecendo; na segunda escorre acelerando, cresce um pouco e some no
 * caminho. Repete sem parar enquanto chove; com a chuva pausada, fica
 * congelada onde estava.
 */
export default function WindowDrop({ drop, running }: { drop: WindowDropSpec; running: boolean }) {
  const progress = useLoopProgress(drop.duration, drop.delay, running);

  const style = useAnimatedStyle(() => {
    const p = progress.value;

    if (p < 0.5) {
      const t = easeIn(p / 0.5);

      return { opacity: PEAK_OPACITY * t, transform: [{ translateY: 0 }, { scale: t }] };
    }

    const t = easeIn((p - 0.5) / 0.5);

    return { opacity: PEAK_OPACITY * (1 - t), transform: [{ translateY: drop.distance * t }, { scale: 1 + 0.1 * t }] };
  });

  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", left: `${drop.left}%`, top: `${drop.top}%`, opacity: 0 }, style]}>
      <GlassDrop width={drop.size} />
    </Animated.View>
  );
}
