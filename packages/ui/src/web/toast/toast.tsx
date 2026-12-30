"use client"

import { Toast as ToastPrimitive } from "@base-ui/react/toast"
import { cn } from "../../lib/utils"

/**
 * 居中的单条 toast：一段文字叠在半透明小圆角底上 ——
 * 当前主题的 popover 半透明底与正文色、12px 模糊、8px 圆角、上下 12 左右 16px、14/20px；
 * 宽度随内容，最宽 360px（手机为视口减 32px）；没有边框、阴影、图标、关闭按钮，也没有悬停样式。
 * 固定在视口正中，**不拦截页面点击**（`pointer-events: none`，所以鼠标经过也不会暂停计时）。
 *
 * 开合（docs/03「Toast 入场 / 离场」）：进场 180ms 从下方 8px 升到原位并淡入，离场 140ms 原地淡出；
 * 全程不缩放。多条同时出现时后一条盖在前一条上，前面的每条往上让 8px 露出一道边（只位移、不缩小）。
 * 减少动态效果时不做过渡，直接出现 / 消失（起始帧的透明度只停留一帧，不会让内容一直看不见）。
 *
 * 内部件：只给居中列表用，不从入口导出（`Toast` 这名字留给基准层那份）。
 */
function Toast({ className, ...props }: ToastPrimitive.Root.Props) {
  return (
    <ToastPrimitive.Root
      {...props}
      className={cn(
        "group/toast pointer-events-none absolute top-1/2 left-1/2 z-[calc(1000-var(--toast-index))] w-max max-w-[min(360px,calc(100vw-32px))] origin-center rounded-lg bg-popover/90 px-4 py-3 text-sm leading-5 text-popover-foreground backdrop-blur-[12px] will-change-transform outline-none select-none",
        "[--toast-stack-y:calc(var(--toast-index)*-8px)]",
        "transform-[translateX(-50%)_translateY(calc(-50%+var(--toast-stack-y)))] transition-[transform,opacity] duration-[180ms] ease-out",
        "data-starting-style:transform-[translateX(-50%)_translateY(calc(-50%+8px))] data-starting-style:opacity-0",
        "data-ending-style:opacity-0 data-ending-style:duration-[140ms] data-ending-style:ease-in",
        "motion-reduce:transition-none",
        className
      )}
      data-slot="toast"
    />
  )
}

export default Toast
