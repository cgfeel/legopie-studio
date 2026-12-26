import type { Meta, StoryObj } from "@storybook/react-vite"

import { Label } from "../components/label"
import { Switch } from "../components/switch"

const meta = {
  title: "UI/Switch",
  component: Switch,
  tags: ["autodocs"],
} satisfies Meta<typeof Switch>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Switch id="gateway-enabled" defaultChecked />
      <Label htmlFor="gateway-enabled">Allow gateway provider</Label>
    </div>
  ),
}
