"use client";

import { memo, useMemo } from "react";

/*
 * A cidade atrás do vidro: duas fileiras de prédios, a do
 * fundo mais apagada, com janelas acesas conforme a hora. Só redesenha com o
 * tamanho e a hora.
 */

type Building = { x: number; width: number; height: number; lights: { x: number; y: number }[] };

/* Sorteio fixo (a cidade não muda a cada render). */
function seeded(index: number, salt: number) {
  const value = Math.sin(index * 91.17 + salt * 47.53) * 24634.6345;

  return value - Math.floor(value);
}

/* Uma fileira de prédios de largura `width`, com alturas entre `min` e `max` e janelas acesas sorteadas. */
function buildRow(width: number, min: number, max: number, salt: number, lightChance: number): Building[] {
  const buildings: Building[] = [];
  let x = -10;
  let index = 0;

  while (x < width) {
    const buildingWidth = 26 + seeded(index, salt) * 46;
    const height = min + seeded(index, salt + 1) * (max - min);
    const lights: Building["lights"] = [];

    for (let row = 0; row * 14 + 12 < height - 8; row++) {
      for (let column = 0; column * 10 + 12 < buildingWidth - 4; column++) {
        if (seeded(index * 97 + row * 13 + column, salt + 2) < lightChance) {
          lights.push({ x: 6 + column * 10, y: 10 + row * 14 });
        }
      }
    }

    buildings.push({ x, width: buildingWidth, height, lights });
    x += buildingWidth + 2 + seeded(index, salt + 3) * 6;
    index++;
  }

  return buildings;
}

/* Janelas acesas: quase nenhuma de dia, muitas à noite. */
function lightChanceFor(hour: number) {
  if (hour >= 7 && hour < 17) return 0.04;
  if (hour >= 17 && hour < 19) return 0.18;

  return 0.32;
}

function Skyline({ width, height, hour }: { width: number; height: number; hour: number }) {
  const chance = lightChanceFor(Math.floor(hour));

  const rows = useMemo(
    () => ({
      far: buildRow(width, height * 0.22, height * 0.46, 11, chance * 0.6),
      near: buildRow(width, height * 0.12, height * 0.32, 23, chance),
    }),
    [width, height, chance],
  );

  if (!width || !height) return null;

  return (
    <svg className="pointer-events-none absolute inset-0" width={width} height={height} aria-hidden="true">
      <g opacity={0.55}>
        {rows.far.map((building, index) => (
          <g key={index} transform={`translate(${building.x} ${height - building.height})`}>
            <rect width={building.width} height={building.height} fill="rgb(38, 46, 74)" />
            {building.lights.map((light, lightIndex) => (
              <rect key={lightIndex} x={light.x} y={light.y} width={4} height={6} fill="rgb(240, 200, 130)" opacity={0.7} />
            ))}
          </g>
        ))}
      </g>
      {rows.near.map((building, index) => (
        <g key={index} transform={`translate(${building.x} ${height - building.height})`}>
          <rect width={building.width} height={building.height} fill="rgb(20, 24, 40)" />
          {building.lights.map((light, lightIndex) => (
            <rect key={lightIndex} x={light.x} y={light.y} width={4} height={6} fill="rgb(245, 205, 135)" opacity={0.85} />
          ))}
        </g>
      ))}
    </svg>
  );
}

export default memo(Skyline);
