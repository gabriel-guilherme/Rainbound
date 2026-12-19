import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { GOAL_PRESETS_MIN } from "@rainbound/core/streak/rules";

import { confirmFeedback } from "@/lib/haptics";
import { useSaveGoal } from "@/lib/home/queries";

/* Meta diária de leitura: as mesmas opções do site (GoalPicker). */
export default function GoalPanel({ goalMinutes, onDone }: { goalMinutes: number; onDone: () => void }) {
  const saveGoal = useSaveGoal();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const choose = async (minutes: number) => {
    setSaving(true);
    setError(null);

    try {
      await saveGoal(minutes);
      confirmFeedback();
      onDone();
    } catch {
      setError("Não deu para salvar a meta. Tente de novo.");
    } finally {
      setSaving(false);
    }
  };

  return (
      <View className="gap-4">
        <Text className="font-display text-[26px] uppercase text-contrast">Meta diária</Text>
        <Text className="font-sans text-sm text-contrast/70">Quantos minutos por dia garantem a sequência.</Text>
        <View className="flex-row flex-wrap gap-2">
          {GOAL_PRESETS_MIN.map((minutes) => {
            const selected = minutes === goalMinutes;

            return (
              <Pressable
                key={minutes}
                accessibilityRole="button"
                accessibilityState={{ selected, disabled: saving }}
                disabled={saving}
                onPress={() => void choose(minutes)}
                className={`h-12 min-w-[60px] flex-1 items-center justify-center border ${selected ? "border-danger bg-danger/15" : "border-contrast/30"}`}
              >
                <Text className="font-sans-medium text-sm text-contrast">{minutes} min</Text>
              </Pressable>
            );
          })}
        </View>
        {error && <Text className="font-sans text-sm text-danger">{error}</Text>}
      </View>
  );
}
