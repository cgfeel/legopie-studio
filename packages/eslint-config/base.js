import js from "@eslint/js"
import eslintConfigPrettier from "eslint-config-prettier"
import perfectionist from "eslint-plugin-perfectionist"
import unusedImports from "eslint-plugin-unused-imports"
import globals from "globals"
import tseslint from "typescript-eslint"

import conventions from "./plugins/conventions.js"

export const config = [
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
  },
  {
    files: ["**/*.{ts,tsx,mts,cts}"],
    plugins: { conventions, perfectionist, "unused-imports": unusedImports },
    rules: {
      "@typescript-eslint/consistent-type-imports": [
        "error",
        {
          prefer: "type-imports",
          fixStyle: "separate-type-imports",
        },
      ],
      "@typescript-eslint/no-shadow": "error",
      "@typescript-eslint/no-unused-vars": "off",
      "conventions/max-ternary-depth": "error",
      "conventions/no-inline-param-default": "error",
      "conventions/no-inline-value-exports": "error",
      "conventions/order-module-statements": "error",
      "conventions/sort-export-specifiers": "error",
      "conventions/split-type-imports": "error",

      // 要求 "use client" 或 "use server" 后留一个空行
      "padding-line-between-statements": [
        "error",
        { blankLine: "always", prev: "directive", next: "*" },
      ],
      "perfectionist/sort-imports": [
        "error",
        {
          type: "natural",
          order: "asc",
          newlinesBetween: 1,
          sortSideEffects: true,
          internalPattern: ["^@/", "^@legopie/"],
          groups: [
            // Node 内置模块与第三方包，同一组，与下一组不空行
            ["value-builtin", "value-external"],
            { newlinesBetween: 0 },
            // @/、@legopie/ 开头的值导入，与下一组不空行
            "value-internal",
            { newlinesBetween: 0 },
            // ../、./xxx、./index 等相对导入，同一组，与下一组空 1 行
            ["value-parent", "value-sibling", "value-index"],
            { newlinesBetween: 1 },
            // TypeScript 的 import x = require(...)，与下一组空 1 行
            "ts-equals-import",
            { newlinesBetween: 1 },
            // 所有 import type 放在值导入之后，与下一组空 1 行
            "type-import",
            { newlinesBetween: 1 },
            // 纯副作用导入（如 CSS）放在 type 之后，组内按路径排序
            ["side-effect-style", "side-effect"],
            { newlinesBetween: 1 },
            "unknown",
          ],
        },
      ],

      // import { ... } 中花括号内的 named specifiers
      "perfectionist/sort-named-imports": [
        "error",
        {
          // 按字母顺序排序。未显式设置的 order 默认是升序。
          // 默认 ignoreAlias: false，因此按 local 名（别名）排序，而不是按 imported 原名排序。
          type: "alphabetical",
          // 先排普通值 specifier，再排带 type 修饰的 specifier。
          groups: ["value-import", "type-import"],
        },
      ],
      "unused-imports/no-unused-imports": "error",
      "unused-imports/no-unused-vars": [
        "error",
        {
          vars: "all",
          varsIgnorePattern: "^_",
          args: "after-used",
          argsIgnorePattern: "^_",
          ignoreRestSiblings: true,
        },
      ],
    },
  },
  {
    files: ["**/*.{js,jsx,mjs,cjs}"],
    rules: {
      "no-shadow": "error",
    },
  },
  {
    rules: {
      "no-param-reassign": ["error", { props: true }],
    },
  },
  {
    ignores: ["dist/**", ".next/**", "coverage/**", "node_modules/**"],
  },
  eslintConfigPrettier,
]
