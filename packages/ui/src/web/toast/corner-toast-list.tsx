"use client"

import {
  ToastAction,
  ToastClose,
  ToastContent,
  ToastDescription,
  Toast as ToastItem,
  ToastTitle,
  useToastManager,
} from "../../components/toast"
import ToastIcon from "./toast-icon"

/**
 * 右下角视口的列表：`ScopedToast` 默认位置用。
 *
 * 基准层没导出它内部的 `ToastList`，所以按 `Toaster` 内建那份同构拼一遍 —— 包括
 * `type` 对应的图标（`ToastIcon`，success 打勾 / error 打叉 …，见 `./toast-icon`）。
 * 居中那份见 `./toast-list`，两边各留自己的差异（那份带 `data-behind:opacity-100`、不带图标）。
 */
function CornerToastList() {
  const { toasts } = useToastManager()

  return toasts.map((item) => (
    <ToastItem key={item.id} toast={item}>
      <ToastContent>
        <ToastIcon type={item.type} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <ToastTitle />
          <ToastDescription />
        </div>
        <ToastAction />
        <ToastClose />
      </ToastContent>
    </ToastItem>
  ))
}

export default CornerToastList
