// 数字 < 大写字符 < 小写字符，从小到大排，如果是中文，中文 - Unicode 排序
const collator = new Intl.Collator("en", { sensitivity: "base" })

export function compareNames(a, b) {
  const diff = collator.compare(a, b)
  return (
    (diff !== 0 ? diff : undefined) ??
    (a < b ? -1 : undefined) ??
    (a > b ? 1 : 0)
  )
}
