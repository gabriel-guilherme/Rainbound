import { View } from "react-native";

/* Altura da cápsula em relação à largura: curta, quase uma gota redonda. */
export const DROP_ASPECT = 1.4;

/*
 * A gota no vidro, estilizada: uma cápsula curta de vidro translúcido, com
 * a borda esfumaçada e um ponto de luz fosca no alto. Leve de propósito
 * (são dezenas animando ao mesmo tempo): só duas sombras, um halo em volta
 * e um brilho por dentro (sombra desfocada pesa para desenhar); o ponto de
 * luz ganha a borda suave com uma camada maior e mais fraca por baixo, sem
 * desfoque.
 */
export default function GlassDrop({
  width,
  aspect = DROP_ASPECT,
}: {
  width: number;
  /* Altura em relação à largura (os pingos que batem são mais redondos). */
  aspect?: number;
}) {
  const height = Math.round(width * aspect);
  const light = Math.max(width * 0.22, 1.4);
  const halo = light * 2;

  return (
    <View
      pointerEvents="none"
      style={{
        width,
        height,
        borderRadius: width / 2,
        backgroundColor: "rgba(214, 232, 244, 0.22)",
        boxShadow: "0 1px 4px 1px rgba(200, 220, 235, 0.3), inset 0 -2px 3px rgba(255, 255, 255, 0.4)",
      }}
    >
      {/* Ponto de luz no alto, à esquerda: a borda suave por baixo e o miolo fosco por cima. */}
      <View
        style={{
          position: "absolute",
          left: width * 0.26 - (halo - light) / 2,
          top: height * 0.2 - (halo - light) / 2,
          width: halo,
          height: halo * 1.2,
          borderRadius: halo,
          backgroundColor: "rgba(255, 255, 255, 0.18)",
        }}
      />
      <View
        style={{
          position: "absolute",
          left: width * 0.26,
          top: height * 0.2,
          width: light,
          height: light * 1.3,
          borderRadius: light,
          backgroundColor: "rgba(255, 255, 255, 0.6)",
        }}
      />
    </View>
  );
}
