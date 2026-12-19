import { useEffect, useRef } from "react";
import { cancelAnimation, Easing, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from "react-native-reanimated";

/*
 * Um ciclo de 0 a 1 que se repete (gotas e pingos do vidro), na thread de
 * animação. Parado (`running` falso), congela onde está; ao voltar,
 * termina o ciclo de onde parou e segue repetindo. A espera inicial
 * (`delay`) vale só na primeira vez. `restMs`: um descanso parado no fim
 * de cada ciclo (os pingos esperam a próxima batida sem gastar quadros).
 */
export function useLoopProgress(duration: number, delay: number, running: boolean, restMs = 0) {
  const progress = useSharedValue(0);
  const started = useRef(false);

  useEffect(() => {
    if (!running) {
      cancelAnimation(progress);
      return;
    }

    const loop = withRepeat(
      withSequence(
        withTiming(0, { duration: 0 }),
        withTiming(1, { duration, easing: Easing.linear }),
        /* Descanso parado em 1: o valor não muda, então o estilo não é recalculado nesse tempo. */
        withDelay(restMs, withTiming(1, { duration: 0 })),
      ),
      -1,
      false,
    );

    if (!started.current) {
      started.current = true;
      progress.value = withDelay(delay, loop);
    } else {
      const remaining = (1 - progress.value) * duration;

      progress.value = withSequence(withTiming(1, { duration: remaining, easing: Easing.linear }), loop);
    }

    return () => cancelAnimation(progress);
  }, [duration, delay, running, restMs, progress]);

  return progress;
}
