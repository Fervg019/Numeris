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
    // Generated build output and copied site assets are not source code.
    ".open-next/**",
    ".wrangler/**",
    "freebuff-sites-build/**",
    "freebuff-static/**",
    "freebuff.open-next.config.ts",
    "public/**",
    "data/**",
    "cache/**",
  ]),
]);

export default eslintConfig;
