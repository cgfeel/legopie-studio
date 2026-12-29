type Handler = (value: string) => void

interface TypeAwareOrder {
  handler: Handler
  value: number
}

interface OptionalFirst {
  note?: string
  alpha: string
}

type LiteralType = {
  handler: Handler
  value: number
}

export type { LiteralType, OptionalFirst, TypeAwareOrder }
