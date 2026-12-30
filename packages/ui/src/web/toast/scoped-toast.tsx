"use client"

import {
  ToastViewport as ToastCornerViewport,
  ToastPortal,
  ToastProvider,
} from "../../components/toast"
import { TOAST_TIMEOUT } from "./center-toast"
import CornerToastList from "./corner-toast-list"
import ToastList from "./toast-list"
import ToastViewport from "./toast-viewport"

import type { Toast as ToastPrimitive } from "@base-ui/react/toast"

/**
 * 独立队列的 Toast 宿主：**每次挂载都自己一套 store**，跟页面里其它 toast 互不串。
 *
 * 两个正交的轴，本组件固定"独立队列"、位置可选：
 *
 * | 写法                            | 位置   | 队列           |
 * | ------------------------------- | ------ | -------------- |
 * | `Toaster`                       | 右下角 | 全局单例       |
 * | `CenterToast`                   | 居中   | 全局单例       |
 * | `ScopedToast`                   | 居中   | **本实例独立** |
 * | `ScopedToast position="corner"` | 右下角 | **本实例独立** |
 *
 * "独立"不靠 manager —— `ToastProvider` 用 `useRefWithInit(() => new ToastStore(...))`，
 * 每次挂载本来就是一套 store。`Toaster` 之所以"不传就是全局"，是因为它自己的
 * `toastManager = toast` 默认值（见 components/toast.tsx）；而 `ToastProvider` 的
 * `toastManager` **没有默认值**，不传就谁也不订阅（`if (!toastManager) return`）。
 *
 * 使用契约（调用处照抄）：
 * - 子树内的消费者**只能用 `useToastManager()`**；
 * - 用 `import { toast }`（模块级单例）**不会报错**，只会静默失效 —— 单例的 `add()` 就是
 *   遍历它自己的 listener 集合，本宿主没订阅它，集合为空即 no-op；更糟的是别处恰好挂了
 *   裸 `<Toaster />` 时，那条 toast 会跑到那个宿主上显示；
 * - 所以本宿主**没有对外投递通道**：非 React 代码、或子树外的组件往里发是不通的。要这条
 *   路得额外用 context 暴露一个 `createToastManager()` 实例（先例：AuthForm 的
 *   `AuthSubmitContext`）。
 *
 * 另注意"独立上下文"≠"独立显示位置"：`ToastPortal` 挂到 `document.body`，两种位置都是
 * `fixed` 浮层；嵌套时内层优先，但两层都挂载就会有**两个浮层**。
 */
function ScopedToast({
  children,
  position = "center",
  timeout = TOAST_TIMEOUT,
  ...props
}: ScopedToastProps) {
  return (
    <ToastProvider {...props} timeout={timeout}>
      {children}
      <ToastPortal>
        {position === "center" ? (
          <ToastViewport>
            <ToastList />
          </ToastViewport>
        ) : (
          <ToastCornerViewport>
            <CornerToastList />
          </ToastCornerViewport>
        )}
      </ToastPortal>
    </ToastProvider>
  )
}

export default ScopedToast

export type ScopedToastProps = Omit<
  ToastPrimitive.Provider.Props,
  "toastManager"
> & {
  /**
   * 视口位置，两套本包都已存在，这里只是选一套：
   * - `center`（默认，2026-11-11 起）→ 屏幕居中，同 `CenterToast`（设计系统 v1.0 的 toast 固定在视口正中）
   * - `corner` → 右下角，同 `Toaster`
   */
  position?: "center" | "corner"
}
