const { defineConfig, globalIgnores } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

/*
 * Fronteira com a API, como no site: o app não fala com o banco nem com os
 * serviços; do core, só as regras puras. Tipos podem vir do core (`import
 * type`) até as respostas ganharem contratos em packages/contracts.
 */
const SERVER_CODE = [
  "@rainbound/core/*/server",
  "@rainbound/core/*/*Commands",
  "@rainbound/core/*/commands",
  "@rainbound/core/services/*",
  "@rainbound/core/views/*",
  "@rainbound/core/widgets/*",
  "@rainbound/core/auth/server",
  "@rainbound/core/books/libraryServer",
  "@rainbound/core/books/upload",
  "@rainbound/core/books/utils",
  "@rainbound/core/works/lists",
  "@rainbound/core/works/link",
  "@rainbound/core/works/stats",
  "@rainbound/core/runtime",
];

module.exports = defineConfig([
  expoConfig,
  globalIgnores(["node_modules/**", ".expo/**", "dist/**", "expo-env.d.ts", "nativewind-env.d.ts"]),
  {
    files: ["**/*.ts", "**/*.tsx"],
    rules: {
      // Desligada como no site: sincronizar estado externo (relógio, valor salvo) num efeito é o caso comum aqui.
      "react-hooks/set-state-in-effect": "off",
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "@rainbound/db", message: "O app não acessa o banco: use a API (lib/api.ts)." },
            { name: "@rainbound/db/client", message: "O app não usa o Prisma: os tipos vêm do core ou dos contratos." },
          ],
          patterns: [
            {
              group: SERVER_CODE,
              message: "Código de servidor do core: use a API (lib/api.ts) e importe só o tipo.",
              allowTypeImports: true,
            },
          ],
        },
      ],
    },
  },
]);
