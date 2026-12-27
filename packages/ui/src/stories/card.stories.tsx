import { Button } from "../components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../components/card"

import type { Meta, StoryObj } from "@storybook/react-vite"

const meta = {
  title: "UI/Card",
  component: Card,
  tags: ["autodocs"],
} satisfies Meta<typeof Card>

const Default: Story = {
  render: () => (
    <Card className="w-80">
      <CardHeader>
        <CardTitle>Provider connection</CardTitle>
        <CardDescription>Credentials are stored locally.</CardDescription>
      </CardHeader>
      <CardContent>
        One Alibaba key covers both Qwen-Image and Wan video.
      </CardContent>
      <CardFooter>
        <Button className="w-full">Configure provider</Button>
      </CardFooter>
    </Card>
  ),
}

export { Default }

export default meta
type Story = StoryObj<typeof meta>
