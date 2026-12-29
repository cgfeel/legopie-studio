type Handler = (value: string) => void

type InlineOrder = { handler: Handler; value: number }

export type { InlineOrder }
