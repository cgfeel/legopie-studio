"use client"

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react"
import { cn, tv } from "../../lib/utils"
import { EMPTY_DOCK_STORE } from "./dockStore"
import {
  DEFAULT_PROMPT_EDITOR_VALUE,
  usePromptEditorContext,
} from "./prompt-editor-context"
import {
  PromptEditorMediaRail,
  PromptEditorSurface,
} from "./prompt-editor-surface"

import type { PromptEditorValue } from "./prompt-editor-context"
import type {
  PromptEditorKind,
  PromptEditorMode,
} from "./prompt-editor-surface"
import type { FormEvent, MouseEvent } from "react"

const VIDEO_SETTINGS = "720p · 16:9 · 5s · 1"
const IMAGE_SETTINGS = "1024 × 1024 · 1"

const editorChrome = tv({
  slots: {
    dockBar:
      "min-w-0 flex-1 overflow-hidden rounded-[22px] border border-white/[0.1] bg-[radial-gradient(120%_140%_at_50%_0%,rgba(228,182,92,0.08),transparent_42%),linear-gradient(180deg,rgba(13,28,23,0.97),rgba(7,17,14,0.99))] shadow-[0_24px_70px_-28px_rgba(0,0,0,0.95)] backdrop-blur-xl",
    dockedRoot:
      "pointer-events-auto flex w-full max-w-[820px] flex-col items-center gap-2",
    dockNotice:
      "rounded-full border border-white/[0.08] bg-[#0a1713]/95 px-3 py-1 text-xs text-white/55 shadow-[0_12px_30px_-18px_rgba(0,0,0,0.9)] backdrop-blur",
    dockShell:
      "pointer-events-auto relative flex w-full max-w-[820px] items-stretch justify-center",
    layout:
      "relative flex w-full flex-col gap-1.5 sm:grid sm:min-h-[200px] sm:grid-cols-[53px_minmax(0,1fr)] sm:gap-x-1 sm:gap-y-0",
    notice: "mt-2 text-center text-xs text-white/40",
    panel:
      "min-w-0 flex-1 overflow-hidden sm:col-start-2 sm:row-start-1 sm:rounded-[24px] sm:border sm:border-white/[0.08] sm:bg-[radial-gradient(130%_120%_at_50%_0%,rgba(228,182,92,0.07),transparent_45%),linear-gradient(180deg,rgba(13,28,23,0.96),rgba(7,17,14,0.98))] sm:shadow-[0_36px_90px_-52px_rgba(0,0,0,0.95)] sm:backdrop-blur-xl",
    root: "relative mx-auto w-full max-w-[820px] max-sm:pt-10",
  },
})

const dockPanel = tv({
  base: "transition-[min-height] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
  defaultVariants: { expanded: false },
  variants: {
    expanded: {
      false: "min-h-0",
      true: "min-h-[200px]",
    },
  },
})

/**
 * The prompt editor itself. Render it inline for the upper editor, or use the
 * "docked" presentation inside the separate fixed display area. Sharing draft
 * state between those two mounts is handled by PromptEditorProvider; this
 * component never creates a second copy by itself.
 */
function PromptEditor({
  className,
  imageModel = "Qwen-Image 3.0",
  videoModel = "Wan 3.0 Video Prime",
  presentation = "inline",
  defaultValue = DEFAULT_PROMPT_EDITOR_VALUE,
  inert: inertProp,
  onSubmit,
}: PromptEditorProps) {
  const promptId = useId()
  const dockPromptId = `${promptId}-dock`
  const shared = usePromptEditorContext()

  const [localValue, setLocalValue] = useState(defaultValue)
  const {
    store = EMPTY_DOCK_STORE,
    value = localValue,
    setValue: setSharedValue,
  } = shared ?? {}

  const visible = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot
  )

  const inlineFormRef = useRef<HTMLFormElement>(null)
  const dockRootRef = useRef<HTMLDivElement>(null)
  const dockPromptRef = useRef<HTMLTextAreaElement>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(false)
  const isInline = presentation === "inline"
  const isDocked = !isInline
  const isInert = inertProp ?? (isInline && visible === true)
  const styles = editorChrome()

  useEffect(() => {
    if (!isInline) return
    const form = inlineFormRef.current
    store.setTarget(form)
    return () => store.setTarget(null)
  }, [isInline, store])

  useEffect(() => {
    if (!isDocked || !expanded) return
    function handlePointerDown(event: PointerEvent) {
      if (
        dockRootRef.current &&
        !dockRootRef.current.contains(event.target as Node)
      ) {
        setExpanded(false)
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setExpanded(false)
    }
    function handleScroll() {
      setExpanded(false)
    }
    document.addEventListener("pointerdown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
      window.removeEventListener("scroll", handleScroll)
    }
  }, [isDocked, expanded])

  const kind = value.kind
  const mode = value.mode
  const prompt = value.prompt
  const model = kind === "video" ? videoModel : imageModel
  const settings = kind === "video" ? VIDEO_SETTINGS : IMAGE_SETTINGS

  function updateValue(next: PromptEditorValue) {
    if (setSharedValue) setSharedValue(next)
    else setLocalValue(next)
  }

  function selectKind(next: PromptEditorKind) {
    updateValue({ ...value, kind: next, mode: "text" })
    setNotice(null)
  }

  function selectMode(next: PromptEditorMode) {
    updateValue({ ...value, mode: next })
    setNotice(null)
  }

  function handlePromptChange(next: string) {
    updateValue({ ...value, prompt: next })
    setNotice(null)
  }

  function handlePromptClear() {
    updateValue({ ...value, prompt: "" })
  }

  function handleAddMedia() {
    setNotice("Reference media is not connected yet.")
  }

  function handleDockClick(event: MouseEvent<HTMLFormElement>) {
    if (!isDocked || expanded) return
    const target = event.target as HTMLElement | null
    if (!target || target.closest("button")) return
    setExpanded(true)
    dockPromptRef.current?.focus()
  }

  function handleDockFocus() {
    setExpanded(true)
  }

  function handleCollapse() {
    setExpanded(false)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = prompt.trim()
    if (!text) return
    if (!onSubmit) {
      setNotice("Generation is not connected yet.")
      return
    }
    onSubmit({ prompt: text, kind, mode, model })
  }

  const surfaceProps = {
    onAddMedia: handleAddMedia,
    onModeSelect: selectMode,
    onPromptChange: handlePromptChange,
    onPromptClear: handlePromptClear,
    kind,
    mode,
    model,
    prompt,
    settings,
  }

  if (isDocked) {
    return (
      <div
        ref={dockRootRef}
        className={cn(styles.dockedRoot(), className)}
        data-slot="prompt-editor-docked"
        data-expanded={expanded}
      >
        {notice ? (
          <p className={styles.dockNotice()} role="status">
            {notice}
          </p>
        ) : null}
        <div className={styles.dockShell()}>
          <PromptEditorMediaRail
            variant="docked"
            expanded={expanded}
            kind={kind}
            onSelect={selectKind}
          />
          <form
            className={cn(styles.dockBar(), dockPanel({ expanded }))}
            onSubmit={handleSubmit}
            aria-label="Docked prompt composer"
            onClick={handleDockClick}
          >
            <PromptEditorSurface
              {...surfaceProps}
              variant="docked"
              expanded={expanded}
              locked={false}
              promptId={dockPromptId}
              promptRef={dockPromptRef}
              onFocusPrompt={handleDockFocus}
              onCollapse={handleCollapse}
            />
          </form>
        </div>
      </div>
    )
  }

  return (
    <form
      ref={inlineFormRef}
      className={cn(styles.root(), className)}
      onSubmit={handleSubmit}
      aria-label="Create with Legopie"
      inert={isInert}
    >
      <div className={styles.layout()}>
        <PromptEditorMediaRail
          variant="inline"
          expanded
          kind={kind}
          onSelect={selectKind}
        />

        <div className={styles.panel()}>
          <PromptEditorSurface
            {...surfaceProps}
            variant="inline"
            expanded
            locked={isInert}
            promptId={promptId}
          />
        </div>
      </div>

      {notice ? (
        <p className={styles.notice()} role="status">
          {notice}
        </p>
      ) : null}
    </form>
  )
}

export { PromptEditor }

export interface PromptEditorDraft {
  kind: PromptEditorKind
  mode: PromptEditorMode
  model: string
  prompt: string
}

export interface PromptEditorProps {
  className?: string
  defaultValue?: PromptEditorValue
  imageModel?: string
  inert?: boolean
  presentation?: "inline" | "docked"
  videoModel?: string
  onSubmit?: (draft: PromptEditorDraft) => void
}

export type {
  PromptEditorKind,
  PromptEditorMode,
} from "./prompt-editor-surface"
export type { PromptEditorValue } from "./prompt-editor-context"
