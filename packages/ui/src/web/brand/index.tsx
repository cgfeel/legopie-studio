import { cn } from "../../lib/utils"
import AlibabaSvg from "../static/brand/alibaba.svg"
import AnthropicSvg from "../static/brand/anthropic.svg"
import ByteplusSvg from "../static/brand/byteplus.svg"
import DeepseekSvg from "../static/brand/deepseek.svg"
import DukpaySvg from "../static/brand/dukpay.svg"
import GithubSvg from "../static/brand/github.svg"
import GoogleOrgSvg from "../static/brand/google-org.svg"
import GoogleSvg from "../static/brand/google.svg"
import MinimaxSvg from "../static/brand/minimax.svg"
import MoonshotSvg from "../static/brand/moonshot.svg"
import OpenAISvg from "../static/brand/openAI.svg"
import StripeSvg from "../static/brand/stripe.svg"
import XAiSvg from "../static/brand/x-ai.svg"
import ZhipuSvg from "../static/brand/zhipu.svg"

import type { ComponentProps, FC } from "react"

const assets = Object.freeze({
  alibaba: AlibabaSvg,
  anthropic: AnthropicSvg,
  byteplus: ByteplusSvg,
  deepseek: DeepseekSvg,
  dukpay: DukpaySvg,
  github: GithubSvg,
  google: GoogleSvg,
  "google-org": GoogleOrgSvg,
  minimax: MinimaxSvg,
  moonshot: MoonshotSvg,
  openai: OpenAISvg,
  stripe: StripeSvg,
  "x-ai": XAiSvg,
  zhipu: ZhipuSvg,
})

/**
 * icon 方形 box / 宽 logo 高度 / 文字字号 / 间距（tailwind 类）。
 * 文字不低于 12px，所以 xs 与 sm 的品牌名同为 12px，只有图标更小。
 * static/ 下的 svg 分两类：
 * - 方形资源用方形 box + object-contain 约束显示，替换资源时无需改代码；
 * - 横向文字型资源（如 stripe）用 wideBox 定高 + wideAspects 撑宽，见下。
 */
const sizes: Record<
  BrandSize,
  { box: string; gap: string; text: string; wideBox: string }
> = {
  lg: { box: "size-6", gap: "gap-1.5", text: "text-base", wideBox: "h-6" },
  md: { box: "size-5", gap: "gap-1.5", text: "text-sm", wideBox: "h-5" },
  sm: { box: "size-4", gap: "gap-1", text: "text-xs", wideBox: "h-4" },
  xl: { box: "size-8", gap: "gap-2", text: "text-lg", wideBox: "h-8" },
  xs: { box: "size-3.5", gap: "gap-1", text: "text-xs", wideBox: "h-3.5" },
}

/**
 * 文字型（宽高比明显非 1:1）资源的 viewBox 比例。
 * 这类 svg 塞进方形 box 会被压得很小（60:25 在 md 档只剩 20×8px，字不可读），
 * 改成按 wideBox 定高、由 aspect 反推宽度：xs→33.6 / sm→38.4 / md→48 / lg→57.6 / xl→76.8px，
 * 高度与同档方形 icon 一致，两者并排时光学高度对齐。
 * tailwind 类名必须是字面量（无法在运行时由资源推导），新增宽 logo 时在此登记比例。
 */
const wideAspects: Partial<Record<BrandName, string>> = {
  dukpay: "aspect-[2554/458]",
  stripe: "aspect-[60/25]",
}

/**
 * 单色资源：svg 自身不带颜色语义，颜色交由主题决定。
 * 资源目前经 <img> 引入，而 <img> 里的 svg 是独立文档，
 * 宿主页面的 CSS 变量与 currentColor 都进不去（fill 一律回退成黑色，深色背景不可读），
 * 所以这类资源改用遮罩渲染：形状取 svg 的 alpha，颜色取 text-foreground，
 * 需要别的颜色时在 Brand 上传 text-* 覆盖。
 */
const monochromeBrands: ReadonlySet<BrandName> = new Set([
  // anthropic / moonshot / openai 的 svg 写的是 fill="currentColor"，但走 <img> 渲染时 currentColor
  // 恒为黑色 —— 暗色主题下几乎看不见，所以也走遮罩、跟主题上色
  "anthropic",
  // dukpay 的字标不指定颜色（默认黑），暗色背景下经 <img> 直出不可见；同样走遮罩、跟主题上色
  "dukpay",
  "github",
  "moonshot",
  "openai",
  "stripe",
  "x-ai",
])

const Brand: FC<BrandProps> = ({
  alt,
  className,
  label,
  name,
  size = "md",
  variant = "icon",
  ...props
}) => {
  const { box, gap, text, wideBox } = sizes[size]
  const aspect = wideAspects[name]
  const monochrome = monochromeBrands.has(name)
  const src = toSrc(assets[name])
  const altText = alt ?? name

  return (
    <span
      {...props}
      className={cn(
        "inline-flex items-center",
        gap,
        // 单色标记靠 text-foreground 上色（mask + bg-current），传 text-* 即覆盖
        monochrome && "text-foreground",
        className
      )}
      data-slot="brand"
    >
      <span className={cn("shrink-0", aspect ? cn(aspect, wideBox) : box)}>
        {monochrome ? (
          // block 必须有：span 默认 display:inline，会忽略 size-full（img 是替换元素才不受影响）
          <span
            aria-label={altText}
            className="block size-full bg-current"
            role="img"
            style={maskStyle(src)}
          />
        ) : (
          <img alt={altText} className="size-full object-contain" src={src} />
        )}
      </span>
      {/* capitalize 只给缺省展示名（name 是小写 slug）；传了 label 就照原样显示 ——
          否则 xAI 会被首字母大写成 XAI */}
      {variant === "full" && (
        <span className={cn(label ? undefined : "capitalize", text)}>
          {label ?? name}
        </span>
      )}
    </span>
  )
}

/** 归一化 svg 资源：Next.js 下是 StaticImageData（对象），Vite/storybook 下是 URL 字符串 */
function toSrc(asset: SvgAsset): string {
  return typeof asset === "string" ? asset : asset.src
}

/** 遮罩（mask）内联样式：-webkit- 前缀给 Safari，两者写法一致 */
function maskStyle(src: string): ComponentProps<"span">["style"] {
  return {
    maskImage: `url("${src}")`,
    maskPosition: "center",
    maskRepeat: "no-repeat",
    maskSize: "contain",
    WebkitMaskImage: `url("${src}")`,
    WebkitMaskPosition: "center",
    WebkitMaskRepeat: "no-repeat",
    WebkitMaskSize: "contain",
  }
}

export { Brand }

export interface BrandProps extends Omit<ComponentProps<"span">, "children"> {
  /** 品牌方（必填）：决定 svg 资源与缺省展示名 */
  name: BrandName
  /** img 无障碍替代文本，默认 = name */
  alt?: string
  /** 展示名覆盖：缺省用 name + CSS capitalize（deepseek → Deepseek）；需要 DeepSeek 这类特殊写法时传入 */
  label?: string
  /** 尺寸档位，默认 md。横向文字型 logo（如 stripe）按高度对齐同档方形 icon，宽度随比例 */
  size?: BrandSize
  /** 变体：icon = 仅 svg（默认），full = svg + 品牌名文字 */
  variant?: BrandVariant
}

/** 品牌方：决定 svg 资源与缺省展示名（展示名由 CSS capitalize 首字母大写） */
export type BrandName = keyof typeof assets

/** 尺寸档位：tailwind 类约束显示大小，不依赖 svg 固有尺寸 */
export type BrandSize = "xs" | "sm" | "md" | "lg" | "xl"

/** 变体：icon = 仅 svg（默认），full = svg + 系统字体品牌名 */
export type BrandVariant = "icon" | "full"

type SvgAsset = string | { src: string }
