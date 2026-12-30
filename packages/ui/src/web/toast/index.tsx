// web/toast 的组件集合：一个组件一个文件，这里只做转发（对外入口见 ../toast.tsx）。
//
// 只导出**业务会用**的那几个：`ToastViewport` / `Toast` / `ToastList` / `CornerToastList`
// 是内部件（名字太通用，导出会和基准层的同名件撞概念），用相对路径互相引即可。

export { default as CenterToast, default } from "./center-toast"
export { default as ScopedToast } from "./scoped-toast"
export { default as ToastIcon } from "./toast-icon"

export {
  createToastManager,
  toast,
  useToastManager,
} from "../../components/toast"

export { default as Toaster } from "./toaster"

export type { ScopedToastProps } from "./scoped-toast"
export type { ToastManager } from "@base-ui/react/toast"
