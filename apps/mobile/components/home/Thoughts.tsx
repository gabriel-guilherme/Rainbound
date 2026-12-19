import { useMemo, useState } from "react";
import { Text, View } from "react-native";

import { tapFeedback } from "@/lib/haptics";
import type { Thought } from "@/lib/home/queries";

import PageDots from "@/components/common/PageDots";
import ThoughtCard, { CARD_HEIGHT, CARD_PEEK, CARD_WIDTH } from "./ThoughtCard";

/* Exemplos mostrados enquanto ainda não há notas suficientes (os do site). */
const FALLBACK_NOTES: Thought[] = [
  { title: "Moby Dick", note: "Talvez isso fosse um prenúncio o tempo todo..." },
  { title: "Orgulho e Preconceito", note: "Lembrar deste capítulo." },
  { title: "O Nome do Vento", note: "Algumas histórias ficam com a gente muito depois da última página." },
  { title: "Dom Casmurro", note: "Gostei muito desse personagem." },
];
const CARDS = 4;

/*
 * "Pequenos pensamentos" (core/homeSections.ts): os trechos das notas em
 * cards empilhados, um atrás do outro. O da frente sai para o lado e vai
 * para o fundo da pilha; os outros avançam um lugar.
 */
export default function Thoughts({ thoughts }: { thoughts: Thought[] }) {
  const notes = useMemo(() => Array.from({ length: CARDS }, (_, index) => thoughts[index] ?? FALLBACK_NOTES[index]), [thoughts]);
  /* A ordem da pilha: o primeiro está na frente. */
  const [order, setOrder] = useState(() => notes.map((_, index) => index));

  const sendBack = () => {
    tapFeedback();
    setOrder(([first, ...rest]) => [...rest, first]);
  };

  return (
    <View className="gap-4 border-b-[10px] border-plank bg-panel pb-5 pt-6">
      <View className="gap-2 px-[18px]">
        <Text className="font-sans text-xs uppercase tracking-[2.4px] text-danger">Das suas leituras</Text>
        <Text accessibilityRole="header" className="font-display text-4xl uppercase leading-[36px] text-contrast">
          Pequenos pensamentos
        </Text>
        <Text className="font-sans text-sm leading-5 text-contrast/70">
          Trechos de ideias e momentos que você deixou pelo caminho, guardados entre as páginas.
        </Text>
      </View>

      <View className="mt-4 self-center" style={{ width: CARD_WIDTH, height: CARD_HEIGHT + CARD_PEEK * (CARDS - 1) }}>
        {notes.map((thought, slot) => (
          <ThoughtCard key={slot} thought={thought} slot={slot} depth={order.indexOf(slot)} total={CARDS} onSendBack={sendBack} />
        ))}
      </View>

      <View className="flex-row items-center justify-center gap-2.5">
        <PageDots total={CARDS} current={order[0]} />
        <Text className="font-sans text-xs text-contrast/70">arraste para o próximo</Text>
      </View>
    </View>
  );
}
