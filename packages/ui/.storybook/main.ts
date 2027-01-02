import tailwindcss from "@tailwindcss/vite"
import { mergeConfig } from "vite"

import type { StorybookConfig } from "@storybook/react-vite"

const config: StorybookConfig = {
  // Stories live under src/ so the Tailwind @source glob sees their classes.
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-a11y"],
  framework: {
    name: "@storybook/react-vite",
    options: {},
  },
  async viteFinal(viteConfig) {
    return mergeConfig(viteConfig, {
      plugins: [tailwindcss()],
    })
  },
}

export default config
