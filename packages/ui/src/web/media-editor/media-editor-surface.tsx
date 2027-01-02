"use client"

import { ArrowUp, ChevronDown, Plus, RotateCcw } from "lucide-react"
import { Button } from "../../components/button"
import { Textarea } from "../../components/textarea"
import { cn, tv } from "../../lib/utils"
import {
  ImageText,
  Reference,
  Template,
  Transition,
  VideoEdit,
} from "../icons/fill"

import type { PromptEditorKind } from "./utils"
import type { LucideIcon } from "lucide-react"
import type { ReactNode, RefObject } from "react"

const VIDEO_MODES: PromptEditorModeOption[] = [
  { id: "text", label: "Image & Text", icon: ImageText },
  { id: "reference", label: "Reference", icon: Reference },
  { id: "first-last", label: "Transition", icon: Transition },
  { id: "template", label: "Template", icon: Template },
  { id: "edit", label: "Edit", icon: VideoEdit },
]

const IMAGE_MODES: PromptEditorModeOption[] = [
  { id: "text", label: "Text", icon: ImageText },
  { id: "reference", label: "Reference", icon: Reference },
  { id: "edit", label: "Edit", icon: VideoEdit },
]

const PROMPT_LIMIT = 20000

const PLACEHOLDERS: Record<PromptEditorMode, string> = {
  edit: "Describe the change you want to make",
  "first-last": "Describe the motion between the first and last frame",
  reference: "Describe how to use your reference media",
  template: "Describe the template and your idea",
  text: "Describe what you want to create",
}

const editorSurface = tv({
  slots: {
    addMedia:
      "flex size-[60px] shrink-0 items-center justify-center rounded-[14px] border border-dashed border-white/20 bg-white/[0.02] text-white/50 transition-colors hover:border-white/35 hover:bg-white/[0.05] hover:text-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
    body: "flex flex-col px-3 pt-4 pb-2.5",
    counter: "font-mono text-[11px] text-white/35",
    divider: "h-3 w-px shrink-0 bg-white/[0.12]",
    dockCollapse:
      "flex size-7 shrink-0 items-center justify-center rounded-[8px] text-white/45 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
    dockCounter:
      "hidden shrink-0 font-mono text-[11px] text-white/35 sm:inline",
    header: "flex h-12 shrink-0 items-center gap-1 px-3",
    inlineBody:
      "max-sm:rounded-b-xl max-sm:border max-sm:border-t-0 max-sm:border-white/[0.08] max-sm:bg-card/80 max-sm:shadow-[0px_8px_16px_0px_rgba(0,0,0,0.4)] max-sm:backdrop-blur-[50px]",
    inlineHeader:
      "max-sm:h-[54px] max-sm:rounded-tr-xl max-sm:border max-sm:border-b-0 max-sm:border-white/[0.08] max-sm:bg-card/70 max-sm:px-4 max-sm:backdrop-blur-[200px] sm:border-b sm:border-white/[0.06]",
    inputColumn: "flex min-w-0 flex-1 flex-col",
    model: "flex min-w-0 items-center gap-2 text-xs text-foreground/75",
    modes:
      "no-scrollbar flex min-w-0 flex-1 flex-nowrap items-center gap-1.5 overflow-x-auto overflow-y-hidden sm:gap-1",
    prompt:
      "min-h-[53px] flex-1 resize-none rounded-none border-0 bg-transparent p-0 text-sm leading-[22px] text-foreground shadow-none placeholder:text-white/35 focus-visible:border-transparent focus-visible:ring-0 aria-invalid:ring-0 dark:bg-transparent",
    promptMeta: "flex items-center justify-end gap-2 pt-1",
    promptRow: "flex w-full items-start gap-2",
    reset:
      "flex size-5 items-center justify-center rounded-[5px] text-white/35 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
    settings: "flex items-center gap-2 text-xs text-white/60",
    settingsDots: "text-white/30",
    toolbar: "mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2",
    toolbarMeta: "flex min-w-0 items-center gap-2",
  },
})

const styles = editorSurface()

const dockReveal = tv({
  base: "grid overflow-hidden transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
  defaultVariants: { expanded: false },
  variants: {
    expanded: {
      false: "grid-rows-[0fr] opacity-0",
      true: "grid-rows-[1fr] opacity-100",
    },
  },
})

const dockBody = tv({
  base: "flex flex-col transition-[padding] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
  defaultVariants: { expanded: false },
  variants: {
    expanded: {
      false: "p-1.5 sm:p-2",
      true: "px-3 pt-4 pb-2.5",
    },
  },
})

const dockRow = tv({
  base: "flex w-full",
  defaultVariants: { expanded: false },
  variants: {
    expanded: {
      false: "items-center gap-1.5 sm:gap-2",
      true: "items-start gap-2",
    },
  },
})

const dockAdd = tv({
  base: "transition-[width,height] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
  defaultVariants: { expanded: false },
  variants: {
    expanded: {
      false: "size-11",
      true: "size-[60px]",
    },
  },
})

const dockPrompt = tv({
  base: "flex-1 overflow-y-auto transition-[min-height,max-height,padding] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
  defaultVariants: { expanded: false },
  variants: {
    expanded: {
      false: "max-h-28 min-h-11 px-2 py-3",
      true: "max-h-40 min-h-[53px] p-0",
    },
  },
})

const modeTab = tv({
  base: "group/modeTab flex h-12 shrink-0 flex-col items-center justify-center gap-0 rounded-[8px] px-0 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-25 sm:h-7 sm:flex-row sm:gap-1.5 sm:px-2",
  defaultVariants: { active: false },
  variants: {
    active: {
      false: "text-white/55 hover:text-foreground sm:hover:bg-white/[0.04]",
      true: "text-foreground sm:bg-white/[0.06]",
    },
  },
})

const modeIcon = tv({
  base: "flex items-center justify-center transition-opacity",
  defaultVariants: { active: false },
  variants: {
    active: {
      false: "opacity-60 group-hover/modeTab:opacity-100 sm:opacity-100",
      true: "opacity-100",
    },
  },
})

const modeLabel = tv({
  base: "text-xs leading-none whitespace-nowrap",
  defaultVariants: { active: false },
  variants: {
    active: {
      false: "",
      true: "font-semibold sm:font-medium",
    },
  },
})

function PromptModeTabs({
  className,
  kind,
  mode,
  onSelect,
}: PromptModeTabsProps) {
  const modes = kind === "video" ? VIDEO_MODES : IMAGE_MODES
  return (
    <div aria-label="Creation mode" className={className} role="group">
      {modes.map((option) => {
        const Icon = option.icon
        const active = option.id === mode
        return (
          <button
            aria-pressed={active}
            className={modeTab({ active })}
            key={option.id}
            type="button"
            onClick={() => onSelect(option.id)}
          >
            <span className={modeIcon({ active })}>
              <Icon aria-hidden="true" className="size-4 sm:size-3.5" />
            </span>
            <span className={modeLabel({ active })}>{option.label}</span>
          </button>
        )
      })}
    </div>
  )
}

function PromptGenerateButton({ disabled }: PromptGenerateButtonProps) {
  return (
    <Button
      aria-label="Generate"
      className="rounded-full disabled:bg-white/10 disabled:text-white/35 disabled:opacity-100"
      disabled={disabled}
      size="icon-sm"
      type="submit"
    >
      <ArrowUp aria-hidden="true" />
    </Button>
  )
}

function PromptEditorSurface({
  expanded,
  kind,
  locked,
  mode,
  model,
  prompt,
  promptId,
  promptRef,
  settings,
  variant,
  onAddMedia,
  onCollapse,
  onFocusPrompt,
  onModeSelect,
  onPromptChange,
  onPromptClear,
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
      <span aria-live="polite" className={styles.counter()}>
        {prompt.length}/{PROMPT_LIMIT}
      </span>
      <button
        aria-label="Clear prompt"
        className={cn(styles.reset(), !isDocked && "max-sm:hidden")}
        title="Clear prompt"
        type="button"
        onClick={onPromptClear}
      >
        <RotateCcw aria-hidden="true" className="size-3.5" />
      </button>
    </div>
  )

  const header = (
    <div
      className={cn(
        styles.header(),
        isDocked ? "border-b border-white/[0.06]" : styles.inlineHeader()
      )}
    >
      <PromptModeTabs
        className={styles.modes()}
        kind={kind}
        mode={mode}
        onSelect={onModeSelect}
      />
      {isDocked ? (
        <button
          aria-label="Collapse prompt editor"
          className={styles.dockCollapse()}
          title="Collapse prompt editor"
          type="button"
          onClick={onCollapse}
        >
          <ChevronDown aria-hidden="true" className="size-4" />
        </button>
      ) : (
        <button
          aria-label="Clear prompt"
          className={cn(styles.reset(), "shrink-0 sm:hidden")}
          title="Clear prompt"
          type="button"
          onClick={onPromptClear}
        >
          <RotateCcw aria-hidden="true" className="size-3.5" />
        </button>
      )}
    </div>
  )

  const promptRow = (
    <div
      aria-label="Prompt"
      className={isDocked ? dockRow({ expanded }) : styles.promptRow()}
      data-slot="prompt-editor-prompt"
      role="group"
    >
      <button
        aria-label="Add reference media"
        className={cn(styles.addMedia(), isDocked && dockAdd({ expanded }))}
        title="Add reference media"
        type="button"
        onClick={onAddMedia}
      >
        <Plus aria-hidden="true" className="size-5" />
      </button>

      <div className={styles.inputColumn()}>
        <label className="sr-only" htmlFor={promptId}>
          Prompt
        </label>
        <Textarea
          className={cn(
            styles.prompt(),
            isDocked
              ? dockPrompt({ expanded })
              : locked && "h-[53px] flex-none overflow-y-auto"
          )}
          id={promptId}
          maxLength={PROMPT_LIMIT}
          name={isDocked ? undefined : "prompt"}
          placeholder={PLACEHOLDERS[mode]}
          ref={promptRef}
          rows={isDocked ? 1 : 3}
          style={!isDocked && locked ? { fieldSizing: "fixed" } : undefined}
          value={prompt}
          onChange={(event) => onPromptChange(event.target.value)}
          onFocus={isDocked ? onFocusPrompt : undefined}
        />
        {isDocked ? reveal(promptMeta) : promptMeta}
      </div>

      {isDocked && !expanded ? (
        <>
          <span aria-hidden="true" className={styles.dockCounter()}>
            {prompt.length}
          </span>
          <PromptGenerateButton disabled={!prompt.trim()} />
        </>
      ) : null}
    </div>
  )

  const toolbar = (
    <div
      aria-label="Generation settings"
      className={styles.toolbar()}
      data-slot="prompt-editor-toolbar"
      role="group"
    >
      <div className={styles.toolbarMeta()}>
        <span className={styles.model()}>
          <span
            aria-hidden="true"
            className="size-3 rounded-[3px] bg-[linear-gradient(135deg,#ff6b3d,#e4b65c_55%,#8be0c3)]"
          />
          {model}
        </span>
        <span aria-hidden="true" className={styles.divider()} />
        <span className={styles.settings()}>{settings}</span>
      </div>
      {!isDocked || expanded ? (
        <PromptGenerateButton disabled={!prompt.trim()} />
      ) : null}
    </div>
  )

  const body = (
    <div
      className={
        isDocked
          ? dockBody({ expanded })
          : cn(styles.body(), styles.inlineBody())
      }
    >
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

export { PromptEditorSurface }

/**
 * The shared composer body used by both the in-flow editor and the dock. The
 * inline and docked wrappers differ, but the prompt, mode, meta, and toolbar
 * markup is implemented here once.
 */
export interface PromptEditorSurfaceProps {
  expanded: boolean
  kind: PromptEditorKind
  locked: boolean
  mode: PromptEditorMode
  model: string
  prompt: string
  promptId: string
  settings: string
  variant: "inline" | "docked"
  onAddMedia: () => void
  onModeSelect: (mode: PromptEditorMode) => void
  onPromptChange: (value: string) => void
  onPromptClear: () => void
  promptRef?: RefObject<HTMLTextAreaElement | null>
  onCollapse?: () => void
  onFocusPrompt?: () => void
}

export type PromptEditorMode =
  "text" | "reference" | "first-last" | "template" | "edit"

interface PromptEditorModeOption {
  id: PromptEditorMode
  label: string
  icon: LucideIcon
}

interface PromptModeTabsProps {
  kind: PromptEditorKind
  mode: PromptEditorMode
  onSelect: (mode: PromptEditorMode) => void
  className?: string
}

interface PromptGenerateButtonProps {
  disabled: boolean
}
