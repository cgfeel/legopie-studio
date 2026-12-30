import { Brand } from "../web/brand"

import type { BrandName } from "../web/brand"
import type { Meta, StoryObj } from "@storybook/react-vite"

// google / google-org 是同一品牌的两份资源：google 是现行的 Gemini 星形，google-org 是 Google 原版「G」
const BRAND_NAMES = [
  "alibaba",
  "anthropic",
  "byteplus",
  "deepseek",
  "dukpay",
  "github",
  "google",
  "google-org",
  "minimax",
  "moonshot",
  "openai",
  "stripe",
  "x-ai",
  "zhipu",
] as const satisfies readonly BrandName[]

const SIZES = ["xs", "sm", "md", "lg", "xl"] as const

// 宽字标 + 单色资源（走 wideAspects + monochromeBrands）：颜色跟主题 / Brand 上的 text-* 走
const WIDE_BRANDS = ["dukpay", "stripe"] as const

const meta = {
  title: "Web/Brand",
  component: Brand,
  tags: ["autodocs"],
  argTypes: {
    name: { control: "inline-radio", options: BRAND_NAMES },
    size: {
      control: "inline-radio",
      options: SIZES,
    },
    variant: { control: "inline-radio", options: ["icon", "full"] },
  },
  args: {
    name: "anthropic",
    size: "md",
    variant: "icon",
  },
} satisfies Meta<typeof Brand>

// 默认：icon 变体 md 档
const Default: Story = {}

// 5 个尺寸档位（icon）
const AllSizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-6">
      {SIZES.map((size) => (
        <Brand key={size} name="anthropic" size={size} />
      ))}
    </div>
  ),
}

// 带文字变体（full）：系统字体 + CSS capitalize 首字母大写
const Full: Story = {
  args: { variant: "full" },
}

// full 变体 5 个尺寸档位
const FullAllSizes: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-4">
      {SIZES.map((size) => (
        <Brand key={size} name="anthropic" size={size} variant="full" />
      ))}
    </div>
  ),
}

// 横向文字型 logo（stripe 60:25 / dukpay 2554:458）：不能进方形 box，按高度对齐同档 icon，
// 宽度由比例撑开；每行中间放同档方形 icon（github）便于对照高度
const WideLogoAllSizes: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-4">
      {SIZES.map((size) => (
        <div key={size} className="flex items-center gap-4">
          <span className="w-6 text-xs text-muted-foreground">{size}</span>
          <Brand name="stripe" size={size} />
          <Brand name="github" size={size} />
          <Brand name="dukpay" size={size} />
        </div>
      ))}
    </div>
  ),
}

// 宽字标 + 单色上色（dukpay / stripe）：缺省取当前主题的 foreground，传 text-* 覆盖
const WideLogoColor: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <span className="text-[12px] text-muted-foreground">
          default（text-foreground）
        </span>
        <div className="flex flex-wrap items-center gap-6">
          {WIDE_BRANDS.flatMap((name) =>
            SIZES.map((size) => (
              <Brand key={`${name}-${size}`} name={name} size={size} />
            ))
          )}
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <span className="text-[12px] text-muted-foreground">
          text-background on bg-foreground
        </span>
        <div className="flex flex-wrap items-center gap-6 bg-foreground p-6">
          {WIDE_BRANDS.flatMap((name) =>
            SIZES.map((size) => (
              <Brand
                key={`${name}-${size}`}
                className="text-background"
                name={name}
                size={size}
              />
            ))
          )}
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <span className="text-[12px] text-muted-foreground">
          text-primary（任意 text-* 覆盖）
        </span>
        <div className="flex flex-wrap items-center gap-6">
          {WIDE_BRANDS.flatMap((name) =>
            SIZES.map((size) => (
              <Brand
                key={`${name}-${size}`}
                className="text-primary"
                name={name}
                size={size}
              />
            ))
          )}
        </div>
      </div>
    </div>
  ),
}

// 全部品牌：icon / full 各一排，单元格边框便于观察 svg 在方形 box 内的呈现
const AllBrands: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      {(["icon", "full"] as const).map((variant) => (
        <div key={variant} className="flex flex-col gap-3">
          <span className="text-[12px] text-muted-foreground">{variant}</span>
          <div className="grid grid-cols-4 gap-4">
            {BRAND_NAMES.map((name) => (
              <div
                key={name}
                className="flex h-16 items-center justify-center rounded-lg border border-border"
              >
                <Brand name={name} size="lg" variant={variant} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  ),
}

// 反转背景：彩色资源（google）自带颜色；单色资源靠 mask 取 text-foreground，
// 覆盖色必须传在 Brand 上 —— 父层 div 的 text-* 对它无效（Brand 自己的 text-foreground 优先级高于继承）
const Inverted: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-6 bg-foreground p-6 text-background">
      {(["sm", "md", "lg"] as const).map((size) => (
        <Brand
          key={`google-${size}`}
          name="google"
          size={size}
          variant="full"
        />
      ))}
      {(["sm", "md", "lg"] as const).map((size) => (
        <Brand
          key={`x-ai-${size}`}
          className="text-background"
          label="xAI"
          name="x-ai"
          size={size}
          variant="full"
        />
      ))}
      {(["sm", "md", "lg"] as const).map((size) => (
        <Brand
          key={`dukpay-${size}`}
          className="text-background"
          name="dukpay"
          size={size}
        />
      ))}
    </div>
  ),
}

export {
  AllBrands,
  AllSizes,
  Default,
  Full,
  FullAllSizes,
  Inverted,
  WideLogoAllSizes,
  WideLogoColor,
}

export default meta
type Story = StoryObj<typeof meta>
