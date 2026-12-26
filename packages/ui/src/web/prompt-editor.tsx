"use client"

import { useId, useState, type FormEvent } from "react"
import {
  ArrowUp,
  AudioLines,
  Bot,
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
    layout: "flex w-full flex-col gap-1.5 sm:flex-row",
    rail: "flex shrink-0 flex-row items-center gap-1.5 rounded-[22px] border border-white/[0.08] bg-white/[0.025] p-1.5 sm:w-[53px] sm:flex-col sm:self-stretch sm:rounded-[24px]",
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
  },
})

const railButton = tv({
  base: "flex size-[42px] shrink-0 items-center justify-center rounded-[14px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-25",
  variants: {
    active: {
      true: "bg-foreground text-background shadow-sm",
      false: "text-white/50 hover:bg-white/[0.06] hover:text-white",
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
 * generation runtime is not connected yet.
 */
export function PromptEditor({
  className,
  imageModel = "Qwen-Image 3.0",
  videoModel = "Wan 3.0 Video Prime",
  onSubmit,
}: PromptEditorProps) {
  const promptId = useId()
  const styles = editor()
  const [kind, setKind] = useState<PromptEditorKind>("video")
  const [mode, setMode] = useState<PromptEditorMode>("text")
  const [prompt, setPrompt] = useState("")
  const [notice, setNotice] = useState<string | null>(null)

  const modes = kind === "video" ? VIDEO_MODES : IMAGE_MODES
  const model = kind === "video" ? videoModel : imageModel
  const settings = kind === "video" ? VIDEO_SETTINGS : IMAGE_SETTINGS

  function selectKind(next: PromptEditorKind) {
    setKind(next)
    setMode("text")
    setNotice(null)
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
    <form
      className={cn(styles.root(), className)}
      onSubmit={handleSubmit}
      aria-label="Create with Legopie"
    >
      <div className={styles.layout()}>
        <div className={styles.rail()} role="group" aria-label="Media type">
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
                  option.disabled
                    ? `${option.label} is coming later`
                    : option.label
                }
                onClick={() => selectKind(option.id as PromptEditorKind)}
              >
                <Icon className="size-4" aria-hidden="true" />
              </button>
            )
          })}
        </div>

        <div className={styles.panel()}>
          <div className={styles.header()}>
            <div
              className={styles.modes()}
              role="group"
              aria-label="Creation mode"
            >
              {modes.map((option) => {
                const Icon = option.icon
                return (
                  <button
                    key={option.id}
                    type="button"
                    className={modeTab({ active: option.id === mode })}
                    aria-pressed={option.id === mode}
                    onClick={() => {
                      setMode(option.id)
                      setNotice(null)
                    }}
                  >
                    <Icon className="size-3.5" aria-hidden="true" />
                    {option.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className={styles.body()}>
            <div className={styles.promptRow()}>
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
                <Textarea
                  id={promptId}
                  name="prompt"
                  rows={3}
                  value={prompt}
                  maxLength={PROMPT_LIMIT}
                  placeholder={PLACEHOLDERS[mode]}
                  className={styles.prompt()}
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

            <div className={styles.toolbar()}>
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

      {notice ? (
        <p className={styles.notice()} role="status">
          {notice}
        </p>
      ) : null}
    </form>
  )
}
