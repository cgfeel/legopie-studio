"use client"

import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react"

import type { ReactNode } from "react"

/**
 * 按 `type` 渲染图标。
 *
 * **从基准层 `components/toast.tsx` 的 `ToastIcon` 原样复制过来的**：那个目录只能新增、
 * 不能修改，而它没有导出这个组件（`Toaster` 内建的列表用的是它）。要复用它，就按它的
 * 代码在 web 层新增一份 —— 见 AGENTS.md 的「packages/ui 组件规范」。
 *
 * 基准层那份改了行为时，这里要跟着同步（例如新增 `type` 分支）。
 */
function ToastIcon({ type }: ToastIconProps) {
  let icon: ReactNode = null

  if (type === "success") {
    icon = <CircleCheckIcon aria-hidden="true" />
  }

  if (type === "info") {
    icon = <InfoIcon aria-hidden="true" />
  }

  if (type === "warning") {
    icon = <TriangleAlertIcon aria-hidden="true" />
  }

  if (type === "error") {
    icon = <OctagonXIcon aria-hidden="true" className="text-destructive" />
  }

  if (type === "loading") {
    icon = <Loader2Icon aria-hidden="true" className="animate-spin" />
  }

  if (!icon) {
    return null
  }

  return (
    <span
      className="shrink-0 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4"
      data-slot="toast-icon"
    >
      {icon}
    </span>
  )
}

export default ToastIcon

interface ToastIconProps {
  type: string | undefined
}
