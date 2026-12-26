import { config } from "@legopie/eslint-config/react-internal"

export default [
  ...config,
  {
    ignores: ["storybook-static/**"],
  },
]
