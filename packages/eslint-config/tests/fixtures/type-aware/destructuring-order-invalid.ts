interface PromptEditorMediaRailProps {
  expanded: boolean
  kind: "video" | "image"
  onSelect: (kind: "video" | "image") => void
  variant: "inline" | "docked"
}

function PromptEditorMediaRail({
  variant,
  expanded,
  kind,
  onSelect,
}: PromptEditorMediaRailProps) {
  return { expanded, kind, variant, onSelect }
}

function Mixed({
  expanded,
  kind: selectedKind,
  ...rest
}: PromptEditorMediaRailProps) {
  return { expanded, rest, selectedKind }
}

export { Mixed, PromptEditorMediaRail }
