// Shared by export specifier sorting and type-aware value sorting.
export const GROUP_RANK = new Map([
  ["enum", 0],
  ["ordinary", 1],
  ["class", 2],
  ["function", 3],
])
