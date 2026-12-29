type Handler = (value: string) => void

interface CommentedOrder {
  // Keep this comment with handler.
  handler: Handler
  value: number
}

export type { CommentedOrder }
