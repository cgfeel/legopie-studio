interface Props {
  expanded: boolean
  kind: "video" | "image"
  onSelect: (kind: "video" | "image") => void
  variant: "inline" | "docked"
}

function Panel({ expanded, kind, variant, onSelect }: Props) {
  return { expanded, kind, variant, onSelect }
}

function Mixed({ kind: selectedKind, expanded, ...rest }: Props) {
  return { expanded, rest, selectedKind }
}

export { Mixed, Panel }
