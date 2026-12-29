enum Status {
  Ready = "ready",
}

class Box {
  value = 1
}

type Handler = (value: string) => void

const label = "label"
const count = 1
const box = new Box()
const handler: Handler = () => {}
const status = Status.Ready

const sorted = {
  statusValue: status,
  alphaValue: 1,
  countValue: count,
  labelValue: label,
  boxValue: box,
  handlerValue: handler,
  status,
  count,
  label,
  box,
  handler,
}

export { sorted }
