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
    // Código de terceiros já compilado (worker do libarchive.js).
    "public/vendor/**",
  ]),
  {
    rules: {
      // Desabilita a regra de setState em useEffect para componentes que precisam sincronizar estado externo
      "react-hooks/set-state-in-effect": "off",
    },
  },
]);

export default eslintConfig;
