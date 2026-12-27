import { Input } from "../components/input"
import { Label } from "../components/label"
import { Textarea } from "../components/textarea"

import type { Meta, StoryObj } from "@storybook/react-vite"

const meta = {
  title: "UI/Form inputs",
  component: Input,
  tags: ["autodocs"],
} satisfies Meta<typeof Input>

const Default: Story = {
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

export { Default }

export default meta
type Story = StoryObj<typeof meta>
