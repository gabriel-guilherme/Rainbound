/* As cores do tema Escuro do site, da fonte única no core. */
const palette = require("@rainbound/core/theme/palette.json");

/* Tailwind 3 do NativeWind (só no app; o site usa o 4), com as cores e as fontes do site. */
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: palette,
      fontFamily: {
        display: ["BigShoulders_800ExtraBold"],
        "display-bold": ["BigShoulders_700Bold"],
        sans: ["InstrumentSans_400Regular"],
        "sans-medium": ["InstrumentSans_500Medium"],
        "sans-semibold": ["InstrumentSans_600SemiBold"],
        "sans-bold": ["InstrumentSans_700Bold"],
        reading: ["EBGaramond_400Regular"],
        "reading-italic": ["EBGaramond_400Regular_Italic"],
      },
    },
  },
  plugins: [],
};
