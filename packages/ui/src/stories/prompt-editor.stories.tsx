import type { Meta, StoryObj } from "@storybook/react-vite"
import { waitFor } from "storybook/test"

import { PromptEditor } from "../web/prompt-editor"

const meta = {
  title: "Web/PromptEditor",
  component: PromptEditor,
  tags: ["autodocs"],
  args: {
    imageModel: "Qwen-Image 3.0",
    videoModel: "Wan 3.0 Video Prime",
  },
} satisfies Meta<typeof PromptEditor>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Docked: Story = {
  tags: ["!autodocs"],
  parameters: {
    layout: "fullscreen",
  },
  render: (args) => (
    <div className="min-h-[180vh]">
      <div className="mx-auto w-full max-w-5xl px-6 pt-16">
        <PromptEditor {...args} />
      </div>
    </div>
  ),
  async play({ canvasElement }) {
    const view = canvasElement.ownerDocument.defaultView
    view?.scrollTo(0, canvasElement.ownerDocument.documentElement.scrollHeight)
    await waitFor(() => {
      if (
        !canvasElement.ownerDocument.querySelector(
          "[data-slot=prompt-editor-dock]"
        )
      ) {
        throw new Error("Docked prompt composer did not appear")
      }
    })
  },
}

export const Expanded: Story = {
  tags: ["!autodocs"],
  parameters: {
    layout: "fullscreen",
  },
  render: (args) => (
    <div className="min-h-[180vh]">
      <div className="mx-auto w-full max-w-5xl px-6 pt-16">
        <PromptEditor {...args} />
      </div>
    </div>
  ),
  async play({ canvasElement }) {
    const doc = canvasElement.ownerDocument
    const view = doc.defaultView
    view?.scrollTo(0, doc.documentElement.scrollHeight)
    await waitFor(() => {
      if (!doc.querySelector("[data-slot=prompt-editor-dock]")) {
        throw new Error("Docked prompt composer did not appear")
      }
    })
    await new Promise((resolve) => setTimeout(resolve, 250))
    doc
      .querySelector<HTMLTextAreaElement>(
        "[data-slot=prompt-editor-dock] textarea"
      )
      ?.focus()
    await waitFor(() => {
      const dock = doc.querySelector("[data-slot=prompt-editor-dock]")
      if (dock?.getAttribute("data-expanded") !== "true") {
        throw new Error("Docked prompt composer did not expand")
      }
    })
  },
}
