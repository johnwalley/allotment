import typescriptParser from "@typescript-eslint/parser";
import { defineConfig, globalIgnores } from "eslint/config";
import prettier from "eslint-config-prettier";
import reactHooks from "eslint-plugin-react-hooks";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import storybook from "eslint-plugin-storybook";

export default defineConfig([
  globalIgnores([
    "**/dist/",
    "**/build/",
    "**/.docusaurus/",
    "coverage/",
    "storybook-static/",
  ]),
  {
    files: ["**/*.{js,mjs,cjs,ts,tsx}"],
    languageOptions: { parser: typescriptParser },
    plugins: {
      "react-hooks": reactHooks,
      "simple-import-sort": simpleImportSort,
    },
    rules: {
      // The plugin's recommended config also turns on the React Compiler rules
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      "simple-import-sort/imports": "warn",
      "simple-import-sort/exports": "warn",
    },
  },
  {
    // Playwright fixtures take a `use` callback, which looks like React's `use`
    files: ["e2e/*.ts"],
    rules: { "react-hooks/rules-of-hooks": "off" },
  },
  prettier,
  storybook.configs["flat/recommended"],
  {
    // Storybook 7's framework packages don't export the story types
    files: ["**/*.stories.tsx"],
    rules: { "storybook/no-renderer-packages": "off" },
  },
]);
