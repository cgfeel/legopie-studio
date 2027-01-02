"use client"

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import { cn, tv } from "../../lib/utils"
import { toast } from "../toast"
import { EMPTY_DOCK_STORE } from "./dockStore"
import {
  DEFAULT_PROMPT_EDITOR_VALUE,
  usePromptEditorContext,
} from "./media-editor-context"
import PromptEditorMediaRail from "./media-editor-rail"
import { PromptEditorSurface } from "./media-editor-surface"
import MediaKindButtons from "./media-kind-buttons"
import { KINDS } from "./utils"

import type { PromptEditorValue } from "./media-editor-context"
import type { PromptEditorMode } from "./media-editor-surface"
import type { PromptEditorKind } from "./utils"
import type { FormEvent, MouseEvent } from "react"

const VIDEO_SETTINGS = "720p · 16:9 · 5s · 1"
const IMAGE_SETTINGS = "1024 × 1024 · 1"

const editorChrome = tv({
  slots: {
    dockBar:
      "min-w-0 flex-1 overflow-hidden rounded-[22px] border border-white/[0.1] bg-[radial-gradient(120%_140%_at_50%_0%,rgba(228,182,92,0.08),transparent_42%),linear-gradient(180deg,rgba(13,28,23,0.97),rgba(7,17,14,0.99))] shadow-[0_24px_70px_-28px_rgba(0,0,0,0.95)] backdrop-blur-xl",
    dockedRoot:
      "pointer-events-auto flex w-full max-w-[820px] flex-col items-center gap-2",
    dockShell:
      "pointer-events-auto relative flex w-full max-w-[820px] items-stretch justify-center",
    layout:
      "relative flex w-full flex-col gap-1.5 sm:grid sm:min-h-[200px] sm:grid-cols-[53px_minmax(0,1fr)] sm:gap-x-1 sm:gap-y-0",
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
  inert: inertProp,
  className,
  defaultValue = DEFAULT_PROMPT_EDITOR_VALUE,
  imageModel = "Qwen-Image 3.0",
  presentation = "inline",
  videoModel = "Wan 3.0 Video Prime",
  onSubmit,
}: PromptEditorProps) {
  const promptId = useId()
  const dockPromptId = `${promptId}-dock`
  const shared = usePromptEditorContext()

  const [localValue, setLocalValue] = useState(defaultValue)
  const {
    setValue: setSharedValue,
    store = EMPTY_DOCK_STORE,
    value = localValue,
  } = shared ?? {}

  const visible = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot
  )

  const inlineFormRef = useRef<HTMLFormElement>(null)
  const dockRootRef = useRef<HTMLDivElement>(null)
  const dockPromptRef = useRef<HTMLTextAreaElement>(null)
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
  }

  function selectMode(next: PromptEditorMode) {
    updateValue({ ...value, mode: next })
  }

  function handlePromptChange(next: string) {
    updateValue({ ...value, prompt: next })
  }

  function handlePromptClear() {
    updateValue({ ...value, prompt: "" })
  }

  function handleAddMedia() {
    toast.add({ title: "Reference media is not connected yet." })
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
      toast.add({ title: "Generation is not connected yet." })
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

  const lastActive = useMemo(() => KINDS[KINDS.length - 1]?.id === kind, [kind])

  if (isDocked) {
    return (
      <div
        className={cn(styles.dockedRoot(), className)}
        data-expanded={expanded}
        data-slot="prompt-editor-docked"
        ref={dockRootRef}
      >
        <div className={styles.dockShell()}>
          <PromptEditorMediaRail
            expanded={expanded}
            lastActive={lastActive}
            menu={<MediaKindButtons kind={kind} onSelect={selectKind} />}
            variant="docked"
          />
          <form
            aria-label="Docked prompt composer"
            className={cn(styles.dockBar(), dockPanel({ expanded }))}
            onClick={handleDockClick}
            onSubmit={handleSubmit}
          >
            <PromptEditorSurface
              {...surfaceProps}
              expanded={expanded}
              locked={false}
              promptId={dockPromptId}
              promptRef={dockPromptRef}
              variant="docked"
              onCollapse={handleCollapse}
              onFocusPrompt={handleDockFocus}
            />
          </form>
        </div>
      </div>
    )
  }

  return (
    <form
      aria-label="Create with Legopie"
      className={cn(styles.root(), className)}
      inert={isInert}
      ref={inlineFormRef}
      onSubmit={handleSubmit}
    >
      <div className={styles.layout()}>
        <PromptEditorMediaRail
          lastActive={lastActive}
          menu={<MediaKindButtons kind={kind} onSelect={selectKind} />}
          variant="inline"
          expanded
        />

        <div className={styles.panel()}>
          <PromptEditorSurface
            {...surfaceProps}
            locked={isInert}
            promptId={promptId}
            variant="inline"
            expanded
          />
        </div>
      </div>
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

export type { PromptEditorMode } from "./media-editor-surface"
export type { PromptEditorValue } from "./media-editor-context"
