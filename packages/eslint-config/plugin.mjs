import { requireIdInUpdateRule } from "./rules/require-id-in-typeorm-update.mjs";

export default {
  rules: {
    "require-id-in-typeorm-update": requireIdInUpdateRule,
  },
};
