import { Button } from "../components/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/tooltip"

import type { Meta, StoryObj } from "@storybook/react-vite"

const meta = {
  title: "UI/Tooltip",
  component: Tooltip,
  tags: ["autodocs"],
} satisfies Meta<typeof Tooltip>

const Default: Story = {
  render: () => (
    <Tooltip>
      <TooltipTrigger render={<Button variant="outline">Hover me</Button>} />
      <TooltipContent>Provider keys stay on this machine.</TooltipContent>
    </Tooltip>
  ),
}

export { Default }

export default meta
type Story = StoryObj<typeof meta>
