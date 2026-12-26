import type { Meta, StoryObj } from "@storybook/react-vite"

import { Input } from "../components/input"
import { Label } from "../components/label"
import { Textarea } from "../components/textarea"

const meta = {
  title: "UI/Form inputs",
  component: Input,
  tags: ["autodocs"],
} satisfies Meta<typeof Input>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <div className="grid w-80 gap-4">
      <div className="grid gap-2">
        <Label htmlFor="provider-name">Provider name</Label>
        <Input id="provider-name" defaultValue="Alibaba Model Studio" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="prompt">Prompt</Label>
        <Textarea
          id="prompt"
          placeholder="Describe the image you want to generate"
        />
      </div>
    </div>
  ),
}
