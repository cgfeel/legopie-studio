import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/select"

import type { Meta, StoryObj } from "@storybook/react-vite"

const items = [
  { label: "Qwen-Image 3.0", value: "qwen-image-3.0" },
  { label: "Wan 3.0 Video Prime", value: "wan3.0-video-prime" },
]

const meta = {
  title: "UI/Select",
  component: Select,
  tags: ["autodocs"],
} satisfies Meta<typeof Select>

const Default: Story = {
  render: () => (
    <Select items={items} defaultValue="qwen-image-3.0">
      <SelectTrigger className="w-64">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  ),
}

export { Default }

export default meta
type Story = StoryObj<typeof meta>
