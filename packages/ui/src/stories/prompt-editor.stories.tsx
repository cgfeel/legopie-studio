import type { Meta, StoryObj } from "@storybook/react-vite"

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
