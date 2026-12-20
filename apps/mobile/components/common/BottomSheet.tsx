import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Modal, PanResponder, Pressable, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DURATION, EASE } from "@/lib/motion";

const OFFSCREEN = 900;
/* Arrastar para baixo além disso (ou rápido) fecha, como tocar fora. */
const CLOSE_DISTANCE = 100;
const CLOSE_VELOCITY = 0.8;

/*
 * Gaveta que sobe do pé da tela com o véu. Fecha tocando fora, arrastando a
 * alça ou com o voltar do Android; com "reduzir movimento", abre e fecha na
 * hora.
 */
export default function BottomSheet({
  visible,
  onClose,
  label,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  /* Nome da gaveta para leitores de tela. */
  label: string;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  const [translate] = useState(() => new Animated.Value(OFFSCREEN));
  const [veil] = useState(() => new Animated.Value(0));
  const closeRef = useRef(onClose);

  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!mounted) return;

    const duration = reduceMotion ? 0 : DURATION;
    const animation = Animated.parallel([
      Animated.timing(translate, { toValue: visible ? 0 : OFFSCREEN, duration, easing: EASE, useNativeDriver: true }),
      Animated.timing(veil, { toValue: visible ? 1 : 0, duration, easing: EASE, useNativeDriver: true }),
    ]);

    animation.start(({ finished }) => {
      if (finished && !visible) setMounted(false);
    });

    return () => animation.stop();
  }, [visible, mounted, reduceMotion, translate, veil]);

  // eslint-disable-next-line react-hooks/refs -- os handlers do PanResponder só leem as refs no gesto, nunca ao renderizar
  const [drag] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_event, gesture) => gesture.dy > 4,
      onPanResponderMove: (_event, gesture) => translate.setValue(Math.max(gesture.dy, 0)),
      onPanResponderRelease: (_event, gesture) => {
        if (gesture.dy > CLOSE_DISTANCE || gesture.vy > CLOSE_VELOCITY) {
          closeRef.current();
        } else {
          Animated.timing(translate, { toValue: 0, duration: 150, easing: EASE, useNativeDriver: true }).start();
        }
      },
    }),
  );

  return (
    <Modal transparent visible={mounted} onRequestClose={onClose} statusBarTranslucent animationType="none">
      <View className="flex-1 justify-end">
        <Animated.View style={{ position: "absolute", inset: 0, opacity: veil }}>
          <Pressable accessibilityLabel="Fechar" onPress={onClose} className="flex-1 bg-scrim" />
        </Animated.View>

        <Animated.View
          accessibilityViewIsModal
          accessibilityLabel={label}
          style={{ transform: [{ translateY: translate }], paddingBottom: insets.bottom + 12, maxHeight: "88%" }}
          className="border-t border-contrast/15 bg-primary"
        >
          <View {...drag.panHandlers} className="items-center pb-2 pt-3">
            <View className="h-1 w-10 bg-contrast/30" />
          </View>
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}
