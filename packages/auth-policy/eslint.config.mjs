/** @type {import("eslint").Linter.Config[]} */
export default [
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "script",
      globals: { require: "readonly", module: "readonly", exports: "readonly", __dirname: "readonly", __filename: "readonly" }
    }
  }
];
