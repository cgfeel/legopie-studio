"use client"

import { useEffect, useSyncExternalStore } from "react"
import { cn } from "../../lib/utils"
import { EMPTY_DOCK_STORE } from "./dockStore"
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
  const { store = EMPTY_DOCK_STORE, target = null } = context ?? {}

  const visible = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot
  )

  useEffect(() => {
    store.setTarget(target)
  }, [store, target])

  useEffect(() => {
    return () => store.setTarget(null)
  }, [store])

  return !context || !visible ? null : (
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
