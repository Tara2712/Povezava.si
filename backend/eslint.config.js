import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import { defineConfig, globalIgnores } from "eslint/config";

const sporociloServiceRole =
  "service_role obide RLS. Uporabljaj ga samo v src/storitve/register.ts (glej docs/varnost.md).";

export default defineConfig([
  globalIgnores(["dist", "coverage"]),
  {
    files: ["**/*.ts"],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    languageOptions: {
      globals: globals.node,
    },
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
  {
    files: ["src/**/*.ts"],
    ignores: ["src/konfiguracija.ts", "src/storitve/register.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        { selector: "MemberExpression[property.name='SUPABASE_SERVICE_ROLE_KEY']", message: sporociloServiceRole },
        { selector: "Literal[value='SUPABASE_SERVICE_ROLE_KEY']", message: sporociloServiceRole },
      ],
    },
  },
]);