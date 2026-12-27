import { bindingNames } from "./lib/binding-names.js"

const RUNTIME_DECLARATION_TYPES = new Set([
  "VariableDeclaration",
  "FunctionDeclaration",
  "ClassDeclaration",
  "TSEnumDeclaration",
])

function declarationNames(declaration) {
  if (declaration.type === "VariableDeclaration") {
    return declaration.declarations.flatMap((declarator) =>
      bindingNames(declarator.id)
    )
  }

  return declaration.id?.type === "Identifier" ? [declaration.id.name] : []
}

/**
 * Disallow inline exports of runtime values.
 *
 * @type {import("eslint").Rule.RuleModule}
 */
const rule = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow inline exports of runtime values.",
    },
    schema: [
      {
        type: "object",
        properties: {
          allowExportNames: {
            type: "array",
            items: { type: "string" },
            uniqueItems: true,
          },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      inline:
        "Runtime values must not use inline exports; use a separate `export { ... }` block.",
    },
  },
  create(context) {
    // 提供一个业务排除检查的清单
    const allowed = new Set(context.options[0]?.allowExportNames ?? [])

    return {
      ExportNamedDeclaration(node) {
        // 非顶层不做检查
        if (node.parent?.type !== "Program") return
        // 类型不做检查
        if (node.source || node.exportKind === "type") return
        // 这条具名导出只有导出清单，没有内联声明，不做检查
        if (!node.declaration) return
        // 不在变量，函数，类，枚举不做检查
        if (!RUNTIME_DECLARATION_TYPES.has(node.declaration.type)) return
        // 环境声明 declare 不检查
        if (node.declaration.declare) return

        // 遍历具名导出的对象，例如 export const a = 1, c = 2，如果都符合排除的范围，不做检查
        const names = declarationNames(node.declaration)
        if (names.length > 0 && names.every((name) => allowed.has(name))) return

        // 否则上报错误
        context.report({ node, messageId: "inline" })
      },
    }
  },
}

export default rule
