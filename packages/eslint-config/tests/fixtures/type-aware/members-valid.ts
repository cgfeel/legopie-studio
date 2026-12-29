enum Status {
  Ready = "ready",
}

class Box {
  value = 1
}

type Handler = (value: string) => void

interface Ordered {
  status: Status
  alpha: string
  value: number
  box: Box
  handler: Handler
  optionalStatus?: Status
  optionalAlpha?: string
  optionalBox?: Box
  optionalHandler?: Handler
}

type OrderedLiteral = {
  status: Status
  alpha: string
  value: number
  box: Box
  handler: Handler
  optionalStatus?: Status
  optionalAlpha?: string
  optionalBox?: Box
  optionalHandler?: Handler
}

export type { Ordered, OrderedLiteral }
