const base = { alpha: 1, beta: 2 }
const extra = { gamma: 3 }
const shorthand = 4

const sorted = {
  ...base,
  ...extra,
  count: 1,
  shorthand,
}

export { sorted }
