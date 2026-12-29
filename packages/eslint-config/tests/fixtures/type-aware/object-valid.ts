enum Status {
  Ready = "ready",
}

class Box {
  value = 1
}

type Handler = (value: string) => void

const handler: Handler = () => {}

function helper() {}

const sorted = {
  status: Status.Ready,
  alpha: 1,
  value: 2,
  box: new Box(),
  handler,
  helper,
}

export { sorted }
