"use client"

import { Toast as ToastPrimitive } from "@base-ui/react/toast"
import { cn } from "../../lib/utils"

/**
 * 居中视口：铺满视口，toast 以绝对定位锚定在视口中心，按 --toast-index 堆叠。
 *
 * 内部件：只给 `CenterToast` / `ScopedToast position="center"` 用，不从入口导出
 * （名字太通用，导出会与基准层的 `ToastViewport` 撞概念）。
 */
function ToastViewport({ className, ...props }: ToastPrimitive.Viewport.Props) {
  return (
    <ToastPrimitive.Viewport
      {...props}
      className={cn(
        "pointer-events-none fixed inset-0 z-50 outline-none",
        className
      )}
      data-slot="toast-viewport"
    />
  )
}

export default ToastViewport
