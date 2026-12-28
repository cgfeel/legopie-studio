"use client"

import { useEffect, useRef } from "react"
import { cn } from "../../lib/utils"
import { usePromptEditorContext } from "./prompt-editor-context"

import type { FC, PropsWithChildren } from "react"

/**
 * The fixed bottom display area. It only observes the registered inline editor
 * and decides whether the docked editor is mounted; the editor itself owns the
 * compact/expanded presentation.
 */
const PromptEditorDock: FC<PropsWithChildren<PromptEditorDockProps>> = ({
  children,
  className,
}) => {
  const context = usePromptEditorContext()
  const target = context?.target ?? null
  const setDockVisible = context?.setDockVisible
  const dockVisible = context?.dockVisible ?? false
  const visibleRef = useRef(false)

  useEffect(() => {
    if (!target || !setDockVisible) {
      visibleRef.current = false
      setDockVisible?.(false)
      return
    }

    const setter = setDockVisible
    let frame: number | null = null

    function updateDock() {
      const element = target
      if (!element) return
      const rect = element.getBoundingClientRect()
      const atBottom =
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 1
      const partiallyOut = rect.top < 0
      // Short pages cannot always scroll the editor fully out. Once the page
      // bottoms out and the editor has started leaving, keep the dock available.
      // Once shown, keep it until the editor's top edge returns so viewport
      // resizes, such as opening DevTools, cannot dismiss it.
      const nextVisible = visibleRef.current
        ? partiallyOut
        : rect.bottom <= 0 || (atBottom && partiallyOut)
      visibleRef.current = nextVisible
      setter(nextVisible)
    }

    function schedule() {
      if (frame !== null) return
      frame = requestAnimationFrame(() => {
        frame = null
        updateDock()
      })
    }

    updateDock()
    schedule()
    const observer = new IntersectionObserver(schedule, { threshold: 0 })
    observer.observe(target)
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    const resizeObserver = new ResizeObserver(schedule)
    resizeObserver.observe(target)
    const documentObserver = new ResizeObserver(schedule)
    documentObserver.observe(document.documentElement)
    return () => {
      if (frame !== null) cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      resizeObserver.disconnect()
      documentObserver.disconnect()
    }
  }, [target, setDockVisible])

  if (!context || !dockVisible) return null

  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-4 z-40 flex animate-in flex-col items-center gap-2 px-4 duration-200 ease-out fade-in-0 slide-in-from-bottom-2 motion-reduce:animate-none sm:bottom-6 sm:px-8",
        className
      )}
      data-slot="prompt-editor-dock"
    >
      {children}
    </div>
  )
}

export { PromptEditorDock }

interface PromptEditorDockProps {
  className?: string
}
