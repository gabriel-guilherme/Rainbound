import { Minus, Plus } from "lucide-react-native";
import { Pressable, ScrollView, Switch, Text, View } from "react-native";

import type { FileFormat } from "@rainbound/core/common/enums";
import {
  EPUB_PAGE_GROUPS,
  EPUB_TEXT_GROUPS,
  isPageGroupDisabled,
  PAGE_GROUPS,
  READER_THEMES,
  STRIP_GROUPS,
} from "@rainbound/core/preferences/readerOptions";

import BottomSheet from "@/components/common/BottomSheet";
import type { ReaderSettings } from "@/lib/reader/useReaderSettings";
import palette from "@/theme/palette";

type Option = { value: string; label: string };

/*
 * Configurações do leitor, com os mesmos grupos e rótulos do site (core/
 * preferences/readerOptions.ts): tema, zoom ou tamanho do texto, texto e
 * páginas do EPUB, layout das páginas do PDF e do CBZ, rolagem e rodapé.
 * Valem na conta (o site também passa a usar); o zoom do PDF e do CBZ fica
 * no aparelho.
 */
export default function SettingsSheet({
  visible,
  onClose,
  settings,
  format,
  hasPageLayout,
  scrolling,
}: {
  visible: boolean;
  onClose: () => void;
  settings: ReaderSettings;
  format: FileFormat;
  hasPageLayout: boolean;
  scrolling: boolean;
}) {
  const { limits, zoom } = settings;
  const canZoom = limits.max > limits.min;
  const stripGroups = format === "EPUB" ? STRIP_GROUPS.filter((group) => group.key === "autoScrollSpeed") : STRIP_GROUPS;

  return (
    <BottomSheet visible={visible} onClose={onClose} label="Configurações do leitor">
      <ScrollView style={{ maxHeight: 520 }}>
        <View className="gap-5 pb-2">
          <Choices label="Tema" options={READER_THEMES} value={settings.theme} onChange={(value) => settings.setTheme(value as typeof settings.theme)} />

          {canZoom && (
            <View className="gap-2">
              <GroupLabel>{limits.label}</GroupLabel>
              <View className="flex-row items-center gap-3">
                <StepButton label={`Diminuir ${limits.label.toLowerCase()}`} disabled={zoom <= limits.min} onPress={() => settings.setZoom(zoom - limits.step)}>
                  <Minus size={18} color={palette.contrast} />
                </StepButton>
                <Pressable accessibilityRole="button" accessibilityLabel={`Voltar a 100%`} onPress={() => settings.setZoom(1)} className="min-w-20 items-center">
                  <Text className="font-display text-2xl text-contrast">{Math.round(zoom * 100)}%</Text>
                </Pressable>
                <StepButton label={`Aumentar ${limits.label.toLowerCase()}`} disabled={zoom >= limits.max} onPress={() => settings.setZoom(zoom + limits.step)}>
                  <Plus size={18} color={palette.contrast} />
                </StepButton>
              </View>
            </View>
          )}

          {format === "EPUB" &&
            [...EPUB_TEXT_GROUPS, ...EPUB_PAGE_GROUPS].map((group) => (
              <Choices key={group.key} label={group.label} options={group.options} value={settings.epub[group.key]} onChange={(value) => settings.setEpub({ [group.key]: value })} />
            ))}

          {hasPageLayout &&
            PAGE_GROUPS.map((group) => (
              <Choices
                key={group.key}
                label={group.label}
                options={group.options}
                value={settings.pages[group.key]}
                disabled={isPageGroupDisabled(group.key, settings.pages)}
                onChange={(value) => settings.setPages({ [group.key]: value })}
              />
            ))}

          {scrolling &&
            stripGroups.map((group) => (
              <Choices key={group.key} label={group.label} options={group.options} value={settings.strip[group.key]} onChange={(value) => settings.setStrip({ [group.key]: value })} />
            ))}

          <View className="gap-1">
            <GroupLabel>Rodapé</GroupLabel>
            <Toggle label="Relógio" value={settings.showClock} onChange={(showClock) => settings.setFooter({ showClock })} />
            <Toggle label="Cronômetro e timer" value={settings.showSession} onChange={(showSession) => settings.setFooter({ showSession })} />
            <Toggle label="Sequência" value={settings.showStreak} onChange={(showStreak) => settings.setFooter({ showStreak })} />
          </View>
        </View>
      </ScrollView>
    </BottomSheet>
  );
}

function GroupLabel({ children }: { children: string }) {
  return <Text className="font-sans text-xs uppercase tracking-[2px] text-contrast/50">{children}</Text>;
}

function Choices({ label, options, value, onChange, disabled = false }: { label: string; options: readonly Option[]; value: string; onChange: (value: string) => void; disabled?: boolean }) {
  return (
    <View className="gap-2" style={{ opacity: disabled ? 0.4 : 1 }}>
      <GroupLabel>{label}</GroupLabel>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} className="flex-row flex-wrap gap-2">
        {options.map((option) => {
          const selected = option.value === value;

          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ selected, disabled }}
              disabled={disabled}
              onPress={() => onChange(option.value)}
              className={`h-10 justify-center px-3 ${selected ? "bg-contrast" : "border border-contrast/25 active:bg-contrast/10"}`}
            >
              <Text className={`font-sans-medium text-sm ${selected ? "text-primary" : "text-contrast"}`}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function StepButton({ label, disabled, onPress, children }: { label: string; disabled: boolean; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} className="h-11 w-11 items-center justify-center border border-contrast/25 active:bg-contrast/10" style={{ opacity: disabled ? 0.4 : 1 }}>
      {children}
    </Pressable>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return (
    <View className="h-12 flex-row items-center justify-between">
      <Text className="font-sans text-base text-contrast">{label}</Text>
      <Switch accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ true: palette.interaction, false: `${palette.contrast}33` }} thumbColor={palette.contrast} />
    </View>
  );
}
