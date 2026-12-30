"use client"

import {
  toast,
  ToastPortal,
  ToastProvider,
  ToastViewport,
} from "../../components/toast"
import CornerToastList from "./corner-toast-list"

import type { Toast as ToastPrimitive } from "@base-ui/react/toast"
import type { FC } from "react"

/**
 * 全局 `Toaster`（右下角）的 web 包装。
 *
 * 与基准层那份只差一处：视口用 `z-[65]`。基准层视口是 `z-50`，和 Sheet / 基础浮层同一层，
 * 而 Sheet 的 portal 后挂载 —— 右下角的 toast 会被抽屉整个盖住，「抽屉里点保存、不关浮层也
 * 要看到提示」这类场景就完全没有反馈（2026-12-12 角色配置抽屉实测）。
 *
 * 设计系统的层叠是 `… 50 基础浮层 / Sheet < 51 Header < 60 模态 < 65 Toast < 70 模态上的下拉`
 * （见 web/dialog.tsx 顶部说明），所以 toast 本来就该在 65。
 *
 * 列表用 `./corner-toast-list`：按基准层 `Toaster` 内建那份同构拼的（含 type 图标），
 * 基准层没导出它，改基准层时要跟着同步。
 */
const Toaster: FC<ToasterProps> = ({ children, toastManager, ...props }) => {
  const manager = toastManager ?? toast

  return (
    <ToastProvider {...props} toastManager={manager}>
      {children}
      <ToastPortal>
        <ToastViewport className="z-[65]">
          <CornerToastList />
        </ToastViewport>
      </ToastPortal>
    </ToastProvider>
  )
}

export default Toaster

type ToasterProps = ToastPrimitive.Provider.Props
