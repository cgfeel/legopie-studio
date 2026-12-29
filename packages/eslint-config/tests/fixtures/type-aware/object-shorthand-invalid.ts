const same = 1
const handler = (value: string) => value

const shorthandFirst = {
  same,
  handler: handler,
}

const shorthandUnsorted = {
  explicit: 1,
  handler,
  same,
}

export { shorthandFirst, shorthandUnsorted }
