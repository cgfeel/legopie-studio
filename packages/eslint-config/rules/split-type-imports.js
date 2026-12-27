function renderNamedSpecifier(specifier) {
  const { imported, local } = specifier
  return local.name === imported.name
    ? imported.name
    : `${imported.name} as ${local.name}`
}

// import Foo from "./foo"
//   parts = ["Foo"]

// import * as ns from "./foo"
//   parts = ["* as ns"]

// import Foo, * as ns from "./foo"
//   parts = ["Foo", "* as ns"]

// import { baz } from "./foo"
//   parts = ["{ baz }"]

// import Foo, { baz } from "./foo"
//   parts = ["Foo", "{ baz }"]
function renderImportClause(specifiers) {
  const parts = []
  const named = []
  let defaultSpecifier
  let namespaceSpecifier

  for (const specifier of specifiers) {
    if (specifier.type === "ImportDefaultSpecifier") {
      defaultSpecifier = specifier
    } else if (specifier.type === "ImportNamespaceSpecifier") {
      namespaceSpecifier = specifier
    } else {
      named.push(specifier)
    }
  }

  if (defaultSpecifier) parts.push(defaultSpecifier.local.name)
  if (namespaceSpecifier) parts.push(`* as ${namespaceSpecifier.local.name}`)
  if (named.length) {
    parts.push(`{ ${named.map(renderNamedSpecifier).join(", ")} }`)
  }

  return parts.join(", ")
}

/**
 * Split inline type specifiers into a separate import type declaration.
 *
 * @type {import("eslint").Rule.RuleModule}
 */
const rule = {
  meta: {
    type: "layout",
    docs: {
      description:
        "Split inline type specifiers into a separate import type declaration.",
    },
    fixable: "code",
    schema: [],
    messages: {
      split: "Split type imports and value imports.",
      convert: "Convert value import with only type specifiers to import type.",
    },
  },
  create(context) {
    const sourceCode = context.sourceCode

    return {
      ImportDeclaration(node) {
        // import type { Foo } from "./foo" // node.importKind === "type"
        // import { type Foo } from "./foo" // node.importKind === "value"
        if (node.importKind !== "value") return

        const typeSpecifiers = []
        const valueSpecifiers = []

        // 默认导入：import Foo from "./foo"
        // {
        //   type: "ImportDefaultSpecifier",
        //   local: { type: "Identifier", name: "Foo" }
        // }

        // // 命名空间导入：import * as ns from "./foo"
        // {
        //   type: "ImportNamespaceSpecifier",
        //   local: { type: "Identifier", name: "ns" }
        // }

        // // 具名导入：import { baz } from "./foo"
        // {
        //   type: "ImportSpecifier",
        //   imported: { type: "Identifier", name: "baz" },
        //   local: { type: "Identifier", name: "baz" },
        //   importKind: "value"
        // }
        for (const specifier of node.specifiers) {
          if (
            specifier.type === "ImportSpecifier" &&
            specifier.importKind === "type"
          ) {
            typeSpecifiers.push(specifier)
          } else {
            valueSpecifiers.push(specifier)
          }
        }

        // 不需要分离
        if (typeSpecifiers.length === 0) return

        // 报错文案根据分离的情况决定是转换还是分开导入
        const hasTypeOnlySpecifiers = valueSpecifiers.length === 0
        const report = {
          node,
          messageId: hasTypeOnlySpecifiers ? "convert" : "split",
        }

        // 只有 import 内部没有注释才会自动修正
        if (sourceCode.getCommentsInside(node).length === 0) {
          report.fix = (fixer) => {
            // import { type Foo } from "./foo"
            // node.source.value = "./foo"
            // node.source.raw   = '"./foo"'
            const source = node.source.raw
            const typeText = `import type { ${typeSpecifiers
              .map(renderNamedSpecifier)
              .join(", ")} } from ${source}`

            // 如果只替换 type，那么将整个 import 语句退换
            if (hasTypeOnlySpecifiers) {
              return fixer.replaceText(node, typeText)
            }

            // 导入 value
            const valueText = `import ${renderImportClause(
              valueSpecifiers
            )} from ${source}`

            return fixer.replaceText(node, `${typeText}\n${valueText}`)
          }
        }

        context.report(report)
      },
    }
  },
}

export default rule
