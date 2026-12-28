"use client"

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
} from "lucide-react"
import { Button } from "../../components/button"
import { Textarea } from "../../components/textarea"
import { cn, tv } from "../../lib/utils"

import type { LucideIcon } from "lucide-react"
import type { ReactNode, RefObject } from "react"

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

const editorSurface = tv({
  slots: {
    railSlot: "relative w-full shrink-0 sm:w-[53px]",
    rail: "group/rail relative flex w-full shrink-0 flex-row items-center justify-center gap-1.5 overflow-hidden rounded-[22px] border border-white/[0.08] bg-[radial-gradient(120%_120%_at_50%_0%,rgba(228,182,92,0.06),transparent_45%),linear-gradient(180deg,rgba(13,28,23,0.97),rgba(7,17,14,0.98))] p-1 shadow-[0_24px_64px_rgba(0,0,0,0.4)] backdrop-blur-xl transition-[width] duration-[120ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none sm:absolute sm:right-0 sm:bottom-0 sm:z-10 sm:h-full sm:max-h-[200px] sm:w-[53px] sm:flex-col sm:rounded-[24px] sm:hover:w-[122px] sm:has-[:focus-visible]:w-[122px]",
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
    dockCollapse:
      "flex size-7 shrink-0 items-center justify-center rounded-[8px] text-white/45 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
    dockCounter:
      "hidden shrink-0 font-mono text-[11px] text-white/35 sm:inline",
  },
})

const styles = editorSurface()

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

function PromptGenerateButton({ disabled }: PromptGenerateButtonProps) {
  return (
    <Button
      type="submit"
      size="icon-sm"
      className="rounded-full disabled:bg-white/10 disabled:text-white/35 disabled:opacity-100"
      aria-label="Generate"
      disabled={disabled}
    >
      <ArrowUp aria-hidden="true" />
    </Button>
  )
}

function PromptEditorMediaRail({
  variant,
  expanded,
  kind,
  onSelect,
}: PromptEditorMediaRailProps) {
  const rail = (
    <div className={styles.rail()}>
      <MediaKindButtons kind={kind} onSelect={onSelect} />
    </div>
  )

  if (variant === "inline") {
    return (
      <div
        className={styles.railSlot()}
        role="group"
        aria-label="Media type"
        data-slot="prompt-editor-rail"
      >
        {rail}
      </div>
    )
  }

  return (
    <div
      className={dockRailReveal({ expanded })}
      role="group"
      aria-label="Media type"
      data-slot="prompt-editor-rail"
      inert={!expanded}
    >
      {rail}
    </div>
  )
}

function PromptEditorSurface({
  variant,
  expanded,
  locked,
  kind,
  mode,
  prompt,
  model,
  settings,
  promptId,
  promptRef,
  onModeSelect,
  onPromptChange,
  onPromptClear,
  onAddMedia,
  onFocusPrompt,
  onCollapse,
}: PromptEditorSurfaceProps) {
  const isDocked = variant === "docked"

  function reveal(children: ReactNode) {
    return (
      <div className={dockReveal({ expanded })}>
        <div className="min-h-0 overflow-hidden" inert={!expanded}>
          {children}
        </div>
      </div>
    )
  }

  const promptMeta = (
    <div className={styles.promptMeta()}>
      <span className={styles.counter()} aria-live="polite">
        {prompt.length}/{PROMPT_LIMIT}
      </span>
      <button
        type="button"
        className={styles.reset()}
        aria-label="Clear prompt"
        title="Clear prompt"
        onClick={onPromptClear}
      >
        <RotateCcw className="size-3.5" aria-hidden="true" />
      </button>
    </div>
  )

  const header = (
    <div className={styles.header()}>
      <PromptModeTabs
        className={styles.modes()}
        kind={kind}
        mode={mode}
        onSelect={onModeSelect}
      />
      {isDocked ? (
        <button
          type="button"
          className={styles.dockCollapse()}
          aria-label="Collapse prompt editor"
          title="Collapse prompt editor"
          onClick={onCollapse}
        >
          <ChevronDown className="size-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  )

  const promptRow = (
    <div
      className={isDocked ? dockRow({ expanded }) : styles.promptRow()}
      role="group"
      aria-label="Prompt"
      data-slot="prompt-editor-prompt"
    >
      <button
        type="button"
        className={cn(styles.addMedia(), isDocked && dockAdd({ expanded }))}
        aria-label="Add reference media"
        title="Add reference media"
        onClick={onAddMedia}
      >
        <Plus className="size-5" aria-hidden="true" />
      </button>

      <div className={styles.inputColumn()}>
        <label className="sr-only" htmlFor={promptId}>
          Prompt
        </label>
        <Textarea
          ref={promptRef}
          id={promptId}
          name={isDocked ? undefined : "prompt"}
          rows={isDocked ? 1 : 3}
          value={prompt}
          maxLength={PROMPT_LIMIT}
          placeholder={PLACEHOLDERS[mode]}
          className={cn(
            styles.prompt(),
            isDocked
              ? dockPrompt({ expanded })
              : locked && "h-[53px] flex-none overflow-y-auto"
          )}
          style={!isDocked && locked ? { fieldSizing: "fixed" } : undefined}
          onFocus={isDocked ? onFocusPrompt : undefined}
          onChange={(event) => onPromptChange(event.target.value)}
        />
        {isDocked ? reveal(promptMeta) : promptMeta}
      </div>

      {isDocked && !expanded ? (
        <>
          <span className={styles.dockCounter()} aria-hidden="true">
            {prompt.length}
          </span>
          <PromptGenerateButton disabled={!prompt.trim()} />
        </>
      ) : null}
    </div>
  )

  const toolbar = (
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
      {!isDocked || expanded ? (
        <PromptGenerateButton disabled={!prompt.trim()} />
      ) : null}
    </div>
  )

  const body = (
    <div className={isDocked ? dockBody({ expanded }) : styles.body()}>
      {promptRow}
      {isDocked ? reveal(toolbar) : toolbar}
    </div>
  )

  return (
    <>
      {isDocked ? reveal(header) : header}
      {body}
    </>
  )
}

export { PromptEditorMediaRail, PromptEditorSurface }

/**
 * The media rail column. Inline it reserves the left edge of the composer;
 * docked it is the reveal layer beside the docked bar.
 */
export interface PromptEditorMediaRailProps {
  variant: "inline" | "docked"
  expanded: boolean
  kind: PromptEditorKind
  onSelect: (kind: PromptEditorKind) => void
}

/**
 * The shared composer body used by both the in-flow editor and the dock. The
 * inline and docked wrappers differ, but the prompt, mode, meta, and toolbar
 * markup is implemented here once.
 */
export interface PromptEditorSurfaceProps {
  variant: "inline" | "docked"
  expanded: boolean
  locked: boolean
  kind: PromptEditorKind
  mode: PromptEditorMode
  prompt: string
  model: string
  settings: string
  promptId: string
  promptRef?: RefObject<HTMLTextAreaElement | null>
  onModeSelect: (mode: PromptEditorMode) => void
  onPromptChange: (value: string) => void
  onPromptClear: () => void
  onAddMedia: () => void
  onFocusPrompt?: () => void
  onCollapse?: () => void
}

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

interface MediaKindButtonsProps {
  kind: PromptEditorKind
  onSelect: (kind: PromptEditorKind) => void
}

interface PromptModeTabsProps {
  kind: PromptEditorKind
  mode: PromptEditorMode
  className?: string
  onSelect: (mode: PromptEditorMode) => void
}

interface PromptGenerateButtonProps {
  disabled: boolean
}
