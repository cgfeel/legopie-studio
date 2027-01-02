"use client"

import { tv } from "../../lib/utils"
import { KINDS } from "./utils"

import type { PromptEditorKind } from "./utils"
import type { FC } from "react"

const styles = tv({
  base: [
    "relative",
    "flex",
    "h-full",
    "shrink-0",
    "items-center",
    "gap-1",
    "rounded-t-[10px]",
    "px-3",
    "text-xs",
    "font-medium",
    "transition-colors",
    "outline-none",
    "focus-visible:ring-2",
    "focus-visible:ring-ring",
    "disabled:pointer-events-none",
    "disabled:opacity-25",
    "motion-reduce:transition-none",
    "sm:size-[42px]",
    "sm:justify-center",
    "sm:gap-0",
    "sm:rounded-[14px]",
    "sm:px-3",
    "sm:text-sm",
    "sm:duration-[120ms]",
    "sm:ease-[cubic-bezier(0.2,0.8,0.2,1)]",
    "sm:group-hover/rail:w-full",
    "sm:group-hover/rail:justify-start",
    "sm:group-has-[:focus-visible]/rail:w-full",
    "sm:group-has-[:focus-visible]/rail:justify-start",
  ],
  defaultVariants: { active: false },
  slots: {
    fullLable: [
      "shrink-0",
      "text-xs",
      "whitespace-nowrap",
      "sm:inline-block",
      "sm:w-0",
      "sm:overflow-hidden",
      "sm:opacity-0",
      "sm:transition-[opacity,margin]",
      "sm:duration-120",
      "sm:group-hover/rail:ml-2.5",
      "sm:group-hover/rail:w-auto",
      "sm:group-hover/rail:opacity-100",
      "sm:group-has-focus-visible/rail:ml-2.5",
      "sm:group-has-focus-visible/rail:w-auto",
      "sm:group-has-focus-visible/rail:opacity-100",
    ],
    smallLable: [
      "absolute",
      "bottom-0",
      "left-1/2",
      "h-0.5",
      "-translate-x-1/2",
      "rounded-full",
      "bg-foreground",
      "transition-all",
      "duration-300",
      "sm:hidden",
    ],
  },
  variants: {
    active: {
      false: {
        base: [
          "text-white/55",
          "hover:text-foreground",
          "sm:text-white/50",
          "sm:group-hover/rail:text-white",
          "sm:group-has-[:focus-visible]/rail:text-white",
          "sm:hover:bg-white/[0.06]",
          "sm:hover:text-white",
        ],
        smallLable: ["w-0"],
      },
      true: {
        base: [
          "bg-card",
          "font-semibold",
          "text-foreground",
          "sm:rounded-[14px]",
          "sm:bg-foreground",
          "sm:font-medium",
          "sm:text-background",
          "sm:shadow-sm",
        ],
        smallLable: ["w-10"],
      },
    },
  },
})

const MediaKindButtons: FC<MediaKindButtonsProps> = ({ kind, onSelect }) => {
  return (
    <>
      {KINDS.map((option) => {
        const Icon = option.icon
        const active = option.id === kind
        const { base, fullLable, smallLable } = styles({ active })
        return (
          <button
            aria-label={option.label}
            aria-pressed={active}
            className={base()}
            disabled={option.disabled}
            key={option.id}
            title={
              option.disabled ? `${option.label} is coming later` : option.label
            }
            type="button"
            onClick={() => onSelect(option.id as PromptEditorKind)}
          >
            <Icon aria-hidden="true" className="size-4 shrink-0" />
            <span aria-hidden="true" className={fullLable()}>
              {option.label}
            </span>
            <span aria-hidden="true" className={smallLable()} />
          </button>
        )
      })}
    </>
  )
}

export default MediaKindButtons

interface MediaKindButtonsProps {
  kind: PromptEditorKind
  onSelect: (kind: PromptEditorKind) => void
}
