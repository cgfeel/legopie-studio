import { TooltipProvider } from "@legopie/ui/components/tooltip"

import type { Metadata, Viewport } from "next"
import type { ReactNode } from "react"

import "./globals.css"
import "@legopie/ui/globals.css"

export const metadata: Metadata = {
  title: "Legopie Studio",
  description:
    "A local-first media studio for Qwen-Image and Wan video, with direct keys or your own gateway.",
}

export const viewport: Viewport = {
  themeColor: "#07110e",
  width: "device-width",
  initialScale: 1,
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body>
        <TooltipProvider>{children}</TooltipProvider>
      </body>
    </html>
  )
}
