import {
  ImageText,
  PauseStroke,
  PlayStroke,
  PlayStrokeReverse,
  Reference,
  Template,
  Transition,
  VideoEdit,
  VideoPlay,
} from "../web/icons/fill"

import type { Meta, StoryObj } from "@storybook/react-vite"

// 新增实心图标时，往这个数组里追加一项即可
const icons = [
  { name: "PauseStroke", Icon: PauseStroke },
  { name: "PlayStroke", Icon: PlayStroke },
  { name: "PlayStrokeReverse", Icon: PlayStrokeReverse },
  { name: "VideoPlay", Icon: VideoPlay },
  { name: "ImageText", Icon: ImageText },
  { name: "Reference", Icon: Reference },
  { name: "Transition", Icon: Transition },
  { name: "Template", Icon: Template },
  { name: "VideoEdit", Icon: VideoEdit },
] as const

const meta = {
  title: "Web/Icons/Fill",
  tags: ["autodocs"],
} satisfies Meta

// 实心图标一览（后续新增的实心图标也在此展示）
const Default: Story = {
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

export { Default }

export default meta
type Story = StoryObj
