import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";

export type DropSpec = {
  x: number;
  /* Onde começa no ciclo de queda (px), para não caírem todas juntas. */
  phase: number;
  /* px por ms na vertical (o site anda 8 a 16 px por quadro, a 60 quadros por segundo). */
  speed: number;
  length: number;
  opacity: number;
  /* px por ms na horizontal (a chuva cai inclinada para a esquerda). */
  drift: number;
};

/*
 * Um risco de chuva: desce e anda para a esquerda conforme o relógio da
 * janela (`clock`, em ms, que para quando a chuva pausa) e volta ao alto
 * quando passa do fim. Tudo calculado na thread de animação.
 */
export default function RainDrop({ drop, clock, height }: { drop: DropSpec; clock: SharedValue<number>; height: number }) {
  const angle = `${Math.atan2(drop.drift, drop.speed) * (180 / Math.PI)}deg`;

  const style = useAnimatedStyle(() => {
    const span = height + drop.length * 2;
    const travel = (clock.value * drop.speed + drop.phase) % span;

    return {
      transform: [
        { translateX: drop.x - (travel * drop.drift) / drop.speed },
        { translateY: travel - drop.length },
        { rotate: angle },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: "absolute", left: 0, top: 0, width: 1.2, height: drop.length, backgroundColor: `rgba(147, 197, 253, ${drop.opacity})` },
        style,
      ]}
    />
  );
}
