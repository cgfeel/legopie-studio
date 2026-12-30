enum Status {
  Ready = "ready",
}

class Box {
  value = 1
}

type Handler = (value: string) => void

interface PanelProps {
  box: Box
  disabled?: boolean
  handler: Handler
  label: string
  onClick: Handler
  status: Status
  value: string
}

declare function Panel(props: PanelProps): null

const base = { label: "base" }
const handler: Handler = () => {}

const element = (
  <Panel
    {...base}
    status={Status.Ready}
    label="label"
    value="value"
    box={new Box()}
    onClick={handler}
    disabled
  />
)

export { element }
