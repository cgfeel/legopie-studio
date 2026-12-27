import { bindingNames } from "./lib/binding-names.js"

// 数字 < 大写字符 < 小写字符，从小到大排，如果是中文，中文 - Unicode 排序
const collator = new Intl.Collator("en", { sensitivity: "base" })
const GROUP_RANK = new Map([
  ["enum", 0],
  ["ordinary", 1],
  ["class", 2],
  ["function", 3],
])

function nameOf(specifier) {
  const exported = specifier.exported
  if (!exported) return ""

  return exported.type === "Identifier" ? exported.name : String(exported.value)
}

function compareNames(a, b) {
  const diff = collator.compare(a, b)
  return (
    (diff !== 0 ? diff : undefined) ??
    (a < b ? -1 : undefined) ??
    (a > b ? 1 : 0)
  )
}

// 每个 Ast 返回的节点
// {
//   type: "ExportDefaultDeclaration",
//   declaration: {
//     type: "ClassDeclaration",
//     id: { type: "Identifier", name: "Foo" },
//     body: { type: "ClassBody", body: [] },
//     // 还有 superClass、implements 等字段
//   },
// }

// localKinds
// Map {
//   "a"     => "ordinary",
//   "b"     => "ordinary",
//   "arrow" => "ordinary",
//   "f"     => "function",
//   "C"     => "class",
//   "E"     => "enum",
// }

function collectLocalKinds(program) {
  const kinds = new Map()

  for (const statement of program.body) {
    let declaration

    if (statement.type === "ExportNamedDeclaration") {
      // 具名导出
      declaration = statement.declaration
    } else if (statement.type === "ExportDefaultDeclaration") {
      const candidate = statement.declaration
      if (
        candidate?.type === "FunctionDeclaration" ||
        candidate?.type === "ClassDeclaration"
      ) {
        // 匿名导出不记录
        declaration = candidate
      }
    } else {
      declaration = statement
    }

    if (!declaration) continue

    if (declaration.type === "VariableDeclaration") {
      for (const declarator of declaration.declarations) {
        for (const name of bindingNames(declarator.id)) {
          if (!kinds.has(name)) kinds.set(name, "ordinary")
        }
      }
      continue
    }

    if (
      declaration.type === "FunctionDeclaration" ||
      declaration.type === "ClassDeclaration" ||
      declaration.type === "TSEnumDeclaration" ||
      declaration.type === "TSInterfaceDeclaration" ||
      declaration.type === "TSTypeAliasDeclaration"
    ) {
      const id = declaration.id
      if (id?.type !== "Identifier") continue

      const kind =
        declaration.type === "FunctionDeclaration"
          ? "function"
          : declaration.type === "ClassDeclaration"
            ? "class"
            : declaration.type === "TSEnumDeclaration"
              ? "enum"
              : "type"

      if (!kinds.has(id.name)) kinds.set(id.name, kind)
    }
  }

  return kinds
}

function groupOfSpecifier(specifier, localKinds) {
  if (specifier.exportKind === "type") return undefined
  if (specifier.local?.type !== "Identifier") return undefined

  const kind = localKinds.get(specifier.local.name)
  return GROUP_RANK.has(kind) ? kind : undefined
}

/**
 * Named export specifiers must follow the required group order and be sorted
 * A→Z within each group.
 *
 * @type {import("eslint").Rule.RuleModule}
 */
const rule = {
  meta: {
    type: "layout",
    docs: {
      description:
        "Require named export specifiers to follow the export group order and A→Z sorting.",
    },
    fixable: "code",
    schema: [],
    messages: {
      // 不按声明种类分组，只检查导出名是否按 A→Z 排序，比如 re-export、type-only 或无法分组的情况。
      unsorted: "Named export specifiers must be sorted A→Z.",
      // 先按 enum → ordinary value → class → function 分组，组内再按 A→Z。
      unsortedGroups:
        "Named export specifiers must follow enum → value → class → function order, with A→Z within each group.",
    },
  },
  create(context) {
    const sourceCode = context.sourceCode
    const localKinds = collectLocalKinds(sourceCode.ast)

    return {
      ExportNamedDeclaration(node) {
        // export { b, a }        // specifiers: [b, a]
        // export { b, a } from "./x" // specifiers: [b, a]
        // export const a = 1     // specifiers: []
        // export interface I {}  // specifiers: []
        if (node.specifiers.length < 2) return

        // 导出的不是 type, 不是来自第三方 export {} from 'xx'，每一个都是指定范围
        const grouped =
          node.exportKind !== "type" &&
          !node.source &&
          node.specifiers.every(
            (specifier) => groupOfSpecifier(specifier, localKinds) !== undefined
          )

        // 根据导出的类型进行排序
        const compareSpecifiers = grouped
          ? (a, b) => {
              const aRank = GROUP_RANK.get(groupOfSpecifier(a, localKinds))
              const bRank = GROUP_RANK.get(groupOfSpecifier(b, localKinds))
              return aRank - bRank || compareNames(nameOf(a), nameOf(b))
            }
          : (a, b) => compareNames(nameOf(a), nameOf(b))

        const sorted = [...node.specifiers].sort(compareSpecifiers)
        const isSorted = node.specifiers.every(
          (specifier, index) => specifier === sorted[index]
        )

        // 如果排序后没有变化直接返回
        if (isSorted) return

        // 否则发送报告
        context.report({
          node,
          messageId: grouped ? "unsortedGroups" : "unsorted",
          fix(fixer) {
            // 如果 export 内部有注释放弃自动排序
            if (sourceCode.getCommentsInside(node).length > 0) return null

            const first = node.specifiers[0]
            const last = node.specifiers[node.specifiers.length - 1]

            // 范围，替换的代码
            return fixer.replaceTextRange(
              [first.range[0], last.range[1]],
              sorted
                .map((specifier) => sourceCode.getText(specifier))
                .join(", ")
            )
          },
        })
      },
    }
  },
}

export default rule
