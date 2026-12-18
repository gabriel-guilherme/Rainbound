import {
  BigShoulders_700Bold,
  BigShoulders_800ExtraBold,
} from "@expo-google-fonts/big-shoulders";
import { EBGaramond_400Regular, EBGaramond_400Regular_Italic } from "@expo-google-fonts/eb-garamond";
import {
  InstrumentSans_400Regular,
  InstrumentSans_500Medium,
  InstrumentSans_600SemiBold,
  InstrumentSans_700Bold,
} from "@expo-google-fonts/instrument-sans";

/*
 * As fontes do site (next/font no apps/web/app/layout.tsx): Big Shoulders
 * nos títulos (title-shelf), Instrument Sans no resto e EB Garamond no
 * texto corrido. No React Native cada peso é uma família própria (o
 * fontWeight não escolhe o arquivo), daí uma classe por peso no Tailwind.
 */
export const appFonts = {
  BigShoulders_700Bold,
  BigShoulders_800ExtraBold,
  InstrumentSans_400Regular,
  InstrumentSans_500Medium,
  InstrumentSans_600SemiBold,
  InstrumentSans_700Bold,
  EBGaramond_400Regular,
  EBGaramond_400Regular_Italic,
};
