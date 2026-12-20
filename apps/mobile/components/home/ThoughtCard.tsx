import { useEffect, useRef, useState } from "react";
import { PanResponder, Text, useWindowDimensions, View } from "react-native";
import Animated, { Easing, interpolate, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import type { Thought } from "@/lib/home/queries";
import palette from "@/theme/palette";

export const CARD_WIDTH = 252;
export const CARD_HEIGHT = 150;
/* Quanto cada card de trás aparece acima do da frente. */
export const CARD_PEEK = 10;
/* Abertura em leque dos de trás, para um lado ou para o outro (px por lugar). */
const FAN = 7;
/* O texto escreve sobre a pauta: mesma altura de linha, a linha logo abaixo das letras. */
const TEXT_TOP = 24;
const LINE_HEIGHT = 22;
const TEXT_LINES = 4;
/* Quanto acima do fim da linha de texto fica a linha da pauta (onde as letras "assentam"). */
const RULE_LIFT = 4;

/* Arrastar além disso (ou rápido) manda o card para trás. */
const THROW_DISTANCE = 80;
const THROW_VELOCITY = 0.5;
const EASE = Easing.bezier(0.2, 0.8, 0.2, 1);
const OUT = { duration: 200, easing: EASE, reduceMotion: ReduceMotion.System };
const BACK = { duration: 280, easing: EASE, reduceMotion: ReduceMotion.System };
/* A inclinação própria de cada card, como papéis soltos. */
const TILTS = [-1.2, 1.4, -0.8, 1.8];

/*
 * Um card de "Pequenos pensamentos". `depth` é o lugar na pilha (0 = na
 * frente): os de trás sobem, encolhem e escurecem. O da frente, arrastado ou
 * tocado, sai para o lado e volta ao fundo da pilha.
 */
export default function ThoughtCard({
  thought,
  slot,
  depth,
  total,
  onSendBack,
}: {
  thought: Thought;
  /* Posição fixa do card na lista (escolhe a inclinação). */
  slot: number;
  depth: number;
  total: number;
  /* O card da frente foi para trás: a pilha gira. */
  onSendBack: () => void;
}) {
  const { width } = useWindowDimensions();
  const place = useSharedValue(depth);
  const drag = useSharedValue(0);
  const front = depth === 0;

  /* Mudou de lugar: desliza até o novo e, se tinha saído para o lado, volta para o centro (agora atrás). */
  useEffect(() => {
    place.set(withTiming(depth, BACK));
    if (depth !== 0) drag.set(withTiming(0, BACK));
  }, [depth, place, drag]);

  const sendBack = (direction: number) => {
    drag.set(
      withTiming(direction * width * 0.75, OUT, (finished) => {
        if (finished) scheduleOnRN(onSendBack);
      }),
    );
  };

  /* O gesto é criado uma vez: chama sempre a versão mais nova de sendBack. */
  const sendRef = useRef(sendBack);

  useEffect(() => {
    sendRef.current = sendBack;
  });

  /* Arrastando de lado, a rolagem da página não toma o gesto; antes disso, toma (rolar para cima ou para baixo). */
  const dragging = useRef(false);
  // eslint-disable-next-line react-hooks/refs -- os handlers do PanResponder só leem as refs no gesto, nunca ao renderizar
  const [pan] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_event, gesture) => Math.abs(gesture.dx) > 8 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
      onPanResponderTerminationRequest: () => !dragging.current,
      onPanResponderMove: (_event, gesture) => {
        if (!dragging.current && Math.abs(gesture.dx) > 8 && Math.abs(gesture.dx) > Math.abs(gesture.dy)) dragging.current = true;
        if (dragging.current) drag.set(gesture.dx);
      },
      onPanResponderRelease: (_event, gesture) => {
        const wasDragging = dragging.current;

        dragging.current = false;

        if (!wasDragging && Math.abs(gesture.dx) < 6 && Math.abs(gesture.dy) < 6) {
          sendRef.current(1);
        } else if (Math.abs(gesture.dx) > THROW_DISTANCE || Math.abs(gesture.vx) > THROW_VELOCITY) {
          sendRef.current(Math.sign(gesture.dx || gesture.vx));
        } else {
          drag.set(withTiming(0, BACK));
        }
      },
      onPanResponderTerminate: () => {
        dragging.current = false;
        drag.set(withTiming(0, BACK));
      },
    }),
  );

  const tilt = TILTS[slot % TILTS.length];

  /* Na frente, quase reto; atrás, a inclinação própria do card, sem pulo na troca. */
  const cardStyle = useAnimatedStyle(() => {
    const behind = Math.min(place.value, 1);

    return {
      transform: [
        { translateX: drag.value + Math.sign(tilt) * FAN * place.value },
        { translateY: -place.value * CARD_PEEK },
        { scale: 1 - place.value * 0.045 },
        { rotate: `${tilt * behind - 0.5 * (1 - behind) + drag.value / 22}deg` },
      ],
    };
  });

  /* Os de trás ficam mais escuros, como na sombra dos da frente. */
  const shadeStyle = useAnimatedStyle(() => ({ opacity: interpolate(place.value, [0, total - 1], [0, 0.35]) }));

  return (
    <Animated.View
      {...(front ? pan.panHandlers : {})}
      pointerEvents={front ? "auto" : "none"}
      accessible={front}
      accessibilityElementsHidden={!front}
      importantForAccessibility={front ? "yes" : "no-hide-descendants"}
      accessibilityRole="button"
      accessibilityLabel={`“${thought.note}”, de ${thought.title}.`}
      accessibilityHint="Toque ou arraste para o lado para ver o próximo"
      accessibilityActions={[{ name: "activate", label: "Próximo pensamento" }]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === "activate") sendRef.current(1);
      }}
      style={[
        {
          position: "absolute",
          left: 0,
          bottom: 0,
          width: CARD_WIDTH,
          height: CARD_HEIGHT,
          zIndex: total - depth,
          backgroundColor: palette.contrast,
          boxShadow: "0 5px 0 rgba(0, 0, 0, 0.35)",
        },
        cardStyle,
      ]}
    >
      {Array.from({ length: TEXT_LINES }, (_, index) => (
        <View key={index} className="absolute left-0 right-0 h-px bg-primary/15" style={{ top: TEXT_TOP + (index + 1) * LINE_HEIGHT - RULE_LIFT }} />
      ))}

      <View
        className="absolute h-4 w-14 bg-danger/70"
        style={{ top: -7, left: CARD_WIDTH / 2 - 28, transform: [{ rotate: `${-tilt * 1.6}deg` }] }}
      />

      <Text importantForAccessibility="no" className="absolute left-3 top-1 font-display text-[44px] leading-[48px] text-danger">
        “
      </Text>

      <View className="flex-1 justify-between px-5 pb-3" style={{ paddingTop: TEXT_TOP }}>
        <Text numberOfLines={TEXT_LINES} className="pl-4 font-reading-italic text-[17px] text-primary" style={{ lineHeight: LINE_HEIGHT }}>
          {thought.note}
        </Text>
        <View className="flex-row items-center gap-2">
          <View className="h-px w-4 bg-primary/50" />
          <Text numberOfLines={1} className="shrink font-display-bold text-xs uppercase tracking-[1px] text-primary/75">
            {thought.title}
          </Text>
        </View>
      </View>

      <Animated.View pointerEvents="none" className="absolute inset-0 bg-darkest" style={shadeStyle} />
    </Animated.View>
  );
}
