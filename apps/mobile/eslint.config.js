const { defineConfig, globalIgnores } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

/*
 * Fronteira com a API: o app só usa a parte cliente do core (o que fica fora
 * das pastas server/: regras puras e common/enums) e os contratos, o que ele
 * levará ao sair do monorepo. Nada de servidor nem do banco, nem só o tipo.
 */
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
          patterns: [
            {
              group: ["@rainbound/core/**/server/**"],
              message: "Código de servidor do core: use a API (lib/api.ts); os tipos das respostas ficam em @rainbound/contracts.",
            },
            {
              group: ["@rainbound/db", "@rainbound/db/*"],
              message: "O app não acessa o banco: use a API (lib/api.ts); os enums ficam em @rainbound/core/common/enums.",
            },
          ],
        },
      ],
    },
  },
]);
