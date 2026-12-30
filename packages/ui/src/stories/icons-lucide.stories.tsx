import { Coupon } from "../web/icons/lucide"

import type { Meta, StoryObj } from "@storybook/react-vite"

// 新增自定义图标时，往这个数组里追加一项即可
const icons = [{ name: "Coupon", Icon: Coupon }] as const

const meta = {
  title: "Web/Icons/Lucide",
  tags: ["autodocs"],
} satisfies Meta

// 自定义图标一览（后续新增的图标也在此展示）
const Custom: Story = {
  render: () => (
    <div className="grid w-full max-w-3xl grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-4 p-6">
      {icons.map(({ name, Icon }) => (
        <div key={name} className="flex min-w-0 flex-col items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-sm border border-border bg-card">
            <Icon className="size-8 text-foreground" />
          </div>
          <code className="w-full text-center text-xs break-words">{name}</code>
        </div>
      ))}
    </div>
  ),
}

export { Custom }

export default meta
type Story = StoryObj
