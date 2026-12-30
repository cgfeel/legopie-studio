type Handler = (value: string) => void

const handler: Handler = () => {}

const unsorted = {
  // Keep this comment with handler.
  handler,
  value: 1,
}

export { unsorted }
