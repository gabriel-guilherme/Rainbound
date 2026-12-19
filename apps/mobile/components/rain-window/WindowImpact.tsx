import Animated, { Easing, useAnimatedStyle } from "react-native-reanimated";

import GlassDrop from "./GlassDrop";
import { useLoopProgress } from "./useLoopProgress";

export type WindowImpactSpec = {
  /* Posição em % da janela. */
  left: number;
  top: number;
  /* Largura do pingo (px). */
  size: number;
  /* Espera antes da primeira batida (ms). */
  delay: number;
  /* Espera entre uma batida e a próxima (ms). */
  repeatDelay: number;
};

/* Os trechos de uma batida (ms): bate, assenta, fica e some. */
const HIT_MS = 120;
const SETTLE_MS = 160;
const HOLD_MS = 350;
const FADE_MS = 550;
const ACTIVE_MS = HIT_MS + SETTLE_MS + HOLD_MS + FADE_MS;
const PEAK_OPACITY = 0.9;

const easeOut = Easing.out(Easing.cubic);
const easeIn = Easing.in(Easing.quad);

/*
 * Um pingo batendo no vidro (o RainImpacts do site): surge de repente,
 * passa do tamanho e assenta, fica um instante e some. Volta a bater no
 * mesmo lugar de tempos em tempos. Com a chuva pausada, fica congelado
 * onde estava. Mais demorado que o do site (0,35 s), para dar para ver na
 * tela do celular.
 */
export default function WindowImpact({ impact, running }: { impact: WindowImpactSpec; running: boolean }) {
  /* Anima só a batida; entre uma e outra, descansa parado (sem recalcular a cada quadro). */
  const progress = useLoopProgress(ACTIVE_MS, impact.delay, running, impact.repeatDelay);

  const style = useAnimatedStyle(() => {
    const t = progress.value * ACTIVE_MS;

    if (t < HIT_MS) {
      const k = easeOut(t / HIT_MS);

      return { opacity: PEAK_OPACITY * k, transform: [{ scale: 1.35 * k }] };
    }

    if (t < HIT_MS + SETTLE_MS) {
      const k = easeOut((t - HIT_MS) / SETTLE_MS);

      return { opacity: PEAK_OPACITY, transform: [{ scale: 1.35 - 0.35 * k }] };
    }

    if (t < HIT_MS + SETTLE_MS + HOLD_MS) return { opacity: PEAK_OPACITY, transform: [{ scale: 1 }] };

    if (t < ACTIVE_MS) {
      const k = easeIn((t - HIT_MS - SETTLE_MS - HOLD_MS) / FADE_MS);

      return { opacity: PEAK_OPACITY * (1 - k), transform: [{ scale: 1 - 0.1 * k }] };
    }

    return { opacity: 0, transform: [{ scale: 0 }] };
  });

  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", left: `${impact.left}%`, top: `${impact.top}%`, opacity: 0 }, style]}>
      <GlassDrop width={impact.size} aspect={1.15} />
    </Animated.View>
  );
}
