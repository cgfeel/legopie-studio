"use client"

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
} from "react"
import { createPortal } from "react-dom"

import { cn, tv } from "../lib/utils"
import {
  PromptEditorMediaRail,
  PromptEditorSurface,
  type PromptEditorKind,
  type PromptEditorMode,
} from "./prompt-editor-surface"

export type {
  PromptEditorKind,
  PromptEditorMode,
} from "./prompt-editor-surface"

const VIDEO_SETTINGS = "720p · 16:9 · 5s · 1"
const IMAGE_SETTINGS = "1024 × 1024 · 1"

const editorChrome = tv({
  slots: {
    root: "mx-auto w-full max-w-[820px]",
    layout: "flex w-full flex-col gap-1.5 sm:min-h-[200px] sm:flex-row",
    panel:
      "min-w-0 flex-1 overflow-hidden rounded-[24px] border border-white/[0.08] bg-[radial-gradient(130%_120%_at_50%_0%,rgba(228,182,92,0.07),transparent_45%),linear-gradient(180deg,rgba(13,28,23,0.96),rgba(7,17,14,0.98))] shadow-[0_36px_90px_-52px_rgba(0,0,0,0.95)] backdrop-blur-xl",
    notice: "mt-2 text-center text-xs text-white/40",
    dockRoot:
      "pointer-events-none fixed inset-x-0 bottom-4 z-40 flex animate-in flex-col items-center gap-2 px-4 duration-200 ease-out fade-in-0 slide-in-from-bottom-2 motion-reduce:animate-none sm:bottom-6 sm:px-8",
    dockShell:
      "pointer-events-auto relative flex w-full max-w-[820px] items-stretch justify-center",
    dockBar:
      "min-w-0 flex-1 overflow-hidden rounded-[22px] border border-white/[0.1] bg-[radial-gradient(120%_140%_at_50%_0%,rgba(228,182,92,0.08),transparent_42%),linear-gradient(180deg,rgba(13,28,23,0.97),rgba(7,17,14,0.99))] shadow-[0_24px_70px_-28px_rgba(0,0,0,0.95)] backdrop-blur-xl",
    dockNotice:
      "rounded-full border border-white/[0.08] bg-[#0a1713]/95 px-3 py-1 text-xs text-white/55 shadow-[0_12px_30px_-18px_rgba(0,0,0,0.9)] backdrop-blur",
  },
})

const dockPanel = tv({
  base: "transition-[min-height] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
  variants: {
    expanded: {
      true: "min-h-[200px]",
      false: "min-h-0",
    },
  },
  defaultVariants: { expanded: false },
})

export interface PromptEditorDraft {
  kind: PromptEditorKind
  mode: PromptEditorMode
  model: string
  prompt: string
}

export interface PromptEditorProps {
  className?: string
  imageModel?: string
  videoModel?: string
  onSubmit?: (draft: PromptEditorDraft) => void
}

/**
 * Prompt composer modeled on the PixVerse creator: media rail, creation mode
 * strip, prompt canvas, and a compact model/settings toolbar.
 *
 * The inline form stays in the document flow because its geometry drives the
 * dock trigger and preserves page height. When the editor scrolls out of view,
 * a portaled dock mirrors the same shared surface and draft state. The two DOM
 * mounts are intentional; the editor content itself is not duplicated.
 *
 * The prompt, media kind, and mode are local state. The generate button emits a
 * draft through `onSubmit`; while no handler is wired it reports that the local
 * generation runtime is not connected yet.
 */
export function PromptEditor({
  className,
  imageModel = "Qwen-Image 3.0",
  videoModel = "Wan 3.0 Video Prime",
  onSubmit,
}: PromptEditorProps) {
  const promptId = useId()
  const dockPromptId = `${promptId}-dock`
  const rootRef = useRef<HTMLFormElement>(null)
  const dockRef = useRef<HTMLDivElement>(null)
  const dockPromptRef = useRef<HTMLTextAreaElement>(null)
  const dockedRef = useRef(false)
  const styles = editorChrome()
  const [docked, setDocked] = useState(false)
  const [dockExpanded, setDockExpanded] = useState(false)
  const [kind, setKind] = useState<PromptEditorKind>("video")
  const [mode, setMode] = useState<PromptEditorMode>("text")
  const [prompt, setPrompt] = useState("")
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    const form = rootRef.current
    if (!form) return
    const editorForm: HTMLFormElement = form
    let frame: number | null = null

    function updateDocked(node: HTMLFormElement) {
      const rect = node.getBoundingClientRect()
      const atBottom =
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 1
      const partiallyOut = rect.top < 0
      // Short pages cannot always scroll the editor fully out. Once the page
      // bottoms out and the editor has started leaving, keep the dock available.
      // Once shown, keep it until the editor's top edge returns so viewport
      // resizes, such as opening DevTools, cannot dismiss it.
      const nextDocked = dockedRef.current
        ? partiallyOut
        : rect.bottom <= 0 || (atBottom && partiallyOut)
      dockedRef.current = nextDocked
      setDocked(nextDocked)
      if (!nextDocked) setDockExpanded(false)
    }

    function scheduleDockedUpdate() {
      if (frame !== null) return
      frame = requestAnimationFrame(() => {
        frame = null
        updateDocked(editorForm)
      })
    }

    updateDocked(editorForm)
    scheduleDockedUpdate()
    window.addEventListener("scroll", scheduleDockedUpdate, { passive: true })
    window.addEventListener("resize", scheduleDockedUpdate)
    const resizeObserver = new ResizeObserver(scheduleDockedUpdate)
    resizeObserver.observe(editorForm)
    const documentObserver = new ResizeObserver(scheduleDockedUpdate)
    documentObserver.observe(document.documentElement)
    return () => {
      if (frame !== null) cancelAnimationFrame(frame)
      window.removeEventListener("scroll", scheduleDockedUpdate)
      window.removeEventListener("resize", scheduleDockedUpdate)
      resizeObserver.disconnect()
      documentObserver.disconnect()
    }
  }, [])

  useEffect(() => {
    if (!docked || !dockExpanded) return
    function handlePointerDown(event: PointerEvent) {
      if (dockRef.current && !dockRef.current.contains(event.target as Node)) {
        setDockExpanded(false)
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setDockExpanded(false)
    }
    function handleScroll() {
      setDockExpanded(false)
    }
    document.addEventListener("pointerdown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
      window.removeEventListener("scroll", handleScroll)
    }
  }, [docked, dockExpanded])

  const model = kind === "video" ? videoModel : imageModel
  const settings = kind === "video" ? VIDEO_SETTINGS : IMAGE_SETTINGS

  function selectKind(next: PromptEditorKind) {
    setKind(next)
    setMode("text")
    setNotice(null)
  }

  function selectMode(next: PromptEditorMode) {
    setMode(next)
    setNotice(null)
  }

  function handlePromptChange(value: string) {
    setPrompt(value)
    setNotice(null)
  }

  function handlePromptClear() {
    setPrompt("")
  }

  function handleAddMedia() {
    setNotice("Reference media is not connected yet.")
  }

  function handleDockClick(event: MouseEvent<HTMLFormElement>) {
    if (dockExpanded) return
    const target = event.target as HTMLElement | null
    if (!target || target.closest("button")) return
    setDockExpanded(true)
    dockPromptRef.current?.focus()
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = prompt.trim()
    if (!text) return
    if (!onSubmit) {
      setNotice("Generation is not connected yet.")
      return
    }
    onSubmit({ kind, mode, model, prompt: text })
  }

  const surfaceProps = {
    kind,
    mode,
    prompt,
    model,
    settings,
    onModeSelect: selectMode,
    onPromptChange: handlePromptChange,
    onPromptClear: handlePromptClear,
    onAddMedia: handleAddMedia,
  }

  return (
    <>
      <form
        ref={rootRef}
        className={cn(styles.root(), className)}
        onSubmit={handleSubmit}
        aria-label="Create with Legopie"
        inert={docked}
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
              locked={docked}
              promptId={promptId}
            />
          </div>
        </div>

        {notice && !docked ? (
          <p className={styles.notice()} role="status">
            {notice}
          </p>
        ) : null}
      </form>

      {docked
        ? createPortal(
            <div
              ref={dockRef}
              className={styles.dockRoot()}
              data-slot="prompt-editor-dock"
              data-expanded={dockExpanded}
            >
              {notice ? (
                <p className={styles.dockNotice()} role="status">
                  {notice}
                </p>
              ) : null}
              <div className={styles.dockShell()}>
                <PromptEditorMediaRail
                  variant="docked"
                  expanded={dockExpanded}
                  kind={kind}
                  onSelect={selectKind}
                />
                <form
                  className={cn(
                    styles.dockBar(),
                    dockPanel({ expanded: dockExpanded })
                  )}
                  onSubmit={handleSubmit}
                  aria-label="Docked prompt composer"
                  onClick={handleDockClick}
                >
                  <PromptEditorSurface
                    {...surfaceProps}
                    variant="docked"
                    expanded={dockExpanded}
                    locked={false}
                    promptId={dockPromptId}
                    promptRef={dockPromptRef}
                    onFocusPrompt={() => setDockExpanded(true)}
                    onCollapse={() => setDockExpanded(false)}
                  />
                </form>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  )
}
