const source = { alpha: 1, beta: 2 }

const { ...rest, alpha } = source

export { alpha, rest }
