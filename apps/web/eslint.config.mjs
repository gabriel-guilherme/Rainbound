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
       * core, só o que fica fora das pastas server/ (as regras puras de cada
       * assunto). Tipos podem vir de qualquer lugar (`import type`), para
       * tipar as respostas que ainda não têm contrato.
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
              group: ["@rainbound/core/**/server/**"],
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
