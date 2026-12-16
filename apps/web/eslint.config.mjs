import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Código de terceiros já compilado (.wasm do UnRAR).
    "public/vendor/**",
  ]),
  {
    rules: {
      // Desabilita a regra de setState em useEffect para componentes que precisam sincronizar estado externo
      "react-hooks/set-state-in-effect": "off",
      /*
       * Fronteira com a API: o site não fala com o banco nem com os serviços
       * (R2, Cloudinary, e-mail). Dados vêm da API (lib/api/server.ts); do
       * core, só as regras puras (rules, labels, params...). Tipos podem
       * vir de qualquer lugar (`import type`), para tipar as respostas.
       */
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "@rainbound/db", message: "O site não acessa o banco: use a API (lib/api/server.ts).", allowTypeImports: true },
            { name: "@rainbound/db/client", message: "Só tipos do Prisma no site (import type).", allowTypeImports: true },
          ],
          patterns: [
            {
              group: [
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
              ],
              message: "Código de servidor do core: use a API (lib/api/server.ts) e importe só o tipo.",
              allowTypeImports: true,
            },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
