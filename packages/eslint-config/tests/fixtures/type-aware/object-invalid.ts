type Handler = (value: string) => void

const handler: Handler = () => {}

const unsorted = {
  handler,
  value: 1,
}

export { unsorted }
