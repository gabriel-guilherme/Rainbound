/*
 * Confere a arrumação do core (roda no `npm run lint`, e por isso no CI):
 *
 * 1. Cada pasta de src/ é um assunto. O que está fora de `server/` é puro:
 *    serve ao site, ao app e à API, então não importa nada de `server/`, do
 *    banco (@rainbound/db; os enums ficam em common/enums.ts) nem do Node.
 * 2. Um assunto só importa os assuntos listados em DEPENDS_ON (e `common`,
 *    que todos usam). A lista não pode ter ciclo: quem está embaixo nunca
 *    conhece quem está em cima.
 *
 * Assunto novo ou dependência nova: acrescentar aqui, sem criar ciclo.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, normalize, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = join(dirname(fileURLToPath(import.meta.url)), "..", "src");

/* De baixo para cima. */
const DEPENDS_ON = {
  common: [],
  /* Cores do tema Escuro (palette.json): o app lê direto; o CSS do site é conferido contra elas. */
  theme: [],
  chapters: [],
  tutorials: [],
  widgets: [],
  home: [],
  legal: [],
  streak: [],
  books: ["chapters"],
  series: ["books"],
  shelves: ["books"],
  account: ["books"],
  preferences: ["books", "tutorials", "widgets"],
  profile: ["books", "streak", "widgets"],
  notifications: ["profile"],
  reading: ["books", "chapters", "preferences", "streak"],
  offline: ["reading"],
  search: ["books", "series"],
  works: ["books", "profile", "series", "streak"],
  social: ["books", "notifications", "profile", "streak", "works"],
  auth: ["account", "legal", "profile", "works"],
  reports: ["auth", "books"],
  admin: ["auth", "books", "reports", "streak", "works"],
  library: ["books", "chapters", "preferences", "reading", "series", "shelves", "social", "works"],
  /* A camada de cima: dados de cada página e de cada widget. Ninguém importa daqui. */
  pages: [
    "account",
    "admin",
    "auth",
    "books",
    "chapters",
    "home",
    "legal",
    "library",
    "notifications",
    "offline",
    "preferences",
    "profile",
    "reading",
    "reports",
    "search",
    "series",
    "shelves",
    "social",
    "streak",
    "tutorials",
    "widgets",
    "works",
  ],
};

const SERVER_ONLY = [/^@rainbound\/db(\/|$)/, /^node:/, /^(fs|path|crypto|os|url|stream|http|https)$/, /^better-auth/, /^cloudinary/, /^aws4fetch/, /^@prisma\//];
const IMPORT = /(?:\bimport|\bexport)\s+(?:type\s+)?(?:[^"';]*?\sfrom\s+)?["']([^"']+)["']|\bimport\s*\(\s*["']([^"']+)["']\s*\)/g;

const errors = [];

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return name.endsWith(".ts") ? [path] : [];
  });
}

const toModule = (path) => relative(SRC, path).split(sep).join("/").replace(/\.ts$/, "");
const isServer = (module) => module.split("/").includes("server");
const feature = (module) => module.split("/")[0];

function resolve(fromModule, spec) {
  if (spec.startsWith("@rainbound/core/")) return spec.slice("@rainbound/core/".length).replace(/\.ts$/, "");
  if (!spec.startsWith(".")) return null;
  return normalize(join(dirname(fromModule), spec)).split(sep).join("/").replace(/\.ts$/, "");
}

/* 0. A lista não tem ciclo e só cita assuntos que existem. */
const features = new Set(readdirSync(SRC).filter((name) => statSync(join(SRC, name)).isDirectory()));
for (const name of features) {
  if (!(name in DEPENDS_ON)) errors.push(`src/${name}/: assunto sem entrada em DEPENDS_ON (scripts/check-modules.mjs).`);
}
const visiting = new Set();
const done = new Set();
function visit(name, path) {
  if (done.has(name)) return;
  if (visiting.has(name)) {
    errors.push(`DEPENDS_ON tem ciclo: ${[...path, name].join(" -> ")}`);
    return;
  }
  visiting.add(name);
  for (const dep of DEPENDS_ON[name] ?? []) visit(dep, [...path, name]);
  visiting.delete(name);
  done.add(name);
}
Object.keys(DEPENDS_ON).forEach((name) => visit(name, []));

for (const path of files(SRC)) {
  const module = toModule(path);
  const from = feature(module);
  const source = readFileSync(path, "utf8");

  for (const match of source.matchAll(IMPORT)) {
    const spec = match[1] ?? match[2];
    const target = resolve(module, spec);
    const where = `src/${module}.ts`;

    if (target === null) {
      /* 1a. Puro não importa banco, Node nem bibliotecas de servidor. */
      if (!isServer(module) && SERVER_ONLY.some((rule) => rule.test(spec))) {
        errors.push(`${where}: "${spec}" é de servidor; arquivo puro não importa isso (mova para ${from}/server/ ou use common/enums).`);
      }
      continue;
    }

    /* 1b. Puro não importa nada de server/. */
    if (!isServer(module) && isServer(target)) {
      errors.push(`${where}: importa ${target}, que é de servidor; arquivo puro não importa server/.`);
    }

    /* 2. Só os assuntos permitidos. */
    const to = feature(target);
    if (to !== from && to !== "common" && !(DEPENDS_ON[from] ?? []).includes(to)) {
      errors.push(`${where}: ${from} não pode importar ${to} (${target}). Permitidos: ${["common", ...(DEPENDS_ON[from] ?? [])].join(", ")}.`);
    }
  }
}

if (errors.length > 0) {
  console.error(`Arrumação do core: ${errors.length} problema(s).\n\n${errors.join("\n")}`);
  process.exit(1);
}

console.log(`Arrumação do core: ${features.size} assuntos, tudo certo.`);
