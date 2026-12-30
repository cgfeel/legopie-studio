import { waitFor } from "storybook/test"
import {
  PromptEditor,
  PromptEditorDock,
  PromptEditorProvider,
} from "../web/prompt-editor"
import { CenterToast } from "../web/toast"

import type { Meta, StoryObj } from "@storybook/react-vite"
import type { ComponentProps } from "react"

const meta = {
  title: "Web/PromptEditor",
  component: PromptEditor,
  tags: ["autodocs"],
  args: {
    imageModel: "Qwen-Image 3.0",
    videoModel: "Wan 3.0 Video Prime",
  },
  decorators: [
    (Story) => (
      <>
        <Story />
        <CenterToast />
      </>
    ),
  ],
} satisfies Meta<typeof PromptEditor>

const Default: Story = {}

const Docked: Story = {
  tags: ["!autodocs"],
  parameters: {
    layout: "fullscreen",
  },
  render: (args) => <DockablePromptEditor {...args} />,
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

const Expanded: Story = {
  tags: ["!autodocs"],
  parameters: {
    layout: "fullscreen",
  },
  render: (args) => <DockablePromptEditor {...args} />,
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
      const dock = doc.querySelector("[data-slot=prompt-editor-docked]")
      if (dock?.getAttribute("data-expanded") !== "true") {
        throw new Error("Docked prompt composer did not expand")
      }
    })
  },
}

function DockablePromptEditor(args: ComponentProps<typeof PromptEditor>) {
  return (
    <PromptEditorProvider>
      <div className="min-h-[180vh]">
        <div className="mx-auto w-full max-w-5xl px-6 pt-16">
          <PromptEditor {...args} />
        </div>
      </div>
      <PromptEditorDock>
        <PromptEditor {...args} presentation="docked" />
      </PromptEditorDock>
    </PromptEditorProvider>
  )
}

export { Default, Docked, Expanded }

export default meta
type Story = StoryObj<typeof meta>
