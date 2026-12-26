import js from "@eslint/js";
import hooks from "eslint-plugin-react-hooks";
import globals from "globals";

export default [
  { ignores: ["dist", "analysis", "node_modules", ".cache", ".vercel", "render"] },
  js.configs.recommended,
  {
    files: ["**/*.{js,jsx,mjs}"],
    languageOptions: { ecmaVersion: "latest", sourceType: "module", globals: { ...globals.browser, ...globals.node }, parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { "react-hooks": hooks },
    rules: { "react-hooks/rules-of-hooks": "error", "no-unused-vars": ["error", { ignoreRestSiblings: true, varsIgnorePattern: "^_", caughtErrors: "none" }] },
  },
  { files: ["scripts/**"], rules: { "no-unused-vars": "off" } },
];
