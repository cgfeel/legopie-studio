import ts from "typescript"

import { compareNames } from "./lib/compare-names.js"
import { GROUP_RANK } from "./lib/group-rank.js"
import { classifyType, getTypeServices } from "./lib/type-groups.js"

// node: ESTree 节点
// entries：sortableEntries 返回的原始成员条目数组
// 对 entries 复制后按 rank、name 排好序的数组
// ESLint 的 SourceCode 对象
function buildReplacement(node, entries, sorted, sourceCode) {
  // 被排序的这个 interface/type literal 内部有注释时，不自动修复。
  if (sourceCode.getCommentsInside(node).length > 0) return null

  // 当 estree 中获取的属性数量，不等于标记后的属性数量，不自动修复。
  const members = membersOf(node)
  if (members.length !== entries.length) return null

  // 获取所有属性的代码，如果末尾有结束符号，去掉
  const memberTexts = members.map((member) => sourceCode.getText(member))
  const bodies = memberTexts.map((text) =>
    trailingDelimiter(text) ? text.slice(0, -1) : text
  )

  // 拿到首尾属性，获取范围判断是否为多行属性
  const first = members[0]
  const last = members[members.length - 1]
  const multiline = sourceCode.text
    .slice(first.range[0], last.range[1])
    .includes("\n")

  // 获取除最后一个成员外的成员，每行属性的换行符，判断是否有 , 是否有 ;
  const delimiters = memberTexts
    .slice(0, -1)
    .map((text) => trailingDelimiter(text))
  const hasComma = delimiters.includes(",")
  const hasSemicolon = delimiters.includes(";")

  // delimiter 是用于 separator，所以最终目的是分隔属性用
  let delimiter
  if (hasComma && !hasSemicolon) delimiter = "," // 只有逗号 → 用逗号
  else if (hasSemicolon) delimiter = ";"         // 只有分号，或两者都有 → 用分号
  else delimiter = multiline ? "" : ";"          // 都没有 → 多行用换行，单行兜底用分号

  let separator
  if (multiline) {
    // 相邻两个成员之间的空白里是否包含换行，取第一个包含换行的 gap，并从这段空白中推出缩进。
    // interface Outer {
    //   z: {
    //     b: string
    //     a: number
    //   }
    // }
    // 内层 TSTypeLiteral 的两个成员（ESTree 节点）的 range 是：
    // member[0] = "b: string"   range [29, 38]
    // member[1] = "a: number"   range [43, 52]
    // const gap = code.slice(38, 43)
    // 具体字符位置：
    // 38: "\n"     ← b: string 后面的换行
    // 39: " "
    // 40: " "
    // 41: " "
    // 42: " "
    // 43: "a"      ← a: number 开始
    // 所以：gap // "\n    "，长度 5：1 个换行 + 4 个空格
    const gap = members
      .slice(0, -1)
      .map((member, index) =>
        sourceCode.text.slice(member.range[1], members[index + 1].range[0])
      )
      .find((text) => text.includes("\n"))

    // 取最后一个换行符，去掉得到最终的缩进空格，gap.slice(0 + 1)，例如上面就剩下 4 个空格
    const indent = gap ? gap.slice(gap.lastIndexOf("\n") + 1) : ""

    // 多行根据 delimiter 作为 separator 拼接符号
    // 以第一个换行符为准，取换行符两段之间，后面一段属性的缩进，作为整个属性的缩进
    // 第一个成员位置的缩进不会变，例如
    // type T = {
    //   a: string
    //     c: string
    //   b: string
    // }
    // 会变为 
    // type T = {
    //   a: string
    //     b: string
    //     c: string
    // }
    // 注：如果  a, b, c 顺序是对的，即使缩进不正确，也不会修复
    separator = delimiter ? `${delimiter}\n${indent}` : `\n${indent}`
  } else {
    separator = `${delimiter} `
  }

  // 按照 sorted 排序后的顺序，从整段标记 entries 找出 index 顺序（entries 是从 ts ast 判断取出来的）
  // 因为 estree 和 entries 应该是一致的，所以最终得到不带结尾符号的整段属性
  // 如果有一段属性拿不到，就不自动修复。
  const sortedBodies = sorted.map((entry) => bodies[entries.indexOf(entry)])
  if (sortedBodies.some((body) => body === undefined)) return null

  return {
    // 修改范围为首尾属性
    range: [first.range[0], last.range[1]],
    text:
      // 通过计算的分隔符来区分代码，由于最后一个属性没有参与计算，所以需要单独获取
      sortedBodies.join(separator) +
      trailingDelimiter(memberTexts[memberTexts.length - 1]),
  }
}

// 从 ESTree 中获取属性
function membersOf(node) {
  return node.type === "TSInterfaceDeclaration" ? node.body.body : node.members
}

function nameOf(name) {
  if (
    ts.isIdentifier(name) ||        // foo
    ts.isStringLiteral(name) ||     // "foo" / 'foo'
    ts.isNumericLiteral(name)       // 42 / 0x2A
  ) {
    return name.text
  }
  return null
}

function sortableEntries(node, checker) {
  // 当属性少于 2 的时候不排序
  if (node.members.length < 2) return null

  const entries = []

  for (const member of node.members) {
    // foo: string、foo?: string、readonly foo: string	- PropertySignature	✅
    // foo(): void、foo?(x: string): void	- MethodSignature	✅
    // (x: string): void 调用签名	- CallSignatureDeclaration	❌ 整段跳过
    // new (): Foo 构造签名	- ConstructSignatureDeclaration	❌ 整段跳过
    // [key: string]: unknown 索引签名	- IndexSignatureDeclaration	❌ 整段跳过
    // getter、setter 等其他成员形式	- 其他成员节点	❌ 整段跳过
    // isComputedPropertyName 计算属性名时，例如 [key]: string、[Symbol.iterator](): ...、[symbol]: ...
    if (
      (!ts.isPropertySignature(member) && !ts.isMethodSignature(member)) ||
      ts.isComputedPropertyName(member.name)
    ) {
      return null
    }

    // 如果拿不到属性名不排序
    const name = nameOf(member.name)
    if (name === null) return null

    /**
     * @returns {{
     *   checker: import("typescript").TypeChecker
     *   esTreeNodeToTSNodeMap: import("typescript").MapLike<import("typescript").Node>
     * } | null}
     * 举例：因为 member.name 中的 parent 类型是 PropertySignature，所以得到的 Symble 是 4
     */
    const symbol = checker.getSymbolAtLocation(member.name)

    // 根据 symbol 获取 member 具体类型，拿到一个 Type 类型的对象
    const type = symbol
      ? checker.getTypeOfSymbolAtLocation(symbol, member)
      : checker.getTypeAtLocation(member)

    // 规则 1：可选字段从 GROUP_RANK 最后一个开始排，否则从头排
    // 规则 2：拿到类型，按照 GROUP_RANK 来排序
    const rank =
      (member.questionToken ? GROUP_RANK.size : 0) +
      GROUP_RANK.get(classifyType(type))

    // name 为属性名称
    // node 为 整个属性
    // rank 根据拿到的 type 得到排序的值
    entries.push({ node: member, name, rank })
  }

  return entries
}

function trailingDelimiter(text) {
  const last = text.at(-1)
  return last === ";" || last === "," ? last : ""
}

/**
 * Enforce the TypeScript member group order.
 *
 * @type {import("eslint").Rule.RuleModule}
 */
const rule = {
  meta: {
    type: "layout",
    docs: {
      description:
        "Require type members to follow required → optional, then enum → ordinary → class → function order, with A→Z within each group.",
    },
    fixable: "code",
    schema: [],
    messages: {
      unsorted:
        "Type members must follow required → optional, then enum → ordinary → class → function order, with A→Z within each group.",
    },
  },
  create(context) {
    const services = getTypeServices(context)
    if (!services) return {}

    function check(node, tsNode) {
      // 获取排序规则，没有获取到跳过排序
      const entries = sortableEntries(tsNode, services.checker)
      if (!entries) return

      // 排序规则按照 rank 来，然后再根据属性名称来
      const sorted = [...entries].sort(
        (a, b) => a.rank - b.rank || compareNames(a.name, b.name)
      )

      // 如果排序后顺序无变化跳过排序
      if (sorted.every((entry, index) => entry.node === entries[index].node)) {
        return
      }

      context.report({
        node,
        messageId: "unsorted",
        fix(fixer) {
          // 拿到范围和替换的内容，再发送修复报告
          const replacement = buildReplacement(
            node,
            entries,
            sorted,
            context.sourceCode
          )
          if (!replacement) return null

          return fixer.replaceTextRange(replacement.range, replacement.text)
        },
      })
    }

    return {
      TSInterfaceDeclaration(node) {
        // services.esTreeNodeToTSNodeMap.get(node) 等于 statements 中的一个 item
        check(node, services.esTreeNodeToTSNodeMap.get(node))
      },
      TSTypeLiteral(node) {
        check(node, services.esTreeNodeToTSNodeMap.get(node))
      },
    }
  },
}

export default rule
