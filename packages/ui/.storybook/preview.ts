import { createElement } from "react"
import { TooltipProvider } from "../src/components/tooltip"

import type { Preview } from "@storybook/react-vite"

import "../src/styles/globals.css"

// The app renders with the dark class in its root layout; keep stories in the
// same theme so tokens and component states match production.
if (typeof document !== "undefined") {
  document.documentElement.classList.add("dark")
}

const preview: Preview = {
  parameters: {
    layout: "centered",
  },
  decorators: [
    (Story) => createElement(TooltipProvider, null, createElement(Story)),
  ],
}

export default preview
