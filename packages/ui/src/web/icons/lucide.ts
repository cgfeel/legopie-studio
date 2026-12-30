import { createLucideIcon } from "lucide-react"

/**
 * 优惠券（促销公告条用）。路径取自公告条原有的内联 SVG（32 视窗），
 * 这里按 lucide 的 24 视窗用 `scale(0.75)` 等比缩放 —— stroke 也跟着缩放，
 * 所以 `strokeWidth` 保留原值 1.7 / 1.5，落到 24 视窗里就是 1.275 / 1.125。
 */
const Coupon = createLucideIcon("coupon", [
  [
    "path",
    {
      d: "M5 7h22v6a3 3 0 0 0 0 6v6H5v-6a3 3 0 0 0 0-6V7Z",
      key: "coupon-body",
      strokeWidth: "1.7",
      transform: "scale(0.75)",
    },
  ],
  [
    "path",
    {
      d: "M21 8.5v2m0 3v2m0 3v2m0 3v1",
      key: "coupon-perforation",
      strokeWidth: "1.5",
      transform: "scale(0.75)",
    },
  ],
  [
    "path",
    {
      d: "m10 19 6-6",
      key: "coupon-slash",
      strokeWidth: "1.7",
      transform: "scale(0.75)",
    },
  ],
  [
    "circle",
    {
      cx: "10.5",
      cy: "13",
      fill: "currentColor",
      key: "coupon-dot-left",
      r: "1.25",
      stroke: "none",
      transform: "scale(0.75)",
    },
  ],
  [
    "circle",
    {
      cx: "15.5",
      cy: "19",
      fill: "currentColor",
      key: "coupon-dot-right",
      r: "1.25",
      stroke: "none",
      transform: "scale(0.75)",
    },
  ],
])

export * from "lucide-react"

export { Coupon }
