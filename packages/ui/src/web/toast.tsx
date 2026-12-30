"use client"

// web/toast 的对外入口：toast/ 下是多文件实现（CenterToast / ScopedToast / ToastIcon …），
// 此处只做转发。顶层入口与目录同名小写，配合 exports 的 "./web/*": "./src/web/*.tsx"
// 一条通配即可命中。
export * from "./toast/index"
export { default } from "./toast/index"
