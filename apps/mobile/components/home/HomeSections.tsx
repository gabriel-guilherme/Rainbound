import { ListOrdered } from "lucide-react-native";
import { Fragment, useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import type { HomeSectionId } from "@rainbound/core/homeSections";

import type { HomeData } from "@/lib/home/queries";
import { useHomeSections } from "@/lib/home/sections";
import palette from "@/theme/palette";

import Collection from "./Collection";
import HomeSectionsEditor from "./HomeSectionsEditor";
import Thoughts from "./Thoughts";

/*
 * "Suas seções": as faixas largas no fim do Início, na ordem guardada no
 * aparelho, com o "Editar seções". Os dados vêm junto com o Início
 * (GET /v1/me/home pede só o que as seções mostram).
 */
export default function HomeSections({ home }: { home: HomeData | undefined }) {
  const sections = useHomeSections();
  const [editing, setEditing] = useState(false);

  const content: Record<HomeSectionId, ReactNode> = {
    thoughts: home ? <Thoughts thoughts={home.thoughts} /> : null,
    recent: home ? <Collection books={home.recent} /> : null,
  };

  return (
    <View className="gap-8">
      <View className="flex-row items-center gap-3 px-4">
        <Text accessibilityRole="header" className="font-sans text-[11px] uppercase tracking-[2px] text-contrast/70">
          Suas seções
        </Text>
        <View className="h-px flex-1 bg-contrast/10" />
        <Pressable accessibilityRole="button" onPress={() => setEditing(true)} className="h-11 flex-row items-center gap-2 border border-contrast/30 px-3">
          <ListOrdered size={14} color={palette.contrast} />
          <Text className="font-display text-base uppercase text-contrast">Editar seções</Text>
        </Pressable>
      </View>

      {sections.length === 0 && (
        <Text className="px-4 text-center font-sans text-sm text-contrast/70">Nenhuma seção. Use “Editar seções” para colocar alguma.</Text>
      )}

      {sections.map((id) => (
        <Fragment key={id}>{content[id]}</Fragment>
      ))}

      <HomeSectionsEditor visible={editing} sections={sections} onClose={() => setEditing(false)} />
    </View>
  );
}
