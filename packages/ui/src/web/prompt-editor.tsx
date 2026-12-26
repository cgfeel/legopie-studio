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
import {
  ArrowUp,
  AudioLines,
  Bot,
  ChevronDown,
  Clapperboard,
  GalleryHorizontalEnd,
  ImageIcon,
  Images,
  LayoutTemplate,
  PencilLine,
  Plus,
  RotateCcw,
  TypeIcon,
  type LucideIcon,
} from "lucide-react"

import { Button } from "../components/button"
import { Textarea } from "../components/textarea"
import { cn, tv } from "../lib/utils"

export type PromptEditorKind = "video" | "image"

export type PromptEditorMode =
  "text" | "reference" | "first-last" | "template" | "edit"

interface PromptEditorModeOption {
  id: PromptEditorMode
  label: string
  icon: LucideIcon
}

interface PromptEditorKindOption {
  id: "video" | "image" | "audio" | "agent"
  label: string
  icon: LucideIcon
  disabled?: boolean
}

const VIDEO_MODES: PromptEditorModeOption[] = [
  { id: "text", label: "Text", icon: TypeIcon },
  { id: "reference", label: "Reference", icon: Images },
  { id: "first-last", label: "First / Last", icon: GalleryHorizontalEnd },
  { id: "template", label: "Template", icon: LayoutTemplate },
  { id: "edit", label: "Edit", icon: PencilLine },
]

const IMAGE_MODES: PromptEditorModeOption[] = [
  { id: "text", label: "Text", icon: TypeIcon },
  { id: "reference", label: "Reference", icon: Images },
  { id: "edit", label: "Edit", icon: PencilLine },
]

const KINDS: PromptEditorKindOption[] = [
  { id: "video", label: "Video", icon: Clapperboard },
  { id: "image", label: "Image", icon: ImageIcon },
  { id: "audio", label: "Audio", icon: AudioLines, disabled: true },
  { id: "agent", label: "Agent", icon: Bot, disabled: true },
]

const PROMPT_LIMIT = 20000

const PLACEHOLDERS: Record<PromptEditorMode, string> = {
  text: "Describe what you want to create",
  reference: "Describe how to use your reference media",
  "first-last": "Describe the motion between the first and last frame",
  template: "Describe the template and your idea",
  edit: "Describe the change you want to make",
}

const VIDEO_SETTINGS = "720p · 16:9 · 5s · 1"
const IMAGE_SETTINGS = "1024 × 1024 · 1"

const editor = tv({
  slots: {
    root: "mx-auto w-full max-w-[820px]",
    layout: "flex w-full flex-col gap-1.5 sm:min-h-[200px] sm:flex-row",
    railSlot: "relative w-full shrink-0 sm:w-[53px]",
    rail: "group/rail relative flex w-full shrink-0 flex-row items-center justify-center gap-1.5 overflow-hidden rounded-[22px] border border-white/[0.08] bg-[radial-gradient(120%_120%_at_50%_0%,rgba(228,182,92,0.06),transparent_45%),linear-gradient(180deg,rgba(13,28,23,0.97),rgba(7,17,14,0.98))] p-1 shadow-[0_24px_64px_rgba(0,0,0,0.4)] backdrop-blur-xl transition-[width] duration-[120ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none sm:absolute sm:right-0 sm:bottom-0 sm:z-10 sm:h-full sm:max-h-[200px] sm:w-[53px] sm:flex-col sm:rounded-[24px] sm:hover:w-[122px] sm:has-[:focus-visible]:w-[122px]",
    panel:
      "min-w-0 flex-1 overflow-hidden rounded-[24px] border border-white/[0.08] bg-[radial-gradient(130%_120%_at_50%_0%,rgba(228,182,92,0.07),transparent_45%),linear-gradient(180deg,rgba(13,28,23,0.96),rgba(7,17,14,0.98))] shadow-[0_36px_90px_-52px_rgba(0,0,0,0.95)] backdrop-blur-xl",
    header: "flex h-12 items-center gap-1 border-b border-white/[0.06] px-3",
    modes:
      "no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto",
    body: "flex flex-col px-3 pt-4 pb-2.5",
    promptRow: "flex w-full items-start gap-2",
    addMedia:
      "flex size-[60px] shrink-0 items-center justify-center rounded-[14px] border border-dashed border-white/20 bg-white/[0.02] text-white/50 transition-colors hover:border-white/35 hover:bg-white/[0.05] hover:text-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
    inputColumn: "flex min-w-0 flex-1 flex-col",
    prompt:
      "min-h-[53px] flex-1 resize-none rounded-none border-0 bg-transparent p-0 text-sm leading-[22px] text-foreground shadow-none placeholder:text-white/35 focus-visible:border-transparent focus-visible:ring-0 aria-invalid:ring-0 dark:bg-transparent",
    promptMeta: "flex items-center justify-end gap-2 pt-1",
    counter: "font-mono text-[11px] text-white/35",
    reset:
      "flex size-5 items-center justify-center rounded-[5px] text-white/35 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
    toolbar: "mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2",
    toolbarMeta: "flex min-w-0 items-center gap-2",
    model: "flex min-w-0 items-center gap-2 text-xs text-foreground/75",
    divider: "h-3 w-px shrink-0 bg-white/[0.12]",
    settings: "flex items-center gap-2 text-xs text-white/60",
    settingsDots: "text-white/30",
    notice: "mt-2 text-center text-xs text-white/40",
    dockRoot:
      "pointer-events-none fixed inset-x-0 bottom-4 z-40 flex animate-in flex-col items-center gap-2 px-4 duration-200 ease-out fade-in-0 slide-in-from-bottom-2 motion-reduce:animate-none sm:bottom-6 sm:px-8",
    dockShell:
      "pointer-events-auto relative flex w-full max-w-[820px] items-stretch justify-center",
    dockBar:
      "min-w-0 flex-1 overflow-hidden rounded-[22px] border border-white/[0.1] bg-[radial-gradient(120%_140%_at_50%_0%,rgba(228,182,92,0.08),transparent_42%),linear-gradient(180deg,rgba(13,28,23,0.97),rgba(7,17,14,0.99))] shadow-[0_24px_70px_-28px_rgba(0,0,0,0.95)] backdrop-blur-xl",
    dockCollapse:
      "flex size-7 shrink-0 items-center justify-center rounded-[8px] text-white/45 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
    dockCounter:
      "hidden shrink-0 font-mono text-[11px] text-white/35 sm:inline",
    dockNotice:
      "rounded-full border border-white/[0.08] bg-[#0a1713]/95 px-3 py-1 text-xs text-white/55 shadow-[0_12px_30px_-18px_rgba(0,0,0,0.9)] backdrop-blur",
  },
})

const dockReveal = tv({
  base: "grid overflow-hidden transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
  variants: {
    expanded: {
      true: "grid-rows-[1fr] opacity-100",
      false: "grid-rows-[0fr] opacity-0",
    },
  },
  defaultVariants: { expanded: false },
})

const dockRailReveal = tv({
  base: "relative hidden shrink-0 opacity-0 transition-[opacity] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none sm:mr-1.5 sm:block sm:w-[53px]",
  variants: {
    expanded: {
      true: "opacity-100",
      false: "pointer-events-none opacity-0",
    },
  },
  defaultVariants: { expanded: false },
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

const dockBody = tv({
  base: "flex flex-col transition-[padding] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
  variants: {
    expanded: {
      true: "px-3 pt-4 pb-2.5",
      false: "p-1.5 sm:p-2",
    },
  },
  defaultVariants: { expanded: false },
})

const dockRow = tv({
  base: "flex w-full",
  variants: {
    expanded: {
      true: "items-start gap-2",
      false: "items-center gap-1.5 sm:gap-2",
    },
  },
  defaultVariants: { expanded: false },
})

const dockAdd = tv({
  base: "transition-[width,height] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
  variants: {
    expanded: {
      true: "size-[60px]",
      false: "size-11",
    },
  },
  defaultVariants: { expanded: false },
})

const dockPrompt = tv({
  base: "flex-1 overflow-y-auto transition-[min-height,max-height,padding] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
  variants: {
    expanded: {
      true: "max-h-40 min-h-[53px] p-0",
      false: "max-h-28 min-h-11 px-2 py-3",
    },
  },
  defaultVariants: { expanded: false },
})

const railButton = tv({
  base: "flex size-[42px] shrink-0 items-center justify-center rounded-[14px] px-3 transition-[color,background-color,width] duration-[120ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-25 motion-reduce:transition-none sm:group-hover/rail:w-full sm:group-hover/rail:justify-start sm:group-has-[:focus-visible]/rail:w-full sm:group-has-[:focus-visible]/rail:justify-start",
  variants: {
    active: {
      true: "bg-foreground text-background shadow-sm",
      false:
        "text-white/50 hover:bg-white/[0.06] hover:text-white sm:group-hover/rail:text-white sm:group-has-[:focus-visible]/rail:text-white",
    },
  },
  defaultVariants: { active: false },
})

const modeTab = tv({
  base: "flex h-7 shrink-0 items-center gap-1.5 rounded-[8px] px-2 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-25",
  variants: {
    active: {
      true: "bg-white/[0.06] text-foreground",
      false: "text-white/55 hover:bg-white/[0.04] hover:text-foreground",
    },
  },
  defaultVariants: { active: false },
})

interface MediaKindButtonsProps {
  kind: PromptEditorKind
  onSelect: (kind: PromptEditorKind) => void
}

function MediaKindButtons({ kind, onSelect }: MediaKindButtonsProps) {
  return (
    <>
      {KINDS.map((option) => {
        const Icon = option.icon
        const active = option.id === kind
        return (
          <button
            key={option.id}
            type="button"
            className={railButton({ active })}
            aria-label={option.label}
            aria-pressed={active}
            disabled={option.disabled}
            title={
              option.disabled ? `${option.label} is coming later` : option.label
            }
            onClick={() => onSelect(option.id as PromptEditorKind)}
          >
            <Icon className="size-4" aria-hidden="true" />
            <span
              aria-hidden="true"
              className="hidden w-0 shrink-0 overflow-hidden text-sm whitespace-nowrap opacity-0 motion-reduce:transition-none sm:inline-block sm:transition-[opacity,margin] sm:duration-[120ms] sm:group-hover/rail:ml-2.5 sm:group-hover/rail:w-auto sm:group-hover/rail:opacity-100 sm:group-has-[:focus-visible]/rail:ml-2.5 sm:group-has-[:focus-visible]/rail:w-auto sm:group-has-[:focus-visible]/rail:opacity-100"
            >
              {option.label}
            </span>
          </button>
        )
      })}
    </>
  )
}

interface PromptModeTabsProps {
  kind: PromptEditorKind
  mode: PromptEditorMode
  className?: string
  onSelect: (mode: PromptEditorMode) => void
}

function PromptModeTabs({
  kind,
  mode,
  className,
  onSelect,
}: PromptModeTabsProps) {
  const modes = kind === "video" ? VIDEO_MODES : IMAGE_MODES
  return (
    <div className={className} role="group" aria-label="Creation mode">
      {modes.map((option) => {
        const Icon = option.icon
        return (
          <button
            key={option.id}
            type="button"
            className={modeTab({ active: option.id === mode })}
            aria-pressed={option.id === mode}
            onClick={() => onSelect(option.id)}
          >
            <Icon className="size-3.5" aria-hidden="true" />
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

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
 * The prompt, media kind, and mode are local state. The generate button emits a
 * draft through `onSubmit`; while no handler is wired it reports that the local
 * generation runtime is not connected yet. Once the editor scrolls above the
 * viewport, a compact prompt bar docks to the bottom edge and keeps the same
 * draft state. Focusing that bar expands it into the docked editor with the
 * media rail, mode strip, and model toolbar.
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
  const styles = editor()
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
          <div
            className={styles.railSlot()}
            role="group"
            aria-label="Media type"
            data-slot="prompt-editor-rail"
          >
            <div className={styles.rail()}>
              <MediaKindButtons kind={kind} onSelect={selectKind} />
            </div>
          </div>

          <div className={styles.panel()}>
            <div className={styles.header()}>
              <PromptModeTabs
                className={styles.modes()}
                kind={kind}
                mode={mode}
                onSelect={selectMode}
              />
            </div>

            <div className={styles.body()}>
              <div
                className={styles.promptRow()}
                role="group"
                aria-label="Prompt"
                data-slot="prompt-editor-prompt"
              >
                <button
                  type="button"
                  className={styles.addMedia()}
                  aria-label="Add reference media"
                  title="Add reference media"
                  onClick={() =>
                    setNotice("Reference media is not connected yet.")
                  }
                >
                  <Plus className="size-5" aria-hidden="true" />
                </button>

                <div className={styles.inputColumn()}>
                  <label className="sr-only" htmlFor={promptId}>
                    Prompt
                  </label>
                  {/* The mirroring dock keeps this offscreen editor inert; freeze
                      its height so typing in the dock cannot push the editor
                      back into view and dismiss the dock. */}
                  <Textarea
                    id={promptId}
                    name="prompt"
                    rows={3}
                    value={prompt}
                    maxLength={PROMPT_LIMIT}
                    placeholder={PLACEHOLDERS[mode]}
                    className={cn(
                      styles.prompt(),
                      docked && "h-[53px] flex-none overflow-y-auto"
                    )}
                    style={docked ? { fieldSizing: "fixed" } : undefined}
                    onChange={(event) => {
                      setPrompt(event.target.value)
                      setNotice(null)
                    }}
                  />
                  <div className={styles.promptMeta()}>
                    <span className={styles.counter()} aria-live="polite">
                      {prompt.length}/{PROMPT_LIMIT}
                    </span>
                    <button
                      type="button"
                      className={styles.reset()}
                      aria-label="Clear prompt"
                      title="Clear prompt"
                      onClick={() => setPrompt("")}
                    >
                      <RotateCcw className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              <div
                className={styles.toolbar()}
                role="group"
                aria-label="Generation settings"
                data-slot="prompt-editor-toolbar"
              >
                <div className={styles.toolbarMeta()}>
                  <span className={styles.model()}>
                    <span
                      aria-hidden="true"
                      className="size-3 rounded-[3px] bg-[linear-gradient(135deg,#ff6b3d,#e4b65c_55%,#8be0c3)]"
                    />
                    {model}
                  </span>
                  <span className={styles.divider()} aria-hidden="true" />
                  <span className={styles.settings()}>{settings}</span>
                </div>

                <Button
                  type="submit"
                  size="icon-sm"
                  className="rounded-full disabled:bg-white/10 disabled:text-white/35 disabled:opacity-100"
                  aria-label="Generate"
                  disabled={!prompt.trim()}
                >
                  <ArrowUp aria-hidden="true" />
                </Button>
              </div>
            </div>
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
                <div
                  className={dockRailReveal({ expanded: dockExpanded })}
                  role="group"
                  aria-label="Media type"
                  data-slot="prompt-editor-rail"
                  inert={!dockExpanded}
                >
                  <div className={styles.rail()}>
                    <MediaKindButtons kind={kind} onSelect={selectKind} />
                  </div>
                </div>
                <form
                  className={cn(
                    styles.dockBar(),
                    dockPanel({ expanded: dockExpanded })
                  )}
                  onSubmit={handleSubmit}
                  aria-label="Docked prompt composer"
                  onClick={handleDockClick}
                >
                  <div className={dockReveal({ expanded: dockExpanded })}>
                    <div
                      className="min-h-0 overflow-hidden"
                      inert={!dockExpanded}
                    >
                      <div className={styles.header()}>
                        <PromptModeTabs
                          className={styles.modes()}
                          kind={kind}
                          mode={mode}
                          onSelect={selectMode}
                        />
                        <button
                          type="button"
                          className={styles.dockCollapse()}
                          aria-label="Collapse prompt editor"
                          title="Collapse prompt editor"
                          onClick={() => setDockExpanded(false)}
                        >
                          <ChevronDown className="size-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className={dockBody({ expanded: dockExpanded })}>
                    <div
                      className={dockRow({ expanded: dockExpanded })}
                      role="group"
                      aria-label="Prompt"
                      data-slot="prompt-editor-prompt"
                    >
                      <button
                        type="button"
                        className={cn(
                          styles.addMedia(),
                          dockAdd({ expanded: dockExpanded })
                        )}
                        aria-label="Add reference media"
                        title="Add reference media"
                        onClick={() =>
                          setNotice("Reference media is not connected yet.")
                        }
                      >
                        <Plus className="size-5" aria-hidden="true" />
                      </button>

                      <div className={styles.inputColumn()}>
                        <label className="sr-only" htmlFor={dockPromptId}>
                          Prompt
                        </label>
                        <Textarea
                          ref={dockPromptRef}
                          id={dockPromptId}
                          rows={1}
                          value={prompt}
                          maxLength={PROMPT_LIMIT}
                          placeholder={PLACEHOLDERS[mode]}
                          className={cn(
                            styles.prompt(),
                            dockPrompt({ expanded: dockExpanded })
                          )}
                          onFocus={() => setDockExpanded(true)}
                          onChange={(event) => {
                            setPrompt(event.target.value)
                            setNotice(null)
                          }}
                        />
                        <div
                          className={dockReveal({
                            expanded: dockExpanded,
                          })}
                        >
                          <div
                            className="min-h-0 overflow-hidden"
                            inert={!dockExpanded}
                          >
                            <div className={styles.promptMeta()}>
                              <span
                                className={styles.counter()}
                                aria-live="polite"
                              >
                                {prompt.length}/{PROMPT_LIMIT}
                              </span>
                              <button
                                type="button"
                                className={styles.reset()}
                                aria-label="Clear prompt"
                                title="Clear prompt"
                                onClick={() => setPrompt("")}
                              >
                                <RotateCcw
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>

                      {dockExpanded ? null : (
                        <>
                          <span
                            className={styles.dockCounter()}
                            aria-hidden="true"
                          >
                            {prompt.length}
                          </span>
                          <Button
                            type="submit"
                            size="icon-sm"
                            className="rounded-full disabled:bg-white/10 disabled:text-white/35 disabled:opacity-100"
                            aria-label="Generate"
                            disabled={!prompt.trim()}
                          >
                            <ArrowUp aria-hidden="true" />
                          </Button>
                        </>
                      )}
                    </div>

                    <div className={dockReveal({ expanded: dockExpanded })}>
                      <div
                        className="min-h-0 overflow-hidden"
                        inert={!dockExpanded}
                      >
                        <div
                          className={styles.toolbar()}
                          role="group"
                          aria-label="Generation settings"
                          data-slot="prompt-editor-toolbar"
                        >
                          <div className={styles.toolbarMeta()}>
                            <span className={styles.model()}>
                              <span
                                aria-hidden="true"
                                className="size-3 rounded-[3px] bg-[linear-gradient(135deg,#ff6b3d,#e4b65c_55%,#8be0c3)]"
                              />
                              {model}
                            </span>
                            <span
                              className={styles.divider()}
                              aria-hidden="true"
                            />
                            <span className={styles.settings()}>
                              {settings}
                            </span>
                          </div>
                          {dockExpanded ? (
                            <Button
                              type="submit"
                              size="icon-sm"
                              className="rounded-full disabled:bg-white/10 disabled:text-white/35 disabled:opacity-100"
                              aria-label="Generate"
                              disabled={!prompt.trim()}
                            >
                              <ArrowUp aria-hidden="true" />
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </div>
                </form>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  )
}
