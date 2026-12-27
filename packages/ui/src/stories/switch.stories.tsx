import { Label } from "../components/label"
import { Switch } from "../components/switch"

import type { Meta, StoryObj } from "@storybook/react-vite"

const meta = {
  title: "UI/Switch",
  component: Switch,
  tags: ["autodocs"],
} satisfies Meta<typeof Switch>

const Default: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Switch id="gateway-enabled" defaultChecked />
      <Label htmlFor="gateway-enabled">Allow gateway provider</Label>
    </div>
  ),
}

export { Default }

export default meta
type Story = StoryObj<typeof meta>
