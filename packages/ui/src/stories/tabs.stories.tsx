import type { Meta, StoryObj } from "@storybook/react-vite"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/tabs"

const meta = {
  title: "UI/Tabs",
  component: Tabs,
  tags: ["autodocs"],
} satisfies Meta<typeof Tabs>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Tabs defaultValue="image" className="w-80">
      <TabsList>
        <TabsTrigger value="image">Image</TabsTrigger>
        <TabsTrigger value="video">Video</TabsTrigger>
      </TabsList>
      <TabsContent value="image">Qwen-Image 3.0 settings.</TabsContent>
      <TabsContent value="video">Wan 3.0 Video Prime settings.</TabsContent>
    </Tabs>
  ),
}
