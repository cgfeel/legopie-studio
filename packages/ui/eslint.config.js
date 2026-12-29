import { config } from "@legopie/eslint-config/react-internal"

export default [
  ...config,
  {
    // Keep generated shadcn components exactly as the CLI writes them.
    ignores: ["src/components/**", "storybook-static/**"],
  },
  {
    files: ["src/web/**/*.{ts,tsx}"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "conventions/sort-object-properties": "error",
      "conventions/sort-type-members": "error",
    },
  },
]
