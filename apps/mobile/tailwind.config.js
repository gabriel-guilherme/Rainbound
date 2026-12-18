const palette = require("./theme/palette");

/*
 * Tailwind 3 do NativeWind (só no app; o site usa o 4). Cores e fontes do
 * site: as cores em theme/palette.js, as fontes carregadas em theme/fonts.ts.
 */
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
