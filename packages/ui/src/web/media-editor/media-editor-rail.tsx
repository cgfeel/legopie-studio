import { tv } from "../../lib/utils"
import MediaKindButtons from "./media-kind-buttons"
import { KINDS } from "./utils"

import type { PromptEditorKind } from "./utils"
import type { FC } from "react"

const styles = tv({
  base: ["sm:relative"],
  defaultVariants: {
    shape: "inline",
  },
  slots: {
    rail: [
      "group/rail",
      "absolute",
      "top-0",
      "left-0",
      "z-10",
      "flex",
      "h-10",
      "max-w-full",
      "shrink-0",
      "-translate-y-full",
      "items-center",
      "sm:top-auto",
      "sm:right-0",
      "sm:bottom-0",
      "sm:left-auto",
      "sm:h-full",
      "sm:max-h-[200px]",
      "sm:w-[53px]",
      "sm:max-w-none",
      "sm:translate-y-0",
      "sm:flex-col",
      "sm:justify-center",
      "sm:gap-1.5",
      "sm:overflow-hidden",
      "sm:rounded-[24px]",
      "sm:border",
      "sm:border-white/[0.08]",
      "sm:bg-[radial-gradient(120%_120%_at_50%_0%,rgba(228,182,92,0.06),transparent_45%),linear-gradient(180deg,rgba(13,28,23,0.97),rgba(7,17,14,0.98))]",
      "sm:p-1",
      "sm:shadow-[0_24px_64px_rgba(0,0,0,0.4)]",
      "sm:backdrop-blur-xl",
      "sm:transition-[width]",
      "sm:duration-[120ms]",
      "sm:ease-[cubic-bezier(0.2,0.8,0.2,1)]",
      "sm:hover:w-[122px]",
      "sm:has-[:focus-visible]:w-[122px]",
      "sm:motion-reduce:transition-none",
    ],
  },
  variants: {
    shape: {
      docked: {
        base: [
          "shrink-0",
          "opacity-100",
          "inert:pointer-events-none",
          "inert:opacity-0",
          "transition-[opacity]",
          "duration-200",
          "ease-[cubic-bezier(0.16,1,0.3,1)]",
          "motion-reduce:transition-none",
          "sm:mr-1.5",
          "sm:w-[53px]",
        ],
      },
      inline: {
        base: [
          "contents",
          "sm:col-start-1",
          "sm:col-end-2",
          "sm:row-start-1",
          "sm:row-end-2",
          "sm:block",
        ],
      },
    },
  },
})

const { base, rail } = styles()

const RailCorner: FC<{ className?: string }> = ({ className }) => {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 30 40"
    >
      <path
        d="M2.536 0c4.93 0 9.34 3.578 11.052 8.97l6.087 19.163C21.354 33.418 25.205 39.75 30 39.999H0V0z"
        fill="currentColor"
      />
    </svg>
  )
}

const PromptEditorMediaRail: FC<PromptEditorMediaRailProps> = ({
  expanded,
  kind,
  variant,
  onSelect,
}) => {
  const lastActive = KINDS[KINDS.length - 1]?.id === kind

  // inert: 浏览器让该元素及其后代不可聚焦、不可点击、不可选中，并从无障碍树中移除。
  return (
    <div className={base({ shape: variant })} inert={!expanded}>
      <div
        aria-label="Media type"
        className={rail()}
        data-slot="prompt-editor-rail"
        role="group"
      >
        <div className="no-scrollbar flex h-full min-w-0 items-center overflow-x-auto overflow-y-hidden rounded-tl-xl bg-card/90 sm:contents">
          <MediaKindButtons kind={kind} onSelect={onSelect} />
        </div>
        <div className="relative h-full shrink-0 sm:hidden">
          {lastActive ? (
            <div className="absolute top-0 left-0 h-full">
              <RailCorner className="h-full w-auto text-card" />
            </div>
          ) : null}
          <RailCorner className="h-full w-auto text-card/90" />
        </div>
      </div>
    </div>
  )
}

export default PromptEditorMediaRail

/**
 * The media rail column. Inline it reserves the left edge of the composer;
 * docked it is the reveal layer beside the docked bar.
 */
interface PromptEditorMediaRailProps {
  expanded: boolean
  kind: PromptEditorKind
  variant: "inline" | "docked"
  onSelect: (kind: PromptEditorKind) => void
}
