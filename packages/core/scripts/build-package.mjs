/*
 * Monta em dist/ o pacote que o app vai instalar quando sair para um
 * repositório próprio: só a parte pura do core (sem as pastas server/ e sem o
 * banco), compilada para JavaScript com os tipos, e o palette.json.
 *
 * Não publica nada: `npm pack --dry-run ./dist` mostra o que iria no pacote.
 * No monorepo, site, app e API seguem lendo o código-fonte (exports do
 * package.json do core); o dist/ não é versionado.
 *
 * Os imports saem sem extensão (como no código-fonte): servem a quem usa
 * bundler (Metro, no app), não ao Node puro.
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const source = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

/* Únicas dependências que a parte pura pode ter (as versões vêm do package.json do core). */
const PACKAGE_DEPENDENCIES = ["zod", "fflate", "dompurify", "@likecoin/epub-ts"];
const JSON_FILES = ["theme/palette.json"];

rmSync(dist, { recursive: true, force: true });

const tsc = createRequire(import.meta.url).resolve("typescript/bin/tsc");

execFileSync(
  process.execPath,
  [tsc, "-p", "tsconfig.client.json", "--noEmit", "false", "--allowImportingTsExtensions", "false", "--declaration", "--rootDir", "src", "--outDir", "dist"],
  { cwd: root, stdio: "inherit" },
);

for (const file of JSON_FILES) {
  mkdirSync(dirname(join(dist, file)), { recursive: true });
  copyFileSync(join(root, "src", file), join(dist, file));
}

/* Conferências: nada de servidor, banco ou dependência fora da lista no que vai para o pacote. */
const problems = [];
const external = new Set();

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const rel = relative(dist, path).replaceAll("\\", "/");

    if (statSync(path).isDirectory()) {
      if (name === "server") problems.push(`pasta de servidor no pacote: ${rel}`);
      walk(path);
      continue;
    }

    if (!/\.(js|d\.ts)$/.test(name)) continue;

    for (const [, spec] of readFileSync(path, "utf8").matchAll(/(?:from|import)\s*\(?\s*"([^"]+)"/g)) {
      if (spec.startsWith(".")) continue;
      if (spec.startsWith("node:") || spec.startsWith("@rainbound/")) problems.push(`${rel} importa ${spec}`);
      else external.add(spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0]);
    }
  }
}

walk(dist);

for (const name of external) {
  if (!PACKAGE_DEPENDENCIES.includes(name)) problems.push(`dependência fora da lista: ${name}`);
}

if (problems.length > 0) {
  console.error(`\nO pacote do core não pode levar isto:\n${problems.map((problem) => `  - ${problem}`).join("\n")}`);
  process.exit(1);
}

const dependencies = Object.fromEntries(PACKAGE_DEPENDENCIES.map((name) => [name, source.dependencies[name]]));

writeFileSync(
  join(dist, "package.json"),
  `${JSON.stringify(
    {
      name: source.name,
      version: source.version,
      description: "Regras puras e contratos da API do Rainbound (sem servidor), para o app.",
      type: "module",
      sideEffects: false,
      exports: {
        ...Object.fromEntries(JSON_FILES.map((file) => [`./${file}`, `./${file}`])),
        "./*": { types: "./*.d.ts", default: "./*.js" },
      },
      dependencies,
    },
    null,
    2,
  )}\n`,
);

if (!existsSync(join(dist, "common", "contracts.js"))) {
  console.error("O build não gerou common/contracts.js.");
  process.exit(1);
}

console.log(`Pacote montado em ${relative(process.cwd(), dist) || "dist"} (dependências: ${Object.keys(dependencies).join(", ")}).`);
