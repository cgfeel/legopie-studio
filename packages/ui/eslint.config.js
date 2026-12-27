import { config } from "@legopie/eslint-config/react-internal"

export default [
  ...config,
  {
    // Keep generated shadcn components exactly as the CLI writes them.
    ignores: ["src/components/**", "storybook-static/**"],
  },
]
