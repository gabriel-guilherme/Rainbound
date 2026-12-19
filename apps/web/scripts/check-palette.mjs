/*
 * As cores do tema Escuro têm uma fonte só: packages/core/src/theme/palette.json
 * (o app lê direto). O site precisa delas no CSS (o Tailwind 4 lê do @theme,
 * e os temas Meia-noite e Claro trocam as variáveis), então este script
 * confere, no `npm run lint`, que o @theme de app/styles/theme.css tem cada
 * cor da paleta com o mesmo valor. Mudou uma cor: mude nos dois.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const palette = require("@rainbound/core/theme/palette.json");
const cssPath = join(dirname(fileURLToPath(import.meta.url)), "..", "app", "styles", "theme.css");
const css = readFileSync(cssPath, "utf8");

/* O primeiro bloco `@theme {` (o tema padrão, Escuro). */
const start = css.indexOf("@theme {");
const block = css.slice(start, css.indexOf("\n}", start));
const variables = Object.fromEntries([...block.matchAll(/--color-([a-z-]+):\s*([^;]+);/g)].map((match) => [match[1], match[2].trim()]));

/* "#080c0d", "rgb(8 12 13 / 0.8)" ou "rgba(8, 12, 13, 0.8)" -> "8,12,13,0.8". */
function normalize(value) {
  const hex = /^#([0-9a-f]{6})$/i.exec(value);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1].join(",");
  }
  const rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/i.exec(value);
  if (rgb) return [rgb[1], rgb[2], rgb[3], rgb[4] ?? "1"].map(Number).join(",");
  return value;
}

const errors = Object.entries(palette).flatMap(([name, value]) => {
  if (!(name in variables)) return [`--color-${name} falta no @theme de app/styles/theme.css (a paleta tem ${value}).`];
  if (normalize(variables[name]) !== normalize(value)) {
    return [`--color-${name}: o CSS tem ${variables[name]}, a paleta (packages/core/src/theme/palette.json) tem ${value}.`];
  }
  return [];
});

if (errors.length > 0) {
  console.error(`Cores do site fora da paleta: ${errors.length}.\n\n${errors.join("\n")}`);
  process.exit(1);
}

console.log(`Cores do site: ${Object.keys(palette).length} conferidas com a paleta do core.`);
