import { Separator } from "../components/separator"
import { Skeleton } from "../components/skeleton"
import { Spinner } from "../components/spinner"

import type { Meta, StoryObj } from "@storybook/react-vite"

const meta = {
  title: "UI/Feedback",
  component: Spinner,
  tags: ["autodocs"],
} satisfies Meta<typeof Spinner>

const Default: Story = {
  render: () => (
    <div className="grid w-72 gap-4">
      <div className="flex items-center gap-2">
        <Spinner />
        <span className="text-sm text-muted-foreground">Loading</span>
      </div>
      <Skeleton className="h-16 w-full" />
      <Separator />
      <Skeleton className="h-4 w-2/3" />
    </div>
  ),
}

export { Default }

export default meta
type Story = StoryObj<typeof meta>
