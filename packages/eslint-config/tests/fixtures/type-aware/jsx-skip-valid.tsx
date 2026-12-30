interface PanelProps {
  label: string
  value: string
}

declare function Panel(props: PanelProps): null

const duplicate = <Panel value="a" value="b" label="label" />

export { duplicate }
