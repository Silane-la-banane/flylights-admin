import security from "eslint-plugin-security";

const browserGlobals = {
  window: "readonly", document: "readonly", sessionStorage: "readonly",
  localStorage: "readonly", fetch: "readonly", Event: "readonly",
  HTMLDialogElement: "readonly", navigator: "readonly", console: "readonly"
};
const nodeGlobals = {
  process: "readonly",
  __dirname: "readonly",
  URL: "readonly",
  setTimeout: "readonly",
  clearTimeout: "readonly"
};

export default [
  { ignores: ["dist/**", "coverage/**", "node_modules/**", "docs/**"] },
  {
    files: ["**/*.js", "**/*.mjs"],
    languageOptions: { ecmaVersion: "latest", sourceType: "module", globals: { ...browserGlobals, ...nodeGlobals } },
    plugins: { security },
    rules: {
      "no-undef": "error",
      "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      ...security.configs.recommended.rules
    }
  }
];
