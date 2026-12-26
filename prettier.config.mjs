import * as tailwindcss from "prettier-plugin-tailwindcss"
import tailwindVariants from "prettier-plugin-tailwind-variants"

/** @type {import("prettier").Config} */
export default {
  endOfLine: "lf",
  semi: false,
  singleQuote: false,
  tabWidth: 2,
  trailingComma: "es5",
  printWidth: 80,
  tailwindStylesheet: "./packages/ui/src/styles/globals.css",
  plugins: [tailwindVariants(tailwindcss)],
  tailwindFunctions: ["cn", "cva", "tv"],
  tvFunctions: ["tv"],
}
