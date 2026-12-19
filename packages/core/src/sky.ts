/*
 * Cor do céu da janela de chuva por hora do dia (0 a 24, com fração): a
 * mesma no site (components/rain-window/Sky.tsx) e no app. Roxo de
 * madrugada, azul de dia, pôr do sol às 17 h e noite a partir das 20 h.
 */

export type RGB = [number, number, number];

const skyColors: { hour: number; color: RGB }[] = [
  { hour: 4, color: [49, 46, 129] }, // roxo
  { hour: 7, color: [125, 211, 252] }, // azul claro
  { hour: 12, color: [56, 189, 248] }, // azul
  { hour: 17, color: [251, 146, 60] }, // pôr do sol
  { hour: 18, color: [49, 46, 129] }, // roxo
  { hour: 20, color: [15, 23, 42] }, // noite
];

function interpolate(color1: RGB, color2: RGB, factor: number): RGB {
  return [
    Math.round(color1[0] + (color2[0] - color1[0]) * factor),
    Math.round(color1[1] + (color2[1] - color1[1]) * factor),
    Math.round(color1[2] + (color2[2] - color1[2]) * factor),
  ];
}

export function getSkyColor(hour: number): RGB {
  if (hour < 4 || hour >= 20) {
    return skyColors[skyColors.length - 1].color;
  }

  for (let i = 0; i < skyColors.length - 1; i++) {
    const current = skyColors[i];
    const next = skyColors[i + 1];

    if (hour >= current.hour && hour <= next.hour) {
      const factor = (hour - current.hour) / (next.hour - current.hour);

      return interpolate(current.color, next.color, factor);
    }
  }

  return skyColors[skyColors.length - 1].color;
}

