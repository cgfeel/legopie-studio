import { AudioLines, Bot, ImageIcon } from "lucide-react"
import { VideoPlay } from "../icons/fill"

import type { LucideIcon } from "lucide-react"

const KINDS: PromptEditorKindOption[] = [
  { id: "video", label: "Video", icon: VideoPlay },
  { id: "image", label: "Image", icon: ImageIcon },
  { disabled: true, id: "audio", label: "Audio", icon: AudioLines },
  { disabled: true, id: "agent", label: "Agent", icon: Bot },
]

export { KINDS }

export type PromptEditorKind = "video" | "image"

interface PromptEditorKindOption {
  id: "video" | "image" | "audio" | "agent"
  label: string
  icon: LucideIcon
  disabled?: boolean
}
