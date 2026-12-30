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
  status: Status
  value: string
}

declare function Panel(props: PanelProps): null

const base = { label: "base" }
const handler: Handler = () => {}

const element = (
  <Panel
    value="value"
    onClick={handler}
    disabled
    {...base}
    label="label"
    box={new Box()}
    status={Status.Ready}
  />
)

export { element }
