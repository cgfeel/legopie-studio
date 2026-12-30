import { TooltipProvider } from "@legopie/ui/components/tooltip"
import { CenterToast } from "@legopie/ui/web/toast"

import type { Metadata, Viewport } from "next"
import type { ReactNode } from "react"

import "./globals.css"

export const metadata: Metadata = {
  description:
    "A local-first media studio for Qwen-Image and Wan video, with direct keys or your own gateway.",
  title: "Legopie Studio",
}

export const viewport: Viewport = {
  initialScale: 1,
  themeColor: "#07110e",
  width: "device-width",
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body>
        <CenterToast />
        <TooltipProvider>{children}</TooltipProvider>
      </body>
    </html>
  )
}
