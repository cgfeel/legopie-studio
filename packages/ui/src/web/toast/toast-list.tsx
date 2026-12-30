"use client"

import { Toast as ToastPrimitive } from "@base-ui/react/toast"
import { useToastManager } from "../../components/toast"
import Toast from "./toast"

/**
 * 居中视口的列表：`CenterToast` 与 `ScopedToast position="center"` 共用。
 *
 * 设计系统 v1.0 的 toast 只是一段文字：标题与说明连成一句、同一字号，不分层级；
 * 不出图标、操作按钮与关闭按钮（需要用户处理的问题改用页内持续提示，不做交互式 toast）。
 * 读屏由 Base UI 的 toast 视口（`aria-live="polite"` 区域）播报，不抢焦点。角标那份见 `./corner-toast-list`。
 */
function ToastList() {
  const { toasts } = useToastManager()

  return toasts.map((toastItem) => (
    <Toast key={toastItem.id} toast={toastItem}>
      <ToastPrimitive.Content className="m-0">
        <ToastPrimitive.Title render={<span />} />
        {toastItem.description ? " " : null}
        <ToastPrimitive.Description render={<span />} />
      </ToastPrimitive.Content>
    </Toast>
  ))
}

export default ToastList
