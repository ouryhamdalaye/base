import { config as baseConfig } from '@base/eslint-config/prettier-base'

/** @type {import("prettier").Config} */
export default {
  ...baseConfig,
  plugins: ['prettier-plugin-tailwindcss'],
  tailwindFunctions: ['cva']
}
