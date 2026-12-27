const CATEGORY_ORDER = [
  ["const", "const"],
  ["const-enum", "const enum"],
  ["let", "let"],
  ["var", "var"],
  ["function", "function"],
  ["class", "class"],
  ["export-all", "export * from"],
  ["export-values", "export {}"],
  ["export-default", "export default"],
  ["export-interface", "export interface"],
  ["export-enum", "export enum"],
  ["export-type", "export type"],
  ["interface", "interface"],
  ["enum", "enum"],
  ["type", "type"],
]

// 只存索引，索引即排序
const CATEGORY_RANK = new Map(
  CATEGORY_ORDER.map(([category], index) => [category, index])
)
const CATEGORY_LABEL = new Map(CATEGORY_ORDER)

// 这些类别的相对顺序不能自动改变，避免改变初始化顺序。
const UNSAFE_ORDER_CATEGORIES = new Set([
  "const",
  "const-enum",
  "let",
  "var",
  "class",
  "enum",
  "export-default",
  "export-enum",
])

// 所有的分类参考 CATEGORY_RANK 的 key
function categoryOf(node) {
  // 默认导出
  if (node.type === "ExportDefaultDeclaration") return "export-default"
  if (node.type === "ExportAllDeclaration") {
    // export * from xxx or export type * from xxx
    return node.exportKind === "type" ? "export-type" : "export-all"
  }

  if (node.type === "ExportNamedDeclaration") {
    // 具名导出根据类型来判定，但是要排除 export const, function interface 等，由下面判定
    const declaration = node.declaration
    if (!declaration) {
      return node.exportKind === "type" ? "export-type" : "export-values"
    }

    // 注意 ExportNamedDeclaration 条件内部，只判定具名导出
    switch (declaration.type) {
      case "VariableDeclaration":
        // 即 const / let / var
        return declaration.kind
      case "FunctionDeclaration":
        return "function"
      case "ClassDeclaration":
        return "class"
      case "TSInterfaceDeclaration":
        return "export-interface"
      case "TSTypeAliasDeclaration":
        return "export-type"
      case "TSEnumDeclaration":
        return "export-enum"
      default:
        return null
    }
  }

  switch (node.type) {
    case "VariableDeclaration":
      // 即 const / let / var
      return node.kind
    case "FunctionDeclaration":
      return "function"
    case "ClassDeclaration":
      return "class"
    case "TSInterfaceDeclaration":
      return "interface"
    case "TSTypeAliasDeclaration":
      return "type"
    case "TSEnumDeclaration":
      return node.const ? "const-enum" : "enum"
    default:
      return null
  }
}

/**
 * Require top-level statements to follow the module category order.
 *
 * @type {import("eslint").Rule.RuleModule}
 */
const rule = {
  meta: {
    type: "layout",
    docs: {
      description:
        "Require top-level statements to follow the module statement category order.",
    },
    fixable: "code",
    schema: [],
    messages: {
      order: "Top-level {{current}} must come before {{previous}}.",
    },
  },
  create(context) {
    return {
      Program(node) {
        let reported = false
        let highestRank = -1
        let highestLabel = ""

        for (const statement of node.body) {
          // 先判断是否为已知类别语句，不是跳过
          const category = categoryOf(statement)
          if (!category) continue

          // 再获取当前语句的排序，不存在跳过
          const rank = CATEGORY_RANK.get(category)
          if (rank === undefined) continue

          // 如果排序存在乱序发送报告，尝试一次排序
          if (rank < highestRank) {
            const report = {
              node: statement,
              messageId: "order",
              data: {
                current: CATEGORY_LABEL.get(category),
                previous: highestLabel,
              },
            }
            // 尝试一次排序
            if (!reported) {
              const fix = buildOrderFix(context.sourceCode, node)
              if (fix) report.fix = fix
              reported = true
            }
            // 发送报告给 eslint，由 eslint 进行修复
            context.report(report)
            continue
          }

          highestRank = rank
          highestLabel = CATEGORY_LABEL.get(category)
        }
      },
    }
  },
}

function buildOrderFix(sourceCode, program) {
  const entries = program.body.map((statement) => {
    const category = categoryOf(statement)
    const rank = category ? CATEGORY_RANK.get(category) : undefined
    return { statement, category, rank }
  })

  // 排序的语句＜2，不自动排序
  const known = entries.filter((entry) => entry.rank !== undefined)
  if (known.length < 2) return null

  const firstKnownIndex = entries.findIndex((entry) => entry.rank !== undefined)
  if (firstKnownIndex < 0) return null

  if (
    entries.slice(firstKnownIndex).some((entry) => entry.rank === undefined)
  ) {
    // 从第一条已知类别语句开始，找到一条不符合排序的语句，跳过自动排序
    return null
  }

  // 开头是注释不自动排序，因为这可能是整个文件的注释
  if (
    firstKnownIndex === 0 &&
    sourceCode.getCommentsBefore(program.body[0]).length > 0
  ) {
    return null
  }

  // UNSAFE_ORDER_CATEGORIES 内的类别相对顺序已经乱序 → 仍报告错误，但不自动修复
  let lastUnsafeRank = -1
  for (const entry of known) {
    if (!UNSAFE_ORDER_CATEGORIES.has(entry.category)) continue
    if (entry.rank < lastUnsafeRank) return null
    lastUnsafeRank = entry.rank
  }

  // 排序后，每个位置上的语句节点对象是否和排序前相同。相同则不自动排序
  const sorted = [...known].sort((a, b) => a.rank - b.rank)
  if (
    sorted.every((entry, index) => entry.statement === known[index].statement)
  ) {
    return null
  }

  // prefix 包含第一条已知类别语句之前的所有顶层语句，如果存在获取最后一个字符的顺序
  const prefix = entries.slice(0, firstKnownIndex)
  const prefixEnd = prefix.length
    ? prefix[prefix.length - 1].statement.range[1]
    : 0
  const chunks = new Map()

  // 将已知类别的语句，包括前面的注释作为一整个代码段塞入一个 map 中
  for (const entry of known) {
    const comments = sourceCode.getCommentsBefore(entry.statement)
    const commentText = comments
      .map((comment) => sourceCode.getText(comment))
      .join("\n")
    const body = sourceCode.getText(entry.statement)
    chunks.set(entry.statement, commentText ? `${commentText}\n${body}` : body)
  }

  // 定义要替换的范围，lastStatement 是代码最后一个字符，replacement 是排序后新的代码
  // prefixEnd 如果在已经类别语句之前存在字符，那么需要换 2 行
  const lastStatement = program.body[program.body.length - 1]
  const replacement = `${
    prefixEnd > 0 ? "\n\n" : ""
  }${sorted.map((entry) => chunks.get(entry.statement)).join("\n\n")}`

  // fixer 对象 replaceTextRange 参数，第一个是替换代码的范围，第二个为替换的文本
  return (fixer) =>
    fixer.replaceTextRange([prefixEnd, lastStatement.range[1]], replacement)
}

export default rule
