"use client"

import { toast, ToastPortal, ToastProvider } from "../../components/toast"
import ToastList from "./toast-list"
import ToastViewport from "./toast-viewport"

import type { Toast as ToastPrimitive } from "@base-ui/react/toast"

/**
 * 居中 Toast 宿主：视口水平垂直居中，后一条盖到前一条；进入上移 8px 渐入、离开原地淡出，不缩放。
 * 复用基础 toast 的 Provider / Portal / Content / Title / Description / Action / Close。
 *
 * 队列是**全局单例**（`toastManager` 默认值就是它）。要"每次挂载一套独立队列"用
 * `ScopedToast`。
 */
/** 设计系统 v1.0：toast 统一 3 秒自动消失（页面切到后台时 Base UI 会暂停计时） */
const TOAST_TIMEOUT = 3000

function CenterToast({
  children,
  timeout = TOAST_TIMEOUT,
  toastManager = toast,
  ...props
}: ToastPrimitive.Provider.Props) {
  return (
    <ToastProvider {...props} timeout={timeout} toastManager={toastManager}>
      {children}
      <ToastPortal>
        <ToastViewport>
          <ToastList />
        </ToastViewport>
      </ToastPortal>
    </ToastProvider>
  )
}

export { TOAST_TIMEOUT }
export default CenterToast
