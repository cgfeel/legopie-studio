import { tv } from "../../lib/utils"

import type { FC, ReactNode } from "react"

const styles = tv({
  base: ["sm:relative"],
  defaultVariants: {
    shape: "inline",
  },
  slots: {
    borderImg: ["h-full", "w-auto"],
    corner: ["relative", "h-full", "shrink-0", "sm:hidden"],
    lastBorder: ["absolute", "top-0", "left-0", "h-full"],
    menubar: [
      "no-scrollbar",
      "flex",
      "h-full",
      "min-w-0",
      "items-center",
      "overflow-x-auto",
      "overflow-y-hidden",
      "rounded-tl-xl",
      "bg-card/90",
      "sm:contents",
    ],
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

const { base, borderImg, corner, lastBorder, menubar, rail } = styles()

const RailCorner: FC<{ className?: string }> = ({ className }) => {
  return (
    <svg
      aria-hidden="true"
      className={borderImg({ className })}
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

// inert: 浏览器让该元素及其后代不可聚焦、不可点击、不可选中，并从无障碍树中移除。
const PromptEditorMediaRail: FC<PromptEditorMediaRailProps> = ({
  expanded,
  lastActive,
  menu,
  variant,
}) => (
  <div className={base({ shape: variant })} inert={!expanded}>
    <div
      aria-label="Media type"
      className={rail()}
      data-slot="prompt-editor-rail"
      role="group"
    >
      <div className={menubar()}>{menu}</div>
      {/**
       * 两个 RailCorner 只是为了在最后一个 tab 激活时把右侧收尾角从半透明换成不透明，
       * 避免和激活项底色产生色差；没有别的功能意义，去掉也不影响使用。
       */}
      <div className={corner()}>
        {lastActive && (
          <div className={lastBorder()}>
            <RailCorner className="text-card" />
          </div>
        )}
        <RailCorner className="text-card/90" />
      </div>
    </div>
  </div>
)

export default PromptEditorMediaRail

/**
 * The media rail column. Inline it reserves the left edge of the composer;
 * docked it is the reveal layer beside the docked bar.
 */
interface PromptEditorMediaRailProps {
  expanded: boolean
  menu: ReactNode
  variant: "inline" | "docked"
  lastActive?: boolean
}
